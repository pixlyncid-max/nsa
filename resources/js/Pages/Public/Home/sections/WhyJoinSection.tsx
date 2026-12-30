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
import { QRCodeSVG } from 'qrcode.react';

export interface HomeKtaPreview {
    member_number: string;
    name: string;
    membership_type: string;
    dpw: string;
    dpc: string;
    address_line_1: string;
    address_line_2: string;
    registered_at: string;
    qr_value: string;
}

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
                            <div className="relative aspect-[1.586] w-full overflow-hidden rounded-2xl border border-line bg-white text-navy shadow-lift transform rotate-1 hover:rotate-0 transition-transform duration-300 ease-out select-none">
                                {/* Dekorasi Gelombang Hijau Atas & Ikan Biru Bawah Kanan */}
                                <svg
                                    viewBox="0 0 600 378"
                                    preserveAspectRatio="none"
                                    aria-hidden="true"
                                    className="pointer-events-none absolute inset-0 h-full w-full"
                                >
                                    <defs>
                                        <linearGradient id="nsa-kta-green" x1="0%" y1="0%" x2="100%" y2="0%">
                                            <stop offset="0%" stopColor="#39b54a" stopOpacity="1" />
                                            <stop offset="65%" stopColor="#6cc878" stopOpacity="0.65" />
                                            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
                                        </linearGradient>
                                        <linearGradient id="nsa-kta-blue" x1="0%" y1="50%" x2="100%" y2="50%">
                                            <stop offset="0%" stopColor="#1b6cb3" stopOpacity="0.08" />
                                            <stop offset="45%" stopColor="#2673b8" stopOpacity="0.72" />
                                            <stop offset="100%" stopColor="#0e4f96" stopOpacity="0.98" />
                                        </linearGradient>
                                    </defs>

                                    {/* Pita Gelombang Hijau Atas */}
                                    <path
                                        d="M 0,68 C 145,105 330,178 600,48 L 600,0 C 370,115 160,65 0,44 Z"
                                        fill="url(#nsa-kta-green)"
                                    />

                                    {/* Watermark Garis Ikan Halus Kiri */}
                                    <path
                                        d="M 0,138 C 75,142 150,155 215,175 C 145,205 70,218 0,218"
                                        fill="none"
                                        stroke="#93c5fd"
                                        strokeWidth="1"
                                        opacity="0.45"
                                    />
                                    <path
                                        d="M 0,210 C 80,212 150,224 205,244 C 140,262 70,270 0,272"
                                        fill="none"
                                        stroke="#93c5fd"
                                        strokeWidth="1"
                                        opacity="0.35"
                                    />

                                    {/* Siluet Ikan Biru Bawah Kanan */}
                                    <path
                                        d="M 215,378 C 335,290 455,215 588,285 C 535,340 445,378 365,378 Z"
                                        fill="url(#nsa-kta-blue)"
                                    />
                                    <path
                                        d="M 265,378 C 365,310 470,248 585,296"
                                        fill="none"
                                        stroke="#ffffff"
                                        strokeWidth="4"
                                        strokeLinecap="round"
                                    />
                                    <path
                                        d="M 355,378 C 440,350 518,324 585,296"
                                        fill="none"
                                        stroke="#ffffff"
                                        strokeWidth="4"
                                        strokeLinecap="round"
                                    />
                                    <circle cx="534" cy="296" r="10" fill="#ffffff" />
                                </svg>

                                {/* Konten Kartu */}
                                <div className="relative z-10 flex h-full flex-col justify-between p-4 sm:p-5">
                                    {/* Baris Atas: Logo NSA & DPW/DPC */}
                                    <div className="flex items-start justify-between gap-2">
                                        <img
                                            src="/images/brand/logo-navbar@2x.png"
                                            alt="Nusantara Sustainable Aquatic"
                                            width={160}
                                            height={44}
                                            className="h-8 w-auto object-contain sm:h-9"
                                        />
                                        <div className="text-right text-[8px] font-semibold uppercase leading-tight tracking-wide text-navy sm:text-[9px]">
                                            <div>{cardData.dpw}</div>
                                            <div className="text-navy/80">{cardData.dpc}</div>
                                        </div>
                                    </div>

                                    {/* Bagian Tengah: Nomor Anggota, Nama, Jenis Keanggotaan */}
                                    <div className="my-auto pt-2">
                                        <div className="font-display text-lg font-extrabold tracking-tight text-navy sm:text-[22px]">
                                            {cardData.member_number}
                                        </div>
                                        <div className="mt-1 font-display text-xs font-extrabold uppercase tracking-wide text-navy sm:text-sm">
                                            {cardData.name}
                                        </div>
                                        <div className="text-[11px] font-medium italic text-ocean sm:text-xs">
                                            {cardData.membership_type}
                                        </div>
                                    </div>

                                    {/* Baris Bawah: QR Code Anggota & Alamat User */}
                                    <div className="flex items-end gap-3 pt-1">
                                        <div className="shrink-0 rounded-md border border-line bg-white p-1 shadow-xs">
                                            <QRCodeSVG
                                                value={cardData.qr_value}
                                                size={46}
                                                level="M"
                                                bgColor="#ffffff"
                                                fgColor="#0a2540"
                                            />
                                        </div>

                                        <div className="min-w-0 text-[9px] leading-snug text-ink sm:text-[10px]">
                                            <p className="truncate font-medium">
                                                {cardData.address_line_1}
                                            </p>
                                            <p className="truncate text-slate">
                                                {cardData.address_line_2}
                                            </p>
                                            <p className="mt-1 text-navy">
                                                {isEn ? 'Registered Date ' : 'Tanggal Terdaftar '}
                                                <strong className="font-bold">
                                                    {cardData.registered_at}
                                                </strong>
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </GsapReveal>
                    </div>
                </div>
            </div>
        </Section>
    );
}
