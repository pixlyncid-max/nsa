import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import {
    useConfirmDialogStore,
    type DialogTone,
} from '@/lib/confirmDialog';
import { cx } from '@/lib/cx';
import { focusRing } from '@/lib/ui';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, CheckCircle2, Info, Trash2, X } from 'lucide-react';
import { useEffect } from 'react';

const TONE_STYLES: Record<
    DialogTone,
    {
        bar: string;
        badge: string;
        eyebrow: string;
        eyebrowText: string;
        confirmBtn: string;
        Icon: typeof AlertTriangle;
    }
> = {
    danger: {
        bar: 'bg-danger',
        badge: 'bg-rose-50 text-danger',
        eyebrow: 'text-danger',
        eyebrowText: 'Tindakan Permanen / Penting',
        confirmBtn: 'bg-danger hover:bg-red-700 text-white',
        Icon: Trash2,
    },
    warning: {
        bar: 'bg-warning',
        badge: 'bg-amber-50 text-amber-700',
        eyebrow: 'text-amber-700',
        eyebrowText: 'Perhatian',
        confirmBtn: 'bg-navy hover:bg-ocean text-white',
        Icon: AlertTriangle,
    },
    success: {
        bar: 'bg-emerald-600',
        badge: 'bg-emerald-50 text-emerald-700',
        eyebrow: 'text-emerald-700',
        eyebrowText: 'Berhasil',
        confirmBtn: 'bg-navy hover:bg-ocean text-white',
        Icon: CheckCircle2,
    },
    info: {
        bar: 'bg-navy',
        badge: 'bg-ocean/10 text-ocean',
        eyebrow: 'text-ocean',
        eyebrowText: 'Informasi',
        confirmBtn: 'bg-navy hover:bg-ocean text-white',
        Icon: Info,
    },
};

export default function ConfirmDialog() {
    const current = useConfirmDialogStore((s) => s.current);
    const close = useConfirmDialogStore((s) => s.close);
    const reduced = usePrefersReducedMotion();

    useEffect(() => {
        if (!current) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                close(false);
            }
        };
        document.addEventListener('keydown', onKeyDown);
        return () => document.removeEventListener('keydown', onKeyDown);
    }, [current, close]);

    const style = TONE_STYLES[current?.tone ?? 'info'];
    const IconComp = style.Icon;

    return (
        <AnimatePresence>
            {current ? (
                <div
                    className="fixed inset-0 z-[80] flex items-center justify-center p-4"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="confirm-dialog-title"
                >
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: reduced ? 0 : 0.16 }}
                        onClick={() => close(false)}
                        className="fixed inset-0 bg-ink/45 backdrop-blur-[2px]"
                        aria-hidden="true"
                    />

                    <motion.div
                        initial={
                            reduced
                                ? { opacity: 1 }
                                : { opacity: 0, scale: 0.95, y: 10 }
                        }
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={
                            reduced
                                ? { opacity: 0 }
                                : { opacity: 0, scale: 0.96, y: 8 }
                        }
                        transition={{
                            duration: reduced ? 0 : 0.18,
                            ease: [0.22, 1, 0.36, 1],
                        }}
                        className="relative z-10 w-full max-w-md overflow-hidden rounded-2xl border border-line bg-white shadow-2xl"
                    >
                        <div className={cx('h-1.5 w-full', style.bar)} />

                        <div className="p-6">
                            <div className="flex items-start justify-between gap-3">
                                <div className="flex items-start gap-3.5">
                                    <div
                                        className={cx(
                                            'grid h-11 w-11 shrink-0 place-items-center rounded-xl',
                                            style.badge
                                        )}
                                    >
                                        <IconComp
                                            className="h-5 w-5"
                                            aria-hidden="true"
                                        />
                                    </div>
                                    <div>
                                        <span
                                            className={cx(
                                                'block text-[11px] font-bold uppercase tracking-wider',
                                                style.eyebrow
                                            )}
                                        >
                                            {style.eyebrowText}
                                        </span>
                                        <h3
                                            id="confirm-dialog-title"
                                            className="mt-0.5 font-display text-lg font-bold leading-snug text-navy"
                                        >
                                            {current.title}
                                        </h3>
                                    </div>
                                </div>

                                <button
                                    type="button"
                                    onClick={() => close(false)}
                                    aria-label="Tutup dialog"
                                    className={cx(
                                        'grid h-8 w-8 shrink-0 cursor-pointer place-items-center rounded-control text-slate transition-colors hover:bg-mist hover:text-navy',
                                        focusRing
                                    )}
                                >
                                    <X className="h-4 w-4" aria-hidden="true" />
                                </button>
                            </div>

                            <p className="mt-4 text-sm leading-relaxed text-slate">
                                {current.message}
                            </p>

                            <div className="mt-6 flex flex-col-reverse gap-2.5 border-t border-line pt-4 sm:flex-row sm:justify-end">
                                {current.mode === 'confirm' ? (
                                    <button
                                        type="button"
                                        onClick={() => close(false)}
                                        className={cx(
                                            'inline-flex h-10 cursor-pointer items-center justify-center rounded-control border border-line bg-white px-4 text-sm font-semibold text-navy transition-colors hover:bg-mist',
                                            focusRing
                                        )}
                                    >
                                        {current.cancelLabel}
                                    </button>
                                ) : null}
                                <button
                                    type="button"
                                    onClick={() => close(true)}
                                    className={cx(
                                        'inline-flex h-10 cursor-pointer items-center justify-center rounded-control px-5 text-sm font-semibold transition-colors',
                                        style.confirmBtn,
                                        focusRing
                                    )}
                                >
                                    {current.confirmLabel}
                                </button>
                            </div>
                        </div>
                    </motion.div>
                </div>
            ) : null}
        </AnimatePresence>
    );
}
