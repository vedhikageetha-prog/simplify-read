/**
 * Pure-browser PDF validation, stream decompression, text extraction, and TOC detection.
 * Works completely offline without external workers or CORS issues.
 */

function decodePdfStringLiteral(raw) {
  let out = '';
  for (let i = 0; i < raw.length; i += 1) {
    const ch = raw[i];
    if (ch === '\\' && i + 1 < raw.length) {
      const next = raw[i + 1];
      if (next === 'n') {
        out += '\n';
        i += 1;
      } else if (next === 'r') {
        out += '\r';
        i += 1;
      } else if (next === 't') {
        out += '\t';
        i += 1;
      } else if (next === 'b' || next === 'f') {
        i += 1;
      } else if (next === '(' || next === ')' || next === '\\') {
        out += next;
        i += 1;
      } else if (/[0-7]/.test(next)) {
        const oct = raw.slice(i + 1, i + 4).match(/^[0-7]{1,3}/)?.[0] || '';
        if (oct) {
          out += String.fromCharCode(parseInt(oct, 8));
          i += oct.length;
        }
      } else {
        out += next;
        i += 1;
      }
    } else {
      out += ch;
    }
  }
  return out;
}

function decodePdfHexString(hex) {
  const clean = hex.replace(/\s+/g, '');
  if (!clean) return '';
  // UTF-16BE BOM FEFF
  if (clean.toUpperCase().startsWith('FEFF') && clean.length >= 8) {
    let out = '';
    for (let i = 4; i + 3 < clean.length; i += 4) {
      const code = parseInt(clean.slice(i, i + 4), 16);
      if (!Number.isNaN(code) && code >= 9) out += String.fromCharCode(code);
    }
    return out;
  }
  let out = '';
  for (let i = 0; i + 1 < clean.length; i += 2) {
    const code = parseInt(clean.slice(i, i + 2), 16);
    if (!Number.isNaN(code) && (code >= 32 || code === 10 || code === 13 || code === 9)) {
      out += String.fromCharCode(code);
    }
  }
  return out;
}

function extractTextFromContentStream(streamText) {
  if (!streamText) return '';
  const chunks = [];
  const btRegex = /BT([\s\S]*?)ET/g;
  let btMatch;
  while ((btMatch = btRegex.exec(streamText)) !== null) {
    const block = btMatch[1];
    // Match TJ arrays [...] TJ or Tj strings (...) Tj or <...> Tj
    const tokenRegex = /\[([^\]]*)\]\s*TJ|\(([^()]*|\\[\s\S])*?\)\s*(?:Tj|'|")|<([0-9A-Fa-f\s]+)>\s*(?:Tj|'|")/g;
    let tok;
    let blockLine = '';
    while ((tok = tokenRegex.exec(block)) !== null) {
      if (tok[1] !== undefined) {
        const arr = tok[1];
        const innerRegex = /\(((?:\\.|[^\\()])*)\)|<([0-9A-Fa-f\s]+)>/g;
        let inner;
        while ((inner = innerRegex.exec(arr)) !== null) {
          if (inner[1] !== undefined) blockLine += decodePdfStringLiteral(inner[1]);
          else if (inner[2] !== undefined) blockLine += decodePdfHexString(inner[2]);
        }
      } else if (tok[3] !== undefined) {
        blockLine += decodePdfHexString(tok[3]);
      } else {
        const rawMatch = tok[0].match(/^\(([\s\S]*)\)\s*(?:Tj|'|")$/);
        if (rawMatch) {
          blockLine += decodePdfStringLiteral(rawMatch[1]);
        }
      }
      if (/Td|TD|T\*|'|"/.test(tok[0])) {
        blockLine += '\n';
      }
    }
    if (blockLine.trim()) {
      chunks.push(blockLine.replace(/\s+\n/g, '\n').trim());
    }
  }
  return chunks
    .join('\n')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

async function decompressFlateBytes(bytes) {
  if (typeof DecompressionStream === 'undefined') return null;
  for (const format of ['deflate', 'deflate-raw']) {
    try {
      const ds = new DecompressionStream(format);
      const stream = new Blob([bytes]).stream().pipeThrough(ds);
      const buf = await new Response(stream).arrayBuffer();
      return new TextDecoder('latin1').decode(buf);
    } catch {
      // try next format
    }
  }
  return null;
}

function detectHeadingsForToc(pageTexts) {
  const toc = [];
  const seen = new Set();
  for (const p of pageTexts) {
    const lines = (p.text || '').split('\n').map((l) => l.trim()).filter(Boolean);
    for (const line of lines.slice(0, 8)) {
      const isHeading =
        /^(chapter|section|unit|module|part|\d+\.)\s+/i.test(line) ||
        (line.length >= 6 && line.length <= 70 && /^[A-Z][A-Za-z0-9\s:&,-]+$/.test(line) && !line.endsWith('.'));
      if (isHeading && !seen.has(line.toLowerCase())) {
        seen.add(line.toLowerCase());
        toc.push({
          index: toc.length,
          title: line.slice(0, 90),
          start_page: p.page,
          end_page: p.page,
          level: 1,
        });
        break;
      }
    }
  }
  for (let i = 0; i < toc.length; i += 1) {
    const nextStart = toc[i + 1]?.start_page;
    toc[i].end_page = nextStart ? Math.max(toc[i].start_page, nextStart - 1) : pageTexts.length;
  }
  return toc.slice(0, 15);
}

export async function parsePdfFileInBrowser(file) {
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const latin1 = new TextDecoder('latin1').decode(bytes);

  if (!latin1.startsWith('%PDF-')) {
    throw new Error('This file does not appear to be a valid PDF document (missing %PDF header).');
  }

  if (/\/Encrypt\b/.test(latin1)) {
    throw new Error('This PDF is password-protected or encrypted. Please unlock it first and upload an unencrypted copy.');
  }

  // Count page objects
  const pageMatches = latin1.match(/\/Type\s*\/Page\b(?!s)/g) || [];
  let pageCount = Math.max(1, pageMatches.length);

  // Extract all stream blocks
  const extractedStreams = [];
  let idx = 0;
  while (idx < bytes.length) {
    const streamPos = latin1.indexOf('stream', idx);
    if (streamPos === -1) break;
    const headerSlice = latin1.slice(Math.max(0, streamPos - 350), streamPos);
    let dataStart = streamPos + 6;
    if (latin1[dataStart] === '\r' && latin1[dataStart + 1] === '\n') dataStart += 2;
    else if (latin1[dataStart] === '\n' || latin1[dataStart] === '\r') dataStart += 1;

    const endPos = latin1.indexOf('endstream', dataStart);
    if (endPos === -1) break;

    let dataEnd = endPos;
    while (dataEnd > dataStart && (bytes[dataEnd - 1] === 10 || bytes[dataEnd - 1] === 13)) {
      dataEnd -= 1;
    }

    const rawSlice = bytes.slice(dataStart, dataEnd);
    const isFlate = /\/FlateDecode\b/.test(headerSlice);
    let decoded = null;

    if (isFlate) {
      decoded = await decompressFlateBytes(rawSlice);
    } else {
      decoded = latin1.slice(dataStart, dataEnd);
    }

    if (decoded && /BT[\s\S]*ET/.test(decoded)) {
      const txt = extractTextFromContentStream(decoded);
      if (txt.length > 3) {
        extractedStreams.push(txt);
      }
    }

    idx = endPos + 9;
  }

  // Fallback ASCII text scan if stream parsing yielded very little
  if (extractedStreams.length === 0) {
    const directTxt = extractTextFromContentStream(latin1);
    if (directTxt.length > 10) {
      extractedStreams.push(directTxt);
    }
  }

  const combinedText = extractedStreams.join('\n\n').trim();
  const isScanned = combinedText.length < 25;

  let pageTexts = [];
  if (combinedText.length > 0) {
    if (extractedStreams.length >= pageCount && pageCount > 1) {
      // Group extracted streams into pageCount buckets
      const perPage = Math.ceil(extractedStreams.length / pageCount);
      for (let p = 0; p < pageCount; p += 1) {
        const slice = extractedStreams.slice(p * perPage, (p + 1) * perPage).join('\n\n').trim();
        pageTexts.push({ page: p + 1, text: slice || `(Page ${p + 1})` });
      }
    } else {
      const paragraphs = combinedText.split(/\n{2,}/);
      pageCount = Math.max(pageCount, Math.min(20, Math.ceil(paragraphs.length / 4)));
      const perPage = Math.max(1, Math.ceil(paragraphs.length / pageCount));
      for (let p = 0; p < pageCount; p += 1) {
        const slice = paragraphs.slice(p * perPage, (p + 1) * perPage).join('\n\n').trim();
        if (slice) pageTexts.push({ page: p + 1, text: slice });
      }
      pageCount = Math.max(1, pageTexts.length);
    }
  } else {
    pageTexts = Array.from({ length: pageCount }, (_, i) => ({
      page: i + 1,
      text: `[Scanned or image-based page ${i + 1}. No embedded text layer detected.]`,
    }));
  }

  const fullExtracted = pageTexts.map((p) => `[Page ${p.page}]\n${p.text}`).join('\n\n');
  const toc = detectHeadingsForToc(pageTexts);
  const blobUrl = URL.createObjectURL(file);

  return {
    filename: file.name,
    file_size_bytes: file.size,
    page_count: pageCount,
    is_scanned: isScanned,
    status: isScanned ? 'scanned_limited' : 'ready',
    processing_notes: isScanned
      ? 'This PDF appears to be scanned or image-based without an embedded text layer. You can preview the PDF directly or copy/paste text into the Text Simplifier.'
      : `Extracted ${fullExtracted.length.toLocaleString()} characters across ${pageCount} page(s) locally in your browser.`,
    toc_json: toc,
    extracted_text: fullExtracted,
    page_texts_json: pageTexts,
    signed_url: blobUrl,
    metadata_json: {
      parser: 'browser-pdf-engine',
      file_type: file.type || 'application/pdf',
    },
  };
}
