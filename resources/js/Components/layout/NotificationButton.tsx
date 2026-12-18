import { cx } from '@/lib/cx';
import { focusRing } from '@/lib/ui';
import type { PageProps, UserNotificationItem } from '@/types';
import { router, usePage } from '@inertiajs/react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, Bell, CheckCheck, ExternalLink, Megaphone, Newspaper } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

interface NotificationButtonProps {
    unreadCount: number;
    items: UserNotificationItem[];
}

export default function NotificationButton({
    unreadCount,
    items,
}: NotificationButtonProps) {
    const locale = usePage<PageProps>().props.locale;
    const isEn = locale === 'en';
    const [open, setOpen] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!open) return;

        const handleOutside = (e: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
                setOpen(false);
            }
        };
        const handleEsc = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setOpen(false);
        };

        document.addEventListener('mousedown', handleOutside);
        document.addEventListener('keydown', handleEsc);
        return () => {
            document.removeEventListener('mousedown', handleOutside);
            document.removeEventListener('keydown', handleEsc);
        };
    }, [open]);

    const handleMarkAllRead = () => {
        router.post('/akun/notifikasi/baca-semua', {}, { preserveScroll: true });
    };

    const handleClickItem = (item: UserNotificationItem) => {
        if (!item.read_at) {
            router.post(
                `/akun/notifikasi/${item.id}/baca`,
                {},
                {
                    preserveScroll: true,
                    onSuccess: () => {
                        if (item.action_url) {
                            setOpen(false);
                            router.visit(item.action_url);
                        }
                    },
                },
            );
            return;
        }

        if (item.action_url) {
            setOpen(false);
            router.visit(item.action_url);
        }
    };

    const formatTime = (iso?: string | null) => {
        if (!iso) return '';
        try {
            return new Intl.DateTimeFormat(isEn ? 'en-US' : 'id-ID', {
                day: 'numeric',
                month: 'short',
                hour: '2-digit',
                minute: '2-digit',
            }).format(new Date(iso));
        } catch {
            return '';
        }
    };

    return (
        <div ref={containerRef} className="relative">
            <button
                type="button"
                onClick={() => setOpen((prev) => !prev)}
                aria-label={isEn ? 'Notifications' : 'Notifikasi'}
                aria-expanded={open}
                className={cx(
                    'relative inline-flex h-11 w-11 items-center justify-center rounded-control text-navy transition-colors hover:bg-mist',
                    focusRing,
                )}
            >
                <Bell className="h-[19px] w-[19px]" strokeWidth={1.9} />
                {unreadCount > 0 && (
                    <span className="absolute right-1.5 top-1.5 inline-flex min-w-[18px] h-[18px] items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold leading-none text-white ring-2 ring-white tabular-nums">
                        {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                )}
            </button>

            <AnimatePresence>
                {open && (
                    <motion.div
                        initial={{ opacity: 0, y: 8, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 6, scale: 0.98 }}
                        transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                        className="fixed inset-x-4 top-20 z-50 rounded-2xl border border-line bg-white shadow-lift sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-96"
                    >
                        <div className="flex items-center justify-between border-b border-line px-4 py-3">
                            <div className="flex items-center gap-2">
                                <h3 className="text-sm font-bold text-navy">
                                    {isEn ? 'Notifications' : 'Notifikasi'}
                                </h3>
                                {unreadCount > 0 && (
                                    <span className="rounded-full bg-ocean/10 px-2 py-0.5 text-[11px] font-semibold text-ocean tabular-nums">
                                        {unreadCount} {isEn ? 'new' : 'baru'}
                                    </span>
                                )}
                            </div>
                            {unreadCount > 0 && (
                                <button
                                    type="button"
                                    onClick={handleMarkAllRead}
                                    className="inline-flex items-center gap-1 text-xs font-semibold text-ocean hover:text-navy transition-colors"
                                >
                                    <CheckCheck className="h-3.5 w-3.5" />
                                    {isEn ? 'Mark all read' : 'Tandai dibaca'}
                                </button>
                            )}
                        </div>

                        <div className="max-h-[65vh] overflow-y-auto divide-y divide-line/60">
                            {items.length === 0 ? (
                                <div className="px-6 py-10 text-center">
                                    <div className="mx-auto mb-2.5 flex h-10 w-10 items-center justify-center rounded-full bg-mist text-steel">
                                        <Bell className="h-5 w-5" />
                                    </div>
                                    <p className="text-sm font-medium text-navy">
                                        {isEn ? 'No notifications yet' : 'Belum ada notifikasi'}
                                    </p>
                                    <p className="mt-1 text-xs text-steel">
                                        {isEn
                                            ? 'Account expiry reminders and official announcements will appear here.'
                                            : 'Pengingat masa aktif akun dan pengumuman resmi akan tampil di sini.'}
                                    </p>
                                </div>
                            ) : (
                                items.map((item) => {
                                    const isExpiry = item.type === 'expiry_warning';
                                    const isNewPost = item.type === 'new_post';
                                    const isUnread = !item.read_at;

                                    return (
                                        <button
                                            key={item.id}
                                            type="button"
                                            onClick={() => handleClickItem(item)}
                                            className={cx(
                                                'w-full px-4 py-3.5 text-left transition-colors hover:bg-mist/50 flex items-start gap-3',
                                                isUnread ? 'bg-ocean/[0.03]' : 'bg-white',
                                            )}
                                        >
                                            <div
                                                className={cx(
                                                    'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg',
                                                    isExpiry
                                                        ? 'bg-amber-50 text-amber-600'
                                                        : isNewPost
                                                            ? 'bg-emerald-50 text-emerald-600'
                                                            : 'bg-ocean/10 text-ocean',
                                                )}
                                            >
                                                {isExpiry ? (
                                                    <AlertTriangle className="h-4 w-4" />
                                                ) : isNewPost ? (
                                                    <Newspaper className="h-4 w-4" />
                                                ) : (
                                                    <Megaphone className="h-4 w-4" />
                                                )}
                                            </div>

                                            <div className="min-w-0 flex-1">
                                                <div className="flex items-start justify-between gap-2">
                                                    <p
                                                        className={cx(
                                                            'text-xs leading-snug',
                                                            isUnread
                                                                ? 'font-bold text-navy'
                                                                : 'font-semibold text-navy/85',
                                                        )}
                                                    >
                                                        {item.title}
                                                    </p>
                                                    {isUnread && (
                                                        <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-ocean" />
                                                    )}
                                                </div>

                                                <p className="mt-1 text-xs leading-relaxed text-steel whitespace-pre-line">
                                                    {item.message}
                                                </p>

                                                <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-steel/80">
                                                    <span className="truncate">
                                                        {item.sender_name} · {formatTime(item.created_at)}
                                                    </span>
                                                    {item.action_url && (
                                                        <span className="inline-flex items-center gap-0.5 font-semibold text-ocean shrink-0">
                                                            {isEn ? 'Open' : 'Buka'}
                                                            <ExternalLink className="h-3 w-3" />
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        </button>
                                    );
                                })
                            )}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
