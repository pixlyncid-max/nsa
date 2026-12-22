import ImageUploadField from '@/Components/form/ImageUploadField';
import RegionSelect from '@/Components/form/RegionSelect';
import Button from '@/Components/ui/Button';
import Card from '@/Components/ui/Card';
import Input from '@/Components/ui/Input';
import InputError from '@/Components/ui/InputError';
import InputLabel from '@/Components/ui/InputLabel';
import RichTextEditor from '@/Components/ui/RichTextEditor';
import Textarea from '@/Components/ui/Textarea';
import AdminLayout from '@/Layouts/AdminLayout';
import { Head, router, useForm } from '@inertiajs/react';
import { ArrowLeft, Calendar, Plus, Save, Trash2, Upload } from 'lucide-react';
import { useState, type ChangeEvent, type FormEvent } from 'react';

interface GalleryItem {
    path: string;
    url: string;
}

interface AreaUpdateItem {
    id: number;
    date: string | null;
    date_formatted: string | null;
    title: string;
    note: string | null;
    percent: number;
}

interface AreaDetail {
    id: number;
    title: string;
    slug: string;
    summary: string | null;
    description: string | null;
    province_id: number | null;
    regency_id: number | null;
    district_id: number | null;
    village_id: number | null;
    region_label: string;
    progress_percent: number;
    status: string;
    cover_url: string | null;
    gallery: GalleryItem[];
    is_published: boolean;
    updates: AreaUpdateItem[];
}

interface StatusOption {
    value: string;
    label: string;
}

interface FormProps {
    area: AreaDetail | null;
    statuses: StatusOption[];
}

export default function Form({ area, statuses }: FormProps) {
    const isEdit = area !== null;

    const [title, setTitle] = useState(area?.title ?? '');
    const [slug, setSlug] = useState(area?.slug ?? '');
    const [summary, setSummary] = useState(area?.summary ?? '');
    const [description, setDescription] = useState(area?.description ?? '');
    const [provinceId, setProvinceId] = useState<number | null>(area?.province_id ?? null);
    const [regencyId, setRegencyId] = useState<number | null>(area?.regency_id ?? null);
    const [districtId, setDistrictId] = useState<number | null>(area?.district_id ?? null);
    const [villageId, setVillageId] = useState<number | null>(area?.village_id ?? null);
    const [progressPercent, setProgressPercent] = useState<number>(area?.progress_percent ?? 0);
    const [status, setStatus] = useState(area?.status ?? (statuses[0]?.value ?? 'planned'));
    const [isPublished, setIsPublished] = useState<boolean>(area?.is_published ?? true);

    const [coverFile, setCoverFile] = useState<File | null>(null);
    const [removeCover, setRemoveCover] = useState(false);
    const [galleryFiles, setGalleryFiles] = useState<File[]>([]);
    const [removedGallery, setRemovedGallery] = useState<string[]>([]);
    const [saving, setSaving] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});

    const updateForm = useForm({
        date: new Date().toISOString().slice(0, 10),
        title: '',
        note: '',
        percent: area?.progress_percent ?? 0,
    });

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        setSaving(true);
        setErrors({});

        const payload: Record<string, unknown> = {
            title,
            slug: slug || null,
            summary,
            description,
            province_id: provinceId,
            regency_id: regencyId,
            district_id: districtId,
            village_id: villageId,
            progress_percent: progressPercent,
            status,
            is_published: isPublished ? 1 : 0,
            remove_cover: removeCover ? 1 : 0,
            removed_gallery: removedGallery,
        };

        if (coverFile) {
            payload.cover = coverFile;
        }
        if (galleryFiles.length > 0) {
            payload.gallery_files = galleryFiles;
        }
        if (isEdit) {
            payload._method = 'put';
        }

        const target = isEdit
            ? route('admin.coached-areas.update', area.id)
            : route('admin.coached-areas.store');

        router.post(target, payload as never, {
            forceFormData: true,
            preserveScroll: true,
            onError: (err) => setErrors(err),
            onSuccess: () => {
                setGalleryFiles([]);
                setRemovedGallery([]);
            },
            onFinish: () => setSaving(false),
        });
    };

    const handleGalleryFilesChange = (e: ChangeEvent<HTMLInputElement>) => {
        const files = e.target.files ? Array.from(e.target.files) : [];
        if (files.length > 0) {
            setGalleryFiles((prev) => [...prev, ...files]);
        }
    };

    const handleAddUpdate = (e: FormEvent) => {
        e.preventDefault();
        if (!area) return;

        updateForm.post(route('admin.coached-areas.updates.store', area.id), {
            preserveScroll: true,
            onSuccess: () => {
                setProgressPercent(updateForm.data.percent);
                updateForm.reset('title', 'note');
            },
        });
    };

    const handleDeleteUpdate = (updateId: number) => {
        if (!area || !confirm('Hapus catatan pembaruan progres ini?')) return;
        router.delete(
            route('admin.coached-areas.updates.destroy', [area.id, updateId]),
            { preserveScroll: true }
        );
    };

    const visibleExistingGallery = (area?.gallery ?? []).filter(
        (item) => !removedGallery.includes(item.path)
    );

    return (
        <AdminLayout
            title={isEdit ? `Edit: ${area.title}` : 'Tambah Wilayah Binaan'}
        >
            <Head title={isEdit ? `Edit Wilayah Binaan · ${area.title}` : 'Tambah Wilayah Binaan'} />

            <div className="mb-5">
                <Button
                    href={route('admin.coached-areas.index')}
                    variant="ghost"
                    size="sm"
                    icon={<ArrowLeft className="h-4 w-4" />}
                >
                    Kembali ke Daftar
                </Button>
            </div>

            <div className="grid gap-6 lg:grid-cols-12">
                <form onSubmit={handleSubmit} className="space-y-6 lg:col-span-8">
                    <Card className="space-y-5 border-line bg-white p-6 shadow-soft">
                        <div>
                            <InputLabel htmlFor="title" value="Judul Wilayah Binaan *" />
                            <Input
                                id="title"
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                className="mt-1.5 w-full"
                                required
                            />
                            <InputError message={errors.title} className="mt-1" />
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
                            <InputLabel htmlFor="summary" value="Ringkasan Singkat" />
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
                            <InputLabel value="Penjelasan Lengkap" />
                            <div className="mt-1.5">
                                <RichTextEditor
                                    value={description}
                                    onChange={setDescription}
                                />
                            </div>
                            <InputError message={errors.description} className="mt-1" />
                        </div>
                    </Card>

                    <Card className="space-y-4 border-line bg-white p-6 shadow-soft">
                        <div>
                            <h3 className="font-display text-base font-bold text-navy">
                                Lokasi Wilayah Binaan
                            </h3>
                            <p className="mt-0.5 text-xs text-slate">
                                Pilih hingga tingkat terdalam yang relevan; tingkat di atasnya otomatis diturunkan dari hierarki.
                            </p>
                        </div>

                        <RegionSelect
                            provinceId={provinceId}
                            regencyId={regencyId}
                            districtId={districtId}
                            villageId={villageId}
                            onChange={(next) => {
                                setProvinceId(next.province_id);
                                setRegencyId(next.regency_id);
                                setDistrictId(next.district_id);
                                setVillageId(next.village_id);
                            }}
                            errors={errors}
                            required={false}
                        />
                    </Card>

                    <Card className="space-y-5 border-line bg-white p-6 shadow-soft">
                        <h3 className="font-display text-base font-bold text-navy">
                            Foto Sampul &amp; Galeri
                        </h3>

                        <ImageUploadField
                            id="cover-upload"
                            label="Foto Sampul Utama"
                            currentPhotoUrl={removeCover ? null : area?.cover_url}
                            onChange={(file) => {
                                setCoverFile(file);
                                if (file === null) {
                                    setRemoveCover(true);
                                } else {
                                    setRemoveCover(false);
                                }
                            }}
                            error={errors.cover}
                            maxSizeMb={4}
                        />

                        <div className="border-t border-line pt-4">
                            <InputLabel value="Foto Galeri Tambahan" />
                            <label className="mt-2 inline-flex cursor-pointer items-center gap-2 rounded-control border border-line bg-mist/50 px-4 py-2 text-xs font-semibold text-navy hover:border-ocean">
                                <Upload className="h-4 w-4 text-ocean" />
                                <span>Pilih Foto Galeri</span>
                                <input
                                    type="file"
                                    accept="image/*"
                                    multiple
                                    onChange={handleGalleryFilesChange}
                                    className="sr-only"
                                />
                            </label>

                            {galleryFiles.length > 0 ? (
                                <p className="mt-2 text-xs text-ocean">
                                    {galleryFiles.length} foto baru siap diunggah saat disimpan.
                                </p>
                            ) : null}

                            {visibleExistingGallery.length > 0 ? (
                                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                                    {visibleExistingGallery.map((item) => (
                                        <div
                                            key={item.path}
                                            className="group relative overflow-hidden rounded-control border border-line"
                                        >
                                            <img
                                                src={item.url}
                                                alt="Galeri"
                                                className="aspect-[4/3] w-full object-cover"
                                            />
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setRemovedGallery((prev) => [...prev, item.path])
                                                }
                                                title="Hapus foto dari galeri"
                                                className="absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-full bg-white/90 text-danger shadow-xs hover:bg-white"
                                            >
                                                <Trash2 className="h-3.5 w-3.5" />
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            ) : null}
                        </div>
                    </Card>

                    <Card className="grid gap-4 border-line bg-white p-6 shadow-soft sm:grid-cols-3">
                        <div>
                            <InputLabel htmlFor="status" value="Status" />
                            <select
                                id="status"
                                value={status}
                                onChange={(e) => setStatus(e.target.value)}
                                className="mt-1.5 h-11 w-full rounded-control border border-line bg-white px-3 text-sm text-ink focus:border-ocean focus:outline-none focus:ring-2 focus:ring-ocean/15"
                            >
                                {statuses.map((st) => (
                                    <option key={st.value} value={st.value}>
                                        {st.label}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <InputLabel htmlFor="progress_percent" value="Progres (%)" />
                            <Input
                                id="progress_percent"
                                type="number"
                                min={0}
                                max={100}
                                value={progressPercent}
                                onChange={(e) => setProgressPercent(Number(e.target.value))}
                                className="mt-1.5 w-full"
                            />
                            <InputError message={errors.progress_percent} className="mt-1" />
                        </div>

                        <div className="flex items-end pb-2">
                            <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-semibold text-navy">
                                <input
                                    type="checkbox"
                                    checked={isPublished}
                                    onChange={(e) => setIsPublished(e.target.checked)}
                                    className="h-4 w-4 rounded border-line text-ocean focus:ring-ocean"
                                />
                                <span>Terbitkan ke Publik</span>
                            </label>
                        </div>
                    </Card>

                    <div className="flex justify-end">
                        <Button
                            type="submit"
                            loading={saving}
                            disabled={saving}
                            icon={<Save className="h-4 w-4" />}
                        >
                            {isEdit ? 'Simpan Perubahan' : 'Simpan Wilayah Binaan'}
                        </Button>
                    </div>
                </form>

                {/* Panel Kanan: Pembaruan Progres (hanya saat edit) */}
                <div className="space-y-6 lg:col-span-4">
                    {isEdit ? (
                        <>
                            <Card className="border-line bg-white p-6 shadow-soft">
                                <h3 className="font-display text-base font-bold text-navy">
                                    Tambah Pembaruan Progres
                                </h3>
                                <form onSubmit={handleAddUpdate} className="mt-4 space-y-3.5">
                                    <div>
                                        <InputLabel htmlFor="upd_date" value="Tanggal" />
                                        <Input
                                            id="upd_date"
                                            type="date"
                                            value={updateForm.data.date}
                                            onChange={(e) => updateForm.setData('date', e.target.value)}
                                            className="mt-1 w-full"
                                            required
                                        />
                                    </div>
                                    <div>
                                        <InputLabel htmlFor="upd_title" value="Judul Pembaruan" />
                                        <Input
                                            id="upd_title"
                                            value={updateForm.data.title}
                                            onChange={(e) => updateForm.setData('title', e.target.value)}
                                            placeholder="Mis. Instalasi aerator selesai"
                                            className="mt-1 w-full"
                                            required
                                        />
                                    </div>
                                    <div>
                                        <InputLabel htmlFor="upd_percent" value="Progres Terbaru (%)" />
                                        <Input
                                            id="upd_percent"
                                            type="number"
                                            min={0}
                                            max={100}
                                            value={updateForm.data.percent}
                                            onChange={(e) =>
                                                updateForm.setData('percent', Number(e.target.value))
                                            }
                                            className="mt-1 w-full"
                                            required
                                        />
                                    </div>
                                    <div>
                                        <InputLabel htmlFor="upd_note" value="Catatan Lapangan" />
                                        <Textarea
                                            id="upd_note"
                                            rows={3}
                                            value={updateForm.data.note}
                                            onChange={(e) => updateForm.setData('note', e.target.value)}
                                            className="mt-1 w-full"
                                        />
                                    </div>
                                    <Button
                                        type="submit"
                                        size="sm"
                                        fullWidth
                                        loading={updateForm.processing}
                                        disabled={updateForm.processing}
                                        icon={<Plus className="h-4 w-4" />}
                                    >
                                        Tambahkan Pembaruan
                                    </Button>
                                </form>
                            </Card>

                            <Card className="border-line bg-white p-6 shadow-soft">
                                <h3 className="font-display text-base font-bold text-navy">
                                    Riwayat Pembaruan ({area.updates.length})
                                </h3>
                                {area.updates.length > 0 ? (
                                    <div className="mt-4 divide-y divide-line">
                                        {area.updates.map((upd) => (
                                            <div key={upd.id} className="py-3 first:pt-0 last:pb-0">
                                                <div className="flex items-center justify-between gap-2">
                                                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-ocean">
                                                        <Calendar className="h-3.5 w-3.5" />
                                                        {upd.date_formatted ?? upd.date}
                                                    </span>
                                                    <div className="flex items-center gap-2">
                                                        <span className="font-mono text-xs font-bold text-navy">
                                                            {upd.percent}%
                                                        </span>
                                                        <button
                                                            type="button"
                                                            onClick={() => handleDeleteUpdate(upd.id)}
                                                            className="text-slate hover:text-danger"
                                                            title="Hapus pembaruan"
                                                        >
                                                            <Trash2 className="h-3.5 w-3.5" />
                                                        </button>
                                                    </div>
                                                </div>
                                                <p className="mt-1 text-sm font-bold text-navy">
                                                    {upd.title}
                                                </p>
                                                {upd.note ? (
                                                    <p className="mt-0.5 text-xs text-slate">
                                                        {upd.note}
                                                    </p>
                                                ) : null}
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <p className="mt-3 text-xs text-slate">
                                        Belum ada catatan pembaruan progres.
                                    </p>
                                )}
                            </Card>
                        </>
                    ) : (
                        <Card className="border-line bg-mist/40 p-6 text-xs leading-relaxed text-slate shadow-soft">
                            Simpan wilayah binaan terlebih dahulu untuk mulai menambahkan catatan linimasa pembaruan progres.
                        </Card>
                    )}
                </div>
            </div>
        </AdminLayout>
    );
}
