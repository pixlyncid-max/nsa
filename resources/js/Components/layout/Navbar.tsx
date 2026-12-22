import BrandLogo from '@/Components/layout/BrandLogo';
import CartButton from '@/Components/layout/CartButton';
import CartDrawer from '@/Components/layout/CartDrawer';
import LanguageSwitcher from '@/Components/layout/LanguageSwitcher';
import NavDropdown from '@/Components/layout/NavDropdown';
import NotificationButton from '@/Components/layout/NotificationButton';
import ProductMegaMenu from '@/Components/layout/ProductMegaMenu';
import UserDropdown from '@/Components/layout/UserDropdown';
import Button from '@/Components/ui/Button';
import { useCopy } from '@/hooks/useCopy';
import { useLockBodyScroll } from '@/hooks/useLockBodyScroll';
import { useScrolled } from '@/hooks/useScrolled';
import { cx } from '@/lib/cx';
import { useLocale, useLocalizedRoute } from '@/lib/lroute';
import { resolveMembershipCta } from '@/lib/membershipCta';
import { isActivePath } from '@/lib/navigation';
import { focusRing } from '@/lib/ui';
import type { PageProps } from '@/types';
import { spring } from '@/animations/variants';
import { Link, router, usePage } from '@inertiajs/react';
import { AnimatePresence, motion } from 'framer-motion';
import {
    Building2,
    ChevronRight,
    ClipboardCheck,
    Handshake,
    Home,
    Info,
    LayoutGrid,
    Newspaper,
    Package,
    Phone,
    UserPlus,
    X,
} from 'lucide-react';
import { useEffect, useState } from 'react';

function navLink(active: boolean) {
    return cx(
        'relative inline-flex h-full items-center whitespace-nowrap px-2 xl:px-3 text-xs xl:text-sm font-semibold transition-colors rounded-control',
        focusRing,
        active ? 'text-navy' : 'text-ink/85 hover:text-navy'
    );
}

function ActiveBar() {
    return (
        <motion.span
            layoutId="navbar-active-bar"
            transition={spring}
            className="absolute inset-x-2.5 xl:inset-x-3 bottom-2 h-0.5 rounded-full bg-ocean"
        />
    );
}

interface NavbarProps {
    scrolled?: boolean;
}

export default function Navbar({ scrolled: parentScrolled }: NavbarProps = {}) {
    const { url, props } = usePage<PageProps>();
    const { t } = useCopy();
    const { isEn, lp } = useLocale();
    const lr = useLocalizedRoute();
    const internalScrolled = useScrolled(20);
    const scrolled = parentScrolled !== undefined ? parentScrolled : internalScrolled;
    const [moreOpen, setMoreOpen] = useState(false);
    const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
    const user = props.auth.user;
    const isApproved = user?.membership_status === 'approved';
    const isStaff = user?.role === 'admin' || user?.role === 'superadmin';
    const brandShort = props.brand?.short_name || 'NSA';
    const cta = resolveMembershipCta(user, props.membershipPromo, brandShort, t);

    useLockBodyScroll(moreOpen);

    useEffect(() => {
        return router.on('navigate', () => setMoreOpen(false));
    }, []);

    const orgMenuItems = [
        {
            href: lp('/organisasi/dpp'),
            label: t('global.nav.org_dpp_label'),
            description: t('global.nav.org_dpp_desc'),
        },
        {
            href: lp('/organisasi/dpw'),
            label: t('global.nav.org_dpw_label'),
            description: t('global.nav.org_dpw_desc'),
        },
        {
            href: lp('/organisasi/dpc'),
            label: t('global.nav.org_dpc_label'),
            description: t('global.nav.org_dpc_desc'),
        },
    ];

    const reviewMenuItems = [
        {
            href: lr('review.programs'),
            matchPath: '/tinjau-kami/program-kerja',
            label: t('global.nav.review_programs_label'),
            description: t('global.nav.review_programs_desc'),
        },
        {
            href: lr('review.coached_areas'),
            matchPath: '/tinjau-kami/wilayah-binaan',
            label: t('global.nav.review_coached_areas_label'),
            description: t('global.nav.review_coached_areas_desc'),
        },
        {
            href: lr('review.financial_reports'),
            matchPath: '/tinjau-kami/laporan-keuangan',
            label: t('global.nav.review_financial_reports_label'),
            description: t('global.nav.review_financial_reports_desc'),
        },
    ];

    useEffect(() => {
        const handleOpenCart = () => setCartDrawerOpen(true);
        window.addEventListener('nsa:open-cart-drawer', handleOpenCart);
        return () => window.removeEventListener('nsa:open-cart-drawer', handleOpenCart);
    }, []);

    const productMenuItems = [
        {
            href: lp('/produk'),
            label: isEn ? 'All Products' : 'Semua Produk',
        },
        {
            href: lp('/produk?group=freshwater'),
            label: isEn ? 'Freshwater' : 'Air Tawar',
        },
        {
            href: lp('/produk?group=saltwater'),
            label: isEn ? 'Brackish & Marine' : 'Air Payau & Laut',
        },
        {
            href: lp('/produk?group=processed'),
            label: isEn ? 'Processed & Equipment' : 'Olahan & Peralatan',
        },
    ];

    const isArticleActive =
        isActivePath(url, '/berita') || isActivePath(url, '/artikel');
    const isReviewActive = isActivePath(url, '/tinjau-kami');
    const isMoreActive =
        moreOpen ||
        isReviewActive ||
        isActivePath(url, '/organisasi') ||
        isActivePath(url, '/produk') ||
        isActivePath(url, '/kemitraan');

    return (
        <>
            {/* Top Bar: Penuh di Mobile, Floating Pill di Desktop */}
            <div className="w-full lg:pointer-events-none lg:px-4 lg:pt-3">
                <div
                    className={cx(
                        'relative w-full border-b border-line bg-white transition-[height,box-shadow] duration-200 lg:pointer-events-auto lg:mx-auto lg:max-w-[1280px] lg:rounded-full lg:border lg:border-line/90 lg:px-6 lg:shadow-lift',
                        scrolled
                            ? 'h-[60px] shadow-soft lg:h-[60px]'
                            : 'h-[64px] lg:h-[68px]'
                    )}
                >
                    <div className="mx-auto flex h-full max-w-[1280px] items-center justify-between gap-2 px-4 sm:px-6 lg:max-w-none lg:gap-3 lg:px-0 xl:gap-5">
                        {/* Kiri: Logo NSA */}
                        <BrandLogo variant="navbar" scrolled={scrolled} />

                        {/* Tengah: Menu Utama Desktop */}
                        <nav
                            className="hidden h-full items-center lg:flex"
                            aria-label={t('global.nav.aria_main')}
                        >
                            <Link
                                href={lp('/')}
                                className={navLink(isActivePath(url, '/'))}
                            >
                                {t('global.nav.home')}
                                {isActivePath(url, '/') ? <ActiveBar /> : null}
                            </Link>

                            <Link
                                href={lp('/tentang-kami')}
                                className={navLink(
                                    isActivePath(url, '/tentang-kami')
                                )}
                            >
                                {t('global.nav.about')}
                                {isActivePath(url, '/tentang-kami') ? (
                                    <ActiveBar />
                                ) : null}
                            </Link>

                            {/* Dropdown Organisasi: DPP, DPW, DPC */}
                            <NavDropdown
                                label={t('global.nav.organization')}
                                active={isActivePath(url, '/organisasi')}
                            >
                                <ul className="w-72 p-1.5">
                                    {orgMenuItems.map((item) => (
                                        <li key={item.href}>
                                            <Link
                                                href={item.href}
                                                className={cx(
                                                    'block rounded-control px-3 py-2.5 transition-colors hover:bg-mist',
                                                    focusRing
                                                )}
                                            >
                                                <span className="block text-sm font-bold text-navy">
                                                    {item.label}
                                                </span>
                                                <span className="mt-0.5 block text-xs leading-snug text-slate">
                                                    {item.description}
                                                </span>
                                            </Link>
                                        </li>
                                    ))}
                                </ul>
                            </NavDropdown>

                            {/* Dropdown Tinjau Kami: Program Kerja, Wilayah Binaan, Laporan Keuangan */}
                            <NavDropdown
                                label={t('global.nav.review')}
                                active={isReviewActive}
                            >
                                <ul className="w-76 p-1.5">
                                    {reviewMenuItems.map((item) => {
                                        const itemActive = isActivePath(url, item.matchPath);
                                        return (
                                            <li key={item.href}>
                                                <Link
                                                    href={item.href}
                                                    aria-current={itemActive ? 'page' : undefined}
                                                    className={cx(
                                                        'block rounded-control px-3 py-2.5 transition-colors hover:bg-mist',
                                                        itemActive && 'bg-mist',
                                                        focusRing
                                                    )}
                                                >
                                                    <span
                                                        className={cx(
                                                            'block text-sm font-bold',
                                                            itemActive ? 'text-ocean' : 'text-navy'
                                                        )}
                                                    >
                                                        {item.label}
                                                    </span>
                                                    <span className="mt-0.5 block text-xs leading-snug text-slate">
                                                        {item.description}
                                                    </span>
                                                </Link>
                                            </li>
                                        );
                                    })}
                                </ul>
                            </NavDropdown>

                            {/* Mega-menu Produk */}
                            <NavDropdown
                                label={t('global.nav.products')}
                                mega
                                active={isActivePath(url, '/produk')}
                            >
                                <ProductMegaMenu />
                            </NavDropdown>

                            {props.features?.partnership_enabled ? (
                                <Link
                                    href={lp('/kemitraan')}
                                    className={navLink(
                                        isActivePath(url, '/kemitraan')
                                    )}
                                >
                                    {t('global.nav.partnership')}
                                    {isActivePath(url, '/kemitraan') ? (
                                        <ActiveBar />
                                    ) : null}
                                </Link>
                            ) : null}

                            <Link
                                href={lp('/berita')}
                                className={navLink(isArticleActive)}
                            >
                                {t('global.nav.articles')}
                                {isArticleActive ? <ActiveBar /> : null}
                            </Link>

                            <Link
                                href={lp('/kontak')}
                                className={navLink(isActivePath(url, '/kontak'))}
                            >
                                {t('global.nav.contact')}
                                {isActivePath(url, '/kontak') ? (
                                    <ActiveBar />
                                ) : null}
                            </Link>
                        </nav>

                        {/* Kanan (Selalu Tampil di Pojok Kanan Atas Mobile & Desktop): Bahasa + Notifikasi + Keranjang + Profile/Masuk */}
                        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                            <LanguageSwitcher />
                            {user && props.notifications && (
                                <NotificationButton
                                    unreadCount={props.notifications.unread_count}
                                    items={props.notifications.items}
                                />
                            )}
                            <CartButton
                                count={props.cart?.count ?? 0}
                                onOpenDrawer={() => setCartDrawerOpen(true)}
                            />

                            {user ? (
                                <div className="flex shrink-0 items-center gap-2">
                                    <UserDropdown user={user} />
                                    {!isApproved && !isStaff && (
                                        <div className="hidden lg:block">
                                            <Button
                                                href={cta.primaryHref}
                                                size="sm"
                                                variant="secondary"
                                                className="px-3 text-xs font-bold"
                                                iconLeft={
                                                    <UserPlus className="hidden xl:block" />
                                                }
                                            >
                                                {cta.primaryLabel}
                                            </Button>
                                        </div>
                                    )}
                                </div>
                            ) : (
                                <div className="flex shrink-0 items-center gap-1.5 lg:gap-2">
                                    <Link
                                        href="/login"
                                        className={cx(
                                            'inline-flex h-10 shrink-0 items-center justify-center whitespace-nowrap rounded-control px-2.5 text-xs font-semibold text-navy transition-colors hover:bg-mist hover:text-ocean lg:px-3',
                                            focusRing
                                        )}
                                    >
                                        {t('global.button.login')}
                                    </Link>
                                    <div className="hidden lg:block">
                                        <Button
                                            href={cta.primaryHref}
                                            size="sm"
                                            variant="primary"
                                            className="px-3.5 text-xs font-bold shadow-xs"
                                            iconLeft={
                                                <UserPlus className="hidden xl:block" />
                                            }
                                        >
                                            {cta.primaryLabel}
                                        </Button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Sheet "Lainnya" untuk Mobile (Organisasi & Produk) */}
            <AnimatePresence>
                {moreOpen ? (
                    <div className="fixed inset-0 z-40 lg:hidden">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setMoreOpen(false)}
                            className="fixed inset-0 bg-ink/40"
                            aria-hidden="true"
                        />

                        <motion.div
                            role="dialog"
                            aria-modal="true"
                            aria-label={isEn ? 'Other navigation' : 'Menu lainnya'}
                            initial={{ y: '100%' }}
                            animate={{ y: 0 }}
                            exit={{ y: '100%' }}
                            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                            className="fixed inset-x-0 bottom-16 z-50 max-h-[75vh] overflow-y-auto rounded-t-2xl border-t border-line bg-white px-5 pb-6 pt-4 shadow-lift"
                        >
                            <div className="mb-4 flex items-center justify-between border-b border-line pb-3">
                                <span className="font-display text-base font-bold text-navy">
                                    {isEn ? 'Explore More' : 'Jelajahi Lainnya'}
                                </span>
                                <button
                                    type="button"
                                    onClick={() => setMoreOpen(false)}
                                    aria-label={isEn ? 'Close menu' : 'Tutup menu'}
                                    className={cx(
                                        'flex h-8 w-8 items-center justify-center rounded-full bg-mist text-navy',
                                        focusRing
                                    )}
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </div>

                            <div className="space-y-5">
                                {/* Tinjau Kami */}
                                <div>
                                    <div className="mb-2 flex items-center gap-2 text-xs font-bold text-ocean">
                                        <ClipboardCheck className="h-4 w-4" />
                                        <span>{t('global.nav.review')}</span>
                                    </div>
                                    <div className="grid grid-cols-1 gap-2">
                                        {reviewMenuItems.map((item) => {
                                            const itemActive = isActivePath(url, item.matchPath);
                                            return (
                                                <Link
                                                    key={item.href}
                                                    href={item.href}
                                                    aria-current={itemActive ? 'page' : undefined}
                                                    className={cx(
                                                        'flex items-center justify-between rounded-card border px-3.5 py-2.5 text-sm font-semibold transition-colors',
                                                        itemActive
                                                            ? 'border-ocean bg-mist text-ocean'
                                                            : 'border-line bg-mist/35 text-navy hover:border-ocean/40 hover:bg-mist'
                                                    )}
                                                >
                                                    <span>{item.label}</span>
                                                    <ChevronRight className="h-4 w-4 text-slate" />
                                                </Link>
                                            );
                                        })}
                                    </div>
                                </div>

                                {/* Organisasi */}
                                <div>
                                    <div className="mb-2 flex items-center gap-2 text-xs font-bold text-ocean">
                                        <Building2 className="h-4 w-4" />
                                        <span>{t('global.nav.organization')}</span>
                                    </div>
                                    <div className="grid grid-cols-1 gap-2">
                                        {orgMenuItems.map((item) => (
                                            <Link
                                                key={item.href}
                                                href={item.href}
                                                className="flex items-center justify-between rounded-card border border-line bg-mist/35 px-3.5 py-2.5 text-sm font-semibold text-navy transition-colors hover:border-ocean/40 hover:bg-mist"
                                            >
                                                <span>{item.label}</span>
                                                <ChevronRight className="h-4 w-4 text-slate" />
                                            </Link>
                                        ))}
                                    </div>
                                </div>

                                {/* Produk */}
                                <div>
                                    <div className="mb-2 flex items-center gap-2 text-xs font-bold text-ocean">
                                        <Package className="h-4 w-4" />
                                        <span>{t('global.nav.products')}</span>
                                    </div>
                                    <div className="grid grid-cols-2 gap-2">
                                        {productMenuItems.map((item) => (
                                            <Link
                                                key={item.href}
                                                href={item.href}
                                                className="flex items-center justify-between rounded-card border border-line bg-mist/35 px-3 py-2.5 text-xs font-semibold text-navy transition-colors hover:border-ocean/40 hover:bg-mist"
                                            >
                                                <span className="truncate">
                                                    {item.label}
                                                </span>
                                                <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate" />
                                            </Link>
                                        ))}
                                    </div>
                                </div>

                                {/* Kemitraan (jika aktif) */}
                                {props.features?.partnership_enabled ? (
                                    <Link
                                        href={lp('/kemitraan')}
                                        className="flex items-center justify-between rounded-card border border-line bg-white px-3.5 py-3 text-sm font-semibold text-navy hover:border-ocean/40"
                                    >
                                        <span className="flex items-center gap-2">
                                            <Handshake className="h-4 w-4 text-ocean" />
                                            {t('global.nav.partnership')}
                                        </span>
                                        <ChevronRight className="h-4 w-4 text-slate" />
                                    </Link>
                                ) : null}

                                {!isApproved && !isStaff ? (
                                    <Button
                                        href={cta.primaryHref}
                                        size="md"
                                        className="w-full justify-center font-bold"
                                        iconLeft={<UserPlus className="h-4 w-4" />}
                                    >
                                        {cta.primaryLabel}
                                    </Button>
                                ) : null}
                            </div>
                        </motion.div>
                    </div>
                ) : null}
            </AnimatePresence>

            {/* Bottom Tab Navbar Khusus Mobile */}
            <nav
                aria-label={t('global.nav.aria_main')}
                className="fixed inset-x-0 bottom-0 z-50 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_rgba(1,41,84,0.08)] lg:hidden"
            >
                <div className="grid h-16 grid-cols-5 items-center">
                    <Link
                        href={lp('/')}
                        className={cx(
                            'flex h-full flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors',
                            focusRing,
                            isActivePath(url, '/')
                                ? 'text-ocean'
                                : 'text-slate hover:text-navy'
                        )}
                    >
                        <Home className="h-5 w-5" strokeWidth={2} />
                        <span>{t('global.nav.home')}</span>
                    </Link>

                    <Link
                        href={lp('/tentang-kami')}
                        className={cx(
                            'flex h-full flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors',
                            focusRing,
                            isActivePath(url, '/tentang-kami')
                                ? 'text-ocean'
                                : 'text-slate hover:text-navy'
                        )}
                    >
                        <Info className="h-5 w-5" strokeWidth={2} />
                        <span className="truncate px-1">
                            {isEn ? 'About' : 'Tentang'}
                        </span>
                    </Link>

                    <Link
                        href={lp('/berita')}
                        className={cx(
                            'flex h-full flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors',
                            focusRing,
                            isArticleActive
                                ? 'text-ocean'
                                : 'text-slate hover:text-navy'
                        )}
                    >
                        <Newspaper className="h-5 w-5" strokeWidth={2} />
                        <span>{t('global.nav.articles')}</span>
                    </Link>

                    <Link
                        href={lp('/kontak')}
                        className={cx(
                            'flex h-full flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors',
                            focusRing,
                            isActivePath(url, '/kontak')
                                ? 'text-ocean'
                                : 'text-slate hover:text-navy'
                        )}
                    >
                        <Phone className="h-5 w-5" strokeWidth={2} />
                        <span>{t('global.nav.contact')}</span>
                    </Link>

                    <button
                        type="button"
                        onClick={() => setMoreOpen((prev) => !prev)}
                        aria-expanded={moreOpen}
                        className={cx(
                            'flex h-full flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors',
                            focusRing,
                            isMoreActive
                                ? 'text-ocean'
                                : 'text-slate hover:text-navy'
                        )}
                    >
                        <LayoutGrid className="h-5 w-5" strokeWidth={2} />
                        <span>{isEn ? 'More' : 'Lainnya'}</span>
                    </button>
                </div>
            </nav>

            <CartDrawer
                open={cartDrawerOpen}
                onClose={() => setCartDrawerOpen(false)}
            />
        </>
    );
}
