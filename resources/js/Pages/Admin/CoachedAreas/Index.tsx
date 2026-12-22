import Button from '@/Components/ui/Button';
import Card from '@/Components/ui/Card';
import AdminLayout from '@/Layouts/AdminLayout';
import { Head, Link, router } from '@inertiajs/react';
import { Edit2, ExternalLink, MapPin, Plus, Search, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';

interface AreaRow {
    id: number;
    title: string;
    slug: string;
    region_label: string;
    progress_percent: number;
    status: string;
    status_label: string;
    cover_url: string | null;
    is_published: boolean;
    updates_count: number;
}

interface StatusOption {
    value: string;
    label: string;
}

interface IndexProps {
    areas: AreaRow[];
    statuses: StatusOption[];
    filters: {
        search: string;
        status: string;
    };
}

export default function Index({ areas, statuses, filters }: IndexProps) {
    const [search, setSearch] = useState(filters.search);
    const [status, setStatus] = useState(filters.status);

    const handleFilter = (e: FormEvent) => {
        e.preventDefault();
        router.get(
            route('admin.coached-areas.index'),
            { search: search || undefined, status: status || undefined },
            { preserveState: true }
        );
    };

    const handleDelete = (area: AreaRow) => {
        if (!confirm(`Hapus wilayah binaan "${area.title}"?`)) return;
        router.delete(route('admin.coached-areas.destroy', area.id), {
            preserveScroll: true,
        });
    };

    return (
        <AdminLayout title="Wilayah Binaan Kami">
            <Head title="Admin · Wilayah Binaan" />

            <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
                <form onSubmit={handleFilter} className="flex flex-wrap items-center gap-2.5">
                    <div className="relative">
                        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate" />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Cari wilayah binaan..."
                            className="h-10 w-64 rounded-control border border-line bg-white pl-9 pr-3 text-sm text-ink focus:border-ocean focus:outline-none focus:ring-2 focus:ring-ocean/15"
                        />
                    </div>

                    <select
                        value={status}
                        onChange={(e) => setStatus(e.target.value)}
                        className="h-10 rounded-control border border-line bg-white px-3 text-sm text-ink focus:border-ocean focus:outline-none focus:ring-2 focus:ring-ocean/15"
                    >
                        <option value="">Semua Status</option>
                        {statuses.map((st) => (
                            <option key={st.value} value={st.value}>
                                {st.label}
                            </option>
                        ))}
                    </select>

                    <Button type="submit" size="sm" variant="secondary">
                        Terapkan
                    </Button>
                </form>

                <Button
                    href={route('admin.coached-areas.create')}
                    size="sm"
                    icon={<Plus className="h-4 w-4" />}
                >
                    Tambah Wilayah Binaan
                </Button>
            </div>

            <Card className="overflow-hidden border-line bg-white shadow-soft">
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                        <thead className="border-b border-line bg-mist/60 text-xs font-bold uppercase tracking-wider text-slate">
                            <tr>
                                <th className="px-4 py-3">Wilayah Binaan</th>
                                <th className="px-4 py-3">Lokasi</th>
                                <th className="px-4 py-3">Progres</th>
                                <th className="px-4 py-3">Status</th>
                                <th className="px-4 py-3">Publikasi</th>
                                <th className="px-4 py-3 text-right">Aksi</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-line">
                            {areas.length > 0 ? (
                                areas.map((area) => (
                                    <tr key={area.id} className="hover:bg-mist/30">
                                        <td className="px-4 py-3">
                                            <div className="flex items-center gap-3">
                                                {area.cover_url ? (
                                                    <img
                                                        src={area.cover_url}
                                                        alt={area.title}
                                                        className="h-10 w-14 shrink-0 rounded-control border border-line object-cover"
                                                    />
                                                ) : (
                                                    <div className="grid h-10 w-14 shrink-0 place-items-center rounded-control border border-line bg-mist text-slate">
                                                        <MapPin className="h-4 w-4" />
                                                    </div>
                                                )}
                                                <div className="min-w-0">
                                                    <Link
                                                        href={route('admin.coached-areas.edit', area.id)}
                                                        className="font-bold text-navy hover:text-ocean"
                                                    >
                                                        {area.title}
                                                    </Link>
                                                    <p className="text-xs text-slate">
                                                        {area.updates_count} pembaruan progres
                                                    </p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-4 py-3 text-xs text-slate">
                                            {area.region_label || '-'}
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="flex items-center gap-2">
                                                <div className="h-2 w-20 overflow-hidden rounded-full bg-mist">
                                                    <div
                                                        className="h-full rounded-full bg-ocean"
                                                        style={{ width: `${area.progress_percent}%` }}
                                                    />
                                                </div>
                                                <span className="font-mono text-xs font-bold text-navy">
                                                    {area.progress_percent}%
                                                </span>
                                            </div>
                                        </td>
                                        <td className="px-4 py-3">
                                            <span className="inline-flex rounded-full bg-ocean/10 px-2.5 py-0.5 text-xs font-bold text-ocean">
                                                {area.status_label}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3">
                                            {area.is_published ? (
                                                <span className="inline-flex rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                                                    Terbit
                                                </span>
                                            ) : (
                                                <span className="inline-flex rounded-full bg-slate/10 px-2.5 py-0.5 text-xs font-semibold text-slate">
                                                    Draf
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-4 py-3 text-right whitespace-nowrap">
                                            <div className="inline-flex items-center gap-1.5">
                                                <a
                                                    href={`/tinjau-kami/wilayah-binaan/${area.slug}`}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    title="Lihat halaman publik"
                                                    className="grid h-8 w-8 place-items-center rounded-control text-slate hover:bg-mist hover:text-ocean"
                                                >
                                                    <ExternalLink className="h-4 w-4" />
                                                </a>
                                                <Link
                                                    href={route('admin.coached-areas.edit', area.id)}
                                                    title="Edit"
                                                    className="grid h-8 w-8 place-items-center rounded-control text-slate hover:bg-mist hover:text-navy"
                                                >
                                                    <Edit2 className="h-4 w-4" />
                                                </Link>
                                                <button
                                                    type="button"
                                                    onClick={() => handleDelete(area)}
                                                    title="Hapus"
                                                    className="grid h-8 w-8 place-items-center rounded-control text-slate hover:bg-danger/10 hover:text-danger"
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan={6} className="px-4 py-12 text-center text-sm text-slate">
                                        Belum ada data wilayah binaan.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </Card>
        </AdminLayout>
    );
}
