import AdminLayout from '@/Layouts/AdminLayout';
import Button from '@/Components/ui/Button';
import Card from '@/Components/ui/Card';
import Input from '@/Components/ui/Input';
import RichTextEditor from '@/Components/ui/RichTextEditor';
import Textarea from '@/Components/ui/Textarea';
import type { SeoAnalysisReport } from '@/services/seo/types';
import { Link, router } from '@inertiajs/react';
import { ArrowLeft, ChevronLeft, ChevronRight, Save, Trash2, UploadCloud } from 'lucide-react';
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';

const SeoPanel = lazy(() => import('@/Components/seo/SeoPanel'));

interface CategoryItem {
    id: number;
    name: string;
}

interface CoverGalleryItem {
    path: string;
    url: string;
}

type CoverDraftItem =
    | { id: string; kind: 'existing'; path: string; url: string }
    | { id: string; kind: 'new'; file: File; url: string };

interface PostFormProps {
    canManageAdvancedSeo?: boolean;
    post: {
        id: number;
        title: string;
        seo_title?: string | null;
        slug: string;
        canonical_url?: string | null;
        type: string;
        content_language?: string;
        category_id: number | null;
        tags?: string | null;
        focus_keyphrase?: string | null;
        related_keyphrases?: string[] | null;
        publisher_name?: string | null;
        source_name?: string | null;
        source_url?: string | null;
        excerpt: string | null;
        meta_description?: string | null;
        body: string;
        cover_url: string | null;
        cover_gallery?: CoverGalleryItem[];
        cover_alt?: string | null;
        cover_caption?: string | null;
        cover_credit?: string | null;
        og_title?: string | null;
        og_description?: string | null;
        og_image?: string | null;
        twitter_title?: string | null;
        twitter_description?: string | null;
        twitter_image?: string | null;
        robots_index?: boolean;
        robots_follow?: boolean;
        robots_advanced?: string | null;
        schema_type?: 'NewsArticle' | 'Article' | 'BlogPosting' | null;
        breadcrumb_title?: string | null;
        status: string;
        published_at: string | null;
    } | null;
    categories: CategoryItem[];
}

export default function PostForm({
    post,
    categories,
    canManageAdvancedSeo = true,
}: PostFormProps) {
    const isEdit = !!post;

    const [title, setTitle] = useState(post?.title || '');
    const [seoTitle, setSeoTitle] = useState(post?.seo_title || '');
    const [slug, setSlug] = useState(post?.slug || '');
    const [canonicalUrl, setCanonicalUrl] = useState(post?.canonical_url || '');
    const [type, setType] = useState(post?.type || 'article');
    const [contentLanguage, setContentLanguage] = useState(post?.content_language || 'id');
    const [categoryId, setCategoryId] = useState(post?.category_id ? String(post.category_id) : '');
    const [tags, setTags] = useState(post?.tags || '');
    const [focusKeyphrase, setFocusKeyphrase] = useState(post?.focus_keyphrase || '');
    const [relatedKeyphrases, setRelatedKeyphrases] = useState<string[]>(
        post?.related_keyphrases || []
    );
    const [publisherName, setPublisherName] = useState(post?.publisher_name || '');
    const [sourceName, setSourceName] = useState(post?.source_name || '');
    const [sourceUrl, setSourceUrl] = useState(post?.source_url || '');
    const [excerpt, setExcerpt] = useState(post?.excerpt || '');
    const [metaDescription, setMetaDescription] = useState(post?.meta_description || '');
    const [body, setBody] = useState(post?.body || '');
    const [status, setStatus] = useState(post?.status || 'published');
    const [publishedAt, setPublishedAt] = useState(post?.published_at || '');

    const initialCovers = useMemo<CoverDraftItem[]>(() => {
        if (post?.cover_gallery && post.cover_gallery.length > 0) {
            return post.cover_gallery.map((item, idx) => ({
                id: `existing-${idx}-${item.path}`,
                kind: 'existing',
                path: item.path,
                url: item.url,
            }));
        }
        if (post?.cover_url) {
            return [
                {
                    id: `existing-0-${post.cover_url}`,
                    kind: 'existing',
                    path: post.cover_url,
                    url: post.cover_url,
                },
            ];
        }
        return [];
    }, [post]);

    const [coverItems, setCoverItems] = useState<CoverDraftItem[]>(initialCovers);
    const createdObjectUrlsRef = useRef<string[]>([]);
    const coverPreview = coverItems[0]?.url ?? null;
    const [coverDimensions, setCoverDimensions] = useState<{ width: number; height: number } | null>(null);
    const [coverAlt, setCoverAlt] = useState(post?.cover_alt || '');
    const [coverCaption, setCoverCaption] = useState(post?.cover_caption || '');
    const [coverCredit, setCoverCredit] = useState(post?.cover_credit || '');

    useEffect(() => {
        const urls = createdObjectUrlsRef.current;
        return () => {
            urls.forEach((url) => URL.revokeObjectURL(url));
        };
    }, []);

    useEffect(() => {
        if (!coverPreview) {
            setCoverDimensions(null);
            return;
        }
        const img = new Image();
        img.onload = () => {
            setCoverDimensions({ width: img.naturalWidth, height: img.naturalHeight });
        };
        img.src = coverPreview;
    }, [coverPreview]);

    const [ogTitle, setOgTitle] = useState(post?.og_title || '');
    const [ogDescription, setOgDescription] = useState(post?.og_description || '');
    const [ogImageFile, setOgImageFile] = useState<File | null>(null);
    const [ogImagePreview, setOgImagePreview] = useState<string | null>(
        post?.og_image && post.og_image !== post.cover_url ? post.og_image : null
    );
    const [ogImageCleared, setOgImageCleared] = useState(false);

    const [twitterTitle, setTwitterTitle] = useState(post?.twitter_title || '');
    const [twitterDescription, setTwitterDescription] = useState(post?.twitter_description || '');
    const [twitterImageFile, setTwitterImageFile] = useState<File | null>(null);
    const [twitterImagePreview, setTwitterImagePreview] = useState<string | null>(
        post?.twitter_image && post.twitter_image !== post.og_image && post.twitter_image !== post.cover_url
            ? post.twitter_image
            : null
    );
    const [twitterImageCleared, setTwitterImageCleared] = useState(false);

    const [robotsIndex, setRobotsIndex] = useState(post?.robots_index ?? true);
    const [robotsFollow, setRobotsFollow] = useState(post?.robots_follow ?? true);
    const [robotsAdvanced, setRobotsAdvanced] = useState(
        post?.robots_advanced || 'max-image-preview:large, max-snippet:-1, max-video-preview:-1'
    );
    const [schemaType, setSchemaType] = useState<'NewsArticle' | 'Article' | 'BlogPosting'>(
        post?.schema_type || (post?.type === 'news' ? 'NewsArticle' : 'Article')
    );
    const [breadcrumbTitle, setBreadcrumbTitle] = useState(post?.breadcrumb_title || '');
    const [latestReport, setLatestReport] = useState<SeoAnalysisReport | null>(null);

    const [errors, setErrors] = useState<Record<string, string>>({});
    const [submitting, setSubmitting] = useState(false);

    const selectedCategoryName = useMemo(() => {
        const found = categories.find((c) => String(c.id) === categoryId);
        return found?.name || '';
    }, [categories, categoryId]);

    const handleTypeChange = (nextType: string) => {
        setType(nextType);
        if (schemaType !== 'BlogPosting') {
            setSchemaType(nextType === 'news' ? 'NewsArticle' : 'Article');
        }
    };

    const handleCoverChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (!e.target.files || e.target.files.length === 0) return;
        const selectedFiles = Array.from(e.target.files);
        const remainingSlots = Math.max(0, 15 - coverItems.length);
        const validItems: CoverDraftItem[] = [];
        let oversizedCount = 0;

        for (const file of selectedFiles.slice(0, remainingSlots)) {
            if (file.size > 5 * 1024 * 1024) {
                oversizedCount += 1;
                continue;
            }
            const objectUrl = URL.createObjectURL(file);
            createdObjectUrlsRef.current.push(objectUrl);
            validItems.push({
                id: `new-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
                kind: 'new',
                file,
                url: objectUrl,
            });
        }

        if (oversizedCount > 0) {
            setErrors((prev) => ({
                ...prev,
                cover: `${oversizedCount} foto melewati batas ukuran maksimal 5MB dan tidak ditambahkan.`,
            }));
        } else if (selectedFiles.length > remainingSlots) {
            setErrors((prev) => ({
                ...prev,
                cover: 'Maksimal 15 foto sampul per artikel.',
            }));
        } else {
            setErrors((prev) => {
                const next = { ...prev };
                delete next.cover;
                return next;
            });
        }

        if (validItems.length > 0) {
            setCoverItems((prev) => [...prev, ...validItems]);
        }
        e.target.value = '';
    };

    const handleMoveCover = (index: number, direction: -1 | 1) => {
        const target = index + direction;
        setCoverItems((prev) => {
            if (target < 0 || target >= prev.length) return prev;
            const next = [...prev];
            [next[index], next[target]] = [next[target], next[index]];
            return next;
        });
    };

    const handleRemoveCover = (index: number) => {
        setCoverItems((prev) => prev.filter((_, idx) => idx !== index));
    };

    const handleReportChange = useCallback((report: SeoAnalysisReport) => {
        setLatestReport(report);
    }, []);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const plainBody = body.replace(/<[^>]+>/g, '').trim();
        if (!plainBody) {
            setErrors({ body: 'Isi berita atau artikel wajib diisi.' });
            return;
        }
        setSubmitting(true);
        setErrors({});

        const formData = new FormData();
        formData.append('title', title);
        formData.append('seo_title', seoTitle.trim());
        if (slug.trim()) formData.append('slug', slug.trim());
        formData.append('canonical_url', canonicalUrl.trim());
        formData.append('type', type);
        formData.append('content_language', contentLanguage);
        if (categoryId) formData.append('category_id', categoryId);
        formData.append('tags', tags.trim());
        formData.append('focus_keyphrase', focusKeyphrase.trim());
        relatedKeyphrases.forEach((kp, idx) => {
            formData.append(`related_keyphrases[${idx}]`, kp);
        });
        formData.append('publisher_name', publisherName.trim());
        formData.append('source_name', sourceName.trim());
        formData.append('source_url', sourceUrl.trim());
        formData.append('excerpt', excerpt);
        formData.append('meta_description', metaDescription.trim());
        formData.append('body', body);
        formData.append('status', status);
        if (publishedAt) formData.append('published_at', publishedAt);
        let newFileIndex = 0;
        coverItems.forEach((item) => {
            if (item.kind === 'existing') {
                formData.append('cover_order[]', `existing:${item.path}`);
            } else {
                formData.append('cover_order[]', `new:${newFileIndex}`);
                formData.append(`cover_files[${newFileIndex}]`, item.file);
                newFileIndex += 1;
            }
        });
        if (coverItems.length === 0) {
            formData.append('cover_cleared', '1');
        }
        formData.append('cover_alt', coverAlt.trim());
        formData.append('cover_caption', coverCaption.trim());
        formData.append('cover_credit', coverCredit.trim());

        formData.append('og_title', ogTitle.trim());
        formData.append('og_description', ogDescription.trim());
        if (ogImageFile) {
            formData.append('og_image_file', ogImageFile);
        } else if (ogImageCleared) {
            formData.append('og_image', '');
        }

        formData.append('twitter_title', twitterTitle.trim());
        formData.append('twitter_description', twitterDescription.trim());
        if (twitterImageFile) {
            formData.append('twitter_image_file', twitterImageFile);
        } else if (twitterImageCleared) {
            formData.append('twitter_image', '');
        }

        formData.append('robots_index', robotsIndex ? '1' : '0');
        formData.append('robots_follow', robotsFollow ? '1' : '0');
        formData.append('robots_advanced', robotsAdvanced.trim());
        formData.append('schema_type', schemaType);
        formData.append('breadcrumb_title', breadcrumbTitle.trim());

        if (latestReport) {
            formData.append('seo_status', latestReport.seoStatus);
            if (typeof latestReport.seoScore === 'number') {
                formData.append('seo_score', String(Math.round(latestReport.seoScore)));
            }
            formData.append('readability_status', latestReport.readabilityStatus);
            if (typeof latestReport.readabilityScore === 'number') {
                formData.append(
                    'readability_score',
                    String(Math.round(latestReport.readabilityScore))
                );
            }
            formData.append('seo_analyzer_version', latestReport.analyzerVersion);
        }

        if (isEdit) {
            formData.append('_method', 'PUT');
            router.post(`/admin/pos/${post.id}`, formData, {
                onError: (errs) => {
                    setErrors(errs);
                    setSubmitting(false);
                },
                onFinish: () => setSubmitting(false),
            });
        } else {
            router.post('/admin/pos', formData, {
                onError: (errs) => {
                    setErrors(errs);
                    setSubmitting(false);
                },
                onFinish: () => setSubmitting(false),
            });
        }
    };

    return (
        <AdminLayout title={isEdit ? `Edit Pos: ${post.title}` : 'Tulis Berita & Artikel Baru'}>
            <div className="space-y-6">
                <div className="flex items-center justify-between">
                    <Link
                        href="/admin/pos"
                        className="inline-flex items-center gap-2 text-sm font-semibold text-slate hover:text-navy"
                    >
                        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                        <span>Kembali ke Daftar Pos</span>
                    </Link>
                </div>

                {Object.keys(errors).length > 0 && (
                    <div
                        role="alert"
                        className="rounded-card border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger"
                    >
                        <p className="font-semibold">
                            Gagal menyimpan publikasi. Periksa kembali isian berikut:
                        </p>
                        <ul className="mt-1 list-disc pl-5 text-xs">
                            {Object.entries(errors).map(([field, msg]) => (
                                <li key={field}>{msg}</li>
                            ))}
                        </ul>
                    </div>
                )}

                <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                    {/* Kolom Kiri (2 Kolom): Isi Konten & Panel SEO */}
                    <div className="space-y-6 lg:col-span-2">
                        <Card className="space-y-4 p-6">
                            <Input
                                label="Judul Publikasi"
                                placeholder="Tuliskan judul berita atau artikel..."
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                error={errors.title}
                                required
                            />

                            <Textarea
                                label="Ringkasan Singkat (Opsional)"
                                placeholder="Tulis 1-2 kalimat pengantar singkat untuk kartu daftar artikel..."
                                value={excerpt}
                                onChange={(e) => setExcerpt(e.target.value)}
                                error={errors.excerpt}
                                rows={2}
                            />

                            <div>
                                <label
                                    htmlFor="post-body-editor"
                                    className="mb-1.5 block text-xs font-semibold text-ink"
                                >
                                    Isi Berita / Artikel <span className="text-danger">*</span>
                                </label>
                                <RichTextEditor
                                    id="post-body-editor"
                                    ariaLabel="Isi Berita atau Artikel"
                                    value={body}
                                    onChange={setBody}
                                    error={errors.body}
                                    placeholder="Tulis isi berita atau artikel lengkap di sini. Anda bisa langsung mengetik atau menempelkan tulisan dari Microsoft Word..."
                                />
                            </div>
                        </Card>

                        <Suspense
                            fallback={
                                <Card className="p-6 text-xs text-slate">
                                    Memuat panel analisis SEO...
                                </Card>
                            }
                        >
                            <SeoPanel
                                postId={post?.id ?? null}
                                isEdit={isEdit}
                                canManageAdvancedSeo={canManageAdvancedSeo}
                                type={type}
                                categoryName={selectedCategoryName}
                                title={title}
                                seoTitle={seoTitle}
                                onSeoTitleChange={setSeoTitle}
                                slug={slug}
                                onSlugChange={setSlug}
                                canonicalUrl={canonicalUrl}
                                onCanonicalUrlChange={setCanonicalUrl}
                                excerpt={excerpt}
                                metaDescription={metaDescription}
                                onMetaDescriptionChange={setMetaDescription}
                                body={body}
                                tags={tags}
                                onTagsChange={setTags}
                                focusKeyphrase={focusKeyphrase}
                                onFocusKeyphraseChange={setFocusKeyphrase}
                                relatedKeyphrases={relatedKeyphrases}
                                onRelatedKeyphrasesChange={setRelatedKeyphrases}
                                contentLanguage={contentLanguage}
                                onContentLanguageChange={setContentLanguage}
                                publisherName={publisherName}
                                sourceName={sourceName}
                                onSourceNameChange={setSourceName}
                                sourceUrl={sourceUrl}
                                onSourceUrlChange={setSourceUrl}
                                coverPreview={coverPreview}
                                coverDimensions={coverDimensions}
                                coverAlt={coverAlt}
                                onCoverAltChange={setCoverAlt}
                                coverCaption={coverCaption}
                                onCoverCaptionChange={setCoverCaption}
                                coverCredit={coverCredit}
                                onCoverCreditChange={setCoverCredit}
                                ogTitle={ogTitle}
                                onOgTitleChange={setOgTitle}
                                ogDescription={ogDescription}
                                onOgDescriptionChange={setOgDescription}
                                ogImagePreview={ogImagePreview}
                                onOgImageFileChange={(file, preview) => {
                                    setOgImageFile(file);
                                    setOgImagePreview(preview);
                                    setOgImageCleared(file === null && preview === null);
                                }}
                                twitterTitle={twitterTitle}
                                onTwitterTitleChange={setTwitterTitle}
                                twitterDescription={twitterDescription}
                                onTwitterDescriptionChange={setTwitterDescription}
                                twitterImagePreview={twitterImagePreview}
                                onTwitterImageFileChange={(file, preview) => {
                                    setTwitterImageFile(file);
                                    setTwitterImagePreview(preview);
                                    setTwitterImageCleared(file === null && preview === null);
                                }}
                                robotsIndex={robotsIndex}
                                onRobotsIndexChange={setRobotsIndex}
                                robotsFollow={robotsFollow}
                                onRobotsFollowChange={setRobotsFollow}
                                robotsAdvanced={robotsAdvanced}
                                onRobotsAdvancedChange={setRobotsAdvanced}
                                schemaType={schemaType}
                                onSchemaTypeChange={setSchemaType}
                                breadcrumbTitle={breadcrumbTitle}
                                onBreadcrumbTitleChange={setBreadcrumbTitle}
                                status={status}
                                publishedAt={publishedAt}
                                errors={errors}
                                onReportChange={handleReportChange}
                            />
                        </Suspense>
                    </div>

                    {/* Kolom Kanan (1 Kolom): Pengaturan Publikasi */}
                    <div className="space-y-6">
                        <Card className="space-y-4 p-6">
                            <h2 className="font-display text-base font-bold text-navy">
                                Pengaturan Publikasi
                            </h2>

                            <div>
                                <label
                                    htmlFor="post-type-select"
                                    className="mb-1 block text-xs font-semibold text-ink"
                                >
                                    Tipe Konten
                                </label>
                                <select
                                    id="post-type-select"
                                    className="h-11 w-full cursor-pointer rounded-control border border-line bg-white px-3 text-sm text-ink focus:border-ocean focus:outline-none focus:ring-2 focus:ring-ocean/15"
                                    value={type}
                                    onChange={(e) => handleTypeChange(e.target.value)}
                                >
                                    <option value="article">Artikel Edukasi</option>
                                    <option value="news">Berita Terkini</option>
                                </select>
                            </div>

                            <div>
                                <label
                                    htmlFor="post-category-select"
                                    className="mb-1 block text-xs font-semibold text-ink"
                                >
                                    Kategori
                                </label>
                                <select
                                    id="post-category-select"
                                    className="h-11 w-full cursor-pointer rounded-control border border-line bg-white px-3 text-sm text-ink focus:border-ocean focus:outline-none focus:ring-2 focus:ring-ocean/15"
                                    value={categoryId}
                                    onChange={(e) => setCategoryId(e.target.value)}
                                >
                                    <option value="">Umum (Tanpa Kategori)</option>
                                    {categories.map((c) => (
                                        <option key={c.id} value={c.id}>
                                            {c.name}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <Input
                                label="Nama Penerbit / Penulis"
                                placeholder="Contoh: Tim Redaksi NSA, Budi Santoso..."
                                value={publisherName}
                                onChange={(e) => setPublisherName(e.target.value)}
                                error={errors.publisher_name}
                            />

                            <div>
                                <label
                                    htmlFor="post-status-select"
                                    className="mb-1 block text-xs font-semibold text-ink"
                                >
                                    Status Publikasi
                                </label>
                                <select
                                    id="post-status-select"
                                    className="h-11 w-full cursor-pointer rounded-control border border-line bg-white px-3 text-sm text-ink focus:border-ocean focus:outline-none focus:ring-2 focus:ring-ocean/15"
                                    value={status}
                                    onChange={(e) => setStatus(e.target.value)}
                                >
                                    <option value="published">Langsung Terbit</option>
                                    <option value="draft">Simpan sebagai Draf</option>
                                    <option value="scheduled">Jadwalkan Tanggal Terbit</option>
                                </select>
                            </div>

                            {(status === 'scheduled' || status === 'published') && (
                                <Input
                                    label="Tanggal & Waktu Terbit"
                                    type="datetime-local"
                                    value={publishedAt}
                                    onChange={(e) => setPublishedAt(e.target.value)}
                                    error={errors.published_at}
                                />
                            )}

                            <div>
                                <div className="mb-1.5 flex items-center justify-between">
                                    <label
                                        htmlFor="post-cover-upload"
                                        className="block text-xs font-semibold text-ink"
                                    >
                                        Foto Sampul {coverItems.length > 0 ? `(${coverItems.length})` : ''}
                                    </label>
                                    {coverItems.length > 1 && (
                                        <span className="text-[11px] text-slate">
                                            Urutan slide #1 - #{coverItems.length}
                                        </span>
                                    )}
                                </div>

                                {coverItems.length > 0 && (
                                    <div className="mb-2.5 grid grid-cols-2 gap-2">
                                        {coverItems.map((item, idx) => (
                                            <div
                                                key={item.id}
                                                className="group relative overflow-hidden rounded-lg border border-line bg-mist"
                                            >
                                                <img
                                                    src={item.url}
                                                    alt={`Pratinjau foto sampul ${idx + 1}`}
                                                    width={200}
                                                    height={112}
                                                    className="h-24 w-full object-cover"
                                                />
                                                <span
                                                    className={
                                                        idx === 0
                                                            ? 'absolute left-1.5 top-1.5 rounded bg-navy px-1.5 py-0.5 text-[10px] font-bold text-white'
                                                            : 'absolute left-1.5 top-1.5 rounded bg-navy/80 px-1.5 py-0.5 text-[10px] font-semibold text-white'
                                                    }
                                                >
                                                    {idx === 0 ? 'Utama' : `#${idx + 1}`}
                                                </span>
                                                <div className="flex items-center justify-between border-t border-line bg-white px-1.5 py-1">
                                                    <div className="flex items-center gap-1">
                                                        <button
                                                            type="button"
                                                            onClick={() => handleMoveCover(idx, -1)}
                                                            disabled={idx === 0}
                                                            aria-label={`Geser foto ${idx + 1} ke kiri`}
                                                            className="grid h-7 w-7 place-items-center rounded border border-line text-slate transition hover:border-ocean hover:text-ocean disabled:cursor-not-allowed disabled:opacity-40"
                                                        >
                                                            <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => handleMoveCover(idx, 1)}
                                                            disabled={idx === coverItems.length - 1}
                                                            aria-label={`Geser foto ${idx + 1} ke kanan`}
                                                            className="grid h-7 w-7 place-items-center rounded border border-line text-slate transition hover:border-ocean hover:text-ocean disabled:cursor-not-allowed disabled:opacity-40"
                                                        >
                                                            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                                                        </button>
                                                    </div>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleRemoveCover(idx)}
                                                        aria-label={`Hapus foto sampul ${idx + 1}`}
                                                        className="grid h-7 w-7 place-items-center rounded border border-line text-danger transition hover:border-danger hover:bg-danger/10"
                                                    >
                                                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                                    </button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}

                                <label
                                    htmlFor="post-cover-upload"
                                    className="flex h-20 cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-line bg-mist/50 transition hover:border-ocean hover:bg-mist"
                                >
                                    <UploadCloud className="h-5 w-5 text-slate" aria-hidden="true" />
                                    <span className="mt-1 text-xs font-semibold text-slate">
                                        {coverItems.length > 0 ? 'Tambah Foto Sampul' : 'Pilih Foto Sampul'}
                                    </span>
                                    <input
                                        id="post-cover-upload"
                                        type="file"
                                        accept="image/*"
                                        multiple
                                        className="hidden"
                                        onChange={handleCoverChange}
                                    />
                                </label>
                                <p className="mt-1 text-[11px] text-slate">
                                    Maksimal 5MB per foto (JPG, PNG, atau WebP). Bisa pilih beberapa foto untuk slide artikel.
                                </p>
                                {(errors.cover || errors.cover_files || errors['cover_files.0']) && (
                                    <p className="mt-1 text-xs font-medium text-danger" role="alert">
                                        {errors.cover || errors.cover_files || errors['cover_files.0']}
                                    </p>
                                )}
                            </div>

                            <div className="border-t border-line pt-4">
                                <Button
                                    type="submit"
                                    variant="primary"
                                    fullWidth
                                    size="lg"
                                    loading={submitting}
                                >
                                    <Save className="mr-2 h-4 w-4" aria-hidden="true" />
                                    {isEdit ? 'Simpan Perubahan' : 'Terbitkan Sekarang'}
                                </Button>
                            </div>
                        </Card>
                    </div>
                </form>
            </div>
        </AdminLayout>
    );
}
