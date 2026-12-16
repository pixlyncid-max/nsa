import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import { gsap, ScrollTrigger } from '@/lib/gsap';
import { router } from '@inertiajs/react';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { useEffect, type ReactNode } from 'react';

interface SmoothScrollProps {
    children: ReactNode;
}

/**
 * Mengaktifkan Lenis smooth scrolling dan menyinkronkannya dengan GSAP ScrollTrigger.
 * Otomatis nonaktif bila pengguna mengaktifkan prefers-reduced-motion.
 */
export default function SmoothScroll({ children }: SmoothScrollProps) {
    const reduced = usePrefersReducedMotion();

    useEffect(() => {
        if (reduced || typeof window === 'undefined') {
            return;
        }

        const lenis = new Lenis({
            lerp: 0.09,
            smoothWheel: true,
            wheelMultiplier: 0.95,
        });

        const onScroll = () => {
            ScrollTrigger.update();
        };
        lenis.on('scroll', onScroll);

        const tick = (time: number) => {
            lenis.raf(time * 1000);
        };
        gsap.ticker.add(tick);
        gsap.ticker.lagSmoothing(0);

        const offNavigate = router.on('navigate', () => {
            requestAnimationFrame(() => {
                lenis.resize();
                ScrollTrigger.refresh();
            });
        });

        return () => {
            offNavigate();
            gsap.ticker.remove(tick);
            lenis.off('scroll', onScroll);
            lenis.destroy();
        };
    }, [reduced]);

    return <>{children}</>;
}
