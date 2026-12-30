import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import { useSiteMedia } from '@/hooks/useSiteMedia';
import { cx } from '@/lib/cx';
import { RotateCw } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useState } from 'react';

export interface OfficialKtaCardData {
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

interface OfficialKtaCardProps {
    data: OfficialKtaCardData;
    isEn?: boolean;
    tilted?: boolean;
    flippable?: boolean;
    qrSize?: number;
    className?: string;
}

export default function OfficialKtaCard({
    data,
    isEn = false,
    tilted = false,
    flippable = false,
    qrSize = 50,
    className,
}: OfficialKtaCardProps) {
    const { media } = useSiteMedia();
    const ktaBg = media('home_why_kta_bg');
    const ktaBackBg = media('home_why_kta_back_bg');
    const reducedMotion = usePrefersReducedMotion();
    const [flipped, setFlipped] = useState(false);

    const frontFace = (
        <div
            className={cx(
                'relative aspect-[1.586] w-full overflow-hidden rounded-2xl border border-line bg-white bg-cover bg-center text-navy shadow-lift select-none',
                !flippable && tilted && 'transform rotate-1 hover:rotate-0 transition-transform duration-300 ease-out',
                !flippable && className
            )}
            style={{
                ...(ktaBg ? { backgroundImage: `url(${ktaBg})` } : undefined),
                ...(flippable ? { backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' } : undefined),
            }}
        >
            {/* Fallback dekorasi SVG jika gambar latar KTA di CMS belum diunggah */}
            {!ktaBg && (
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

                    <path
                        d="M 0,68 C 145,105 330,178 600,48 L 600,0 C 370,115 160,65 0,44 Z"
                        fill="url(#nsa-kta-green)"
                    />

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
            )}

            {/* Konten Kartu Depan */}
            <div className="relative z-10 flex h-full flex-col justify-between p-4 sm:p-5">
                <div className="flex items-start justify-between gap-2">
                    <img
                        src="/images/brand/logo-navbar@2x.png"
                        alt="Nusantara Sustainable Aquatic"
                        width={160}
                        height={44}
                        className="h-8 w-auto object-contain sm:h-9"
                    />
                    <div className="text-right text-[8px] font-semibold uppercase leading-tight tracking-wide text-navy sm:text-[9px]">
                        <div>{data.dpw}</div>
                        <div className="text-navy/80">{data.dpc}</div>
                    </div>
                </div>

                <div className="my-auto pt-2">
                    <div className="font-display text-lg font-extrabold tracking-tight text-navy sm:text-[22px]">
                        {data.member_number}
                    </div>
                    <div className="mt-1 font-display text-xs font-extrabold uppercase tracking-wide text-navy sm:text-sm">
                        {data.name}
                    </div>
                    <div className="text-[11px] font-medium italic text-ocean sm:text-xs">
                        {data.membership_type}
                    </div>
                </div>

                <div className="flex items-end gap-3 pt-1">
                    <div className="shrink-0 rounded-md border border-line bg-white p-1 shadow-xs">
                        <QRCodeSVG
                            value={data.qr_value}
                            size={qrSize}
                            level="M"
                            bgColor="#ffffff"
                            fgColor="#0a2540"
                            title="QR Verifikasi KTA"
                        />
                    </div>

                    <div className="min-w-0 text-[9px] leading-snug text-ink sm:text-[10px]">
                        <p className="truncate font-medium">
                            {data.address_line_1}
                        </p>
                        <p className="truncate text-slate">
                            {data.address_line_2}
                        </p>
                        <p className="mt-1 text-navy">
                            {isEn ? 'Registered Date ' : 'Tanggal Terdaftar '}
                            <strong className="font-bold">
                                {data.registered_at}
                            </strong>
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );

    if (!flippable) {
        return frontFace;
    }

    return (
        <div className={cx('w-full', className)}>
            <div
                className={cx(
                    'w-full cursor-pointer',
                    tilted && !flipped && 'transform rotate-1 hover:rotate-0 transition-transform duration-300 ease-out'
                )}
                style={{ perspective: '1200px' }}
                onMouseEnter={() => {
                    if (!reducedMotion) setFlipped(true);
                }}
                onMouseLeave={() => {
                    if (!reducedMotion) setFlipped(false);
                }}
                onClick={() => setFlipped((prev) => !prev)}
                onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setFlipped((prev) => !prev);
                    }
                }}
                role="button"
                tabIndex={0}
                aria-pressed={flipped}
                aria-label={
                    isEn
                        ? 'Flip membership card to view back side'
                        : 'Balik kartu anggota untuk melihat bagian belakang'
                }
            >
                <div
                    className={cx(
                        'relative w-full aspect-[1.586]',
                        reducedMotion
                            ? ''
                            : 'transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]'
                    )}
                    style={{
                        transformStyle: 'preserve-3d',
                        transform: flipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
                    }}
                >
                    {/* Sisi Depan */}
                    <div
                        className="absolute inset-0 h-full w-full"
                        style={{
                            backfaceVisibility: 'hidden',
                            WebkitBackfaceVisibility: 'hidden',
                        }}
                    >
                        {frontFace}
                    </div>

                    {/* Sisi Belakang */}
                    <div
                        className="absolute inset-0 h-full w-full overflow-hidden rounded-2xl border border-line bg-white bg-cover bg-center text-navy shadow-lift select-none"
                        style={{
                            backfaceVisibility: 'hidden',
                            WebkitBackfaceVisibility: 'hidden',
                            transform: 'rotateY(180deg)',
                            ...(ktaBackBg ? { backgroundImage: `url(${ktaBackBg})` } : undefined),
                        }}
                    >
                        {!ktaBackBg && (
                            <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-white via-mist/40 to-ocean/10 p-6 text-center">
                                <img
                                    src="/images/brand/logo-navbar@2x.png"
                                    alt="Nusantara Sustainable Aquatic"
                                    width={160}
                                    height={44}
                                    className="h-10 w-auto object-contain"
                                />
                                <p className="mt-3 text-xs font-bold uppercase tracking-wider text-navy">
                                    {isEn ? 'Official Membership Card' : 'Kartu Tanda Anggota Resmi'}
                                </p>
                                <p className="mt-1 text-[11px] text-slate">
                                    nsa.or.id/verifikasi
                                </p>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <div className="mt-3 flex justify-center">
                <button
                    type="button"
                    onClick={() => setFlipped((prev) => !prev)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-medium text-mist transition-colors hover:bg-white/20 hover:text-white"
                >
                    <RotateCw className="h-3 w-3" aria-hidden="true" />
                    <span>
                        {flipped
                            ? isEn
                                ? 'View front side'
                                : 'Lihat sisi depan'
                            : isEn
                              ? 'Flip card to view back'
                              : 'Arahkan kursor atau klik untuk balik kartu'}
                    </span>
                </button>
            </div>
        </div>
    );
}
