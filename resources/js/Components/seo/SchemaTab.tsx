import { cx } from '@/lib/cx';
import { focusRing } from '@/lib/ui';
import { buildJsonLdPreview } from '@/services/seo/seoMetadata';
import { Check, CheckCircle2, Copy, ExternalLink } from 'lucide-react';
import { useMemo, useState } from 'react';

interface SchemaTabProps {
    type: string;
    schemaType: 'NewsArticle' | 'Article' | 'BlogPosting';
    onSchemaTypeChange: (val: 'NewsArticle' | 'Article' | 'BlogPosting') => void;
    canonicalUrl: string;
    title: string;
    seoTitle: string;
    metaDescription: string;
    excerpt: string;
    coverPreview: string | null;
    publisherName: string;
    publishedAt: string;
    categoryName: string;
    tags: string;
    contentLanguage: string;
    breadcrumbTitle: string;
}

export default function SchemaTab(props: SchemaTabProps) {
    const [copied, setCopied] = useState(false);

    const schemaBundle = useMemo(
        () =>
            buildJsonLdPreview({
                schemaType: props.schemaType,
                canonicalUrl: props.canonicalUrl,
                headline: props.seoTitle || props.title,
                description: props.metaDescription || props.excerpt,
                imageUrl: props.coverPreview,
                publisherName: props.publisherName,
                publishedAt: props.publishedAt,
                section: props.categoryName,
                tags: props.tags,
                contentLanguage: props.contentLanguage,
                breadcrumbTitle: props.breadcrumbTitle,
                type: props.type,
            }),
        [props]
    );

    const { jsonString, isValid } = useMemo(() => {
        try {
            const serialized = JSON.stringify(
                [schemaBundle.article, schemaBundle.breadcrumb, schemaBundle.organization],
                null,
                2
            );
            JSON.parse(serialized);
            return { jsonString: serialized, isValid: true };
        } catch {
            return { jsonString: '{}', isValid: false };
        }
    }, [schemaBundle]);

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(jsonString);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 2000);
        } catch {
            // Abaikan bila clipboard API tidak diizinkan browser
        }
    };

    const richResultsUrl = `https://search.google.com/test/rich-results?url=${encodeURIComponent(props.canonicalUrl)}`;

    return (
        <div className="space-y-5">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                    <label
                        htmlFor="seo-schema-type"
                        className="mb-1 block text-xs font-semibold text-ink"
                    >
                        Tipe Schema Utama
                    </label>
                    <select
                        id="seo-schema-type"
                        value={props.schemaType}
                        onChange={(e) =>
                            props.onSchemaTypeChange(
                                e.target.value as 'NewsArticle' | 'Article' | 'BlogPosting'
                            )
                        }
                        className="h-11 w-full cursor-pointer rounded-control border border-line bg-white px-3 text-sm text-ink focus:border-ocean focus:outline-none focus:ring-2 focus:ring-ocean/15"
                    >
                        <option value="NewsArticle">NewsArticle (Berita Aktual)</option>
                        <option value="Article">Article (Artikel Umum)</option>
                        <option value="BlogPosting">BlogPosting (Tulisan Blog)</option>
                    </select>
                    <p className="mt-1 text-[11px] text-slate">
                        Default otomatis: Berita menggunakan NewsArticle, Artikel menggunakan Article.
                    </p>
                </div>

                <div className="rounded-lg border border-line bg-mist/40 p-3.5 text-xs">
                    <p className="font-bold text-navy">Structured Data Aktif di Halaman Publik</p>
                    <ul className="mt-1.5 space-y-1 text-slate">
                        <li>1. {props.schemaType} (konten utama, penulis, penerbit, waktu WITA +08:00)</li>
                        <li>2. BreadcrumbList (navigasi hierarki Beranda &rarr; Kategori &rarr; Judul)</li>
                        <li>3. Organization (identitas resmi Nusantara Sustainable Aquatic)</li>
                    </ul>
                </div>
            </div>

            <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                        <span className="text-xs font-bold uppercase tracking-wider text-navy">
                            Pratinjau JSON-LD
                        </span>
                        <span
                            className={cx(
                                'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold',
                                isValid
                                    ? 'bg-emerald-50 text-emerald-800'
                                    : 'bg-rose-50 text-rose-800'
                            )}
                        >
                            <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                            {isValid ? 'JSON Valid' : 'JSON Tidak Valid'}
                        </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <button
                            type="button"
                            onClick={handleCopy}
                            className={cx(
                                'inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-control border border-line bg-white px-3 text-xs font-semibold text-ink transition-colors hover:bg-mist',
                                focusRing
                            )}
                        >
                            {copied ? (
                                <>
                                    <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                                    <span>Tersalin</span>
                                </>
                            ) : (
                                <>
                                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                                    <span>Salin JSON-LD</span>
                                </>
                            )}
                        </button>

                        <a
                            href={richResultsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={cx(
                                'inline-flex min-h-[36px] items-center gap-1.5 rounded-control border border-line bg-white px-3 text-xs font-semibold text-ocean transition-colors hover:bg-mist hover:text-navy',
                                focusRing
                            )}
                        >
                            <span>Uji di Google Rich Results</span>
                            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                    </div>
                </div>

                <pre className="max-h-72 overflow-auto rounded-lg border border-line bg-navy p-4 font-mono text-[11px] leading-relaxed text-white">
                    {jsonString}
                </pre>
            </div>
        </div>
    );
}
