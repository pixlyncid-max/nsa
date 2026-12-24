import { cx } from '@/lib/cx';
import { stripHtmlToText } from '@/services/seo/contentExtractor';
import type { AssessmentStatus } from '@/services/seo/types';
import { AlertTriangle, CheckCircle2, ExternalLink, Info, XCircle } from 'lucide-react';
import { useMemo, useState } from 'react';

interface GoogleNewsTabProps {
    type: string;
    title: string;
    body: string;
    publisherName: string;
    publishedAt: string;
    coverPreview: string | null;
    coverDimensions: { width: number; height: number } | null;
    contentLanguage: string;
    canonicalUrl: string;
    schemaType: string;
    robotsIndex: boolean;
    status: string;
}

interface NewsCheckItem {
    label: string;
    status: AssessmentStatus;
    detail: string;
}

export default function GoogleNewsTab(props: GoogleNewsTabProps) {
    const [nowMs] = useState(() => Date.now());
    const plainBody = useMemo(() => stripHtmlToText(props.body), [props.body]);
    const isNews = props.type === 'news';

    const sitemapEligibility = useMemo(() => {
        if (!isNews) {
            return {
                badge: 'Tidak termasuk kategori berita',
                tone: 'bg-mist text-slate border-line',
                detail: 'Konten bertipe Artikel Edukasi memakai schema Article dan hanya masuk sitemap utama, tidak otomatis masuk news-sitemap.xml.',
            };
        }
        if (!props.robotsIndex) {
            return {
                badge: 'Dikecualikan (Noindex aktif)',
                tone: 'bg-rose-50 text-rose-800 border-rose-200',
                detail: 'Pengaturan noindex aktif sehingga berita tidak dimasukkan ke Google News Sitemap.',
            };
        }
        if (props.status === 'draft') {
            return {
                badge: 'Belum dipublikasikan',
                tone: 'bg-amber-50 text-amber-800 border-amber-200',
                detail: 'Berita masih berstatus Draf. Akan masuk /news-sitemap.xml setelah diterbitkan.',
            };
        }
        if (props.status === 'scheduled') {
            return {
                badge: 'Terjadwal',
                tone: 'bg-amber-50 text-amber-800 border-amber-200',
                detail: 'Berita terjadwal akan masuk /news-sitemap.xml secara otomatis saat waktu terbit tiba.',
            };
        }
        if (props.publishedAt) {
            const pubDate = new Date(props.publishedAt);
            if (!Number.isNaN(pubDate.getTime())) {
                const ageHours = (nowMs - pubDate.getTime()) / 3600000;
                if (ageHours > 48) {
                    return {
                        badge: 'Sudah melewati 48 jam',
                        tone: 'bg-mist text-slate border-line',
                        detail: 'Berita lebih dari 48 jam tetap terindeks di sitemap utama (/sitemap-posts.xml) sesuai standar Google News.',
                    };
                }
            }
        }
        return {
            badge: 'Memenuhi kriteria News Sitemap',
            tone: 'bg-emerald-50 text-emerald-800 border-emerald-200',
            detail: 'Berita publik berusia <= 48 jam dan siap tercantum di /news-sitemap.xml.',
        };
    }, [isNews, nowMs, props.robotsIndex, props.status, props.publishedAt]);

    const checks: NewsCheckItem[] = useMemo(() => {
        const hasTitle = props.title.trim().length > 0;
        const hasBody = plainBody.length > 0;
        const hasCover = Boolean(props.coverPreview);
        const dim = props.coverDimensions;
        const cover1200 = dim ? dim.width >= 1200 : hasCover;
        const validLang = props.contentLanguage === 'id' || props.contentLanguage === 'en';
        const validCanonical = /^https:\/\/.+/i.test(props.canonicalUrl.trim());
        const hasNewsSchema = props.schemaType === 'NewsArticle';

        return [
            {
                label: 'Judul berita tersedia',
                status: hasTitle ? 'green' : 'red',
                detail: hasTitle ? props.title.trim() : 'Judul wajib diisi.',
            },
            {
                label: 'Isi berita tersedia',
                status: hasBody ? 'green' : 'red',
                detail: hasBody ? 'Konten isi berita sudah terisi.' : 'Isi berita masih kosong.',
            },
            {
                label: 'Penulis & identitas penerbit tersedia',
                status: props.publisherName.trim() ? 'green' : 'orange',
                detail: props.publisherName.trim()
                    ? `${props.publisherName.trim()} (Penerbit: Nusantara Sustainable Aquatic)`
                    : 'Kosong, akan memakai identitas resmi Nusantara Sustainable Aquatic.',
            },
            {
                label: 'Tanggal publikasi valid (Asia/Makassar)',
                status:
                    props.status === 'published' || (props.status === 'scheduled' && Boolean(props.publishedAt))
                        ? 'green'
                        : 'orange',
                detail: props.publishedAt
                    ? `${props.publishedAt} WITA (+08:00)`
                    : 'Otomatis diisi waktu saat ini ketika diterbitkan.',
            },
            {
                label: 'Gambar utama & rekomendasi >= 1200 px (Discover)',
                status: !hasCover ? 'orange' : cover1200 ? 'green' : 'orange',
                detail: dim
                    ? `${dim.width} x ${dim.height} px${dim.width < 1200 ? ' (disarankan lebar minimal 1200 px untuk Google Discover)' : ' (memenuhi rekomendasi)'}`
                    : hasCover
                      ? 'Menggunakan foto sampul tersimpan.'
                      : 'Disarankan menambahkan foto sampul beresolusi minimal 1200 px.',
            },
            {
                label: 'Bahasa berita valid',
                status: validLang ? 'green' : 'red',
                detail: props.contentLanguage === 'en' ? 'English (en)' : 'Bahasa Indonesia (id)',
            },
            {
                label: 'URL canonical valid',
                status: validCanonical ? 'green' : 'red',
                detail: props.canonicalUrl,
            },
            {
                label: 'Schema NewsArticle tersedia',
                status: hasNewsSchema ? 'green' : 'orange',
                detail: `Schema aktif: ${props.schemaType}.`,
            },
            {
                label: 'Status indexability & publikasi',
                status: props.robotsIndex && props.status === 'published' ? 'green' : 'orange',
                detail: props.robotsIndex
                    ? props.status === 'published'
                        ? 'Index, Follow (Terbit publik)'
                        : `Index aktif, status saat ini: ${props.status}`
                    : 'Noindex aktif (tidak diindeks mesin pencari).',
            },
        ];
    }, [props, plainBody]);

    return (
        <div className="space-y-5">
            {!isNews ? (
                <div className="flex items-start gap-3 rounded-lg border border-ocean/25 bg-ocean/5 p-4 text-xs text-ink">
                    <Info className="mt-0.5 h-4 w-4 shrink-0 text-ocean" aria-hidden="true" />
                    <div>
                        <p className="font-bold text-navy">Mode Artikel Edukasi</p>
                        <p className="mt-1 text-slate">
                            Konten ini bertipe Artikel Edukasi sehingga menggunakan schema Article dan tidak otomatis dimasukkan ke Google News Sitemap. Ubah Tipe Konten menjadi Berita Terkini jika konten ini merupakan berita aktual.
                        </p>
                    </div>
                </div>
            ) : null}

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-white p-4">
                <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold text-navy">Status News Sitemap:</span>
                        <span
                            className={cx(
                                'rounded-full border px-2.5 py-0.5 text-[11px] font-bold',
                                sitemapEligibility.tone
                            )}
                        >
                            {sitemapEligibility.badge}
                        </span>
                    </div>
                    <p className="text-xs text-slate">{sitemapEligibility.detail}</p>
                </div>

                <a
                    href="https://nsa.or.id/news-sitemap.xml"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-control border border-line bg-mist/60 px-3 text-xs font-semibold text-navy hover:bg-mist"
                >
                    <span>Lihat /news-sitemap.xml</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {checks.map((item) => (
                    <div
                        key={item.label}
                        className="flex items-start gap-2.5 rounded-lg border border-line bg-mist/25 p-3 text-xs"
                    >
                        {item.status === 'green' && (
                            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
                        )}
                        {item.status === 'orange' && (
                            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" aria-hidden="true" />
                        )}
                        {item.status === 'red' && (
                            <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
                        )}
                        <div className="min-w-0">
                            <p className="font-semibold text-navy">{item.label}</p>
                            <p className="mt-0.5 break-words text-[11px] text-slate">{item.detail}</p>
                        </div>
                    </div>
                ))}
            </div>

            <p className="text-[11px] text-slate">
                Catatan: Pemeriksaan ini memverifikasi kesiapan teknis internal. Keputusan penayangan di Google News dan Google Discover sepenuhnya ditentukan oleh kebijakan editorial dan sistem Google.
            </p>
        </div>
    );
}
