import LanguageSwitcher from '@/Components/layout/LanguageSwitcher';
import Logo from '@/Components/layout/Logo';
import ContourPattern from '@/Components/motion/ContourPattern';
import { ContentTransition } from '@/Components/motion/PageTransition';
import AppToaster from '@/Components/ui/AppToaster';
import { useFlashToast } from '@/hooks/useFlashToast';
import { useLockBodyScroll } from '@/hooks/useLockBodyScroll';
import { cx } from '@/lib/cx';
import { isActivePath } from '@/lib/navigation';
import { focusRing } from '@/lib/ui';
import type { PageProps } from '@/types';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { AnimatePresence, motion } from 'framer-motion';
import {
    Building2,
    Compass,
    CreditCard,
    Home,
    LayoutDashboard,
    LogOut,
    Menu,
    Package,
    Receipt,
    Settings,
    ShoppingBag,
    UserRound,
    X,
    type LucideIcon,
} from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';

export interface PortalMenuItem {
    label: string;
    href: string;
    icon: LucideIcon;
    exact?: boolean;
    badge?: number | string;
}

export interface PortalLayoutProps {
    title: string;
    areaLabel?: string;
    menuItems?: PortalMenuItem[];
    children: ReactNode;
}

/** 4 Menu default untuk pengguna biasa non-membership */
export const defaultAccountMenuItems: PortalMenuItem[] = [
    {
        label: 'Dashboard',
        href: '/akun',
        icon: LayoutDashboard,
        exact: true,
    },
    {
        label: 'Pesanan Saya',
        href: '/akun/pesanan',
        icon: ShoppingBag,
    },
    {
        label: 'Profil',
        href: '/akun/profil',
        icon: UserRound,
    },
    {
        label: 'Pengaturan',
        href: '/akun/pengaturan',
        icon: Settings,
    },
];

/** Menu lengkap untuk Anggota Resmi NSA (/anggota) */
export const defaultMemberMenuItems: PortalMenuItem[] = [
    {
        label: 'Dashboard',
        href: '/anggota',
        icon: LayoutDashboard,
        exact: true,
    },
    {
        label: 'Profil & Verifikasi',
        href: '/anggota/profil',
        icon: UserRound,
    },
    {
        label: 'Kartu Anggota',
        href: '/anggota/kartu',
        icon: CreditCard,
    },
    {
        label: 'Usaha & Legalitas',
        href: '/anggota/usaha',
        icon: Building2,
    },
    {
        label: 'Program NSA',
        href: '/anggota/program',
        icon: Compass,
    },
    {
        label: 'Iuran & Administrasi',
        href: '/anggota/iuran',
        icon: Receipt,
    },
    {
        label: 'Pesanan Saya',
        href: '/akun/pesanan',
        icon: ShoppingBag,
    },
    {
        label: 'Pengaturan',
        href: '/anggota/pengaturan',
        icon: Settings,
    },
];

/**
 * Tentukan label dan badge status profil di sidebar:
 * Status dalam proses (pending_review, awaiting_payment, pending_approval, revision)
 * berlabel "Calon Anggota".
 */
function getProfileStatusBadge(status?: string): {
    label: string;
    badgeClass: string;
} {
    switch (status) {
        case 'pending_review':
        case 'awaiting_payment':
        case 'pending_approval':
        case 'revision':
        case 'pending':
            return {
                label: 'Calon Anggota',
                badgeClass:
                    'bg-amber-400/20 text-amber-200 border border-amber-300/30',
            };
        case 'approved':
            return {
                label: 'Anggota',
                badgeClass:
                    'bg-emerald-400/20 text-emerald-200 border border-emerald-300/30',
            };
        case 'draft':
            return {
                label: 'Draf Pendaftaran',
                badgeClass: 'bg-sky/20 text-sky border border-sky/30',
            };
        case 'rejected':
            return {
                label: 'Ditolak',
                badgeClass:
                    'bg-rose-400/20 text-rose-200 border border-rose-300/30',
            };
        case 'non_member':
        default:
            return {
                label: 'Bukan Anggota',
                badgeClass: 'bg-white/10 text-white/75 border border-white/20',
            };
    }
}

/**
 * Layout terpadu Portal Anggota & Dasbor Akun NSA.
 * Menghadirkan White Header terpadu, sidebar profil navy pekat,
 * dan area konten kanan yang menampung PageBanner dan Content Cards.
 */
export default function PortalLayout({
    title,
    areaLabel = 'AREA AKUN',
    menuItems = defaultAccountMenuItems,
    children,
}: PortalLayoutProps) {
    const { url, props } = usePage<PageProps>();
    const user = props.auth.user;
    const [drawerOpen, setDrawerOpen] = useState(false);
    const closeRef = useRef(() => setDrawerOpen(false));

    useFlashToast();
    useLockBodyScroll(drawerOpen);
    useEffect(() => router.on('navigate', () => closeRef.current()), []);

    const statusBadge = getProfileStatusBadge(user?.membership_status);

    const sidebarContent = (
        <div className="sidebar-scroll relative flex h-full flex-col justify-between overflow-y-auto bg-navy p-4 text-white">
            <ContourPattern
                tone="white"
                opacity={0.06}
                seed={5}
                rings={11}
                animate={false}
                className="pointer-events-none fixed inset-0 lg:absolute"
            />

            <div className="relative space-y-5">
                <div className="px-2 pt-3">
                    <Logo tone="light" />
                </div>

                {/* Kartu Profil Pengguna */}
                <div className="rounded-card border border-white/10 bg-navy-900/70 p-4 shadow-soft backdrop-blur-sm">
                    <div className="flex items-center gap-3">
                        {user?.avatar ? (
                            <img
                                src={user.avatar}
                                alt={user.name}
                                className="h-12 w-12 shrink-0 rounded-full object-cover ring-2 ring-white/20"
                            />
                        ) : (
                            <span
                                aria-hidden="true"
                                className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-white font-display text-base font-bold text-navy shadow-xs"
                            >
                                {user?.name?.slice(0, 1).toUpperCase() || 'U'}
                            </span>
                        )}

                        <div className="min-w-0 flex-1">
                            <p
                                className="truncate font-display text-sm font-bold text-white"
                                title={user?.name}
                            >
                                {user?.name || 'Pengguna'}
                            </p>
                            <p className="truncate text-xs text-white/60">
                                {user?.email}
                            </p>
                            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                                <span
                                    className={cx(
                                        'inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold leading-tight',
                                        statusBadge.badgeClass
                                    )}
                                >
                                    {statusBadge.label}
                                </span>
                                {user?.member_number && (
                                    <span className="font-mono text-[10px] text-aqua/90 font-medium tracking-tight">
                                        {user.member_number}
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Navigasi Menu */}
                <nav aria-label={areaLabel}>
                    <p className="t-eyebrow mb-2.5 px-3 text-xs font-bold uppercase tracking-wider text-aqua">
                        {areaLabel}
                    </p>
                    <ul className="space-y-1">
                        {menuItems.map((item) => {
                            const active = isActivePath(
                                url,
                                item.href,
                                item.exact
                            );
                            return (
                                <li key={item.href}>
                                    <Link
                                        href={item.href}
                                        aria-current={
                                            active ? 'page' : undefined
                                        }
                                        className={cx(
                                            'relative flex h-11 items-center gap-3 rounded-xl px-3.5 text-sm font-semibold transition-colors duration-200',
                                            focusRing,
                                            active
                                                ? 'text-white'
                                                : 'text-white/80 hover:bg-white/10 hover:text-white'
                                        )}
                                    >
                                        {active ? (
                                            <motion.span
                                                layoutId="portal-sidebar-active"
                                                aria-hidden="true"
                                                transition={{
                                                    type: 'spring',
                                                    stiffness: 380,
                                                    damping: 32,
                                                }}
                                                className="absolute inset-0 rounded-xl border-l-4 border-aqua bg-white/15 shadow-soft"
                                            />
                                        ) : null}
                                        <item.icon
                                            className={cx(
                                                'h-5 w-5 shrink-0 transition-colors',
                                                active
                                                    ? 'text-aqua'
                                                    : 'text-white/70'
                                            )}
                                            strokeWidth={1.75}
                                        />
                                        <span className="flex-1 truncate">
                                            {item.label}
                                        </span>
                                        {item.badge ? (
                                            <span className="rounded-full bg-aqua px-2 py-0.5 text-xs font-bold text-navy">
                                                {item.badge}
                                            </span>
                                        ) : null}
                                    </Link>
                                </li>
                            );
                        })}
                    </ul>
                </nav>
            </div>

            {/* Bawah Sidebar: Kembali ke Website & Keluar dari Akun */}
            <div className="relative mt-6 space-y-2 border-t border-white/10 pt-4">
                <Link
                    href="/"
                    className={cx(
                        'flex h-11 w-full items-center justify-center gap-2.5 rounded-control border border-white/20 bg-white/10 px-4 text-sm font-semibold text-white transition-colors hover:border-aqua hover:bg-white/15',
                        focusRing
                    )}
                >
                    <Home className="h-4 w-4 text-aqua" strokeWidth={1.75} />
                    <span>Kembali ke Website</span>
                </Link>

                <Link
                    href={route('logout')}
                    method="post"
                    as="button"
                    className={cx(
                        'flex h-10 w-full items-center justify-center gap-2 rounded-control text-xs font-semibold text-white/75 transition-colors hover:bg-white/10 hover:text-white',
                        focusRing
                    )}
                >
                    <LogOut className="h-4 w-4" strokeWidth={1.75} />
                    <span>Keluar dari Akun</span>
                </Link>
            </div>
        </div>
    );

    return (
        <div className="min-h-screen bg-white text-ink lg:flex">
            <Head title={title} />
            <AppToaster />

            {/* Sidebar Desktop Penuh dari Atas ke Bawah (Sama seperti Admin/Superadmin) */}
            <aside className="sticky top-0 hidden h-screen w-72 shrink-0 bg-navy lg:block">
                {sidebarContent}
            </aside>

            {/* Kolom Kanan: Header Putih + Konten */}
            <div className="flex min-w-0 flex-1 flex-col bg-slate-50/50">
                {/* Header Mobile */}
                <div className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-line bg-white px-4 lg:hidden">
                    <Logo tone="dark" />
                    <div className="flex items-center gap-2">
                        <LanguageSwitcher />
                        <button
                            type="button"
                            onClick={() => setDrawerOpen(true)}
                            aria-label="Buka menu navigasi"
                            className={cx(
                                'inline-flex h-11 w-11 items-center justify-center rounded-control text-navy hover:bg-mist',
                                focusRing
                            )}
                        >
                            <Menu className="h-6 w-6" strokeWidth={1.75} />
                        </button>
                    </div>
                </div>

                {/* Header Desktop (Hanya di Area Kanan, Tidak Menutupi Sidebar) */}
                <header className="hidden items-center justify-between gap-4 border-b border-line bg-white px-6 py-5 md:px-10 lg:flex">
                    <h1 className="t-h3 md:text-[28px]">{title}</h1>
                    <div className="flex items-center gap-3">
                        <LanguageSwitcher />
                        {user ? (
                            <span className="flex items-center gap-3 border-l border-line pl-3 text-sm">
                                <span className="text-right">
                                    <span className="block font-semibold text-ink">
                                        {user.name}
                                    </span>
                                    <span className="block text-xs text-slate">
                                        {areaLabel}
                                    </span>
                                </span>
                                {user.avatar ? (
                                    <img
                                        src={user.avatar}
                                        alt={user.name}
                                        className="h-10 w-10 rounded-full object-cover ring-1 ring-line"
                                    />
                                ) : (
                                    <span
                                        aria-hidden="true"
                                        className="grid h-10 w-10 place-items-center rounded-full bg-navy font-display text-sm font-bold text-white"
                                    >
                                        {user.name.slice(0, 1).toUpperCase()}
                                    </span>
                                )}
                            </span>
                        ) : null}
                    </div>
                </header>

                {/* Konten Kanan */}
                <main className="flex-1 p-4 sm:p-6 lg:p-8">
                    <div className="mx-auto max-w-7xl space-y-6">
                        <ContentTransition>{children}</ContentTransition>
                    </div>
                </main>
            </div>

            {/* Drawer Mobile */}
            <AnimatePresence>
                {drawerOpen ? (
                    <>
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.2 }}
                            onClick={() => setDrawerOpen(false)}
                            className="fixed inset-0 z-40 bg-navy/60 lg:hidden"
                            aria-hidden="true"
                        />
                        <motion.div
                            initial={{ x: '-100%' }}
                            animate={{ x: 0 }}
                            exit={{ x: '-100%' }}
                            transition={{
                                type: 'spring',
                                damping: 25,
                                stiffness: 250,
                            }}
                            className="fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85vw] flex-col bg-navy shadow-xl lg:hidden"
                        >
                            <div className="flex items-center justify-between border-b border-white/10 px-4 py-3.5 text-white">
                                <span className="font-display text-sm font-bold text-aqua">
                                    Menu Navigasi
                                </span>
                                <button
                                    type="button"
                                    onClick={() => setDrawerOpen(false)}
                                    aria-label="Tutup menu"
                                    className={cx(
                                        'grid h-9 w-9 place-items-center rounded-control text-white/80 hover:bg-white/10 hover:text-white',
                                        focusRing
                                    )}
                                >
                                    <X className="h-5 w-5" />
                                </button>
                            </div>
                            <div className="flex-1 overflow-y-auto">
                                {sidebarContent}
                            </div>
                        </motion.div>
                    </>
                ) : null}
            </AnimatePresence>
        </div>
    );
}
