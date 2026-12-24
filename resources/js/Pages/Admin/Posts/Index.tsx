import SeoIndicator from '@/Components/seo/SeoIndicator';
import Badge from '@/Components/ui/Badge';
import Button from '@/Components/ui/Button';
import Card from '@/Components/ui/Card';
import Input from '@/Components/ui/Input';
import Pagination from '@/Components/ui/Pagination';
import AdminLayout from '@/Layouts/AdminLayout';
import { showConfirm } from '@/lib/confirmDialog';
import { cx } from '@/lib/cx';
import { Link, router } from '@inertiajs/react';
import { Edit, Newspaper, Plus, Search, Trash2 } from 'lucide-react';
import { useState } from 'react';

interface PostItem {
    id: number;
    title: string;
    slug: string;
    type: string;
    category_name: string;
    author_name: string;
    status: string;
    cover_url: string | null;
    published_at: string | null;
    created_at: string;
    focus_keyphrase?: string | null;
    seo_status?: string | null;
    seo_score?: number | null;
    readability_status?: string | null;
    readability_score?: number | null;
    seo_analyzed_at?: string | null;
    google_news?: {
        code: string;
        label: string;
    };
}

interface PaginatedData<T> {
    data: T[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    links: Array<{
        url: string | null;
        label: string;
        active: boolean;
    }>;
}

interface PostsIndexProps {
    posts: PaginatedData<PostItem>;
    filters: {
        search?: string;
        type?: string;
        status?: string;
        seo_status?: string;
    };
    categories: Array<{ id: number; name: string }>;
}

function googleNewsBadgeClass(code: string | undefined): string {
    switch (code) {
        case 'in_news_sitemap':
            return 'border-emerald-200 bg-emerald-50 text-emerald-800';
        case 'draft':
        case 'scheduled':
        case 'incomplete':
            return 'border-amber-200 bg-amber-50 text-amber-800';
        case 'noindex':
            return 'border-rose-200 bg-rose-50 text-rose-800';
        default:
            return 'border-line bg-mist text-slate';
    }
}

export default function PostsIndex({ posts, filters }: PostsIndexProps) {
    const [search, setSearch] = useState(filters.search || '');
    const [type, setType] = useState(filters.type || '');
    const [status, setStatus] = useState(filters.status || '');
    const [seoStatus, setSeoStatus] = useState(filters.seo_status || '');

    const applyFilters = (overrides: Partial<typeof filters> = {}) => {
        router.get(
            '/admin/pos',
            {
                search: (overrides.search ?? search) || undefined,
                type: (overrides.type ?? type) || undefined,
                status: (overrides.status ?? status) || undefined,
                seo_status: (overrides.seo_status ?? seoStatus) || undefined,
            },
            { preserveState: true }
        );
    };

    const handleFilter = (e?: React.FormEvent) => {
        if (e) e.preventDefault();
        applyFilters();
    };

    const handleDelete = async (id: number, title: string) => {
        const ok = await showConfirm({
            title: 'Hapus Publikasi',
            message: `Hapus pos "${title}"?`,
            confirmLabel: 'Hapus',
            tone: 'danger',
        });
        if (ok) {
            router.delete(`/admin/pos/${id}`);
        }
    };

    return (
        <AdminLayout title="Berita & Artikel NSA">
            <div className="space-y-6">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                        <h2 className="font-display text-xl font-bold text-navy">
                            Manajemen Konten Publikasi
                        </h2>
                        <p className="text-sm text-slate">
                            Tulis dan kelola artikel edukasi, siaran pers, dan berita perikanan
                        </p>
                    </div>
                    <Button href="/admin/pos/create" variant="primary" size="md">
                        <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
                        <span>Tulis Pos Baru</span>
                    </Button>
                </div>

                {/* Filter */}
                <Card className="p-5">
                    <form onSubmit={handleFilter} className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
                        <div className="lg:col-span-2">
                            <Input
                                placeholder="Cari judul, cuplikan, atau frasa kunci..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                leading={<Search className="h-4 w-4 text-slate" aria-hidden="true" />}
                            />
                        </div>

                        <div>
                            <select
                                aria-label="Filter tipe konten"
                                className="h-11 w-full cursor-pointer rounded-control border border-line bg-white px-3 text-sm text-ink focus:border-ocean focus:outline-none focus:ring-2 focus:ring-ocean/15"
                                value={type}
                                onChange={(e) => {
                                    setType(e.target.value);
                                    applyFilters({ type: e.target.value });
                                }}
                            >
                                <option value="">Semua Tipe (Berita &amp; Artikel)</option>
                                <option value="article">Artikel Edukasi</option>
                                <option value="news">Berita Terkini</option>
                            </select>
                        </div>

                        <div>
                            <select
                                aria-label="Filter status publikasi"
                                className="h-11 w-full cursor-pointer rounded-control border border-line bg-white px-3 text-sm text-ink focus:border-ocean focus:outline-none focus:ring-2 focus:ring-ocean/15"
                                value={status}
                                onChange={(e) => {
                                    setStatus(e.target.value);
                                    applyFilters({ status: e.target.value });
                                }}
                            >
                                <option value="">Semua Status</option>
                                <option value="published">Diterbitkan (Published)</option>
                                <option value="draft">Draf (Draft)</option>
                                <option value="scheduled">Dijadwalkan (Scheduled)</option>
                            </select>
                        </div>

                        <div>
                            <select
                                aria-label="Filter status SEO"
                                className="h-11 w-full cursor-pointer rounded-control border border-line bg-white px-3 text-sm text-ink focus:border-ocean focus:outline-none focus:ring-2 focus:ring-ocean/15"
                                value={seoStatus}
                                onChange={(e) => {
                                    setSeoStatus(e.target.value);
                                    applyFilters({ seo_status: e.target.value });
                                }}
                            >
                                <option value="">Semua Status SEO</option>
                                <option value="green">SEO Baik</option>
                                <option value="orange">Perlu Ditingkatkan</option>
                                <option value="red">SEO Bermasalah</option>
                                <option value="unanalyzed">Belum Dianalisis</option>
                            </select>
                        </div>
                    </form>
                </Card>

                {/* Table */}
                <Card className="overflow-hidden" padding="none">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="border-b border-line bg-mist text-xs font-semibold uppercase text-slate">
                                <tr>
                                    <th className="px-4 py-3.5">Judul &amp; Sampul</th>
                                    <th className="px-4 py-3.5">Tipe / Kategori</th>
                                    <th className="px-4 py-3.5">SEO &amp; Keterbacaan</th>
                                    <th className="px-4 py-3.5">Focus Keyphrase</th>
                                    <th className="px-4 py-3.5">Status &amp; Google News</th>
                                    <th className="px-4 py-3.5">Jadwal Terbit</th>
                                    <th className="px-4 py-3.5 text-right">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-line">
                                {posts.data.length === 0 ? (
                                    <tr>
                                        <td colSpan={7} className="py-12 text-center text-slate">
                                            Belum ada artikel atau berita yang dibuat.
                                        </td>
                                    </tr>
                                ) : (
                                    posts.data.map((p) => (
                                        <tr key={p.id} className="transition hover:bg-mist/70">
                                            <td className="px-4 py-3">
                                                <div className="flex items-center gap-3">
                                                    {p.cover_url ? (
                                                        <img
                                                            src={p.cover_url}
                                                            alt={p.title}
                                                            width={64}
                                                            height={48}
                                                            className="h-12 w-16 shrink-0 rounded-lg border border-line object-cover"
                                                        />
                                                    ) : (
                                                        <div className="grid h-12 w-16 shrink-0 place-items-center rounded-lg border border-line bg-mist text-slate">
                                                            <Newspaper className="h-5 w-5" aria-hidden="true" />
                                                        </div>
                                                    )}
                                                    <div className="max-w-xs">
                                                        <p className="line-clamp-1 font-semibold text-ink">
                                                            {p.title}
                                                        </p>
                                                        <span className="font-mono text-xs text-slate">
                                                            /{p.slug}
                                                        </span>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-4 py-3">
                                                <span className="rounded bg-mist px-2 py-0.5 text-xs font-semibold text-navy">
                                                    {p.type === 'news' ? 'Berita' : 'Artikel'}
                                                </span>
                                                <p className="mt-0.5 text-xs text-slate">{p.category_name}</p>
                                                <p className="text-[11px] text-slate">{p.author_name}</p>
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="flex flex-col items-start gap-1.5">
                                                    <SeoIndicator
                                                        status={p.seo_status}
                                                        label="SEO"
                                                        score={p.seo_score}
                                                        compact
                                                        title={
                                                            p.seo_analyzed_at
                                                                ? `Analisis SEO terakhir: ${p.seo_analyzed_at}`
                                                                : 'Belum pernah dianalisis'
                                                        }
                                                    />
                                                    <SeoIndicator
                                                        status={p.readability_status}
                                                        label="Baca"
                                                        score={p.readability_score}
                                                        compact
                                                        title={
                                                            p.seo_analyzed_at
                                                                ? `Analisis keterbacaan terakhir: ${p.seo_analyzed_at}`
                                                                : 'Belum pernah dianalisis'
                                                        }
                                                    />
                                                </div>
                                            </td>
                                            <td className="px-4 py-3 text-xs">
                                                {p.focus_keyphrase ? (
                                                    <span className="inline-block max-w-[160px] truncate rounded border border-line bg-mist/60 px-2 py-1 font-medium text-navy" title={p.focus_keyphrase}>
                                                        {p.focus_keyphrase}
                                                    </span>
                                                ) : (
                                                    <span className="text-slate">-</span>
                                                )}
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="flex flex-col items-start gap-1.5">
                                                    {p.status === 'published' ? (
                                                        <Badge tone="approved">Terbit</Badge>
                                                    ) : p.status === 'scheduled' ? (
                                                        <Badge tone="revision">Jadwal</Badge>
                                                    ) : (
                                                        <Badge tone="neutral">Draf</Badge>
                                                    )}

                                                    {p.type === 'news' && p.google_news ? (
                                                        <span
                                                            className={cx(
                                                                'rounded-full border px-2 py-0.5 text-[10px] font-semibold',
                                                                googleNewsBadgeClass(p.google_news.code)
                                                            )}
                                                        >
                                                            {p.google_news.label}
                                                        </span>
                                                    ) : null}
                                                </div>
                                            </td>
                                            <td className="px-4 py-3 text-xs text-slate">
                                                {p.published_at || '-'}
                                            </td>
                                            <td className="px-4 py-3 text-right">
                                                <div className="flex items-center justify-end gap-1.5">
                                                    <Link
                                                        href={`/admin/pos/${p.id}/edit`}
                                                        className="inline-flex h-8 items-center gap-1 rounded-lg border border-line px-2.5 text-xs font-semibold text-ink hover:bg-mist"
                                                    >
                                                        <Edit className="h-3.5 w-3.5" aria-hidden="true" />
                                                        <span>Edit</span>
                                                    </Link>
                                                    <button
                                                        type="button"
                                                        aria-label={`Hapus ${p.title}`}
                                                        onClick={() => handleDelete(p.id, p.title)}
                                                        className="inline-flex h-8 cursor-pointer items-center rounded-lg border border-line px-2 text-xs font-semibold text-danger hover:bg-danger/10"
                                                    >
                                                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    {posts.last_page > 1 && (
                        <div className="border-t border-line p-4">
                            <Pagination
                                page={posts.current_page}
                                lastPage={posts.last_page}
                                onChange={(p) =>
                                    router.get('/admin/pos', { ...filters, page: p }, { preserveState: true })
                                }
                            />
                        </div>
                    )}
                </Card>
            </div>
        </AdminLayout>
    );
}
