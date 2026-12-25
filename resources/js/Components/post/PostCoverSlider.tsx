import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import { cx } from '@/lib/cx';
import { focusRing } from '@/lib/ui';
import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';

interface PostCoverSliderProps {
    images: string[];
    alt: string;
    isEn?: boolean;
    autoplayMs?: number;
}

export default function PostCoverSlider({
    images,
    alt,
    isEn = false,
    autoplayMs = 4500,
}: PostCoverSliderProps) {
    const count = images.length;
    const reduced = usePrefersReducedMotion();
    const [current, setCurrent] = useState(0);
    const [paused, setPaused] = useState(false);
    const dragStartXRef = useRef<number | null>(null);

    const goTo = useCallback(
        (next: number) => {
            if (count <= 0) return;
            setCurrent(((next % count) + count) % count);
        },
        [count]
    );

    useEffect(() => {
        if (current >= count && count > 0) {
            setCurrent(0);
        }
    }, [count, current]);

    useEffect(() => {
        if (count <= 1 || autoplayMs <= 0 || paused || reduced) return;
        const timer = window.setInterval(() => {
            setCurrent((prev) => (prev + 1) % count);
        }, autoplayMs);
        return () => window.clearInterval(timer);
    }, [count, autoplayMs, paused, reduced]);

    if (count === 0) {
        return null;
    }

    if (count === 1) {
        return (
            <div className="aspect-[16/9] max-h-[500px] w-full overflow-hidden rounded-card border border-line bg-mist shadow-soft">
                <img
                    src={images[0]}
                    alt={alt}
                    width={1200}
                    height={675}
                    fetchPriority="high"
                    decoding="async"
                    className="h-full w-full object-cover"
                />
            </div>
        );
    }

    const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
        const keyMap: Record<string, number> = {
            ArrowRight: current + 1,
            ArrowLeft: current - 1,
            Home: 0,
            End: count - 1,
        };
        if (!(event.key in keyMap)) return;
        event.preventDefault();
        goTo(keyMap[event.key]);
    };

    const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
        if (event.button !== 0 && event.pointerType === 'mouse') return;
        dragStartXRef.current = event.clientX;
    };

    const handlePointerUp = (event: PointerEvent<HTMLDivElement>) => {
        if (dragStartXRef.current === null) return;
        const deltaX = event.clientX - dragStartXRef.current;
        dragStartXRef.current = null;
        if (Math.abs(deltaX) < 40) return;
        if (deltaX < 0) {
            goTo(current + 1);
        } else {
            goTo(current - 1);
        }
    };

    const handlePointerCancel = () => {
        dragStartXRef.current = null;
    };

    return (
        <div
            role="region"
            aria-roledescription="carousel"
            aria-label={isEn ? 'Article cover photos' : 'Foto sampul artikel'}
            tabIndex={0}
            onKeyDown={handleKeyDown}
            onPointerEnter={() => setPaused(true)}
            onPointerLeave={() => setPaused(false)}
            onFocus={() => setPaused(true)}
            onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget)) {
                    setPaused(false);
                }
            }}
            className={cx(
                'group relative aspect-[16/9] max-h-[500px] w-full overflow-hidden rounded-card border border-line bg-mist shadow-soft',
                focusRing
            )}
        >
            <motion.div
                className="flex h-full w-full touch-pan-y select-none"
                animate={{ x: `-${current * 100}%` }}
                transition={
                    reduced
                        ? { duration: 0 }
                        : { type: 'spring', stiffness: 260, damping: 30 }
                }
                onPointerDown={handlePointerDown}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerCancel}
                aria-live={paused ? 'polite' : 'off'}
            >
                {images.map((src, idx) => (
                    <div key={`${src}-${idx}`} className="h-full w-full shrink-0">
                        <img
                            src={src}
                            alt={`${alt} (${idx + 1}/${count})`}
                            width={1200}
                            height={675}
                            fetchPriority={idx === 0 ? 'high' : 'auto'}
                            loading={idx === 0 ? 'eager' : 'lazy'}
                            decoding="async"
                            draggable={false}
                            className="h-full w-full object-cover"
                        />
                    </div>
                ))}
            </motion.div>

            {/* Penghitung slide di pojok kanan atas */}
            <div
                aria-hidden="true"
                className="pointer-events-none absolute right-3 top-3 rounded-full bg-navy/80 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur-xs"
            >
                {current + 1} / {count}
            </div>

            {/* Tombol navigasi kiri/kanan */}
            <button
                type="button"
                onClick={() => goTo(current - 1)}
                aria-label={isEn ? 'Previous cover photo' : 'Foto sampul sebelumnya'}
                className={cx(
                    'absolute left-3 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-navy/75 text-white shadow-soft transition hover:bg-navy/95 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100',
                    focusRing
                )}
            >
                <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>
            <button
                type="button"
                onClick={() => goTo(current + 1)}
                aria-label={isEn ? 'Next cover photo' : 'Foto sampul berikutnya'}
                className={cx(
                    'absolute right-3 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-navy/75 text-white shadow-soft transition hover:bg-navy/95 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100',
                    focusRing
                )}
            >
                <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>

            {/* Indikator titik di bagian bawah dengan scrim agar kontras terjaga */}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-center bg-gradient-to-t from-navy/60 via-navy/20 to-transparent pb-3 pt-6">
                <div className="pointer-events-auto flex items-center gap-1">
                    {images.map((_, idx) => {
                        const isActive = idx === current;
                        return (
                            <button
                                key={idx}
                                type="button"
                                onClick={() => goTo(idx)}
                                aria-label={
                                    isEn
                                        ? `Show cover photo ${idx + 1} of ${count}`
                                        : `Tampilkan foto sampul ${idx + 1} dari ${count}`
                                }
                                aria-current={isActive ? 'true' : undefined}
                                className={cx(
                                    'flex h-7 items-center justify-center px-1 transition',
                                    focusRing
                                )}
                            >
                                <span
                                    className={cx(
                                        'block h-2 rounded-full transition-all',
                                        isActive
                                            ? 'w-6 bg-white'
                                            : 'w-2 bg-white/60 hover:bg-white/85'
                                    )}
                                />
                            </button>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}
