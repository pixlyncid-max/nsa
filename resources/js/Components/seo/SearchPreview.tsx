import Input from '@/Components/ui/Input';
import Textarea from '@/Components/ui/Textarea';
import { cx } from '@/lib/cx';
import { focusRing } from '@/lib/ui';
import {
    buildDefaultSeoTitle,
    buildNaturalExcerpt,
    estimateTitlePixels,
    SITE_NAME,
    slugifyText,
} from '@/services/seo/seoMetadata';
import { Monitor, RotateCcw, Smartphone, Wand2 } from 'lucide-react';
import { useMemo, useState } from 'react';

interface SearchPreviewProps {
    isEdit: boolean;
    type: string;
    title: string;
    seoTitle: string;
    onSeoTitleChange: (val: string) => void;
    slug: string;
    onSlugChange: (val: string) => void;
    excerpt: string;
    body: string;
    metaDescription: string;
    onMetaDescriptionChange: (val: string) => void;
    contentLanguage: string;
    publishedAt: string;
    canonicalUrl: string;
    errors: Record<string, string>;
}

export default function SearchPreview(props: SearchPreviewProps) {
    const [device, setDevice] = useState<'desktop' | 'mobile'>('desktop');

    const computedSlug = useMemo(
        () => slugifyText(props.slug || props.title || 'judul-konten'),
        [props.slug, props.title]
    );
    const routePrefix = props.type === 'news' ? '/berita' : '/artikel';
    const langPrefix = props.contentLanguage === 'en' ? '/en' : '';
    const displayUrl =
        props.canonicalUrl.trim() ||
        `https://nsa.or.id${langPrefix}${routePrefix}/${computedSlug || 'judul-konten'}`;

    const displayTitle = useMemo(() => {
        if (props.seoTitle.trim()) return props.seoTitle.trim();
        return buildDefaultSeoTitle(props.title) || 'Judul Berita | NSA';
    }, [props.seoTitle, props.title]);

    const displayDescription = useMemo(() => {
        if (props.metaDescription.trim()) return props.metaDescription.trim();
        return (
            buildNaturalExcerpt(props.excerpt, props.body) ||
            'Ringkasan berita atau artikel akan tampil di sini.'
        );
    }, [props.metaDescription, props.excerpt, props.body]);

    const titlePixels = useMemo(() => estimateTitlePixels(displayTitle), [displayTitle]);
    const titlePercent = Math.min(100, Math.round((titlePixels / 600) * 100));
    const titleBarColor =
        titlePixels > 600
            ? 'bg-rose-500'
            : titlePixels >= 280
              ? 'bg-emerald-500'
              : 'bg-amber-500';

    const descLength = displayDescription.length;
    const descPercent = Math.min(100, Math.round((descLength / 160) * 100));
    const descBarColor =
        descLength > 160
            ? 'bg-rose-500'
            : descLength >= 110
              ? 'bg-emerald-500'
              : 'bg-amber-500';

    const formattedDate = useMemo(() => {
        if (!props.publishedAt) return null;
        const parsed = new Date(props.publishedAt);
        if (Number.isNaN(parsed.getTime())) return null;
        return parsed.toLocaleDateString('id-ID', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
        });
    }, [props.publishedAt]);

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-navy">
                        Pratinjau Google Search
                    </h3>
                    <p className="text-[11px] text-slate">
                        Simulasi tampilan di hasil pencarian. Google dapat menampilkan judul dan deskripsi berbeda sesuai kueri pengguna.
                    </p>
                </div>

                <div className="flex items-center gap-1.5" role="group" aria-label="Mode perangkat pratinjau Google">
                    <button
                        type="button"
                        onClick={() => setDevice('desktop')}
                        aria-pressed={device === 'desktop'}
                        className={cx(
                            'inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-control px-3 text-xs font-semibold transition-colors',
                            focusRing,
                            device === 'desktop'
                                ? 'bg-navy text-white'
                                : 'border border-line bg-white text-slate hover:text-navy'
                        )}
                    >
                        <Monitor className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Desktop</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => setDevice('mobile')}
                        aria-pressed={device === 'mobile'}
                        className={cx(
                            'inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-control px-3 text-xs font-semibold transition-colors',
                            focusRing,
                            device === 'mobile'
                                ? 'bg-navy text-white'
                                : 'border border-line bg-white text-slate hover:text-navy'
                        )}
                    >
                        <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Mobile</span>
                    </button>
                </div>
            </div>

            {/* Kotak Simulasi SERP */}
            <div
                className={cx(
                    'rounded-lg border border-line bg-white p-4 transition-all',
                    device === 'mobile' ? 'max-w-sm' : 'w-full'
                )}
            >
                <div className="flex items-center gap-2.5">
                    <img
                        src="/images/brand/favicon-32x32.png"
                        alt=""
                        width={24}
                        height={24}
                        className="h-6 w-6 rounded-full border border-line bg-white object-contain p-0.5"
                    />
                    <div className="min-w-0">
                        <p className="truncate text-xs font-medium text-ink">{SITE_NAME}</p>
                        <p className="truncate text-[11px] text-slate">{displayUrl}</p>
                    </div>
                </div>

                <p className="mt-2 line-clamp-2 text-lg font-medium leading-snug text-[#1a0dab]">
                    {displayTitle}
                </p>

                <p className="mt-1 line-clamp-3 text-xs leading-relaxed text-slate">
                    {formattedDate ? (
                        <span className="font-medium text-ink">{formattedDate} · </span>
                    ) : null}
                    {displayDescription}
                </p>
            </div>

            {/* Field Editable: SEO Title, Slug, Meta Description */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                    <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                        <label htmlFor="seo-title-input" className="text-xs font-semibold text-ink">
                            SEO Title
                        </label>
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={() => props.onSeoTitleChange(buildDefaultSeoTitle(props.title))}
                                className={cx(
                                    'inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-ocean hover:text-navy',
                                    focusRing
                                )}
                            >
                                <Wand2 className="h-3 w-3" aria-hidden="true" />
                                <span>Gunakan judul otomatis</span>
                            </button>
                            {props.seoTitle ? (
                                <button
                                    type="button"
                                    onClick={() => props.onSeoTitleChange('')}
                                    className={cx(
                                        'inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-slate hover:text-navy',
                                        focusRing
                                    )}
                                >
                                    <RotateCcw className="h-3 w-3" aria-hidden="true" />
                                    <span>Reset</span>
                                </button>
                            ) : null}
                        </div>
                    </div>
                    <Input
                        id="seo-title-input"
                        placeholder="Kosongkan untuk memakai judul konten + identitas NSA"
                        value={props.seoTitle}
                        onChange={(e) => props.onSeoTitleChange(e.target.value)}
                        error={props.errors.seo_title}
                        maxLength={255}
                    />
                    <div className="mt-1.5 space-y-1">
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-mist">
                            <div
                                className={cx('h-full transition-all', titleBarColor)}
                                style={{ width: `${titlePercent}%` }}
                            />
                        </div>
                        <p className="text-[11px] text-slate">
                            {displayTitle.length} karakter · estimasi {titlePixels} px (panduan ideal 280 sampai 580 px).
                        </p>
                    </div>
                </div>

                <div>
                    <div className="mb-1 flex items-center justify-between gap-2">
                        <label htmlFor="seo-slug-input" className="text-xs font-semibold text-ink">
                            Slug URL
                        </label>
                        {!props.isEdit ? (
                            <button
                                type="button"
                                onClick={() => props.onSlugChange(slugifyText(props.title))}
                                className={cx(
                                    'inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-ocean hover:text-navy',
                                    focusRing
                                )}
                            >
                                <Wand2 className="h-3 w-3" aria-hidden="true" />
                                <span>Buat dari judul</span>
                            </button>
                        ) : null}
                    </div>
                    <Input
                        id="seo-slug-input"
                        placeholder="otomatis-dari-judul-konten"
                        value={props.slug}
                        onChange={(e) => props.onSlugChange(e.target.value)}
                        error={props.errors.slug}
                        maxLength={255}
                    />
                    <p className="mt-1.5 truncate text-[11px] text-slate">
                        {props.isEdit
                            ? 'Untuk pos lama, hindari mengubah slug agar tautan yang sudah terindeks tidak putus.'
                            : 'Gunakan huruf kecil dan tanda hubung (-).'}
                    </p>
                </div>
            </div>

            <div>
                <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                    <label htmlFor="seo-meta-desc" className="text-xs font-semibold text-ink">
                        Meta Description
                    </label>
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() =>
                                props.onMetaDescriptionChange(
                                    buildNaturalExcerpt(props.excerpt, props.body)
                                )
                            }
                            className={cx(
                                'inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-ocean hover:text-navy',
                                focusRing
                            )}
                        >
                            <Wand2 className="h-3 w-3" aria-hidden="true" />
                            <span>Buat dari ringkasan</span>
                        </button>
                        {props.metaDescription ? (
                            <button
                                type="button"
                                onClick={() => props.onMetaDescriptionChange('')}
                                className={cx(
                                    'inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-slate hover:text-navy',
                                    focusRing
                                )}
                            >
                                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                                <span>Reset ke default</span>
                            </button>
                        ) : null}
                    </div>
                </div>
                <Textarea
                    id="seo-meta-desc"
                    placeholder="Kosongkan untuk memakai ringkasan atau paragraf pembuka secara otomatis..."
                    value={props.metaDescription}
                    onChange={(e) => props.onMetaDescriptionChange(e.target.value)}
                    error={props.errors.meta_description}
                    rows={2}
                    maxLength={500}
                />
                <div className="mt-1.5 space-y-1">
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-mist">
                        <div
                            className={cx('h-full transition-all', descBarColor)}
                            style={{ width: `${descPercent}%` }}
                        />
                    </div>
                    <p className="text-[11px] text-slate">
                        {descLength}/160 karakter (panduan editorial: 120 sampai 155 karakter).
                    </p>
                </div>
            </div>
        </div>
    );
}
