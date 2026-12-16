import AdminLayout from '@/Layouts/AdminLayout';
import Badge from '@/Components/ui/Badge';
import Button from '@/Components/ui/Button';
import Card from '@/Components/ui/Card';
import EmptyState from '@/Components/ui/EmptyState';
import Input from '@/Components/ui/Input';
import Modal from '@/Components/ui/Modal';
import Pagination from '@/Components/ui/Pagination';
import Textarea from '@/Components/ui/Textarea';
import { cx } from '@/lib/cx';
import { focusRing } from '@/lib/ui';
import { router } from '@inertiajs/react';
import {
    Calendar,
    Camera,
    Edit3,
    MapPin,
    Plus,
    Search,
    Trash2,
    Upload,
    X,
} from 'lucide-react';
import React, { useState } from 'react';

interface ActivityPhotoItem {
    id: number;
    title: string;
    caption: string | null;
    location: string | null;
    activity_date: string | null;
    activity_date_label: string | null;
    sort_order: number;
    is_active: boolean;
    image_url: string | null;
    creator_name: string | null;
    created_at: string | null;
}

interface PaginationLink {
    url: string | null;
    label: string;
    active: boolean;
}

interface Props {
    photos: {
        data: ActivityPhotoItem[];
        links: PaginationLink[];
        total: number;
    };
    filters: {
        q: string;
    };
}

interface FormState {
    title: string;
    caption: string;
    location: string;
    activity_date: string;
    sort_order: string;
    is_active: boolean;
    image: File | null;
}

const emptyForm: FormState = {
    title: '',
    caption: '',
    location: '',
    activity_date: '',
    sort_order: '0',
    is_active: true,
    image: null,
};

export default function ActivityPhotosIndex({ photos, filters }: Props) {
    const [search, setSearch] = useState(filters.q || '');
    const [modalOpen, setModalOpen] = useState(false);
    const [editingItem, setEditingItem] = useState<ActivityPhotoItem | null>(
        null
    );
    const [deleteTarget, setDeleteTarget] = useState<ActivityPhotoItem | null>(
        null
    );
    const [form, setForm] = useState<FormState>(emptyForm);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [submitting, setSubmitting] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});

    const openCreateModal = () => {
        setEditingItem(null);
        setForm(emptyForm);
        setPreviewUrl(null);
        setErrors({});
        setModalOpen(true);
    };

    const openEditModal = (item: ActivityPhotoItem) => {
        setEditingItem(item);
        setForm({
            title: item.title,
            caption: item.caption || '',
            location: item.location || '',
            activity_date: item.activity_date || '',
            sort_order: String(item.sort_order ?? 0),
            is_active: item.is_active,
            image: null,
        });
        setPreviewUrl(item.image_url);
        setErrors({});
        setModalOpen(true);
    };

    const closeModal = () => {
        if (submitting) return;
        setModalOpen(false);
        setEditingItem(null);
        setErrors({});
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0] ?? null;
        setForm((prev) => ({ ...prev, image: file }));
        if (file) {
            setPreviewUrl(URL.createObjectURL(file));
        }
    };

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        router.get(
            '/admin/foto-kegiatan',
            { q: search },
            { preserveState: true, replace: true }
        );
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setSubmitting(true);
        setErrors({});

        const payload = new FormData();
        payload.append('title', form.title);
        payload.append('caption', form.caption);
        payload.append('location', form.location);
        payload.append('activity_date', form.activity_date);
        payload.append('sort_order', form.sort_order || '0');
        payload.append('is_active', form.is_active ? '1' : '0');
        if (form.image) {
            payload.append('image', form.image);
        }

        if (editingItem) {
            payload.append('_method', 'PUT');
            router.post(`/admin/foto-kegiatan/${editingItem.id}`, payload, {
                forceFormData: true,
                onError: (errs) => setErrors(errs),
                onSuccess: () => {
                    setModalOpen(false);
                    setEditingItem(null);
                },
                onFinish: () => setSubmitting(false),
            });
            return;
        }

        router.post('/admin/foto-kegiatan', payload, {
            forceFormData: true,
            onError: (errs) => setErrors(errs),
            onSuccess: () => {
                setModalOpen(false);
            },
            onFinish: () => setSubmitting(false),
        });
    };

    const handleDelete = () => {
        if (!deleteTarget) return;
        setDeleting(true);
        router.delete(`/admin/foto-kegiatan/${deleteTarget.id}`, {
            onSuccess: () => setDeleteTarget(null),
            onFinish: () => setDeleting(false),
        });
    };

    return (
        <AdminLayout title="Foto / Gambar Kegiatan">
            <div className="space-y-6">
                {/* Header Halaman */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="font-display text-2xl font-bold tracking-tight text-navy">
                            Foto / Gambar Kegiatan
                        </h1>
                        <p className="mt-1 text-sm text-slate">
                            Kelola galeri dokumentasi kegiatan organisasi yang
                            ditampilkan pada halaman Artikel &amp; Berita.
                        </p>
                    </div>
                    <Button
                        type="button"
                        onClick={openCreateModal}
                        iconLeft={<Plus className="h-4 w-4" />}
                    >
                        Tambah Foto Kegiatan
                    </Button>
                </div>

                {/* Filter & Pencarian */}
                <Card className="p-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <form
                            onSubmit={handleSearch}
                            className="flex w-full max-w-md items-center gap-2"
                        >
                            <div className="relative flex-1">
                                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate" />
                                <input
                                    type="text"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder="Cari judul, lokasi, atau keterangan..."
                                    className={cx(
                                        'h-10 w-full rounded-control border border-line bg-white pl-9 pr-8 text-sm text-ink placeholder:text-slate focus:border-ocean',
                                        focusRing
                                    )}
                                />
                                {search ? (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setSearch('');
                                            router.get(
                                                '/admin/foto-kegiatan',
                                                {},
                                                { preserveState: true }
                                            );
                                        }}
                                        aria-label="Hapus pencarian"
                                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate hover:text-navy"
                                    >
                                        <X className="h-3.5 w-3.5" />
                                    </button>
                                ) : null}
                            </div>
                            <Button type="submit" variant="secondary" size="sm">
                                Cari
                            </Button>
                        </form>
                        <p className="text-xs font-medium text-slate">
                            Total {photos.total} foto kegiatan
                        </p>
                    </div>
                </Card>

                {/* Grid Galeri CMS */}
                {photos.data.length === 0 ? (
                    <Card className="p-10">
                        <EmptyState
                            icon={Camera}
                            title="Belum ada foto kegiatan"
                            description="Tambahkan foto dokumentasi kegiatan agar tampil di galeri halaman Artikel & Berita."
                            action={
                                <Button type="button" onClick={openCreateModal}>
                                    <Plus className="mr-1.5 h-4 w-4" />
                                    Tambah Foto Pertama
                                </Button>
                            }
                        />
                    </Card>
                ) : (
                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                        {photos.data.map((item) => (
                            <Card
                                key={item.id}
                                className="flex flex-col overflow-hidden p-0"
                            >
                                <div className="relative aspect-[16/10] w-full bg-mist overflow-hidden">
                                    {item.image_url ? (
                                        <img
                                            src={item.image_url}
                                            alt={item.title}
                                            className="h-full w-full object-cover"
                                        />
                                    ) : (
                                        <div className="flex h-full w-full items-center justify-center text-slate">
                                            <Camera className="h-8 w-8" />
                                        </div>
                                    )}
                                    <div className="absolute right-3 top-3">
                                        <Badge
                                            tone={
                                                item.is_active
                                                    ? 'approved'
                                                    : 'neutral'
                                            }
                                        >
                                            {item.is_active ? 'Aktif' : 'Nonaktif'}
                                        </Badge>
                                    </div>
                                </div>

                                <div className="flex flex-1 flex-col justify-between p-4">
                                    <div>
                                        <h2 className="font-display text-base font-bold text-navy line-clamp-2">
                                            {item.title}
                                        </h2>
                                        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate">
                                            {item.activity_date_label ? (
                                                <span className="inline-flex items-center gap-1">
                                                    <Calendar className="h-3.5 w-3.5 text-ocean" />
                                                    {item.activity_date_label}
                                                </span>
                                            ) : null}
                                            {item.location ? (
                                                <span className="inline-flex items-center gap-1">
                                                    <MapPin className="h-3.5 w-3.5 text-ocean" />
                                                    {item.location}
                                                </span>
                                            ) : null}
                                        </div>
                                        {item.caption ? (
                                            <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate">
                                                {item.caption}
                                            </p>
                                        ) : null}
                                    </div>

                                    <div className="mt-4 flex items-center justify-between border-t border-line pt-3">
                                        <span className="text-[11px] font-medium text-slate">
                                            Urutan: {item.sort_order}
                                        </span>
                                        <div className="flex items-center gap-2">
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant="secondary"
                                                onClick={() => openEditModal(item)}
                                                iconLeft={
                                                    <Edit3 className="h-3.5 w-3.5" />
                                                }
                                            >
                                                Ubah
                                            </Button>
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant="danger"
                                                onClick={() =>
                                                    setDeleteTarget(item)
                                                }
                                                aria-label={`Hapus ${item.title}`}
                                            >
                                                <Trash2 className="h-3.5 w-3.5" />
                                            </Button>
                                        </div>
                                    </div>
                                </div>
                            </Card>
                        ))}
                    </div>
                )}

                <Pagination links={photos.links} />
            </div>

            {/* Modal Tambah / Edit Foto Kegiatan */}
            <Modal
                open={modalOpen}
                onClose={closeModal}
                title={
                    editingItem
                        ? 'Ubah Foto Kegiatan'
                        : 'Tambah Foto Kegiatan'
                }
            >
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="mb-1.5 block text-xs font-semibold text-navy">
                            Foto Kegiatan {!editingItem ? '*' : '(Opsional jika tidak diubah)'}
                        </label>
                        <label
                            className={cx(
                                'flex cursor-pointer flex-col items-center justify-center rounded-card border border-dashed border-line bg-mist/40 p-4 text-center transition-colors hover:border-ocean hover:bg-mist',
                                focusRing
                            )}
                        >
                            {previewUrl ? (
                                <img
                                    src={previewUrl}
                                    alt="Pratinjau foto kegiatan"
                                    className="mb-3 max-h-48 w-full rounded-lg object-cover"
                                />
                            ) : (
                                <Upload className="mb-2 h-6 w-6 text-ocean" />
                            )}
                            <span className="text-xs font-semibold text-navy">
                                {previewUrl
                                    ? 'Klik untuk mengganti foto'
                                    : 'Pilih file foto (JPG, PNG, WEBP, maks. 5MB)'}
                            </span>
                            <input
                                type="file"
                                accept="image/jpeg,image/png,image/webp"
                                onChange={handleFileChange}
                                className="sr-only"
                            />
                        </label>
                        {errors.image ? (
                            <p className="mt-1 text-xs font-medium text-danger">
                                {errors.image}
                            </p>
                        ) : null}
                    </div>

                    <div>
                        <label
                            htmlFor="photo-title"
                            className="mb-1.5 block text-xs font-semibold text-navy"
                        >
                            Judul Kegiatan *
                        </label>
                        <Input
                            id="photo-title"
                            type="text"
                            required
                            value={form.title}
                            onChange={(e) =>
                                setForm((prev) => ({
                                    ...prev,
                                    title: e.target.value,
                                }))
                            }
                            placeholder="Contoh: Panen Raya Nila Merah Bersama Pokdakan"
                            error={errors.title}
                        />
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <label
                                htmlFor="photo-date"
                                className="mb-1.5 block text-xs font-semibold text-navy"
                            >
                                Tanggal Kegiatan
                            </label>
                            <Input
                                id="photo-date"
                                type="date"
                                value={form.activity_date}
                                onChange={(e) =>
                                    setForm((prev) => ({
                                        ...prev,
                                        activity_date: e.target.value,
                                    }))
                                }
                                error={errors.activity_date}
                            />
                        </div>
                        <div>
                            <label
                                htmlFor="photo-location"
                                className="mb-1.5 block text-xs font-semibold text-navy"
                            >
                                Lokasi
                            </label>
                            <Input
                                id="photo-location"
                                type="text"
                                value={form.location}
                                onChange={(e) =>
                                    setForm((prev) => ({
                                        ...prev,
                                        location: e.target.value,
                                    }))
                                }
                                placeholder="Contoh: Samarinda, Kalimantan Timur"
                                error={errors.location}
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <label
                                htmlFor="photo-order"
                                className="mb-1.5 block text-xs font-semibold text-navy"
                            >
                                Urutan Tampil
                            </label>
                            <Input
                                id="photo-order"
                                type="number"
                                min={0}
                                value={form.sort_order}
                                onChange={(e) =>
                                    setForm((prev) => ({
                                        ...prev,
                                        sort_order: e.target.value,
                                    }))
                                }
                                error={errors.sort_order}
                            />
                        </div>
                        <div className="flex items-end pb-2">
                            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-navy">
                                <input
                                    type="checkbox"
                                    checked={form.is_active}
                                    onChange={(e) =>
                                        setForm((prev) => ({
                                            ...prev,
                                            is_active: e.target.checked,
                                        }))
                                    }
                                    className="h-4 w-4 rounded border-line text-ocean focus:ring-ocean"
                                />
                                Tampilkan di Galeri Publik
                            </label>
                        </div>
                    </div>

                    <div>
                        <label
                            htmlFor="photo-caption"
                            className="mb-1.5 block text-xs font-semibold text-navy"
                        >
                            Keterangan Singkat
                        </label>
                        <Textarea
                            id="photo-caption"
                            rows={3}
                            value={form.caption}
                            onChange={(e) =>
                                setForm((prev) => ({
                                    ...prev,
                                    caption: e.target.value,
                                }))
                            }
                            placeholder="Deskripsi singkat kegiatan atau dokumentasi..."
                            error={errors.caption}
                        />
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-2">
                        <Button
                            type="button"
                            variant="secondary"
                            onClick={closeModal}
                            disabled={submitting}
                        >
                            Batal
                        </Button>
                        <Button type="submit" loading={submitting}>
                            {editingItem ? 'Simpan Perubahan' : 'Simpan Foto'}
                        </Button>
                    </div>
                </form>
            </Modal>

            {/* Modal Konfirmasi Hapus */}
            <Modal
                open={Boolean(deleteTarget)}
                onClose={() => !deleting && setDeleteTarget(null)}
                title="Hapus Foto Kegiatan"
            >
                <div className="space-y-4">
                    <p className="text-sm text-ink">
                        Apakah Anda yakin ingin menghapus foto kegiatan{' '}
                        <span className="font-bold text-navy">
                            {deleteTarget?.title}
                        </span>
                        ? Tindakan ini tidak dapat dibatalkan.
                    </p>
                    <div className="flex items-center justify-end gap-2">
                        <Button
                            type="button"
                            variant="secondary"
                            onClick={() => setDeleteTarget(null)}
                            disabled={deleting}
                        >
                            Batal
                        </Button>
                        <Button
                            type="button"
                            variant="danger"
                            loading={deleting}
                            onClick={handleDelete}
                        >
                            Hapus Foto
                        </Button>
                    </div>
                </div>
            </Modal>
        </AdminLayout>
    );
}
