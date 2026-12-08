import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  FileUp,
  FileText,
  Sparkles,
  Trash2,
  Download,
  Eye,
  AlertTriangle,
  MessageSquareText,
  BookOpenCheck,
  AlignLeft,
} from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { downloadTextFile, EXPLANATION_LEVELS } from '../../lib/download';
import { usePreferences } from '../../contexts/PreferencesContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import ErrorBanner from '../../components/ErrorBanner';
import EmptyState from '../../components/EmptyState';
import TextToSpeechBar from '../../components/TextToSpeechBar';
import BeforeAfterCompare from '../../components/BeforeAfterCompare';

export default function PdfSimplifierPage() {
  const { prefs } = usePreferences();
  const location = useLocation();
  const navigate = useNavigate();

  const [documents, setDocuments] = useState([]);
  const [selectedDoc, setSelectedDoc] = useState(null);
  const [dragging, setDragging] = useState(false);

  const [loadingList, setLoadingList] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');

  const [level, setLevel] = useState(prefs.default_explanation_level || 'Beginner');
  const [startPage, setStartPage] = useState('');
  const [endPage, setEndPage] = useState('');
  const [showPreview, setShowPreview] = useState(false);
  const [showExtracted, setShowExtracted] = useState(false);
  const [simplifiedData, setSimplifiedData] = useState(null);

  const loadDocuments = async (selectId = null) => {
    setLoadingList(true);
    try {
      const data = await apiRequest('/api/documents');
      const list = data?.items || [];
      setDocuments(list);
      const targetId = selectId || location.state?.selectedDocumentId;
      if (targetId) {
        await openDocument(targetId);
      } else if (list.length && !selectedDoc) {
        await openDocument(list[0].id);
      }
    } catch (err) {
      setError(err.message || 'Unable to load your uploaded PDFs.');
    } finally {
      setLoadingList(false);
    }
  };

  useEffect(() => {
    loadDocuments();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openDocument = async (docId) => {
    setError('');
    try {
      const doc = await apiRequest(`/api/documents/${docId}`);
      setSelectedDoc(doc);
      setStartPage('1');
      setEndPage(String(doc.page_count || 1));
      setSimplifiedData(null);
    } catch (err) {
      setError(err.message || 'Could not load document details.');
    }
  };

  const handleFileUpload = async (file) => {
    if (!file) return;
    setError('');
    if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
      setError('Unsupported file format. Please upload a PDF (.pdf) file.');
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      setError('This file exceeds the 25 MB upload limit. Please split or compress the PDF.');
      return;
    }

    const formData = new FormData();
    formData.append('file', file);

    setUploading(true);
    try {
      const uploaded = await apiRequest('/api/upload-pdf', {
        method: 'POST',
        body: formData,
      });
      await loadDocuments(uploaded.id);
    } catch (err) {
      setError(err.message || 'Failed to upload and process this PDF.');
    } finally {
      setUploading(false);
    }
  };

  const handleSimplifyPdf = async () => {
    if (!selectedDoc) return;
    setError('');
    setProcessing(true);
    try {
      const form = new FormData();
      form.append('level', level);
      if (startPage) form.append('start_page', String(startPage));
      if (endPage) form.append('end_page', String(endPage));
      form.append('step_by_step', 'true');
      form.append('everyday_examples', 'true');
      form.append('explain_terminology', 'true');
      form.append('key_takeaways', 'true');

      const data = await apiRequest(`/api/documents/${selectedDoc.id}/simplify`, {
        method: 'POST',
        body: form,
      });
      setSimplifiedData(data);
    } catch (err) {
      setError(err.message || 'Could not simplify selected PDF pages.');
    } finally {
      setProcessing(false);
    }
  };

  const handleDeleteDoc = async (docId) => {
    setError('');
    try {
      await apiRequest(`/api/documents/${docId}`, { method: 'DELETE' });
      const remaining = documents.filter((d) => d.id !== docId);
      setDocuments(remaining);
      if (selectedDoc?.id === docId) {
        setSelectedDoc(null);
        setSimplifiedData(null);
        if (remaining.length) await openDocument(remaining[0].id);
      }
    } catch (err) {
      setError(err.message || 'Failed to delete document.');
    }
  };

  const selectChapterRange = (chapter) => {
    setStartPage(String(chapter.start_page));
    setEndPage(String(chapter.end_page || chapter.start_page));
  };

  const handleDownloadResult = () => {
    const r = simplifiedData?.result;
    if (!r) return;
    const text = [
      `# ${r.title}`,
      `Level: ${level}`,
      '',
      r.simplified_explanation,
      '',
      r.key_points?.length ? `## Key Points\n${r.key_points.map((k) => `- ${k}`).join('\n')}` : '',
    ].join('\n');
    downloadTextFile(`${selectedDoc?.filename || 'pdf'}-simplified.md`, text, 'text/markdown;charset=utf-8');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold dark:text-white">PDF Simplifier</h1>
        <p className="mt-1 text-sm text-ink-secondary dark:text-slate-400">
          Upload private PDFs, inspect chapters or pages, extract text (with OCR support for scanned pages), and simplify any section.
        </p>
      </div>

      {/* Drag & Drop Upload Zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          const file = e.dataTransfer.files?.[0];
          if (file) handleFileUpload(file);
        }}
        className={`card border-2 border-dashed p-8 text-center transition ${
          dragging
            ? 'border-brand-primary bg-brand-light/40 dark:bg-brand-primary/10'
            : 'border-surface-border dark:border-slate-700'
        }`}
      >
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-light text-brand-primary dark:bg-brand-primary/20">
          <FileUp className="h-6 w-6" aria-hidden="true" />
        </div>
        <h2 className="mt-3 text-base font-bold dark:text-white">
          Drag &amp; drop a PDF here, or browse your device
        </h2>
        <p className="mt-1 text-xs text-ink-secondary dark:text-slate-400">
          Private storage &bull; Max 25 MB &bull; Supports standard &amp; scanned PDFs (rejects password-protected or corrupted files clearly)
        </p>
        <label className="btn-primary mt-4 cursor-pointer">
          <span>{uploading ? 'Uploading & Extracting...' : 'Browse PDF File'}</span>
          <input
            type="file"
            accept=".pdf,application/pdf"
            disabled={uploading}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleFileUpload(f);
              e.target.value = '';
            }}
            className="sr-only"
          />
        </label>
      </div>

      {uploading && <LoadingSpinner label="Extracting text, chapters, and scanning pages..." />}
      {error && <ErrorBanner title="PDF Processing Notice" message={error} />}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: User's Private PDF Library */}
        <div className="card min-w-0 p-4 lg:col-span-4">
          <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-ink-secondary">
            Your Private PDFs ({documents.length})
          </h2>
          {loadingList ? (
            <LoadingSpinner size="sm" label="Loading documents..." />
          ) : documents.length === 0 ? (
            <EmptyState
              icon={FileText}
              title="No PDFs yet"
              description="Upload a PDF above to start simplifying documents."
            />
          ) : (
            <ul className="space-y-2">
              {documents.map((doc) => {
                const active = selectedDoc?.id === doc.id;
                return (
                  <li
                    key={doc.id}
                    className={`flex items-center justify-between gap-2 rounded-xl border p-3 transition ${
                      active
                        ? 'border-brand-primary bg-brand-light/40 dark:bg-brand-primary/15'
                        : 'border-surface-border hover:bg-surface-bg dark:border-slate-800 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => openDocument(doc.id)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <p className="truncate text-sm font-semibold dark:text-white">{doc.filename}</p>
                      <p className="text-[11px] text-ink-secondary dark:text-slate-400">
                        {doc.page_count} pages &bull; {(doc.file_size_bytes / 1024).toFixed(0)} KB
                        {doc.is_scanned ? ' • OCR' : ''}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteDoc(doc.id)}
                      aria-label={`Delete ${doc.filename}`}
                      className="rounded-lg p-1.5 text-ink-secondary hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Right: Selected Document Controls */}
        <div className="min-w-0 space-y-5 lg:col-span-8">
          {selectedDoc ? (
            <>
              <div className="card p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-surface-border pb-4 dark:border-slate-800">
                  <div>
                    <h2 className="text-lg font-extrabold dark:text-white">{selectedDoc.filename}</h2>
                    <p className="text-xs text-ink-secondary dark:text-slate-400">
                      {selectedDoc.page_count} pages &bull; {(selectedDoc.file_size_bytes / 1024).toFixed(1)} KB &bull;{' '}
                      {selectedDoc.is_scanned ? 'Scanned PDF (OCR applied)' : 'Text PDF'}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {selectedDoc.signed_url && (
                      <button
                        type="button"
                        onClick={() => setShowPreview((v) => !v)}
                        className="btn-secondary px-3 py-1.5 text-xs"
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        {showPreview ? 'Hide PDF Preview' : 'Preview PDF'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setShowExtracted((v) => !v)}
                      className="btn-secondary px-3 py-1.5 text-xs"
                    >
                      <AlignLeft className="h-3.5 w-3.5" aria-hidden="true" />
                      {showExtracted ? 'Hide Extracted Text' : 'View Extracted Text'}
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('/app/ask', { state: { documentId: selectedDoc.id } })}
                      className="btn-secondary px-3 py-1.5 text-xs"
                    >
                      <MessageSquareText className="h-3.5 w-3.5" aria-hidden="true" />
                      Ask Document
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('/app/chapters', { state: { documentId: selectedDoc.id } })}
                      className="btn-secondary px-3 py-1.5 text-xs"
                    >
                      <BookOpenCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      Chapters
                    </button>
                  </div>
                </div>

                {selectedDoc.processing_notes && (
                  <div className="flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-xs text-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <p>{selectedDoc.processing_notes}</p>
                  </div>
                )}

                {showPreview && selectedDoc.signed_url && (
                  <div className="overflow-hidden rounded-xl border border-surface-border dark:border-slate-700">
                    <iframe
                      title={`Preview of ${selectedDoc.filename}`}
                      src={selectedDoc.signed_url}
                      className="h-72 w-full sm:h-96"
                    />
                  </div>
                )}

                {showExtracted && (
                  <div className="max-h-64 overflow-y-auto rounded-xl border border-surface-border bg-surface-bg p-4 text-xs leading-relaxed whitespace-pre-wrap dark:border-slate-700 dark:bg-slate-800">
                    {selectedDoc.extracted_text}
                  </div>
                )}

                {/* Chapter selection if TOC available */}
                {selectedDoc.toc_json?.length > 0 && (
                  <div>
                    <p className="mb-2 text-xs font-bold uppercase tracking-wider text-ink-secondary">
                      Detected Chapters / Sections (click to select pages)
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {selectedDoc.toc_json.slice(0, 12).map((ch) => (
                        <button
                          key={ch.index}
                          type="button"
                          onClick={() => selectChapterRange(ch)}
                          className="rounded-xl border border-surface-border bg-surface-bg px-3 py-1.5 text-xs font-medium hover:border-brand-primary hover:text-brand-primary dark:border-slate-700 dark:bg-slate-800"
                        >
                          {ch.title} (p.{ch.start_page}–{ch.end_page})
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Page Range & Level Controls */}
                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <label htmlFor="pdf-start-page" className="mb-1 block text-xs font-semibold">
                      Start Page
                    </label>
                    <input
                      id="pdf-start-page"
                      type="number"
                      min={1}
                      max={selectedDoc.page_count}
                      value={startPage}
                      onChange={(e) => setStartPage(e.target.value)}
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label htmlFor="pdf-end-page" className="mb-1 block text-xs font-semibold">
                      End Page
                    </label>
                    <input
                      id="pdf-end-page"
                      type="number"
                      min={1}
                      max={selectedDoc.page_count}
                      value={endPage}
                      onChange={(e) => setEndPage(e.target.value)}
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label htmlFor="pdf-level" className="mb-1 block text-xs font-semibold">
                      Explanation Level
                    </label>
                    <select
                      id="pdf-level"
                      value={level}
                      onChange={(e) => setLevel(e.target.value)}
                      className="input-field"
                    >
                      {EXPLANATION_LEVELS.map((l) => (
                        <option key={l.value} value={l.value}>
                          {l.value}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex flex-wrap justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setStartPage('1');
                      setEndPage(String(selectedDoc.page_count));
                    }}
                    className="btn-secondary text-xs"
                  >
                    Select Entire PDF
                  </button>
                  <button
                    type="button"
                    disabled={processing}
                    onClick={handleSimplifyPdf}
                    className="btn-primary"
                  >
                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                    {processing ? 'Simplifying PDF...' : 'Simplify Selected Pages'}
                  </button>
                </div>
              </div>

              {processing && <LoadingSpinner label="Reading pages and generating simplified explanation..." />}

              {simplifiedData?.result && !processing && (
                <div className="space-y-5">
                  <div className="card p-6 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <h3 className="text-lg font-extrabold dark:text-white">{simplifiedData.result.title}</h3>
                      <button type="button" onClick={handleDownloadResult} className="btn-secondary px-3 py-1.5 text-xs">
                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                        Download Markdown
                      </button>
                    </div>
                    <TextToSpeechBar text={simplifiedData.result.simplified_explanation} />
                    <p className="whitespace-pre-wrap text-sm leading-relaxed">
                      {simplifiedData.result.simplified_explanation}
                    </p>
                    {simplifiedData.result.key_points?.length > 0 && (
                      <div className="rounded-xl bg-surface-bg p-4 dark:bg-slate-800/60">
                        <h4 className="text-xs font-bold uppercase text-brand-primary">Key Points</h4>
                        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
                          {simplifiedData.result.key_points.map((kp, i) => (
                            <li key={i}>{kp}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>

                  <BeforeAfterCompare
                    originalText={simplifiedData.source_excerpt}
                    simplifiedText={simplifiedData.result.simplified_explanation}
                  />
                </div>
              )}
            </>
          ) : (
            <EmptyState
              icon={FileText}
              title="Select or upload a PDF"
              description="Choose a document from the left list or upload a new PDF to get started."
            />
          )}
        </div>
      </div>
    </div>
  );
}

