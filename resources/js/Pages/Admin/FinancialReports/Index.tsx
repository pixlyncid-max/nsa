import Button from '@/Components/ui/Button';
import Card from '@/Components/ui/Card';
import AdminLayout from '@/Layouts/AdminLayout';
import { Head, Link, router } from '@inertiajs/react';
import { Download, Edit2, FileText, Plus, Search, ShieldCheck, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';

interface ReportRow {
    id: number;
    title: string;
    slug: string;
    type: string;
    type_label: string;
    period: string;
    is_published: boolean;
    published_at: string | null;
    download_url: string;
}

interface TypeOption {
    value: string;
    label: string;
}

interface IndexProps {
    reports: ReportRow[];
    pendingRequestsCount: number;
    types: TypeOption[];
    filters: {
        search: string;
        type: string;
    };
}

export default function Index({
    reports,
    pendingRequestsCount,
    types,
    filters,
}: IndexProps) {
    const [search, setSearch] = useState(filters.search);
    const [type, setType] = useState(filters.type);

    const handleFilter = (e: FormEvent) => {
        e.preventDefault();
        router.get(
            route('admin.financial-reports.index'),
            { search: search || undefined, type: type || undefined },
            { preserveState: true }
        );
    };

    const handleDelete = (report: ReportRow) => {
        if (!confirm(`Hapus laporan "${report.title}"?`)) return;
        router.delete(route('admin.financial-reports.destroy', report.id), {
            preserveScroll: true,
        });
    };

    return (
        <AdminLayout title="Laporan Keuangan">
            <Head title="Admin · Laporan Keuangan" />

            <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
                <form onSubmit={handleFilter} className="flex flex-wrap items-center gap-2.5">
                    <div className="relative">
                        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate" />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Cari judul atau periode..."
                            className="h-10 w-64 rounded-control border border-line bg-white pl-9 pr-3 text-sm text-ink focus:border-ocean focus:outline-none focus:ring-2 focus:ring-ocean/15"
                        />
                    </div>

                    <select
                        value={type}
                        onChange={(e) => setType(e.target.value)}
                        className="h-10 rounded-control border border-line bg-white px-3 text-sm text-ink focus:border-ocean focus:outline-none focus:ring-2 focus:ring-ocean/15"
                    >
                        <option value="">Semua Tipe</option>
                        {types.map((t) => (
                            <option key={t.value} value={t.value}>
                                {t.label}
                            </option>
                        ))}
                    </select>

                    <Button type="submit" size="sm" variant="secondary">
                        Terapkan
                    </Button>
                </form>

                <div className="flex flex-wrap items-center gap-2.5">
                    <Button
                        href={route('admin.financial-reports.access-requests')}
                        size="sm"
                        variant="secondary"
                        icon={<ShieldCheck className="h-4 w-4" />}
                    >
                        Antrean Akses{pendingRequestsCount > 0 ? ` (${pendingRequestsCount})` : ''}
                    </Button>

                    <Button
                        href={route('admin.financial-reports.create')}
                        size="sm"
                        icon={<Plus className="h-4 w-4" />}
                    >
                        Tambah Laporan
                    </Button>
                </div>
            </div>

            <Card className="overflow-hidden border-line bg-white shadow-soft">
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                        <thead className="border-b border-line bg-mist/60 text-xs font-bold uppercase tracking-wider text-slate">
                            <tr>
                                <th className="px-4 py-3">Laporan</th>
                                <th className="px-4 py-3">Tipe</th>
                                <th className="px-4 py-3">Periode</th>
                                <th className="px-4 py-3">Publikasi</th>
                                <th className="px-4 py-3 text-right">Aksi</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-line">
                            {reports.length > 0 ? (
                                reports.map((report) => (
                                    <tr key={report.id} className="hover:bg-mist/30">
                                        <td className="px-4 py-3">
                                            <div className="flex items-center gap-3">
                                                <div className="grid h-9 w-9 shrink-0 place-items-center rounded-control bg-ocean/10 text-ocean">
                                                    <FileText className="h-4 w-4" />
                                                </div>
                                                <Link
                                                    href={route('admin.financial-reports.edit', report.id)}
                                                    className="font-bold text-navy hover:text-ocean"
                                                >
                                                    {report.title}
                                                </Link>
                                            </div>
                                        </td>
                                        <td className="px-4 py-3">
                                            <span
                                                className={
                                                    report.type === 'detail'
                                                        ? 'inline-flex rounded-full bg-navy/10 px-2.5 py-0.5 text-xs font-bold text-navy'
                                                        : 'inline-flex rounded-full bg-ocean/10 px-2.5 py-0.5 text-xs font-bold text-ocean'
                                                }
                                            >
                                                {report.type_label}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 font-mono text-xs font-semibold text-ink">
                                            {report.period}
                                        </td>
                                        <td className="px-4 py-3">
                                            {report.is_published ? (
                                                <span className="inline-flex rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                                                    Terbit {report.published_at ? `(${report.published_at})` : ''}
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
                                                    href={report.download_url}
                                                    title="Unduh berkas privat"
                                                    className="grid h-8 w-8 place-items-center rounded-control text-slate hover:bg-mist hover:text-ocean"
                                                >
                                                    <Download className="h-4 w-4" />
                                                </a>
                                                <Link
                                                    href={route('admin.financial-reports.edit', report.id)}
                                                    title="Edit"
                                                    className="grid h-8 w-8 place-items-center rounded-control text-slate hover:bg-mist hover:text-navy"
                                                >
                                                    <Edit2 className="h-4 w-4" />
                                                </Link>
                                                <button
                                                    type="button"
                                                    onClick={() => handleDelete(report)}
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
                                    <td colSpan={5} className="px-4 py-12 text-center text-sm text-slate">
                                        Belum ada laporan keuangan.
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
