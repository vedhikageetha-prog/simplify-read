/**
 * Browser PDF validation, text extraction (with full /ToUnicode CMap & CID font decoding via PDF.js),
 * and Table-of-Contents detection. Runs completely in-browser with zero external worker fetches.
 */

import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';
import * as pdfWorker from 'pdfjs-dist/legacy/build/pdf.worker.mjs';

if (typeof globalThis !== 'undefined' && !globalThis.pdfjsWorker && pdfWorker?.WorkerMessageHandler) {
  globalThis.pdfjsWorker = { WorkerMessageHandler: pdfWorker.WorkerMessageHandler };
}

function normalizeExtractedLine(str) {
  return (str || '')
    .replace(/\u0000/g, '')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

function reconstructPageTextFromItems(items) {
  if (!Array.isArray(items) || items.length === 0) return '';
  const lines = [];
  let currentLine = '';
  let lastY = null;

  for (const item of items) {
    const str = item?.str ?? '';
    const y = Array.isArray(item?.transform) ? item.transform[5] : null;
    if (lastY !== null && y !== null && Math.abs(y - lastY) > 4) {
      if (currentLine.trim()) lines.push(normalizeExtractedLine(currentLine));
      currentLine = str;
    } else {
      if (currentLine && str && !currentLine.endsWith(' ') && !str.startsWith(' ')) {
        currentLine += ' ';
      }
      currentLine += str;
    }
    if (item?.hasEOL) {
      if (currentLine.trim()) lines.push(normalizeExtractedLine(currentLine));
      currentLine = '';
      lastY = null;
    } else if (y !== null) {
      lastY = y;
    }
  }
  if (currentLine.trim()) lines.push(normalizeExtractedLine(currentLine));
  return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

function detectHeadingsForToc(pageTexts) {
  const toc = [];
  const seen = new Set();
  for (const p of pageTexts) {
    const lines = (p.text || '').split('\n').map((l) => l.trim()).filter(Boolean);
    for (const line of lines.slice(0, 8)) {
      const isHeading =
        /^(chapter|section|unit|module|part|\d+\.)\s+/i.test(line) ||
        (line.length >= 6 &&
          line.length <= 70 &&
          /^[A-Z][A-Za-z0-9\s:&,-]+$/.test(line) &&
          !line.endsWith('.'));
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

/**
 * Checks whether extracted text looks like corrupted/garbled font encoding rather than readable language.
 */
export function isGarbledText(text) {
  const sample = (text || '').replace(/\s+/g, '');
  if (sample.length < 25) return false;
  const weirdChars = (sample.match(/[^A-Za-z0-9.,;:!?'"()\-–—/%&+\u00C0-\u024F\u0900-\u097F\u0B80-\u0BFF\u0D00-\u0D7F\u0C00-\u0C7F\u0C80-\u0CFF\u0600-\u06FF\u4E00-\u9FFF\u3040-\u30FF]/g) || []).length;
  const digitsAndPunctRatio = (sample.match(/[0-9\\\[\]{}<>@#$^*_~`|]/g) || []).length / sample.length;
  return weirdChars / sample.length > 0.18 || digitsAndPunctRatio > 0.22;
}

export async function parsePdfFileInBrowser(file) {
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const headerCheck = new TextDecoder('latin1').decode(bytes.slice(0, 1024));

  if (!headerCheck.includes('%PDF-')) {
    throw new Error('This file does not appear to be a valid PDF document (missing %PDF header).');
  }

  let pdfDoc;
  try {
    const loadingTask = pdfjsLib.getDocument({
      data: bytes,
      useSystemFonts: true,
      disableFontFace: true,
      verbosity: 0,
    });
    pdfDoc = await loadingTask.promise;
  } catch (err) {
    const msg = String(err?.message || err || '');
    if (/password/i.test(msg) || err?.name === 'PasswordException') {
      throw new Error(
        'This PDF is password-protected or encrypted. Please unlock it first and upload an unencrypted copy.'
      );
    }
    throw new Error(`Unable to read this PDF document (${msg || 'corrupted or unsupported PDF structure'}).`);
  }

  const pageCount = Math.max(1, pdfDoc.numPages || 1);
  const pageTexts = [];
  let totalReadableChars = 0;

  for (let p = 1; p <= pageCount; p += 1) {
    const page = await pdfDoc.getPage(p);
    const content = await page.getTextContent();
    const pageText = reconstructPageTextFromItems(content?.items || []);
    totalReadableChars += pageText.length;
    pageTexts.push({
      page: p,
      text: pageText || `[Page ${p} appears to be image-based or scanned with no embedded text layer.]`,
    });
  }

  const isScanned = totalReadableChars < 25;

  // Prefer native PDF outline (TOC) when available, else detect headings
  let toc = [];
  try {
    const outline = await pdfDoc.getOutline();
    if (Array.isArray(outline) && outline.length > 0) {
      for (const item of outline.slice(0, 15)) {
        let startPage = 1;
        try {
          let dest = item.dest;
          if (typeof dest === 'string') dest = await pdfDoc.getDestination(dest);
          if (Array.isArray(dest) && dest[0]) {
            const pageIdx = await pdfDoc.getPageIndex(dest[0]);
            startPage = pageIdx + 1;
          }
        } catch {
          // ignore outline destination lookup error
        }
        toc.push({
          index: toc.length,
          title: (item.title || `Section ${toc.length + 1}`).slice(0, 90),
          start_page: startPage,
          end_page: startPage,
          level: 1,
        });
      }
      for (let i = 0; i < toc.length; i += 1) {
        const nextStart = toc[i + 1]?.start_page;
        toc[i].end_page = nextStart ? Math.max(toc[i].start_page, nextStart - 1) : pageCount;
      }
    }
  } catch {
    // fallback to heading detection
  }
  if (!toc.length && !isScanned) {
    toc = detectHeadingsForToc(pageTexts);
  }

  const fullExtracted = pageTexts.map((p) => `[Page ${p.page}]\n${p.text}`).join('\n\n');
  const blobUrl = URL.createObjectURL(file);

  return {
    filename: file.name,
    file_size_bytes: file.size,
    page_count: pageCount,
    is_scanned: isScanned,
    status: isScanned ? 'scanned_limited' : 'ready',
    processing_notes: isScanned
      ? 'This PDF appears to be scanned or image-based without an embedded text layer. You can preview the PDF directly or copy/paste text into the Text Simplifier.'
      : `Extracted ${fullExtracted.length.toLocaleString()} characters across ${pageCount} page(s) with PDF.js font decoding.`,
    toc_json: toc,
    extracted_text: fullExtracted,
    page_texts_json: pageTexts,
    signed_url: blobUrl,
    metadata_json: {
      parser: 'pdfjs-dist',
      file_type: file.type || 'application/pdf',
    },
  };
}
