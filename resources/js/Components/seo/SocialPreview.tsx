import Input from '@/Components/ui/Input';
import Textarea from '@/Components/ui/Textarea';
import { cx } from '@/lib/cx';
import { focusRing } from '@/lib/ui';
import { buildNaturalExcerpt, DEFAULT_SOCIAL_IMAGE } from '@/services/seo/seoMetadata';
import { RotateCcw, UploadCloud } from 'lucide-react';
import { useState } from 'react';

interface SocialPreviewProps {
    title: string;
    seoTitle: string;
    excerpt: string;
    body: string;
    metaDescription: string;
    coverPreview: string | null;
    coverAlt: string;
    ogTitle: string;
    onOgTitleChange: (val: string) => void;
    ogDescription: string;
    onOgDescriptionChange: (val: string) => void;
    ogImagePreview: string | null;
    onOgImageFileChange: (file: File | null, previewUrl: string | null) => void;
    twitterTitle: string;
    onTwitterTitleChange: (val: string) => void;
    twitterDescription: string;
    onTwitterDescriptionChange: (val: string) => void;
    twitterImagePreview: string | null;
    onTwitterImageFileChange: (file: File | null, previewUrl: string | null) => void;
    errors: Record<string, string>;
}

type Platform = 'facebook' | 'whatsapp' | 'linkedin' | 'twitter';

export default function SocialPreview(props: SocialPreviewProps) {
    const [platform, setPlatform] = useState<Platform>('whatsapp');

    const baseTitle = (props.seoTitle || props.title || 'Judul Berita NSA').trim();
    const baseDesc =
        props.metaDescription.trim() ||
        buildNaturalExcerpt(props.excerpt, props.body) ||
        'Ringkasan berita Nusantara Sustainable Aquatic.';

    const resolvedOgTitle = props.ogTitle.trim() || baseTitle;
    const resolvedOgDesc = props.ogDescription.trim() || baseDesc;
    const resolvedOgImage = props.ogImagePreview || props.coverPreview || DEFAULT_SOCIAL_IMAGE;

    const resolvedTwitterTitle = props.twitterTitle.trim() || resolvedOgTitle;
    const resolvedTwitterDesc = props.twitterDescription.trim() || resolvedOgDesc;
    const resolvedTwitterImage = props.twitterImagePreview || resolvedOgImage;

    const handleFileSelect = (
        e: React.ChangeEvent<HTMLInputElement>,
        callback: (file: File | null, preview: string | null) => void
    ) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const url = URL.createObjectURL(file);
        callback(file, url);
    };

    return (
        <div className="space-y-6">
            <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-navy">
                    Pratinjau Media Sosial (Open Graph &amp; Twitter Cards)
                </h3>
                <p className="mt-1 text-xs text-slate">
                    Urutan fallback otomatis: Judul/Deskripsi Sosial &rarr; SEO Title/Meta Description &rarr; Judul/Ringkasan Berita. Ukuran gambar ideal: 1200 &times; 630 px.
                </p>
            </div>

            {/* Pemilih Platform */}
            <div className="flex flex-wrap gap-2" role="tablist" aria-label="Pratinjau platform media sosial">
                {(
                    [
                        { id: 'whatsapp', label: 'WhatsApp' },
                        { id: 'facebook', label: 'Facebook' },
                        { id: 'linkedin', label: 'LinkedIn' },
                        { id: 'twitter', label: 'X / Twitter' },
                    ] as const
                ).map((item) => (
                    <button
                        key={item.id}
                        type="button"
                        role="tab"
                        aria-selected={platform === item.id}
                        onClick={() => setPlatform(item.id)}
                        className={cx(
                            'min-h-[38px] cursor-pointer rounded-control px-3.5 text-xs font-semibold transition-colors',
                            focusRing,
                            platform === item.id
                                ? 'bg-navy text-white'
                                : 'border border-line bg-white text-slate hover:text-navy'
                        )}
                    >
                        {item.label}
                    </button>
                ))}
            </div>

            {/* Kartu Simulasi */}
            <div className="max-w-md overflow-hidden rounded-lg border border-line bg-white">
                <img
                    src={platform === 'twitter' ? resolvedTwitterImage : resolvedOgImage}
                    alt={props.coverAlt || resolvedOgTitle}
                    width={1200}
                    height={630}
                    className="aspect-[1200/630] w-full bg-mist object-cover"
                />
                <div className="space-y-1 border-t border-line bg-mist/30 p-3.5">
                    <p className="text-[11px] font-medium uppercase tracking-wide text-slate">
                        nsa.or.id
                    </p>
                    <p className="line-clamp-2 text-sm font-bold text-navy">
                        {platform === 'twitter' ? resolvedTwitterTitle : resolvedOgTitle}
                    </p>
                    <p className="line-clamp-2 text-xs text-slate">
                        {platform === 'twitter' ? resolvedTwitterDesc : resolvedOgDesc}
                    </p>
                </div>
            </div>

            {/* Pengaturan Open Graph */}
            <div className="space-y-4 border-t border-line pt-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-navy">
                        Pengaturan Open Graph (Facebook, WhatsApp, LinkedIn)
                    </h4>
                    {props.ogImagePreview ? (
                        <button
                            type="button"
                            onClick={() => props.onOgImageFileChange(null, null)}
                            className={cx(
                                'inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-slate hover:text-navy',
                                focusRing
                            )}
                        >
                            <RotateCcw className="h-3 w-3" aria-hidden="true" />
                            <span>Gunakan gambar utama berita</span>
                        </button>
                    ) : null}
                </div>

                <Input
                    label="Social / Open Graph Title (Opsional)"
                    placeholder={baseTitle}
                    value={props.ogTitle}
                    onChange={(e) => props.onOgTitleChange(e.target.value)}
                    error={props.errors.og_title}
                    maxLength={255}
                />

                <Textarea
                    label="Social / Open Graph Description (Opsional)"
                    placeholder={baseDesc}
                    value={props.ogDescription}
                    onChange={(e) => props.onOgDescriptionChange(e.target.value)}
                    error={props.errors.og_description}
                    rows={2}
                    maxLength={500}
                />

                <div>
                    <label
                        htmlFor="seo-og-image-upload"
                        className="mb-1 block text-xs font-semibold text-ink"
                    >
                        Gambar Khusus Open Graph (Opsional, 1200 &times; 630 px)
                    </label>
                    <label
                        htmlFor="seo-og-image-upload"
                        className="flex h-16 cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-line bg-mist/40 px-4 text-xs font-semibold text-slate transition hover:border-ocean hover:bg-mist"
                    >
                        <UploadCloud className="h-4 w-4" aria-hidden="true" />
                        <span>
                            {props.ogImagePreview
                                ? 'Ganti gambar Open Graph'
                                : 'Unggah gambar khusus sosial (default: foto sampul)'}
                        </span>
                        <input
                            id="seo-og-image-upload"
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => handleFileSelect(e, props.onOgImageFileChange)}
                        />
                    </label>
                </div>
            </div>

            {/* Pengaturan X / Twitter */}
            <div className="space-y-4 border-t border-line pt-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-navy">
                        Pengaturan X / Twitter Card (Opsional)
                    </h4>
                    {props.twitterImagePreview ? (
                        <button
                            type="button"
                            onClick={() => props.onTwitterImageFileChange(null, null)}
                            className={cx(
                                'inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-slate hover:text-navy',
                                focusRing
                            )}
                        >
                            <RotateCcw className="h-3 w-3" aria-hidden="true" />
                            <span>Ikuti gambar Open Graph</span>
                        </button>
                    ) : null}
                </div>

                <Input
                    label="X / Twitter Title (Opsional)"
                    placeholder={resolvedOgTitle}
                    value={props.twitterTitle}
                    onChange={(e) => props.onTwitterTitleChange(e.target.value)}
                    error={props.errors.twitter_title}
                    maxLength={255}
                />

                <Textarea
                    label="X / Twitter Description (Opsional)"
                    placeholder={resolvedOgDesc}
                    value={props.twitterDescription}
                    onChange={(e) => props.onTwitterDescriptionChange(e.target.value)}
                    error={props.errors.twitter_description}
                    rows={2}
                    maxLength={500}
                />

                <div>
                    <label
                        htmlFor="seo-twitter-image-upload"
                        className="mb-1 block text-xs font-semibold text-ink"
                    >
                        Gambar Khusus X / Twitter (Opsional)
                    </label>
                    <label
                        htmlFor="seo-twitter-image-upload"
                        className="flex h-16 cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-line bg-mist/40 px-4 text-xs font-semibold text-slate transition hover:border-ocean hover:bg-mist"
                    >
                        <UploadCloud className="h-4 w-4" aria-hidden="true" />
                        <span>
                            {props.twitterImagePreview
                                ? 'Ganti gambar X / Twitter'
                                : 'Unggah gambar khusus X (default: ikut Open Graph)'}
                        </span>
                        <input
                            id="seo-twitter-image-upload"
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => handleFileSelect(e, props.onTwitterImageFileChange)}
                        />
                    </label>
                </div>
            </div>
        </div>
    );
}
