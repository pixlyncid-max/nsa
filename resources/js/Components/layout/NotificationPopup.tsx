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
        return Array.isArray(parsed)
            ? parsed.filter((n) => typeof n === 'number')
            : [];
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

function resolveVisual(type: string, isEn: boolean) {
    if (
        type === 'verification' ||
        type === 'data_approved' ||
        type === 'report_access'
    ) {
        return {
            bar: 'bg-emerald-600',
            badge: 'bg-emerald-50 text-emerald-700',
            eyebrow: 'text-emerald-700',
            label: isEn ? 'Approved' : 'Disetujui',
            Icon: CheckCircle2,
        };
    }
    if (type === 'data_rejected' || type === 'warning') {
        return {
            bar: 'bg-warning',
            badge: 'bg-amber-50 text-amber-700',
            eyebrow: 'text-amber-700',
            label: isEn ? 'Attention' : 'Perhatian',
            Icon: AlertTriangle,
        };
    }
    if (type === 'new_post') {
        return {
            bar: 'bg-ocean',
            badge: 'bg-ocean/10 text-ocean',
            eyebrow: 'text-ocean',
            label: isEn ? 'Latest Article' : 'Berita & Artikel',
            Icon: Newspaper,
        };
    }
    if (type === 'new_order' || type === 'order_status') {
        return {
            bar: 'bg-navy',
            badge: 'bg-ocean/10 text-ocean',
            eyebrow: 'text-ocean',
            label: isEn ? 'Order Update' : 'Pembaruan Pesanan',
            Icon: ShoppingBag,
        };
    }

    return {
        bar: 'bg-navy',
        badge: 'bg-ocean/10 text-ocean',
        eyebrow: 'text-ocean',
        label: isEn ? 'New Notification' : 'Notifikasi Terbaru',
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

    const visual = resolveVisual(activeItem?.type ?? 'info', isEn);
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
                        transition={{ duration: reduced ? 0 : 0.16 }}
                        onClick={() => dismissCurrent()}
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
                        <div className={cx('h-1.5 w-full', visual.bar)} />

                        <div className="p-6">
                            <div className="flex items-start justify-between gap-3">
                                <div className="flex items-start gap-3.5">
                                    <div
                                        className={cx(
                                            'grid h-11 w-11 shrink-0 place-items-center rounded-xl',
                                            visual.badge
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
                                                visual.eyebrow
                                            )}
                                        >
                                            {visual.label}
                                        </span>
                                        <h3
                                            id="notif-popup-title"
                                            className="mt-0.5 font-display text-lg font-bold leading-snug text-navy"
                                        >
                                            {activeItem.title}
                                        </h3>
                                    </div>
                                </div>

                                <button
                                    type="button"
                                    onClick={() => dismissCurrent()}
                                    aria-label={
                                        isEn
                                            ? 'Close notification'
                                            : 'Tutup notifikasi'
                                    }
                                    className={cx(
                                        'grid h-8 w-8 shrink-0 cursor-pointer place-items-center rounded-control text-slate transition-colors hover:bg-mist hover:text-navy',
                                        focusRing
                                    )}
                                >
                                    <X className="h-4 w-4" aria-hidden="true" />
                                </button>
                            </div>

                            <p className="mt-4 text-sm leading-relaxed text-slate">
                                {activeItem.message}
                            </p>

                            {formattedTime ? (
                                <p className="mt-2 text-xs text-slate/70">
                                    {formattedTime}
                                </p>
                            ) : null}

                            <div className="mt-6 flex flex-col-reverse gap-2.5 border-t border-line pt-4 sm:flex-row sm:justify-end">
                                <button
                                    type="button"
                                    onClick={() => dismissCurrent()}
                                    className={cx(
                                        'inline-flex h-10 cursor-pointer items-center justify-center rounded-control border border-line bg-white px-4 text-sm font-semibold text-navy transition-colors hover:bg-mist',
                                        focusRing
                                    )}
                                >
                                    {isEn ? 'Close' : 'Tutup'}
                                </button>
                                {activeItem.action_url ? (
                                    <button
                                        type="button"
                                        onClick={() =>
                                            dismissCurrent(activeItem.action_url)
                                        }
                                        className={cx(
                                            'inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-control bg-navy px-5 text-sm font-semibold text-white transition-colors hover:bg-ocean',
                                            focusRing
                                        )}
                                    >
                                        <span>
                                            {isEn
                                                ? 'View Details'
                                                : 'Lihat Detail'}
                                        </span>
                                        <ExternalLink
                                            className="h-4 w-4"
                                            aria-hidden="true"
                                        />
                                    </button>
                                ) : null}
                            </div>
                        </div>
                    </motion.div>
                </div>
            ) : null}
        </AnimatePresence>
    );
}
