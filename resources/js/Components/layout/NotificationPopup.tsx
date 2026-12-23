import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import { cx } from '@/lib/cx';
import { focusRing } from '@/lib/ui';
import type { PageProps, UserNotificationItem } from '@/types';
import { router, usePage } from '@inertiajs/react';
import { AnimatePresence, motion } from 'framer-motion';
import {
    AlertTriangle,
    Bell,
    CheckCircle2,
    ExternalLink,
    Newspaper,
    ShoppingBag,
    X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

function storageKey(userId: number): string {
    return `nsa_seen_popup_notifs_v1_${userId}`;
}

function getSeenIds(userId: number): number[] {
    if (typeof window === 'undefined') return [];
    try {
        const raw = window.localStorage.getItem(storageKey(userId));
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed.filter((n) => typeof n === 'number') : [];
    } catch {
        return [];
    }
}

function markSeenId(userId: number, id: number): void {
    if (typeof window === 'undefined') return;
    try {
        const existing = getSeenIds(userId);
        if (!existing.includes(id)) {
            const next = [...existing.slice(-49), id];
            window.localStorage.setItem(storageKey(userId), JSON.stringify(next));
        }
    } catch {
        // Abaikan bila localStorage tidak tersedia
    }
}

function resolveVisual(type: string) {
    if (
        type === 'verification' ||
        type === 'data_approved' ||
        type === 'report_access'
    ) {
        return {
            wrap: 'bg-emerald-50 text-emerald-700',
            Icon: CheckCircle2,
        };
    }
    if (type === 'data_rejected' || type === 'warning') {
        return {
            wrap: 'bg-amber-50 text-amber-700',
            Icon: AlertTriangle,
        };
    }
    if (type === 'new_post') {
        return {
            wrap: 'bg-ocean/10 text-ocean',
            Icon: Newspaper,
        };
    }
    if (type === 'new_order' || type === 'order_status') {
        return {
            wrap: 'bg-ocean/10 text-ocean',
            Icon: ShoppingBag,
        };
    }

    return {
        wrap: 'bg-ocean/10 text-ocean',
        Icon: Bell,
    };
}

export default function NotificationPopup() {
    const { props } = usePage<PageProps>();
    const userId = props.auth?.user?.id;
    const isEn = props.locale === 'en';
    const reduced = usePrefersReducedMotion();
    const items = props.notifications?.items ?? [];

    const [dismissedIds, setDismissedIds] = useState<number[]>([]);

    const activeItem: UserNotificationItem | null = useMemo(() => {
        if (!userId || items.length === 0) return null;
        const seen = getSeenIds(userId);
        return (
            items.find(
                (item) =>
                    !item.read_at &&
                    !seen.includes(item.id) &&
                    !dismissedIds.includes(item.id)
            ) ?? null
        );
    }, [userId, items, dismissedIds]);

    const dismissCurrent = (navigateUrl?: string | null) => {
        if (!activeItem || !userId) return;
        const id = activeItem.id;
        markSeenId(userId, id);
        setDismissedIds((prev) => [...prev, id]);

        router.post(
            `/akun/notifikasi/${id}/baca`,
            {},
            {
                preserveScroll: true,
                onFinish: () => {
                    if (navigateUrl) {
                        router.visit(navigateUrl);
                    }
                },
            }
        );
    };

    useEffect(() => {
        if (!activeItem) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                dismissCurrent();
            }
        };
        document.addEventListener('keydown', onKeyDown);
        return () => document.removeEventListener('keydown', onKeyDown);
    });

    const formattedTime = useMemo(() => {
        if (!activeItem?.created_at) return '';
        try {
            return new Intl.DateTimeFormat(isEn ? 'en-US' : 'id-ID', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
            }).format(new Date(activeItem.created_at));
        } catch {
            return '';
        }
    }, [activeItem?.created_at, isEn]);

    const visual = resolveVisual(activeItem?.type ?? 'info');
    const IconComp = visual.Icon;

    return (
        <AnimatePresence>
            {activeItem ? (
                <div
                    className="fixed inset-0 z-[75] flex items-center justify-center p-4"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="notif-popup-title"
                >
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: reduced ? 0 : 0.18 }}
                        onClick={() => dismissCurrent()}
                        className="fixed inset-0 bg-ink/45 backdrop-blur-[2px]"
                        aria-hidden="true"
                    />

                    <motion.div
                        initial={reduced ? { opacity: 1 } : { opacity: 0, scale: 0.94, y: 10 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.95, y: 8 }}
                        transition={{ duration: reduced ? 0 : 0.2, ease: [0.22, 1, 0.36, 1] }}
                        className="relative z-10 w-full max-w-md rounded-2xl border border-line bg-white p-6 shadow-2xl"
                    >
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-slate">
                                {isEn ? 'New Notification' : 'Notifikasi Terbaru'}
                            </span>
                            <button
                                type="button"
                                onClick={() => dismissCurrent()}
                                aria-label={isEn ? 'Close notification' : 'Tutup notifikasi'}
                                className={cx(
                                    'grid h-8 w-8 cursor-pointer place-items-center rounded-control text-slate transition-colors hover:bg-mist hover:text-navy',
                                    focusRing
                                )}
                            >
                                <X className="h-4 w-4" aria-hidden="true" />
                            </button>
                        </div>

                        <div className="mt-4 text-center">
                            <div
                                className={cx(
                                    'mx-auto mb-4 grid h-12 w-12 place-items-center rounded-xl',
                                    visual.wrap
                                )}
                            >
                                <IconComp className="h-6 w-6" aria-hidden="true" />
                            </div>

                            <h3
                                id="notif-popup-title"
                                className="font-display text-lg font-bold text-navy"
                            >
                                {activeItem.title}
                            </h3>

                            <p className="mt-2 text-sm leading-relaxed text-slate">
                                {activeItem.message}
                            </p>

                            {formattedTime ? (
                                <p className="mt-2 text-xs text-slate/70">
                                    {formattedTime}
                                </p>
                            ) : null}
                        </div>

                        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
                            {activeItem.action_url ? (
                                <>
                                    <button
                                        type="button"
                                        onClick={() => dismissCurrent()}
                                        className={cx(
                                            'inline-flex h-11 flex-1 cursor-pointer items-center justify-center rounded-control border border-line bg-mist/60 px-4 text-sm font-semibold text-navy transition-colors hover:bg-mist',
                                            focusRing
                                        )}
                                    >
                                        {isEn ? 'Close' : 'Tutup'}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => dismissCurrent(activeItem.action_url)}
                                        className={cx(
                                            'inline-flex h-11 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-control bg-navy px-4 text-sm font-semibold text-white transition-colors hover:bg-ocean',
                                            focusRing
                                        )}
                                    >
                                        <span>{isEn ? 'View Details' : 'Lihat Detail'}</span>
                                        <ExternalLink className="h-4 w-4" aria-hidden="true" />
                                    </button>
                                </>
                            ) : (
                                <button
                                    type="button"
                                    onClick={() => dismissCurrent()}
                                    className={cx(
                                        'inline-flex h-11 w-full cursor-pointer items-center justify-center rounded-control bg-mist px-4 text-sm font-semibold text-navy transition-colors hover:bg-line/70',
                                        focusRing
                                    )}
                                >
                                    {isEn ? 'Close' : 'Tutup'}
                                </button>
                            )}
                        </div>
                    </motion.div>
                </div>
            ) : null}
        </AnimatePresence>
    );
}
