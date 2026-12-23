import FooterShell from '@/Components/layout/FooterShell';
import Navbar from '@/Components/layout/Navbar';
import MembershipPromoBar from '@/Components/layout/MembershipPromoBar';
import NotificationPopup from '@/Components/layout/NotificationPopup';
import SmoothScroll from '@/Components/motion/SmoothScroll';
import AppToaster from '@/Components/ui/AppToaster';
import ConfirmDialog from '@/Components/ui/ConfirmDialog';
import { SkeletonGrid } from '@/Components/ui/Skeleton';
import { OrganizationSchema } from '@/Components/ui/StructuredData';
import { useCopy } from '@/hooks/useCopy';
import { useDismissUntilNavigation } from '@/hooks/useDismissUntilNavigation';
import { useFlashToast } from '@/hooks/useFlashToast';
import { useScrolled } from '@/hooks/useScrolled';
import { cx } from '@/lib/cx';
import { useLocale } from '@/lib/lroute';
import { clearLegacyPromoDismissStorage } from '@/lib/membershipPromo';
import { focusRing } from '@/lib/ui';
import type { PageProps } from '@/types';
import { Link, router, usePage } from '@inertiajs/react';
import { Phone } from 'lucide-react';
import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react';

const InlineCopyEditor = lazy(
    () => import('@/Components/admin/site-texts/InlineCopyEditor')
);

export default function PublicLayout({ children }: { children: ReactNode }) {
    useFlashToast();
    const { t } = useCopy();
    const { isEn, lp } = useLocale();
    const { url, props: pageProps } = usePage<PageProps>();
    const isContactPage =
        url.startsWith('/kontak') || url.startsWith('/en/kontak');
    const canEditCopy = pageProps.canEditCopy === true;
    const { dismissed: promoDismissed, dismiss: dismissPromoBanner } =
        useDismissUntilNavigation(pageProps.membershipPromo?.status ?? null);
    const scrolled = useScrolled(20);
    const headerRef = useRef<HTMLElement>(null);
    const [navigating, setNavigating] = useState(false);

    useEffect(() => {
        clearLegacyPromoDismissStorage();
    }, []);

    useEffect(() => {
        let timer: number | undefined;
        const offStart = router.on('start', () => {
            window.clearTimeout(timer);
            timer = window.setTimeout(() => setNavigating(true), 180);
        });
        const offFinish = router.on('finish', () => {
            window.clearTimeout(timer);
            setNavigating(false);
        });
        return () => {
            window.clearTimeout(timer);
            offStart();
            offFinish();
        };
    }, []);

    useEffect(() => {
        const el = headerRef.current;
        if (!el) return;

        const updateHeight = () => {
            const h = el.getBoundingClientRect().height;
            document.documentElement.style.setProperty('--header-h', `${Math.round(h)}px`);
        };

        // Segera hitung tinggi aktual pada mount
        updateHeight();

        const observer = new ResizeObserver((entries) => {
            for (const entry of entries) {
                const height = entry.borderBoxSize?.[0]?.blockSize ?? entry.target.getBoundingClientRect().height;
                document.documentElement.style.setProperty('--header-h', `${Math.round(height)}px`);
            }
        });

        observer.observe(el);

        return () => {
            observer.disconnect();
        };
    }, []);

    return (
        <SmoothScroll>
            <div className="flex min-h-screen flex-col bg-white pb-16 lg:pb-0">
            <OrganizationSchema />
            <a
                href="#konten"
                className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[80] focus:rounded-control focus:bg-navy focus:px-4 focus:py-3 focus:text-sm focus:font-semibold focus:text-white"
            >
                {t('global.action.skip_to_content')}
            </a>

            {/* Wadah Header Gabungan Sticky: Floating Pill di Desktop, Bar Penuh di Mobile */}
            <header
                ref={headerRef}
                className={cx(
                    'sticky top-0 z-50 w-full bg-white transition-shadow duration-200 lg:pointer-events-none lg:bg-transparent',
                    scrolled ? 'shadow-soft lg:shadow-none' : ''
                )}
            >
                <Navbar scrolled={scrolled} />
                <div className="lg:pointer-events-auto lg:mx-auto lg:mt-2 lg:max-w-[1280px] lg:px-4">
                    <MembershipPromoBar
                        dismissed={promoDismissed}
                        onDismiss={dismissPromoBanner}
                    />
                </div>
            </header>

            <main id="konten" tabIndex={-1} className="flex-1 focus:outline-none">
                {navigating ? (
                    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
                        <SkeletonGrid count={3} />
                    </div>
                ) : (
                    children
                )}
            </main>
            <FooterShell />
            {!isContactPage ? (
                <Link
                    href={lp('/kontak')}
                    aria-label={isEn ? 'Open Contact Page' : 'Buka Halaman Kontak'}
                    title={isEn ? 'Contact Us' : 'Hubungi Kami'}
                    className={cx(
                        'fixed bottom-24 right-6 z-40 grid h-14 w-14 place-items-center rounded-full border border-white/15 bg-navy text-white shadow-elevated transition-colors hover:bg-ocean lg:bottom-10 lg:right-10',
                        focusRing
                    )}
                >
                    <Phone className="h-6 w-6" aria-hidden="true" />
                </Link>
            ) : null}
            <AppToaster />
            <NotificationPopup />
            <ConfirmDialog />
            {canEditCopy ? (
                <Suspense fallback={null}>
                    <InlineCopyEditor />
                </Suspense>
            ) : null}
            </div>
        </SmoothScroll>
    );
}
