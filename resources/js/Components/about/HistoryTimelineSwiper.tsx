import ArchImage from '@/Components/layout/ArchImage';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import { gsap, ScrollTrigger } from '@/lib/gsap';
import { useEffect, useRef, type RefObject } from 'react';

export interface TimelineMilestone {
    year: string;
    title: string;
    desc: string;
    image?: string;
    alt: string;
}

export interface TimelineControls {
    prev: () => void;
    next: () => void;
}

interface HistoryTimelineSwiperProps {
    milestones: TimelineMilestone[];
    sectionRef?: RefObject<HTMLElement | null>;
    onControlsReady?: (controls: TimelineControls) => void;
}

/**
 * Garis waktu sejarah horizontal:
 * - Desktop (>= 1024px): GSAP ScrollTrigger horizontal scroll (pin + scrub) mengikuti scroll vertikal.
 * - Mobile / Tablet / Reduced Motion: horizontal scroll-snap native yang bisa digeser atau diklik tombol < / >.
 */
export default function HistoryTimelineSwiper({
    milestones,
    sectionRef,
    onControlsReady,
}: HistoryTimelineSwiperProps) {
    const containerRef = useRef<HTMLDivElement>(null);
    const trackRef = useRef<HTMLDivElement>(null);
    const triggerRef = useRef<ScrollTrigger | null>(null);
    const reduced = usePrefersReducedMotion();

    useEffect(() => {
        const container = containerRef.current;
        const track = trackRef.current;
        if (!container || !track) return;

        if (onControlsReady) {
            const stepSlide = (direction: -1 | 1) => {
                const st = triggerRef.current;
                if (st && st.isActive) {
                    const totalScroll = st.end - st.start;
                    const step = Math.max(totalScroll / Math.max(milestones.length - 1, 1), 260);
                    const target = Math.min(
                        st.end,
                        Math.max(st.start, window.scrollY + direction * step)
                    );
                    window.scrollTo({ top: target, behavior: 'smooth' });
                    return;
                }
                if (st) {
                    const target = direction > 0 ? st.start + 120 : Math.max(0, st.start - 120);
                    window.scrollTo({ top: target, behavior: 'smooth' });
                    return;
                }
                container.scrollBy({
                    left: direction * 380,
                    behavior: 'smooth',
                });
            };

            onControlsReady({
                prev: () => stepSlide(-1),
                next: () => stepSlide(1),
            });
        }

        if (reduced) {
            triggerRef.current = null;
            return;
        }

        const mm = gsap.matchMedia();

        mm.add('(min-width: 1024px)', () => {
            const getDistance = () =>
                Math.max(0, track.scrollWidth - container.clientWidth);

            if (getDistance() <= 8) {
                triggerRef.current = null;
                return;
            }

            const pinTarget = sectionRef?.current ?? container;

            const tween = gsap.to(track, {
                x: () => -getDistance(),
                ease: 'none',
                scrollTrigger: {
                    trigger: pinTarget,
                    start: 'top 14%',
                    end: () => `+=${getDistance()}`,
                    pin: true,
                    scrub: 0.85,
                    anticipatePin: 1,
                    invalidateOnRefresh: true,
                },
            });

            triggerRef.current = tween.scrollTrigger ?? null;

            return () => {
                triggerRef.current = null;
                tween.scrollTrigger?.kill();
                tween.kill();
                gsap.set(track, { clearProps: 'x' });
            };
        });

        ScrollTrigger.refresh();

        return () => {
            triggerRef.current = null;
            mm.revert();
        };
    }, [milestones, reduced, sectionRef, onControlsReady]);

    return (
        <div
            ref={containerRef}
            className="overflow-x-auto lg:overflow-hidden snap-x snap-mandatory lg:snap-none pb-2 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
            <div
                ref={trackRef}
                className="flex w-max gap-5 will-change-transform"
            >
                {milestones.map((ms, idx) => (
                    <article
                        key={`${ms.year}-${idx}`}
                        className="snap-start flex w-[82vw] sm:w-[360px] lg:w-[410px] shrink-0 flex-col justify-between rounded-card border border-line bg-mist/45 p-5 transition-colors hover:border-ocean/40 hover:bg-white"
                    >
                        <div>
                            <div className="flex items-baseline justify-between gap-4 border-b border-line pb-3">
                                <span className="font-display text-4xl font-extrabold tracking-tight text-ocean sm:text-5xl">
                                    {ms.year}
                                </span>
                                <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-slate">
                                    Tonggak NSA
                                </span>
                            </div>

                            <div className="my-4 w-36">
                                <ArchImage
                                    src={ms.image}
                                    alt={ms.alt}
                                    aspectRatio="aspect-[4/5]"
                                />
                            </div>

                            <h3 className="font-display text-lg font-bold leading-snug text-navy">
                                {ms.title}
                            </h3>
                            <p className="mt-2 text-xs leading-relaxed text-slate sm:text-sm">
                                {ms.desc}
                            </p>
                        </div>
                    </article>
                ))}
            </div>
        </div>
    );
}
