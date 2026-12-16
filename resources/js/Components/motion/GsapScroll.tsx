import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import { cx } from '@/lib/cx';
import { gsap } from '@/lib/gsap';
import { useEffect, useMemo, useRef, type ReactNode } from 'react';

export type GsapRevealVariant =
    | 'fade-up'
    | 'clip-reveal'
    | 'zoom-in'
    | 'blur-focus'
    | 'flip-3d';

interface GsapRevealProps {
    children: ReactNode;
    variant?: GsapRevealVariant;
    delay?: number;
    duration?: number;
    className?: string;
}

/** Animasi masuk berbasis GSAP ScrollTrigger yang terarah dan menghormati reduced-motion. */
export function GsapReveal({
    children,
    variant = 'fade-up',
    delay = 0,
    duration = 0.72,
    className,
}: GsapRevealProps) {
    const ref = useRef<HTMLDivElement>(null);
    const reduced = usePrefersReducedMotion();

    useEffect(() => {
        const el = ref.current;
        if (!el || reduced) return;

        const ctx = gsap.context(() => {
            const fromVars: gsap.TweenVars = { opacity: 0 };
            const toVars: gsap.TweenVars = {
                opacity: 1,
                duration,
                delay,
                ease: 'power3.out',
                clearProps: 'transform,filter,clipPath',
                scrollTrigger: {
                    trigger: el,
                    start: 'top 88%',
                    once: true,
                },
            };

            switch (variant) {
                case 'clip-reveal':
                    fromVars.clipPath = 'inset(10% 0% 0% 0% round 16px)';
                    fromVars.y = 18;
                    toVars.clipPath = 'inset(0% 0% 0% 0% round 16px)';
                    toVars.y = 0;
                    break;
                case 'zoom-in':
                    fromVars.scale = 0.94;
                    fromVars.y = 14;
                    toVars.scale = 1;
                    toVars.y = 0;
                    break;
                case 'blur-focus':
                    fromVars.filter = 'blur(8px)';
                    fromVars.y = 16;
                    toVars.filter = 'blur(0px)';
                    toVars.y = 0;
                    break;
                case 'flip-3d':
                    fromVars.rotateX = 10;
                    fromVars.y = 22;
                    fromVars.transformPerspective = 900;
                    toVars.rotateX = 0;
                    toVars.y = 0;
                    break;
                case 'fade-up':
                default:
                    fromVars.y = 26;
                    toVars.y = 0;
                    break;
            }

            gsap.fromTo(el, fromVars, toVars);
        }, ref);

        return () => ctx.revert();
    }, [variant, delay, duration, reduced]);

    return (
        <div ref={ref} className={className}>
            {children}
        </div>
    );
}

interface GsapStaggerCascadeProps {
    children: ReactNode;
    stagger?: number;
    y?: number;
    duration?: number;
    itemSelector?: string;
    className?: string;
}

/** Stagger cascade untuk daftar kartu atau baris item saat masuk viewport. */
export function GsapStaggerCascade({
    children,
    stagger = 0.08,
    y = 24,
    duration = 0.65,
    itemSelector = ':scope > *',
    className,
}: GsapStaggerCascadeProps) {
    const ref = useRef<HTMLDivElement>(null);
    const reduced = usePrefersReducedMotion();

    useEffect(() => {
        const el = ref.current;
        if (!el || reduced) return;

        const ctx = gsap.context(() => {
            const targets = el.querySelectorAll(itemSelector);
            if (!targets.length) return;

            gsap.fromTo(
                targets,
                { opacity: 0, y },
                {
                    opacity: 1,
                    y: 0,
                    duration,
                    stagger,
                    ease: 'power3.out',
                    clearProps: 'transform',
                    scrollTrigger: {
                        trigger: el,
                        start: 'top 86%',
                        once: true,
                    },
                }
            );
        }, ref);

        return () => ctx.revert();
    }, [stagger, y, duration, itemSelector, reduced]);

    return (
        <div ref={ref} className={className}>
            {children}
        </div>
    );
}

interface GsapParallaxProps {
    children: ReactNode;
    yPercent?: number;
    className?: string;
}

/** Parallax halus berbasis GSAP ScrollTrigger scrub. */
export function GsapParallax({
    children,
    yPercent = 12,
    className,
}: GsapParallaxProps) {
    const ref = useRef<HTMLDivElement>(null);
    const reduced = usePrefersReducedMotion();

    useEffect(() => {
        const el = ref.current;
        if (!el || reduced) return;

        const ctx = gsap.context(() => {
            gsap.fromTo(
                el,
                { yPercent: -yPercent / 2 },
                {
                    yPercent: yPercent / 2,
                    ease: 'none',
                    scrollTrigger: {
                        trigger: el.parentElement || el,
                        start: 'top bottom',
                        end: 'bottom top',
                        scrub: true,
                    },
                }
            );
        }, ref);

        return () => ctx.revert();
    }, [yPercent, reduced]);

    return (
        <div ref={ref} className={className}>
            {children}
        </div>
    );
}

interface GsapTextHighlightProps {
    children: ReactNode;
    className?: string;
    barClassName?: string;
}

/** Garis highlight lembut yang menyapu saat judul masuk viewport. */
export function GsapTextHighlight({
    children,
    className,
    barClassName = 'bg-aqua/25',
}: GsapTextHighlightProps) {
    const ref = useRef<HTMLSpanElement>(null);
    const barRef = useRef<HTMLSpanElement>(null);
    const reduced = usePrefersReducedMotion();

    useEffect(() => {
        const el = ref.current;
        const bar = barRef.current;
        if (!el || !bar || reduced) return;

        const ctx = gsap.context(() => {
            gsap.fromTo(
                bar,
                { scaleX: 0 },
                {
                    scaleX: 1,
                    duration: 0.75,
                    ease: 'power3.out',
                    transformOrigin: 'left center',
                    scrollTrigger: {
                        trigger: el,
                        start: 'top 86%',
                        once: true,
                    },
                }
            );
        }, ref);

        return () => ctx.revert();
    }, [reduced]);

    return (
        <span ref={ref} className={cx('relative inline-block', className)}>
            <span
                ref={barRef}
                aria-hidden="true"
                className={cx(
                    'pointer-events-none absolute inset-x-0 bottom-0.5 h-2.5 rounded-sm',
                    barClassName
                )}
            />
            <span className="relative">{children}</span>
        </span>
    );
}

interface GsapCounterProps {
    to: number;
    from?: number;
    duration?: number;
    prefix?: string;
    suffix?: string;
    locale?: string;
    className?: string;
}

/** Counter angka berbasis GSAP ScrollTrigger. */
export function GsapCounter({
    to,
    from = 0,
    duration = 1.4,
    prefix = '',
    suffix = '',
    locale = 'id-ID',
    className,
}: GsapCounterProps) {
    const ref = useRef<HTMLSpanElement>(null);
    const reduced = usePrefersReducedMotion();
    const format = useMemo(() => new Intl.NumberFormat(locale), [locale]);

    useEffect(() => {
        const el = ref.current;
        if (!el) return;

        const write = (val: number) => {
            el.textContent = `${prefix}${format.format(Math.round(val))}${suffix}`;
        };

        if (reduced) {
            write(to);
            return;
        }

        const state = { value: from };
        const ctx = gsap.context(() => {
            gsap.to(state, {
                value: to,
                duration,
                ease: 'power2.out',
                onUpdate: () => write(state.value),
                scrollTrigger: {
                    trigger: el,
                    start: 'top 90%',
                    once: true,
                },
            });
        }, ref);

        return () => ctx.revert();
    }, [to, from, duration, prefix, suffix, format, reduced]);

    return (
        <span className={className}>
            <span ref={ref} aria-hidden="true">
                {prefix}
                {format.format(to)}
                {suffix}
            </span>
            <span className="sr-only">
                {prefix}
                {format.format(to)}
                {suffix}
            </span>
        </span>
    );
}

interface GsapHorizontalScrollProps {
    children: ReactNode;
    distance?: number;
    className?: string;
}

/** Pergeseran track horizontal halus saat pengguna melakukan scroll. */
export function GsapHorizontalScroll({
    children,
    distance = -36,
    className,
}: GsapHorizontalScrollProps) {
    const ref = useRef<HTMLDivElement>(null);
    const reduced = usePrefersReducedMotion();

    useEffect(() => {
        const el = ref.current;
        if (!el || reduced) return;

        const ctx = gsap.context(() => {
            gsap.fromTo(
                el,
                { x: 0 },
                {
                    x: distance,
                    ease: 'none',
                    scrollTrigger: {
                        trigger: el,
                        start: 'top bottom',
                        end: 'bottom top',
                        scrub: true,
                    },
                }
            );
        }, ref);

        return () => ctx.revert();
    }, [distance, reduced]);

    return (
        <div ref={ref} className={className}>
            {children}
        </div>
    );
}

interface GsapCardStackProps {
    children: ReactNode;
    className?: string;
}

/** Efek kedalaman bertumpuk (card stack) saat blok kartu memasuki layar. */
export function GsapCardStack({ children, className }: GsapCardStackProps) {
    const ref = useRef<HTMLDivElement>(null);
    const reduced = usePrefersReducedMotion();

    useEffect(() => {
        const el = ref.current;
        if (!el || reduced) return;

        const ctx = gsap.context(() => {
            const cards = el.querySelectorAll(':scope > *');
            if (!cards.length) return;

            gsap.fromTo(
                cards,
                {
                    opacity: 0,
                    y: 28,
                    scale: 0.96,
                },
                {
                    opacity: 1,
                    y: 0,
                    scale: 1,
                    duration: 0.7,
                    stagger: 0.1,
                    ease: 'power3.out',
                    clearProps: 'transform',
                    scrollTrigger: {
                        trigger: el,
                        start: 'top 85%',
                        once: true,
                    },
                }
            );
        }, ref);

        return () => ctx.revert();
    }, [reduced]);

    return (
        <div ref={ref} className={className}>
            {children}
        </div>
    );
}
