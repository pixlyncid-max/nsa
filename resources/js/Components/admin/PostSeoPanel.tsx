import Card from '@/Components/ui/Card';
import Input from '@/Components/ui/Input';
import Textarea from '@/Components/ui/Textarea';
import { cx } from '@/lib/cx';
import {
    AlertTriangle,
    CheckCircle2,
    ChevronDown,
    ChevronUp,
    Globe,
    Newspaper,
    Search,
    Share2,
    Sparkles,
    XCircle,
} from 'lucide-react';
import { useMemo, useState } from 'react';

export interface PostSeoPanelProps {
    isEdit: boolean;
    type: string;
    title: string;
    seoTitle: string;
    onSeoTitleChange: (val: string) => void;
    slug: string;
    onSlugChange: (val: string) => void;
    excerpt: string;
    metaDescription: string;
    onMetaDescriptionChange: (val: string) => void;
    body: string;
    tags: string;
    onTagsChange: (val: string) => void;
    contentLanguage: string;
    onContentLanguageChange: (val: string) => void;
    publisherName: string;
    sourceName: string;
    onSourceNameChange: (val: string) => void;
    sourceUrl: string;
    onSourceUrlChange: (val: string) => void;
    coverPreview: string | null;
    coverDimensions: { width: number; height: number } | null;
    coverAlt: string;
    onCoverAltChange: (val: string) => void;
    coverCaption: string;
    onCoverCaptionChange: (val: string) => void;
    coverCredit: string;
    onCoverCreditChange: (val: string) => void;
    status: string;
    publishedAt: string;
    errors: Record<string, string>;
}

type CheckLevel = 'green' | 'yellow' | 'red';

interface ReadinessItem {
    label: string;
    level: CheckLevel;
    required: boolean;
    detail: string;
}

function slugifyText(value: string): string {
    return value
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9\s-]/g, '')
        .trim()
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-');
}

function stripHtml(html: string): string {
    return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

export default function PostSeoPanel(props: PostSeoPanelProps) {
    const [open, setOpen] = useState(false);
    const [previewTab, setPreviewTab] = useState<'google' | 'social' | 'news'>('google');

    const computedSlug = useMemo(
        () => slugifyText(props.slug || props.title || 'judul-berita'),
        [props.slug, props.title]
    );
    const routePrefix = props.type === 'news' ? '/berita' : '/artikel';
    const langPrefix = props.contentLanguage === 'en' ? '/en' : '';
    const canonicalUrl = `https://nsa.or.id${langPrefix}${routePrefix}/${computedSlug || 'judul-berita'}`;

    const effectiveTitle = (props.seoTitle || props.title || 'Judul Berita NSA').trim();
    const plainBody = useMemo(() => stripHtml(props.body), [props.body]);
    const effectiveDesc = useMemo(() => {
        const raw = (props.metaDescription || props.excerpt || plainBody || '').trim();
        return raw.length > 160 ? `${raw.slice(0, 157)}...` : raw;
    }, [props.metaDescription, props.excerpt, plainBody]);

    const checks: ReadinessItem[] = useMemo(() => {
        const hasTitle = props.title.trim().length > 0;
        const hasBody = plainBody.length > 0;
        const hasMetaDesc = (props.metaDescription || props.excerpt).trim().length >= 50;
        const hasCover = Boolean(props.coverPreview);
        const dim = props.coverDimensions;
        const coverMeets1200 = dim ? dim.width >= 1200 : hasCover;
        const hasAuthor = props.publisherName.trim().length > 0;
        const isPublishedOrValidSchedule =
            props.status === 'published' ||
            (props.status === 'scheduled' && Boolean(props.publishedAt));
        const isNews = props.type === 'news';

        let newsSitemapDetail = 'Masuk /news-sitemap.xml setelah terbit (usia <= 48 jam).';
        let newsSitemapLevel: CheckLevel = 'green';
        if (!isNews) {
            newsSitemapLevel = 'yellow';
            newsSitemapDetail = 'Tipe Artikel Edukasi tidak dimasukkan ke news-sitemap.xml (hanya sitemap utama).';
        } else if (props.status === 'draft') {
            newsSitemapLevel = 'yellow';
            newsSitemapDetail = 'Berstatus Draf — belum masuk news-sitemap.xml hingga diterbitkan.';
        } else if (props.status === 'scheduled') {
            newsSitemapLevel = 'yellow';
            newsSitemapDetail = 'Terjadwal — masuk news-sitemap.xml otomatis saat waktu terbit tiba.';
        }

        return [
            {
                label: 'Judul berita tersedia',
                level: hasTitle ? 'green' : 'red',
                required: true,
                detail: hasTitle ? 'Judul utama terisi.' : 'Judul wajib diisi.',
            },
            {
                label: 'Isi konten & Structured Data (NewsArticle)',
                level: hasBody ? 'green' : 'red',
                required: true,
                detail: hasBody
                    ? 'JSON-LD NewsArticle & BreadcrumbList akan dibuat otomatis.'
                    : 'Isi konten masih kosong.',
            },
            {
                label: 'Canonical URL valid',
                level: computedSlug ? 'green' : 'red',
                required: true,
                detail: canonicalUrl,
            },
            {
                label: 'Status indexability',
                level: props.status === 'published' ? 'green' : 'yellow',
                required: false,
                detail:
                    props.status === 'published'
                        ? 'Index, Follow (publik).'
                        : 'Belum publik (draft/terjadwal).',
            },
            {
                label: 'Status kelayakan masuk news-sitemap.xml',
                level: newsSitemapLevel,
                required: false,
                detail: newsSitemapDetail,
            },
            {
                label: 'Meta description tersedia (50–160 karakter)',
                level: hasMetaDesc ? 'green' : 'yellow',
                required: false,
                detail: hasMetaDesc
                    ? `${effectiveDesc.length} karakter.`
                    : 'Disarankan mengisi Ringkasan atau Meta Description 50–160 karakter.',
            },
            {
                label: 'Gambar utama (Foto Sampul) tersedia',
                level: hasCover ? 'green' : 'yellow',
                required: false,
                detail: hasCover
                    ? 'Foto sampul tersedia untuk Open Graph & Discover.'
                    : 'Disarankan menambahkan foto sampul agar tampil maksimal di WhatsApp & Google Discover.',
            },
            {
                label: 'Resolusi gambar memenuhi rekomendasi (>= 1200 px)',
                level: !hasCover ? 'yellow' : coverMeets1200 ? 'green' : 'yellow',
                required: false,
                detail: dim
                    ? `${dim.width} × ${dim.height} px${dim.width < 1200 ? ' (disarankan lebar minimal 1200 px untuk Google Discover)' : ' (memenuhi rekomendasi)'}.`
                    : hasCover
                      ? 'Menggunakan gambar tersimpan (unggah baru untuk cek resolusi lokal).'
                      : 'Belum ada gambar dipilih.',
            },
            {
                label: 'Nama penulis / redaksi tersedia',
                level: hasAuthor ? 'green' : 'yellow',
                required: false,
                detail: hasAuthor
                    ? props.publisherName
                    : 'Kosong — akan menggunakan identitas organisasi NSA secara default.',
            },
            {
                label: 'Tanggal publikasi valid',
                level: isPublishedOrValidSchedule ? 'green' : 'yellow',
                required: false,
                detail: isPublishedOrValidSchedule
                    ? 'Format ISO 8601 zona waktu Asia/Makassar (+08:00).'
                    : 'Menunggu publikasi.',
            },
        ];
    }, [
        props.title,
        plainBody,
        props.metaDescription,
        props.excerpt,
        props.coverPreview,
        props.coverDimensions,
        props.publisherName,
        props.status,
        props.publishedAt,
        props.type,
        computedSlug,
        canonicalUrl,
        effectiveDesc,
    ]);

    const greenCount = checks.filter((c) => c.level === 'green').length;
    const redCount = checks.filter((c) => c.level === 'red').length;

    return (
        <Card className="overflow-hidden">
            <button
                type="button"
                onClick={() => setOpen((prev) => !prev)}
                aria-expanded={open}
                className="flex w-full cursor-pointer items-center justify-between gap-4 px-6 py-4 text-left transition-colors hover:bg-mist/40"
            >
                <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-ocean/10 text-ocean">
                        <Search className="h-4 w-4" />
                    </div>
                    <div>
                        <h2 className="font-display text-base font-bold text-navy">
                            SEO &amp; Google News
                        </h2>
                        <p className="text-xs text-slate">
                            Pengaturan metadata, canonical, kredit foto, preview &amp; kesiapan teknis
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-3">
                    <span
                        className={cx(
                            'rounded-full px-2.5 py-1 text-[11px] font-bold',
                            redCount > 0
                                ? 'bg-danger/10 text-danger'
                                : 'bg-emerald-500/10 text-emerald-700'
                        )}
                    >
                        {greenCount}/{checks.length} Siap
                    </span>
                    {open ? (
                        <ChevronUp className="h-4 w-4 text-slate" />
                    ) : (
                        <ChevronDown className="h-4 w-4 text-slate" />
                    )}
                </div>
            </button>

            {open && (
                <div className="space-y-6 border-t border-line p-6">
                    {/* Bagian 1: Field Metadata SEO */}
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        <div>
                            <div className="mb-1 flex items-center justify-between">
                                <label
                                    htmlFor="seo-title-input"
                                    className="text-xs font-semibold text-ink"
                                >
                                    SEO Title (Opsional)
                                </label>
                                <button
                                    type="button"
                                    onClick={() => props.onSeoTitleChange(props.title.slice(0, 70))}
                                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-ocean hover:text-navy"
                                >
                                    <Sparkles className="h-3 w-3" />
                                    Ambil dari Judul
                                </button>
                            </div>
                            <Input
                                id="seo-title-input"
                                placeholder="Kosongkan untuk menggunakan judul berita"
                                value={props.seoTitle}
                                onChange={(e) => props.onSeoTitleChange(e.target.value)}
                                error={props.errors.seo_title}
                                maxLength={255}
                            />
                            <p className="mt-1 text-[11px] text-slate">
                                Panjang judul tampil: {effectiveTitle.length} karakter (disarankan maks. 60–70).
                            </p>
                        </div>

                        <div>
                            <div className="mb-1 flex items-center justify-between">
                                <label
                                    htmlFor="seo-slug-input"
                                    className="text-xs font-semibold text-ink"
                                >
                                    Slug URL
                                </label>
                                <button
                                    type="button"
                                    onClick={() => props.onSlugChange(slugifyText(props.title))}
                                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-ocean hover:text-navy"
                                >
                                    <Sparkles className="h-3 w-3" />
                                    Buat dari Judul
                                </button>
                            </div>
                            <Input
                                id="seo-slug-input"
                                placeholder="otomatis-dari-judul-berita"
                                value={props.slug}
                                onChange={(e) => props.onSlugChange(e.target.value)}
                                error={props.errors.slug}
                                maxLength={255}
                            />
                            <p className="mt-1 truncate text-[11px] text-slate">
                                Canonical: <span className="font-mono">{canonicalUrl}</span>
                                {props.isEdit ? ' (ubah slug hanya jika diperlukan agar URL terindeks tidak putus)' : ''}
                            </p>
                        </div>
                    </div>

                    <div>
                        <div className="mb-1 flex items-center justify-between">
                            <label
                                htmlFor="seo-meta-desc"
                                className="text-xs font-semibold text-ink"
                            >
                                Meta Description (Opsional)
                            </label>
                            <button
                                type="button"
                                onClick={() =>
                                    props.onMetaDescriptionChange(
                                        (props.excerpt || plainBody).slice(0, 160)
                                    )
                                }
                                className="inline-flex items-center gap-1 text-[11px] font-semibold text-ocean hover:text-navy"
                            >
                                <Sparkles className="h-3 w-3" />
                                Ambil dari Ringkasan
                            </button>
                        </div>
                        <Textarea
                            id="seo-meta-desc"
                            placeholder="Kosongkan untuk mengambil otomatis dari ringkasan atau paragraf awal..."
                            value={props.metaDescription}
                            onChange={(e) => props.onMetaDescriptionChange(e.target.value)}
                            error={props.errors.meta_description}
                            rows={2}
                            maxLength={500}
                        />
                        <p className="mt-1 text-[11px] text-slate">
                            Tampil di Google Search &amp; WhatsApp: {effectiveDesc.length}/160 karakter.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        <Input
                            label="Tag / Kata Kunci (pisahkan dengan koma)"
                            placeholder="Contoh: budidaya ikan, akuakultur, samarinda"
                            value={props.tags}
                            onChange={(e) => props.onTagsChange(e.target.value)}
                            error={props.errors.tags}
                            maxLength={500}
                        />
                        <div>
                            <label
                                htmlFor="seo-content-lang"
                                className="mb-1 block text-xs font-semibold text-ink"
                            >
                                Bahasa Utama Konten
                            </label>
                            <select
                                id="seo-content-lang"
                                value={props.contentLanguage}
                                onChange={(e) => props.onContentLanguageChange(e.target.value)}
                                className="h-11 w-full cursor-pointer rounded-control border border-line bg-white px-3 text-sm text-ink focus:border-ocean focus:outline-none focus:ring-2 focus:ring-ocean/15"
                            >
                                <option value="id">Bahasa Indonesia (id)</option>
                                <option value="en">English (en)</option>
                            </select>
                        </div>
                    </div>

                    {/* Bagian 2: Atribusi Gambar & Sumber Berita */}
                    <div className="grid grid-cols-1 gap-4 border-t border-line pt-4 md:grid-cols-3">
                        <Input
                            label="Alt Text Foto Sampul"
                            placeholder="Deskripsi singkat isi foto"
                            value={props.coverAlt}
                            onChange={(e) => props.onCoverAltChange(e.target.value)}
                            error={props.errors.cover_alt}
                            maxLength={255}
                        />
                        <Input
                            label="Keterangan Foto (Caption)"
                            placeholder="Contoh: Suasana kolam bioflok di Samarinda"
                            value={props.coverCaption}
                            onChange={(e) => props.onCoverCaptionChange(e.target.value)}
                            error={props.errors.cover_caption}
                            maxLength={500}
                        />
                        <Input
                            label="Kredit Foto"
                            placeholder="Contoh: Dok. Humas NSA"
                            value={props.coverCredit}
                            onChange={(e) => props.onCoverCreditChange(e.target.value)}
                            error={props.errors.cover_credit}
                            maxLength={255}
                        />
                    </div>

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        <Input
                            label="Sumber / Referensi Berita (Opsional)"
                            placeholder="Contoh: KKP RI, Tim Lapangan NSA"
                            value={props.sourceName}
                            onChange={(e) => props.onSourceNameChange(e.target.value)}
                            error={props.errors.source_name}
                            maxLength={255}
                        />
                        <Input
                            label="URL Sumber Berita (Opsional)"
                            type="url"
                            placeholder="https://..."
                            value={props.sourceUrl}
                            onChange={(e) => props.onSourceUrlChange(e.target.value)}
                            error={props.errors.source_url}
                            maxLength={500}
                        />
                    </div>

                    {/* Bagian 3: Simulasi Preview */}
                    <div className="border-t border-line pt-4">
                        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-bold uppercase tracking-wider text-navy">
                                Simulasi Tampilan
                            </span>
                            <div className="flex gap-1.5">
                                <button
                                    type="button"
                                    onClick={() => setPreviewTab('google')}
                                    className={cx(
                                        'inline-flex items-center gap-1.5 rounded-control px-3 py-1.5 text-xs font-semibold transition-colors',
                                        previewTab === 'google'
                                            ? 'bg-navy text-white'
                                            : 'bg-mist text-slate hover:text-navy'
                                    )}
                                >
                                    <Globe className="h-3.5 w-3.5" />
                                    Google Search
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setPreviewTab('social')}
                                    className={cx(
                                        'inline-flex items-center gap-1.5 rounded-control px-3 py-1.5 text-xs font-semibold transition-colors',
                                        previewTab === 'social'
                                            ? 'bg-navy text-white'
                                            : 'bg-mist text-slate hover:text-navy'
                                    )}
                                >
                                    <Share2 className="h-3.5 w-3.5" />
                                    WhatsApp / Sosial
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setPreviewTab('news')}
                                    className={cx(
                                        'inline-flex items-center gap-1.5 rounded-control px-3 py-1.5 text-xs font-semibold transition-colors',
                                        previewTab === 'news'
                                            ? 'bg-navy text-white'
                                            : 'bg-mist text-slate hover:text-navy'
                                    )}
                                >
                                    <Newspaper className="h-3.5 w-3.5" />
                                    Google News
                                </button>
                            </div>
                        </div>

                        {previewTab === 'google' && (
                            <div className="rounded-lg border border-line bg-white p-4">
                                <p className="truncate text-xs text-slate">{canonicalUrl}</p>
                                <p className="mt-0.5 text-base font-semibold text-[#1a0dab]">
                                    {effectiveTitle} | NSA
                                </p>
                                <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate">
                                    {effectiveDesc || 'Ringkasan berita akan tampil di sini.'}
                                </p>
                            </div>
                        )}

                        {previewTab === 'social' && (
                            <div className="max-w-md overflow-hidden rounded-lg border border-line bg-mist/40">
                                {props.coverPreview ? (
                                    <img
                                        src={props.coverPreview}
                                        alt={props.coverAlt || effectiveTitle}
                                        className="aspect-[1200/630] w-full object-cover"
                                    />
                                ) : (
                                    <div className="flex aspect-[1200/630] w-full items-center justify-center bg-mist text-xs text-slate">
                                        Belum ada foto sampul (1200×630)
                                    </div>
                                )}
                                <div className="bg-white p-3">
                                    <p className="text-sm font-bold text-navy line-clamp-2">
                                        {effectiveTitle}
                                    </p>
                                    <p className="mt-1 text-xs text-slate line-clamp-2">
                                        {effectiveDesc || 'Ringkasan berita untuk WhatsApp.'}
                                    </p>
                                    <p className="mt-1 text-[11px] text-slate/80">nsa.or.id</p>
                                </div>
                            </div>
                        )}

                        {previewTab === 'news' && (
                            <div className="flex max-w-lg items-start justify-between gap-4 rounded-lg border border-line bg-white p-4">
                                <div className="min-w-0 flex-1">
                                    <p className="text-[11px] font-bold text-ocean">
                                        Nusantara Sustainable Aquatic
                                    </p>
                                    <p className="mt-1 text-sm font-bold text-navy line-clamp-2">
                                        {props.title || 'Judul Berita NSA'}
                                    </p>
                                    <p className="mt-2 text-[11px] text-slate">
                                        {props.publisherName || 'Redaksi NSA'} · Baru saja
                                    </p>
                                </div>
                                {props.coverPreview ? (
                                    <img
                                        src={props.coverPreview}
                                        alt={props.coverAlt || effectiveTitle}
                                        className="h-20 w-24 shrink-0 rounded-lg object-cover"
                                    />
                                ) : null}
                            </div>
                        )}
                    </div>

                    {/* Bagian 4: Indikator Kesiapan Teknis & Rekomendasi SEO */}
                    <div className="border-t border-line pt-4">
                        <p className="mb-3 text-xs font-bold uppercase tracking-wider text-navy">
                            Indikator Kesiapan SEO &amp; Google News
                        </p>
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                            {checks.map((item) => (
                                <div
                                    key={item.label}
                                    className="flex items-start gap-2.5 rounded-lg border border-line bg-mist/30 p-2.5 text-xs"
                                >
                                    {item.level === 'green' && (
                                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                                    )}
                                    {item.level === 'yellow' && (
                                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                                    )}
                                    {item.level === 'red' && (
                                        <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger" />
                                    )}
                                    <div className="min-w-0">
                                        <p className="font-semibold text-navy">
                                            {item.label}{' '}
                                            <span className="text-[10px] font-normal text-slate">
                                                ({item.required ? 'Wajib' : 'Rekomendasi'})
                                            </span>
                                        </p>
                                        <p className="truncate text-[11px] text-slate">{item.detail}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                        <p className="mt-2 text-[11px] text-slate">
                            Catatan: Rekomendasi kuning tidak menghalangi publikasi berita. Kelayakan tampil di Google News ditentukan oleh evaluasi kualitas editorial Google.
                        </p>
                    </div>
                </div>
            )}
        </Card>
    );
}
