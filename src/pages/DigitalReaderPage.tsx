import React, { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Download,
  Lock,
  ZoomIn,
  ZoomOut,
  FileText,
} from 'lucide-react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { useLanguage } from '../context/LanguageContext';
import { useLibrary } from '../context/LibraryContext';
import { canUserAccessDigitalFile, formatFileSize } from '../utils/helpers';
import { getDigitalBlob, saveDigitalBlob } from '../services/indexedDb';
import { generateDemoPdfBlob } from '../services/pdfGenerator';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export const DigitalReaderPage: React.FC = () => {
  const { bookId, fileId } = useParams<{ bookId: string; fileId?: string }>();
  const { t } = useLanguage();
  const { db, currentUser, recordReadingProgress } = useLibrary();

  const book = db.books.find((b) => b.id === bookId);
  const digitalFile = fileId
    ? db.digitalFiles.find((d) => d.id === fileId && d.bookId === bookId)
    : db.digitalFiles.find((d) => d.bookId === bookId && d.active);

  const author = book ? db.authors.find((a) => a.id === book.mainAuthorId) : undefined;
  const publisher = book ? db.publishers.find((p) => p.id === book.publisherId) : undefined;

  const permitted = digitalFile
    ? canUserAccessDigitalFile(digitalFile.accessLevel, currentUser)
    : false;

  const [pdfDoc, setPdfDoc] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [blobRef, setBlobRef] = useState<Blob | null>(null);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [scale, setScale] = useState<number>(1.2);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const renderTaskRef = useRef<pdfjsLib.RenderTask | null>(null);

  // Restore previous reading page if member has history
  useEffect(() => {
    if (!currentUser || !digitalFile) return;
    const prev = db.readingHistory.find(
      (r) => r.userId === currentUser.id && r.digitalFileId === digitalFile.id
    );
    if (prev && prev.lastPage > 0) {
      setCurrentPage(prev.lastPage);
    }
    // Only on initial open of this file
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [digitalFile?.id]);

  // Load Blob from IndexedDB (or regenerate seeded PDF if absent)
  useEffect(() => {
    let cancelled = false;

    async function loadDocument() {
      if (!book || !digitalFile || !permitted) {
        setLoading(false);
        return;
      }
      setLoading(true);
      setErrorMsg(null);
      try {
        let blob: Blob | null = null;
        try {
          const rec = await getDigitalBlob(digitalFile.indexedDbKey);
          if (rec?.blob) blob = rec.blob;
        } catch {
          // IndexedDB unavailable; fallback below
        }

        if (!blob && digitalFile.fileType === 'pdf') {
          const generated = generateDemoPdfBlob({
            title: book.title,
            author: author?.name || 'Kano Library Author',
            publisher: publisher?.name || 'Kano Institutional Press',
            year: book.publicationYear,
            ddc: book.ddcNumber,
            isbn: book.isbn,
            abstract: book.abstract,
            subjects: book.subjectHeadings,
            language: book.language,
          });
          blob = generated.blob;
          try {
            await saveDigitalBlob(
              digitalFile.indexedDbKey,
              blob,
              digitalFile.fileName,
              'application/pdf'
            );
          } catch {
            // ignore storage write failure
          }
        }

        if (!blob) {
          if (!cancelled) {
            setErrorMsg(t.reader.errorLoading);
            setLoading(false);
          }
          return;
        }

        if (!cancelled) setBlobRef(blob);

        if (digitalFile.fileType === 'pdf') {
          const arrayBuffer = await blob.arrayBuffer();
          const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
          const doc = await loadingTask.promise;
          if (!cancelled) {
            setPdfDoc(doc);
            setTotalPages(doc.numPages);
            setCurrentPage((p) => Math.min(Math.max(1, p), doc.numPages));
          }
        } else {
          if (!cancelled) {
            setPdfDoc(null);
            setTotalPages(1);
          }
        }
      } catch {
        if (!cancelled) setErrorMsg(t.reader.errorLoading);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadDocument();
    return () => {
      cancelled = true;
    };
  }, [book, digitalFile, permitted, author?.name, publisher?.name, t.reader.errorLoading]);

  // Render active PDF page onto canvas
  useEffect(() => {
    if (!pdfDoc || !canvasRef.current) return;
    let active = true;

    async function renderPage() {
      if (!pdfDoc || !canvasRef.current) return;
      try {
        if (renderTaskRef.current) {
          renderTaskRef.current.cancel();
        }
        const page = await pdfDoc.getPage(currentPage);
        if (!active || !canvasRef.current) return;

        const dpr = window.devicePixelRatio || 1;
        const viewport = page.getViewport({ scale });
        const canvas = canvasRef.current;
        const context = canvas.getContext('2d');
        if (!context) return;

        canvas.width = Math.floor(viewport.width * dpr);
        canvas.height = Math.floor(viewport.height * dpr);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;

        const renderTask = page.render({
          canvasContext: context,
          viewport,
          canvas,
          transform: dpr !== 1 ? [dpr, 0, 0, dpr, 0, 0] : undefined,
        });
        renderTaskRef.current = renderTask;
        await renderTask.promise;
      } catch (err) {
        if ((err as { name?: string })?.name !== 'RenderingCancelledException') {
          setErrorMsg(t.reader.errorLoading);
        }
      }
    }

    void renderPage();
    return () => {
      active = false;
      if (renderTaskRef.current) {
        renderTaskRef.current.cancel();
      }
    };
  }, [pdfDoc, currentPage, scale, t.reader.errorLoading]);

  // Persist reading progress
  useEffect(() => {
    if (book && digitalFile && permitted && !loading) {
      recordReadingProgress(book.id, digitalFile.id, currentPage, totalPages);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [book?.id, digitalFile?.id, permitted, loading, currentPage, totalPages]);

  const handleDownload = () => {
    if (!blobRef || !digitalFile || !digitalFile.allowDownload || !permitted) return;
    const url = URL.createObjectURL(blobRef);
    const a = document.createElement('a');
    a.href = url;
    a.download = digitalFile.fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  if (!book || !digitalFile) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <p className="font-serif text-xl text-[#3D2E22]">{t.bookDetail.notFound}</p>
        <Link
          to="/digital"
          className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#668B4A] text-[#FCF9F0] text-sm font-medium"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{t.nav.digital}</span>
        </Link>
      </div>
    );
  }

  if (!permitted) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16">
        <div className="rounded-md border border-[#DFD4B8] bg-[#FCF9F0] p-8 text-center space-y-4">
          <div className="mx-auto h-12 w-12 rounded-full bg-[#EFE5C8] flex items-center justify-center text-[#9E3B2E]">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="font-serif text-2xl font-semibold text-[#3D2E22]">
            {t.reader.accessDeniedTitle}
          </h1>
          <p className="text-sm text-[#5A4636] leading-relaxed">
            {digitalFile.accessLevel === 'restricted'
              ? t.reader.accessDeniedRestricted
              : t.reader.accessDeniedMember}
          </p>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            {!currentUser && digitalFile.accessLevel === 'member_only' && (
              <Link
                to="/login"
                className="px-5 py-2.5 rounded-md bg-[#668B4A] text-[#FCF9F0] text-sm font-medium hover:bg-[#52733A]"
              >
                {t.nav.login}
              </Link>
            )}
            <Link
              to={`/book/${book.id}`}
              className="px-5 py-2.5 rounded-md border border-[#DFD4B8] text-sm font-medium text-[#5A4636] hover:bg-[#EFE5C8]"
            >
              {t.reader.backToBook}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] flex flex-col bg-[#EFE5C8]/60">
      {/* Reader Control Bar */}
      <div className="sticky top-16 z-30 border-b border-[#DFD4B8] bg-[#FCF9F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to={`/book/${book.id}`}
              className="p-2 rounded-md border border-[#DFD4B8] text-[#5A4636] hover:bg-[#EFE5C8] shrink-0"
              aria-label={t.reader.backToBook}
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div className="min-w-0">
              <h1 className="font-serif text-base font-semibold text-[#3D2E22] truncate">
                {book.title}
              </h1>
              <p className="text-xs text-[#7C6857] truncate">
                {digitalFile.fileName} · {formatFileSize(digitalFile.fileSize)} ·{' '}
                {t.accessLevel[digitalFile.accessLevel]}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {digitalFile.fileType === 'pdf' && (
              <>
                {/* Page Navigation */}
                <div className="flex items-center gap-1 rounded-md border border-[#DFD4B8] bg-[#F8F1DC] px-1.5 py-1">
                  <button
                    type="button"
                    disabled={currentPage <= 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    aria-label={t.common.previous}
                    className="p-1 text-[#5A4636] disabled:opacity-35 hover:text-[#3D2E22]"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <span className="px-2 font-mono text-xs text-[#3D2E22] tabular-nums whitespace-nowrap">
                    {t.reader.pageLabel} {currentPage} / {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={currentPage >= totalPages}
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    aria-label={t.common.next}
                    className="p-1 text-[#5A4636] disabled:opacity-35 hover:text-[#3D2E22]"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>

                {/* Zoom Controls */}
                <div className="flex items-center gap-1 rounded-md border border-[#DFD4B8] bg-[#F8F1DC] px-1.5 py-1">
                  <button
                    type="button"
                    onClick={() => setScale((s) => Math.max(0.7, Number((s - 0.15).toFixed(2))))}
                    aria-label={t.reader.zoomOut}
                    className="p-1 text-[#5A4636] hover:text-[#3D2E22]"
                  >
                    <ZoomOut className="h-4 w-4" />
                  </button>
                  <span className="px-1.5 font-mono text-xs text-[#3D2E22] tabular-nums">
                    {Math.round(scale * 100)}%
                  </span>
                  <button
                    type="button"
                    onClick={() => setScale((s) => Math.min(2.2, Number((s + 0.15).toFixed(2))))}
                    aria-label={t.reader.zoomIn}
                    className="p-1 text-[#5A4636] hover:text-[#3D2E22]"
                  >
                    <ZoomIn className="h-4 w-4" />
                  </button>
                </div>
              </>
            )}

            {digitalFile.allowDownload ? (
              <button
                type="button"
                onClick={handleDownload}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#668B4A] text-[#FCF9F0] text-xs font-medium hover:bg-[#52733A] whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" />
                <span>{t.reader.downloadFile}</span>
              </button>
            ) : (
              <span className="text-xs text-[#7C6857] px-2">{t.bookDetail.viewOnly}</span>
            )}
          </div>
        </div>
      </div>

      {/* Document Viewport */}
      <div className="flex-1 overflow-auto p-4 sm:p-8 flex flex-col items-center">
        {loading ? (
          <div className="my-16 text-center text-sm text-[#5A4636]">
            {t.reader.loadingDoc}
          </div>
        ) : errorMsg ? (
          <div className="my-16 max-w-md rounded-md border border-[#DFD4B8] bg-[#FCF9F0] p-6 text-center text-sm text-[#9E3B2E]">
            {errorMsg}
          </div>
        ) : digitalFile.fileType === 'pdf' ? (
          <div className="space-y-4 flex flex-col items-center">
            <div className="rounded-sm border border-[#DFD4B8] bg-white shadow-md overflow-hidden max-w-full">
              <canvas ref={canvasRef} className="block max-w-full h-auto" />
            </div>
            {currentUser && (
              <p className="text-xs text-[#7C6857]">
                {t.reader.progressSaved} ({Math.round((currentPage / totalPages) * 100)}%)
              </p>
            )}
          </div>
        ) : (
          /* EPUB Presentation View */
          <div className="max-w-2xl w-full rounded-md border border-[#DFD4B8] bg-[#FCF9F0] p-8 space-y-4">
            <div className="flex items-center gap-3 text-[#668B4A]">
              <FileText className="h-6 w-6" />
              <span className="font-mono text-xs uppercase tracking-wider">EPUB Document</span>
            </div>
            <h2 className="font-serif text-2xl font-bold text-[#3D2E22]">{book.title}</h2>
            <p className="text-sm text-[#5A4636]">{author?.name} · {book.publicationYear}</p>
            <p className="text-sm text-[#5A4636] leading-relaxed">{t.reader.epubNotice}</p>
            <div className="pt-4 border-t border-[#DFD4B8] text-sm text-[#5A4636] leading-relaxed">
              <p className="font-semibold text-[#3D2E22] mb-1">{t.bookDetail.abstract}</p>
              <p>{book.abstract}</p>
            </div>
            {digitalFile.allowDownload && (
              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleDownload}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-[#668B4A] text-[#FCF9F0] text-sm font-medium hover:bg-[#52733A]"
                >
                  <Download className="h-4 w-4" />
                  <span>{t.reader.downloadFile} ({digitalFile.fileName})</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
