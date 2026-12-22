import Button from '@/Components/ui/Button';
import Card from '@/Components/ui/Card';
import Input from '@/Components/ui/Input';
import InputError from '@/Components/ui/InputError';
import InputLabel from '@/Components/ui/InputLabel';
import Textarea from '@/Components/ui/Textarea';
import AdminLayout from '@/Layouts/AdminLayout';
import { Head, router } from '@inertiajs/react';
import { ArrowLeft, Save, Upload } from 'lucide-react';
import { useState, type FormEvent } from 'react';

interface ReportDetail {
    id: number;
    title: string;
    slug: string;
    type: string;
    period: string;
    summary: string | null;
    is_published: boolean;
    published_at: string | null;
    file_name: string;
}

interface TypeOption {
    value: string;
    label: string;
}

interface FormProps {
    report: ReportDetail | null;
    types: TypeOption[];
}

export default function Form({ report, types }: FormProps) {
    const isEdit = report !== null;

    const [title, setTitle] = useState(report?.title ?? '');
    const [slug, setSlug] = useState(report?.slug ?? '');
    const [type, setType] = useState(report?.type ?? (types[0]?.value ?? 'ringkas'));
    const [period, setPeriod] = useState(report?.period ?? '');
    const [summary, setSummary] = useState(report?.summary ?? '');
    const [isPublished, setIsPublished] = useState<boolean>(report?.is_published ?? true);
    const [publishedAt, setPublishedAt] = useState(report?.published_at ?? '');
    const [file, setFile] = useState<File | null>(null);
    const [saving, setSaving] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        setSaving(true);
        setErrors({});

        const payload: Record<string, unknown> = {
            title,
            slug: slug || null,
            type,
            period,
            summary,
            is_published: isPublished ? 1 : 0,
            published_at: publishedAt || null,
        };

        if (file) {
            payload.file = file;
        }
        if (isEdit) {
            payload._method = 'put';
        }

        const target = isEdit
            ? route('admin.financial-reports.update', report.id)
            : route('admin.financial-reports.store');

        router.post(target, payload as never, {
            forceFormData: true,
            onError: (err) => setErrors(err),
            onFinish: () => setSaving(false),
        });
    };

    return (
        <AdminLayout title={isEdit ? `Edit: ${report.title}` : 'Tambah Laporan Keuangan'}>
            <Head title={isEdit ? `Edit Laporan · ${report.title}` : 'Tambah Laporan Keuangan'} />

            <div className="mb-5">
                <Button
                    href={route('admin.financial-reports.index')}
                    variant="ghost"
                    size="sm"
                    icon={<ArrowLeft className="h-4 w-4" />}
                >
                    Kembali ke Daftar
                </Button>
            </div>

            <form onSubmit={handleSubmit} className="max-w-3xl space-y-6">
                <Card className="space-y-5 border-line bg-white p-6 shadow-soft">
                    <div>
                        <InputLabel htmlFor="title" value="Judul Laporan *" />
                        <Input
                            id="title"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            className="mt-1.5 w-full"
                            required
                        />
                        <InputError message={errors.title} className="mt-1" />
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                            <InputLabel htmlFor="type" value="Tipe Laporan *" />
                            <select
                                id="type"
                                value={type}
                                onChange={(e) => setType(e.target.value)}
                                className="mt-1.5 h-11 w-full rounded-control border border-line bg-white px-3 text-sm text-ink focus:border-ocean focus:outline-none focus:ring-2 focus:ring-ocean/15"
                            >
                                {types.map((t) => (
                                    <option key={t.value} value={t.value}>
                                        {t.label}
                                    </option>
                                ))}
                            </select>
                            <InputError message={errors.type} className="mt-1" />
                        </div>

                        <div>
                            <InputLabel htmlFor="period" value="Periode *" />
                            <Input
                                id="period"
                                value={period}
                                onChange={(e) => setPeriod(e.target.value)}
                                placeholder="Mis. 2026-Q1 atau 2025"
                                className="mt-1.5 w-full"
                                required
                            />
                            <InputError message={errors.period} className="mt-1" />
                        </div>
                    </div>

                    <div>
                        <InputLabel htmlFor="slug" value="Slug URL (opsional)" />
                        <Input
                            id="slug"
                            value={slug}
                            onChange={(e) => setSlug(e.target.value)}
                            placeholder="Otomatis dari judul bila kosong"
                            className="mt-1.5 w-full"
                        />
                        <InputError message={errors.slug} className="mt-1" />
                    </div>

                    <div>
                        <InputLabel htmlFor="summary" value="Ringkasan Laporan" />
                        <Textarea
                            id="summary"
                            rows={3}
                            value={summary}
                            onChange={(e) => setSummary(e.target.value)}
                            className="mt-1.5 w-full"
                        />
                        <InputError message={errors.summary} className="mt-1" />
                    </div>

                    <div>
                        <InputLabel
                            value={isEdit ? 'Ganti Berkas Laporan (Disk Privat)' : 'Unggah Berkas Laporan (Disk Privat) *'}
                        />
                        <label className="mt-2 inline-flex cursor-pointer items-center gap-2 rounded-control border border-line bg-mist/50 px-4 py-2.5 text-xs font-semibold text-navy hover:border-ocean">
                            <Upload className="h-4 w-4 text-ocean" />
                            <span>{file ? file.name : 'Pilih PDF / Excel / CSV (maks. 10 MB)'}</span>
                            <input
                                type="file"
                                accept=".pdf,.xlsx,.xls,.csv"
                                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                                className="sr-only"
                                required={!isEdit}
                            />
                        </label>
                        {isEdit && report.file_name ? (
                            <p className="mt-1.5 text-xs text-slate">
                                Berkas saat ini: <span className="font-mono">{report.file_name}</span>
                            </p>
                        ) : null}
                        <InputError message={errors.file} className="mt-1" />
                    </div>

                    <div className="grid gap-4 border-t border-line pt-4 sm:grid-cols-2">
                        <div className="flex items-center">
                            <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-semibold text-navy">
                                <input
                                    type="checkbox"
                                    checked={isPublished}
                                    onChange={(e) => setIsPublished(e.target.checked)}
                                    className="h-4 w-4 rounded border-line text-ocean focus:ring-ocean"
                                />
                                <span>Terbitkan Laporan</span>
                            </label>
                        </div>

                        <div>
                            <InputLabel htmlFor="published_at" value="Tanggal Terbit (opsional)" />
                            <Input
                                id="published_at"
                                type="datetime-local"
                                value={publishedAt}
                                onChange={(e) => setPublishedAt(e.target.value)}
                                className="mt-1 w-full"
                            />
                        </div>
                    </div>
                </Card>

                <div className="flex justify-end">
                    <Button
                        type="submit"
                        loading={saving}
                        disabled={saving}
                        icon={<Save className="h-4 w-4" />}
                    >
                        {isEdit ? 'Simpan Perubahan' : 'Simpan Laporan'}
                    </Button>
                </div>
            </form>
        </AdminLayout>
    );
}
