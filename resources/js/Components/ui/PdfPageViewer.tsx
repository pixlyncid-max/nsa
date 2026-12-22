import Spinner from '@/Components/ui/Spinner';
import * as pdfjsLib from 'pdfjs-dist';
import pdfjsWorkerCode from 'pdfjs-dist/build/pdf.worker.min.mjs?raw';
import { useEffect, useRef, useState } from 'react';

let workerBlobUrl: string | null = null;
function ensureWorker(): void {
    if (workerBlobUrl || typeof window === 'undefined') return;
    const blob = new Blob([pdfjsWorkerCode], { type: 'application/javascript' });
    workerBlobUrl = URL.createObjectURL(blob);
    pdfjsLib.GlobalWorkerOptions.workerSrc = workerBlobUrl;
}

interface PdfPageViewerProps {
    url: string;
    title: string;
    allowDownload?: boolean;
    isEn?: boolean;
}

export default function PdfPageViewer({
    url,
    title,
    allowDownload = false,
    isEn = false,
}: PdfPageViewerProps) {
    const containerRef = useRef<HTMLDivElement>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [pageCount, setPageCount] = useState(0);

    useEffect(() => {
        let cancelled = false;
        const container = containerRef.current;
        if (!container) return;

        ensureWorker();
        container.innerHTML = '';
        setLoading(true);
        setError(null);
        setPageCount(0);

        const abortController = new AbortController();
        let loadingTask: ReturnType<typeof pdfjsLib.getDocument> | null = null;

        (async () => {
            try {
                const res = await fetch(url, {
                    credentials: 'same-origin',
                    signal: abortController.signal,
                });

                if (!res.ok) {
                    throw new Error(`HTTP ${res.status}`);
                }

                const buffer = await res.arrayBuffer();
                if (cancelled) return;

                loadingTask = pdfjsLib.getDocument({ data: buffer });
                const pdf = await loadingTask.promise;
                if (cancelled) return;

                setPageCount(pdf.numPages);
                const containerWidth = Math.max(container.clientWidth - 24, 300);
                const dpr = Math.min(window.devicePixelRatio || 1, 2);

                for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
                    if (cancelled) return;
                    const page = await pdf.getPage(pageNum);
                    if (cancelled) return;

                    const baseViewport = page.getViewport({ scale: 1 });
                    const scale = Math.min(containerWidth / baseViewport.width, 1.8);
                    const viewport = page.getViewport({ scale });

                    const pageWrapper = document.createElement('div');
                    pageWrapper.className =
                        'mx-auto overflow-hidden rounded-control border border-line bg-white shadow-soft';
                    pageWrapper.style.width = `${Math.floor(viewport.width)}px`;

                    const canvas = document.createElement('canvas');
                    canvas.width = Math.floor(viewport.width * dpr);
                    canvas.height = Math.floor(viewport.height * dpr);
                    canvas.style.width = `${Math.floor(viewport.width)}px`;
                    canvas.style.height = `${Math.floor(viewport.height)}px`;
                    canvas.style.display = 'block';
                    canvas.setAttribute(
                        'aria-label',
                        `${title} - ${isEn ? 'Page' : 'Halaman'} ${pageNum}`
                    );

                    const ctx = canvas.getContext('2d');
                    if (ctx) {
                        ctx.scale(dpr, dpr);
                        await page.render({
                            canvasContext: ctx,
                            canvas,
                            viewport,
                        }).promise;
                    }

                    if (cancelled) return;
                    pageWrapper.appendChild(canvas);
                    container.appendChild(pageWrapper);
                }

                setLoading(false);
            } catch (err) {
                if (!cancelled && !abortController.signal.aborted) {
                    console.error('PdfPageViewer error:', err);
                    setError(
                        isEn
                            ? 'Unable to render PDF preview.'
                            : 'Gagal memuat pratinjau halaman PDF.'
                    );
                    setLoading(false);
                }
            }
        })();

        return () => {
            cancelled = true;
            abortController.abort();
            loadingTask?.destroy();
        };
    }, [url, title, isEn]);

    return (
        <div
            onContextMenu={(e) => {
                if (!allowDownload) e.preventDefault();
            }}
            className="relative"
        >
            {pageCount > 0 ? (
                <div className="mb-3 flex items-center justify-between text-xs font-medium text-slate">
                    <span>
                        {isEn
                            ? `${pageCount} page${pageCount > 1 ? 's' : ''}`
                            : `${pageCount} halaman`}
                    </span>
                </div>
            ) : null}

            {loading ? (
                <div className="flex h-64 items-center justify-center rounded-control border border-line bg-mist/40">
                    <div className="flex items-center gap-2.5 text-sm font-medium text-slate">
                        <Spinner className="h-4 w-4" />
                        <span>
                            {isEn ? 'Rendering document...' : 'Memuat halaman dokumen...'}
                        </span>
                    </div>
                </div>
            ) : null}

            {error ? (
                <div className="rounded-control border border-line bg-mist/40 p-8 text-center text-sm text-slate">
                    {error}
                </div>
            ) : null}

            <div
                ref={containerRef}
                className="max-h-[720px] space-y-4 overflow-y-auto rounded-control border border-line bg-mist/40 p-3 sm:p-4"
            />
        </div>
    );
}
