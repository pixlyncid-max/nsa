import OfficialKtaCard, { type OfficialKtaCardData } from '@/Components/member/OfficialKtaCard';
import Section from '@/Components/layout/Section';
import ContourPattern from '@/Components/motion/ContourPattern';
import {
    GsapReveal,
    GsapStaggerCascade,
    GsapTextHighlight,
} from '@/Components/motion/GsapScroll';
import Button from '@/Components/ui/Button';
import { useCopy } from '@/hooks/useCopy';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import { useSiteMedia } from '@/hooks/useSiteMedia';
import { useLocale } from '@/lib/lroute';
import { resolveMembershipCta } from '@/lib/membershipCta';
import type { PageProps } from '@/types';
import { usePage } from '@inertiajs/react';
import { ArrowRight } from 'lucide-react';

export type HomeKtaPreview = OfficialKtaCardData;

interface WhyJoinSectionProps {
    ktaPreview?: HomeKtaPreview | null;
}

export default function WhyJoinSection({ ktaPreview = null }: WhyJoinSectionProps) {
    const { props } = usePage<PageProps>();
    const { t } = useCopy();
    const { isEn } = useLocale();
    const user = props.auth?.user;
    const promoData = props.membershipPromo;
    const brandShort = props.brand?.short_name || 'NSA';
    const reducedMotion = usePrefersReducedMotion();
    const { media } = useSiteMedia();
    const sectionBg = media('home_why_bg');

    const cta = resolveMembershipCta(user, promoData, brandShort, t);

    const cardData: HomeKtaPreview = ktaPreview ?? {
        member_number: 'NSA-6472-AB-2026-0001',
        name: 'MOH. DENDY ANANTABUDI',
        membership_type: isEn ? 'Membership Type' : 'Jenis Keanggotaan',
        dpw: 'DPW KALIMANTAN TIMUR',
        dpc: 'DPC SAMARINDA',
        address_line_1: 'Jl. Delima Dalam Blok E, No.1 RT. 53',
        address_line_2: 'Samarinda Ulu, Samarinda Kalimantan Timur',
        registered_at: '10/12/2027',
        qr_value: 'https://nsa.or.id/verifikasi',
    };

    const benefits = [
        {
            num: '01',
            title: t('home.why.b1.title'),
            desc: t('home.why.b1.desc'),
        },
        {
            num: '02',
            title: t('home.why.b2.title'),
            desc: t('home.why.b2.desc'),
        },
        {
            num: '03',
            title: t('home.why.b3.title'),
            desc: t('home.why.b3.desc'),
        },
        {
            num: '04',
            title: t('home.why.b4.title'),
            desc: t('home.why.b4.desc'),
        },
    ];

    return (
        <Section
            id="kenapa-bergabung"
            index="05"
            label={isEn ? 'Why Join' : 'Kenapa Bergabung'}
            tone="navy"
            bleed={false}
            className="relative overflow-hidden"
        >
            {sectionBg ? (
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-20"
                    style={{ backgroundImage: `url(${sectionBg})` }}
                />
            ) : null}
            {/* Tekstur Kontur Air Aqua Lembut di Latar Navy */}
            <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-20 flex items-center justify-center opacity-25"
            >
                <ContourPattern
                    tone="aqua"
                    opacity={0.3}
                    rings={8}
                    size="130%"
                    animate={!reducedMotion}
                />
            </div>

            <div className="relative z-10">
                {/* 5/7 Asymmetric Grid */}
                <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-16">
                    {/* Left Column (7 cols): Manfaat Bernomor Besar */}
                    <div className="lg:col-span-7">
                        <h2 className="font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-5xl leading-[1.12]">
                            <GsapTextHighlight barClassName="bg-aqua/25">
                                {t('home.why.title', { brand: brandShort })}
                            </GsapTextHighlight>
                        </h2>
                        <p className="measure mt-4 text-base text-mist/90 leading-relaxed">
                            {t('home.why.subtitle')}
                        </p>

                        {/* 4 Poin Manfaat Bernomor Besar */}
                        <GsapStaggerCascade
                            stagger={0.09}
                            className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2"
                        >
                            {benefits.map((b) => (
                                <div key={b.num} className="group relative rounded-xl border border-white/10 bg-white/5 p-5 transition-all duration-200 hover:border-aqua/40 hover:bg-white/10">
                                    <span className="font-mono text-2xl font-black text-aqua/90">
                                        {b.num}
                                    </span>
                                    <h3 className="mt-2 font-display text-base font-bold text-white leading-snug">
                                        {b.title}
                                    </h3>
                                    <p className="mt-1.5 text-xs text-mist/80 leading-relaxed">
                                        {b.desc}
                                    </p>
                                </div>
                            ))}
                        </GsapStaggerCascade>

                        <div className="mt-8 flex items-center gap-4">
                            <Button
                                href={cta.primaryHref}
                                size="lg"
                                className="!bg-aqua !text-navy hover:!bg-white font-bold shadow-lift"
                                icon={<ArrowRight className="h-4 w-4" />}
                            >
                                {cta.primaryLabel}
                            </Button>
                        </div>
                    </div>

                    {/* Right Column (5 cols): Pratinjau KTA Resmi NSA */}
                    <div className="lg:col-span-5 flex justify-center">
                        <GsapReveal variant="flip-3d" delay={0.12} className="relative w-full max-w-md">
                            <OfficialKtaCard data={cardData} isEn={isEn} tilted flippable qrSize={46} />
                        </GsapReveal>
                    </div>
                </div>
            </div>
        </Section>
    );
}
