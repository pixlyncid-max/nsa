import Card from '@/Components/ui/Card';
import Input from '@/Components/ui/Input';
import { useSeoAnalysis } from '@/hooks/useSeoAnalysis';
import { cx } from '@/lib/cx';
import { focusRing } from '@/lib/ui';
import { SITE_ORIGIN, slugifyText } from '@/services/seo/seoMetadata';
import type { SeoAnalysisReport } from '@/services/seo/types';
import {
    BookOpen,
    ChevronDown,
    ChevronUp,
    Code2,
    Loader2,
    Newspaper,
    Search,
    Settings2,
    Share2,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import AssessmentAccordion from './AssessmentAccordion';
import GoogleNewsTab from './GoogleNewsTab';
import SchemaTab from './SchemaTab';
import SearchPreview from './SearchPreview';
import SeoAdvancedTab from './SeoAdvancedTab';
import SeoIndicator from './SeoIndicator';
import SocialPreview from './SocialPreview';

export interface SeoPanelProps {
    postId?: number | null;
    isEdit: boolean;
    canManageAdvancedSeo: boolean;
    type: string;
    categoryName: string;
    title: string;
    seoTitle: string;
    onSeoTitleChange: (val: string) => void;
    slug: string;
    onSlugChange: (val: string) => void;
    canonicalUrl: string;
    onCanonicalUrlChange: (val: string) => void;
    excerpt: string;
    metaDescription: string;
    onMetaDescriptionChange: (val: string) => void;
    body: string;
    tags: string;
    onTagsChange: (val: string) => void;
    focusKeyphrase: string;
    onFocusKeyphraseChange: (val: string) => void;
    relatedKeyphrases: string[];
    onRelatedKeyphrasesChange: (val: string[]) => void;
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
    robotsIndex: boolean;
    onRobotsIndexChange: (val: boolean) => void;
    robotsFollow: boolean;
    onRobotsFollowChange: (val: boolean) => void;
    robotsAdvanced: string;
    onRobotsAdvancedChange: (val: string) => void;
    schemaType: 'NewsArticle' | 'Article' | 'BlogPosting';
    onSchemaTypeChange: (val: 'NewsArticle' | 'Article' | 'BlogPosting') => void;
    breadcrumbTitle: string;
    onBreadcrumbTitleChange: (val: string) => void;
    status: string;
    publishedAt: string;
    errors: Record<string, string>;
    onReportChange?: (report: SeoAnalysisReport) => void;
}

type TabKey = 'seo' | 'readability' | 'social' | 'schema' | 'news' | 'advanced';

export default function SeoPanel(props: SeoPanelProps) {
    const [open, setOpen] = useState(true);
    const [activeTab, setActiveTab] = useState<TabKey>('seo');
    const [relatedInput, setRelatedInput] = useState(props.relatedKeyphrases.join(', '));

    const computedSlug = useMemo(
        () => slugifyText(props.slug || props.title || 'judul-konten'),
        [props.slug, props.title]
    );
    const routePrefix = props.type === 'news' ? '/berita' : '/artikel';
    const langPrefix = props.contentLanguage === 'en' ? '/en' : '';
    const defaultCanonicalUrl = `${SITE_ORIGIN}${langPrefix}${routePrefix}/${computedSlug || 'judul-konten'}`;
    const effectiveCanonical = props.canonicalUrl.trim() || defaultCanonicalUrl;
    const normalizedLang: 'id' | 'en' = props.contentLanguage === 'en' ? 'en' : 'id';

    const { report, analyzing } = useSeoAnalysis({
        postId: props.postId,
        title: props.title,
        seoTitle: props.seoTitle,
        slug: computedSlug,
        metaDescription: props.metaDescription,
        excerpt: props.excerpt,
        body: props.body,
        focusKeyphrase: props.focusKeyphrase,
        relatedKeyphrases: props.relatedKeyphrases,
        contentLanguage: normalizedLang,
        coverPreview: props.coverPreview,
        coverAlt: props.coverAlt,
        canonicalUrl: effectiveCanonical,
    });

    const { onReportChange } = props;
    useEffect(() => {
        onReportChange?.(report);
    }, [report, onReportChange]);

    const summaryCounts = useMemo(() => {
        const all = [...report.seoItems, ...report.readabilityItems];
        return {
            red: all.filter((i) => i.status === 'red').length,
            orange: all.filter((i) => i.status === 'orange').length,
            green: all.filter((i) => i.status === 'green').length,
        };
    }, [report.seoItems, report.readabilityItems]);

    const handleJumpToField = (fieldId: string, tab?: TabKey) => {
        if (tab && tab !== activeTab) {
            setActiveTab(tab);
        }
        window.requestAnimationFrame(() => {
            const el = document.getElementById(fieldId);
            if (el) {
                el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                el.focus();
            }
        });
    };

    const tabs: Array<{ key: TabKey; label: string; Icon: typeof Search }> = [
        { key: 'seo', label: 'SEO', Icon: Search },
        { key: 'readability', label: 'Keterbacaan', Icon: BookOpen },
        { key: 'social', label: 'Media Sosial', Icon: Share2 },
        { key: 'schema', label: 'Schema', Icon: Code2 },
        { key: 'news', label: 'Google News', Icon: Newspaper },
        { key: 'advanced', label: 'Lanjutan', Icon: Settings2 },
    ];

    return (
        <Card padding="none" className="overflow-hidden">
            {/* Header Panel */}
            <button
                type="button"
                onClick={() => setOpen((prev) => !prev)}
                aria-expanded={open}
                className={cx(
                    'flex w-full cursor-pointer flex-wrap items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-mist/40',
                    focusRing
                )}
            >
                <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-ocean/10 text-ocean">
                        <Search className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div>
                        <div className="flex flex-wrap items-center gap-2">
                            <h2 className="font-display text-base font-bold text-navy">
                                Analisis SEO &amp; Keterbacaan
                            </h2>
                            {analyzing ? (
                                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-ocean">
                                    <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                                    <span>Menganalisis...</span>
                                </span>
                            ) : null}
                        </div>
                        <p className="text-xs text-slate">
                            {summaryCounts.red} masalah · {summaryCounts.orange} rekomendasi · {summaryCounts.green} hasil baik
                            {report.analyzedAt ? ` · diperbarui ${report.analyzedAt}` : ''}
                        </p>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <SeoIndicator
                        status={report.seoStatus}
                        label="SEO"
                        score={report.seoScore}
                        compact
                    />
                    <SeoIndicator
                        status={report.readabilityStatus}
                        label="Keterbacaan"
                        score={report.readabilityScore}
                        compact
                    />
                    {open ? (
                        <ChevronUp className="h-4 w-4 text-slate" aria-hidden="true" />
                    ) : (
                        <ChevronDown className="h-4 w-4 text-slate" aria-hidden="true" />
                    )}
                </div>
            </button>

            {open && (
                <div className="border-t border-line">
                    {/* Navigasi Tab */}
                    <div
                        role="tablist"
                        aria-label="Pengaturan dan Analisis SEO"
                        className="flex flex-wrap gap-1 border-b border-line bg-mist/40 px-4 py-2.5"
                    >
                        {tabs.map(({ key, label, Icon }) => (
                            <button
                                key={key}
                                type="button"
                                role="tab"
                                aria-selected={activeTab === key}
                                onClick={() => setActiveTab(key)}
                                className={cx(
                                    'inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-control px-3 text-xs font-semibold transition-colors',
                                    focusRing,
                                    activeTab === key
                                        ? 'bg-navy text-white'
                                        : 'text-slate hover:bg-white hover:text-navy'
                                )}
                            >
                                <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                <span>{label}</span>
                            </button>
                        ))}
                    </div>

                    <div className="p-5 sm:p-6">
                        {activeTab === 'seo' && (
                            <div className="space-y-6">
                                {/* Focus Keyphrase & Bahasa */}
                                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                                    <div className="md:col-span-2">
                                        <Input
                                            id="seo-focus-keyphrase"
                                            label="Focus Keyphrase (Frasa Kunci Utama)"
                                            placeholder="Contoh: budidaya ikan air tawar"
                                            value={props.focusKeyphrase}
                                            onChange={(e) => props.onFocusKeyphraseChange(e.target.value)}
                                            error={props.errors.focus_keyphrase}
                                            maxLength={255}
                                        />
                                        <p className="mt-1 text-[11px] text-slate">
                                            Masukkan topik utama yang ingin ditemukan pembaca di Google.
                                        </p>
                                    </div>

                                    <div>
                                        <label
                                            htmlFor="seo-content-lang"
                                            className="mb-1 block text-xs font-semibold text-ink"
                                        >
                                            Bahasa Konten
                                        </label>
                                        <select
                                            id="seo-content-lang"
                                            value={props.contentLanguage}
                                            onChange={(e) => props.onContentLanguageChange(e.target.value)}
                                            className="h-11 w-full cursor-pointer rounded-control border border-line bg-white px-3 text-sm text-ink focus:border-ocean focus:outline-none focus:ring-2 focus:ring-ocean/15"
                                        >
                                            <option value="id">Bahasa Indonesia (id-ID)</option>
                                            <option value="en">English (en)</option>
                                        </select>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                    <Input
                                        id="seo-related-keyphrases"
                                        label="Frasa Kunci Terkait / Sinonim (Opsional, pisahkan koma)"
                                        placeholder="Contoh: akuakultur berkelanjutan, kolam bioflok"
                                        value={relatedInput}
                                        onChange={(e) => {
                                            setRelatedInput(e.target.value);
                                            const parsed = e.target.value
                                                .split(',')
                                                .map((s) => s.trim())
                                                .filter(Boolean);
                                            props.onRelatedKeyphrasesChange(parsed);
                                        }}
                                        maxLength={500}
                                    />
                                    <Input
                                        id="seo-tags-input"
                                        label="Tag / Kata Kunci Berita (pisahkan koma)"
                                        placeholder="Contoh: budidaya ikan, perikanan, samarinda"
                                        value={props.tags}
                                        onChange={(e) => props.onTagsChange(e.target.value)}
                                        error={props.errors.tags}
                                        maxLength={500}
                                    />
                                </div>

                                {/* Google Search Preview + SEO Title / Slug / Meta Description */}
                                <div className="border-t border-line pt-5">
                                    <SearchPreview
                                        isEdit={props.isEdit}
                                        type={props.type}
                                        title={props.title}
                                        seoTitle={props.seoTitle}
                                        onSeoTitleChange={props.onSeoTitleChange}
                                        slug={props.slug}
                                        onSlugChange={props.onSlugChange}
                                        excerpt={props.excerpt}
                                        body={props.body}
                                        metaDescription={props.metaDescription}
                                        onMetaDescriptionChange={props.onMetaDescriptionChange}
                                        contentLanguage={props.contentLanguage}
                                        publishedAt={props.publishedAt}
                                        canonicalUrl={effectiveCanonical}
                                        errors={props.errors}
                                    />
                                </div>

                                {/* Atribusi Gambar & Sumber */}
                                <div className="grid grid-cols-1 gap-4 border-t border-line pt-5 md:grid-cols-3">
                                    <Input
                                        id="seo-cover-alt"
                                        label="Alt Text Foto Sampul"
                                        placeholder="Deskripsi singkat isi foto"
                                        value={props.coverAlt}
                                        onChange={(e) => props.onCoverAltChange(e.target.value)}
                                        error={props.errors.cover_alt}
                                        maxLength={255}
                                    />
                                    <Input
                                        label="Keterangan Foto (Caption)"
                                        placeholder="Contoh: Kolam bioflok binaan NSA"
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

                                {/* Hasil Analisis SEO */}
                                <div className="space-y-3 border-t border-line pt-5">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <h3 className="text-xs font-bold uppercase tracking-wider text-navy">
                                            Hasil Analisis SEO ({report.analyzerVersion})
                                        </h3>
                                        <SeoIndicator
                                            status={report.seoStatus}
                                            score={report.seoScore}
                                            compact
                                        />
                                    </div>
                                    <AssessmentAccordion
                                        items={report.seoItems}
                                        onJumpToField={handleJumpToField}
                                    />
                                </div>
                            </div>
                        )}

                        {activeTab === 'readability' && (
                            <div className="space-y-5">
                                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                                    <div className="rounded-lg border border-line bg-mist/40 p-3">
                                        <p className="text-[11px] font-medium text-slate">Jumlah Kata</p>
                                        <p className="mt-0.5 text-lg font-bold text-navy">
                                            {report.metrics.wordCount}
                                        </p>
                                    </div>
                                    <div className="rounded-lg border border-line bg-mist/40 p-3">
                                        <p className="text-[11px] font-medium text-slate">Estimasi Baca</p>
                                        <p className="mt-0.5 text-lg font-bold text-navy">
                                            {report.metrics.readingTimeMinutes} menit
                                        </p>
                                    </div>
                                    <div className="rounded-lg border border-line bg-mist/40 p-3">
                                        <p className="text-[11px] font-medium text-slate">Paragraf</p>
                                        <p className="mt-0.5 text-lg font-bold text-navy">
                                            {report.metrics.paragraphCount}
                                        </p>
                                    </div>
                                    <div className="rounded-lg border border-line bg-mist/40 p-3">
                                        <p className="text-[11px] font-medium text-slate">Subjudul (H2/H3)</p>
                                        <p className="mt-0.5 text-lg font-bold text-navy">
                                            {report.metrics.h2Count + report.metrics.h3Count}
                                        </p>
                                    </div>
                                </div>

                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <h3 className="text-xs font-bold uppercase tracking-wider text-navy">
                                        Analisis Keterbacaan ({normalizedLang === 'id' ? 'Bahasa Indonesia' : 'English'})
                                    </h3>
                                    <SeoIndicator
                                        status={report.readabilityStatus}
                                        score={report.readabilityScore}
                                        compact
                                    />
                                </div>

                                <AssessmentAccordion
                                    items={report.readabilityItems}
                                    onJumpToField={handleJumpToField}
                                />
                            </div>
                        )}

                        {activeTab === 'social' && (
                            <SocialPreview
                                title={props.title}
                                seoTitle={props.seoTitle}
                                excerpt={props.excerpt}
                                body={props.body}
                                metaDescription={props.metaDescription}
                                coverPreview={props.coverPreview}
                                coverAlt={props.coverAlt}
                                ogTitle={props.ogTitle}
                                onOgTitleChange={props.onOgTitleChange}
                                ogDescription={props.ogDescription}
                                onOgDescriptionChange={props.onOgDescriptionChange}
                                ogImagePreview={props.ogImagePreview}
                                onOgImageFileChange={props.onOgImageFileChange}
                                twitterTitle={props.twitterTitle}
                                onTwitterTitleChange={props.onTwitterTitleChange}
                                twitterDescription={props.twitterDescription}
                                onTwitterDescriptionChange={props.onTwitterDescriptionChange}
                                twitterImagePreview={props.twitterImagePreview}
                                onTwitterImageFileChange={props.onTwitterImageFileChange}
                                errors={props.errors}
                            />
                        )}

                        {activeTab === 'schema' && (
                            <SchemaTab
                                type={props.type}
                                schemaType={props.schemaType}
                                onSchemaTypeChange={props.onSchemaTypeChange}
                                canonicalUrl={effectiveCanonical}
                                title={props.title}
                                seoTitle={props.seoTitle}
                                metaDescription={props.metaDescription}
                                excerpt={props.excerpt}
                                coverPreview={props.coverPreview}
                                publisherName={props.publisherName}
                                publishedAt={props.publishedAt}
                                categoryName={props.categoryName}
                                tags={props.tags}
                                contentLanguage={props.contentLanguage}
                                breadcrumbTitle={props.breadcrumbTitle}
                            />
                        )}

                        {activeTab === 'news' && (
                            <GoogleNewsTab
                                type={props.type}
                                title={props.title}
                                body={props.body}
                                publisherName={props.publisherName}
                                publishedAt={props.publishedAt}
                                coverPreview={props.coverPreview}
                                coverDimensions={props.coverDimensions}
                                contentLanguage={props.contentLanguage}
                                canonicalUrl={effectiveCanonical}
                                schemaType={props.schemaType}
                                robotsIndex={props.robotsIndex}
                                status={props.status}
                            />
                        )}

                        {activeTab === 'advanced' && (
                            <SeoAdvancedTab
                                canManageAdvancedSeo={props.canManageAdvancedSeo}
                                robotsIndex={props.robotsIndex}
                                onRobotsIndexChange={props.onRobotsIndexChange}
                                robotsFollow={props.robotsFollow}
                                onRobotsFollowChange={props.onRobotsFollowChange}
                                robotsAdvanced={props.robotsAdvanced}
                                onRobotsAdvancedChange={props.onRobotsAdvancedChange}
                                canonicalUrl={props.canonicalUrl}
                                onCanonicalUrlChange={props.onCanonicalUrlChange}
                                defaultCanonicalUrl={defaultCanonicalUrl}
                                breadcrumbTitle={props.breadcrumbTitle}
                                onBreadcrumbTitleChange={props.onBreadcrumbTitleChange}
                                errors={props.errors}
                            />
                        )}
                    </div>
                </div>
            )}
        </Card>
    );
}
