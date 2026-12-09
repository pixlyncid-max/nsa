import { router } from '@inertiajs/react';
import {
    ArrowDown,
    ArrowUp,
    CheckCircle2,
    ImagePlus,
    Plus,
    Save,
    Trash2,
} from 'lucide-react';
import { useEffect, useState } from 'react';

export interface AboutMilestoneAdminItem {
    id: string;
    year: string;
    title_id: string;
    desc_id: string;
    title_en: string;
    desc_en: string;
    image: string | null;
    image_url: string | null;
}

interface Props {
    initialItems: AboutMilestoneAdminItem[];
}

interface EditableMilestone extends AboutMilestoneAdminItem {
    file?: File | null;
    previewUrl?: string | null;
    showEnglish?: boolean;
}

export default function AboutMilestonesEditor({ initialItems }: Props) {
    const [items, setItems] = useState<EditableMilestone[]>(() =>
        initialItems.map((item) => ({ ...item, file: null, previewUrl: null, showEnglish: false }))
    );
    const [saving, setSaving] = useState(false);
    const [savedBanner, setSavedBanner] = useState(false);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    useEffect(() => {
        setItems(
            initialItems.map((item) => ({
                ...item,
                file: null,
                previewUrl: null,
                showEnglish: false,
            }))
        );
    }, [initialItems]);

    const addCard = () => {
        const nextId = `m-${Date.now()}`;
        setItems((prev) => [
            ...prev,
            {
                id: nextId,
                year: String(new Date().getFullYear()),
                title_id: '',
                desc_id: '',
                title_en: '',
                desc_en: '',
                image: '/images/hero/tambak_udang.jpg',
                image_url: '/images/hero/tambak_udang.jpg',
                file: null,
                previewUrl: null,
                showEnglish: false,
            },
        ]);
        setSavedBanner(false);
        setErrorMsg(null);
    };

    const removeCard = (index: number) => {
        if (items.length <= 1) {
            setErrorMsg('Minimal harus ada 1 kartu sejarah.');
            return;
        }
        const target = items[index];
        const label = target.title_id || target.year || `Kartu #${index + 1}`;
        if (!window.confirm(`Hapus kartu sejarah "${label}"?`)) {
            return;
        }
        setItems((prev) => prev.filter((_, i) => i !== index));
        setSavedBanner(false);
        setErrorMsg(null);
    };

    const moveCard = (index: number, direction: -1 | 1) => {
        const targetIndex = index + direction;
        if (targetIndex < 0 || targetIndex >= items.length) return;
        setItems((prev) => {
            const copy = [...prev];
            const [moved] = copy.splice(index, 1);
            copy.splice(targetIndex, 0, moved);
            return copy;
        });
        setSavedBanner(false);
    };

    const updateField = <K extends keyof EditableMilestone>(
        index: number,
        field: K,
        value: EditableMilestone[K]
    ) => {
        setItems((prev) =>
            prev.map((item, i) => (i === index ? { ...item, [field]: value } : item))
        );
        setSavedBanner(false);
        setErrorMsg(null);
    };

    const handleImageChange = (index: number, file: File | null) => {
        if (!file) return;
        const previewUrl = URL.createObjectURL(file);
        setItems((prev) =>
            prev.map((item, i) =>
                i === index ? { ...item, file, previewUrl } : item
            )
        );
        setSavedBanner(false);
        setErrorMsg(null);
    };

    const handleSave = () => {
        for (let i = 0; i < items.length; i++) {
            const row = items[i];
            if (!row.year.trim() || !row.title_id.trim() || !row.desc_id.trim()) {
                setErrorMsg(
                    `Kartu #${i + 1}: Tahun, Judul, dan Cerita Singkat (Bahasa Indonesia) wajib diisi.`
                );
                return;
            }
        }

        setSaving(true);
        setErrorMsg(null);
        setSavedBanner(false);

        const formData = new FormData();
        items.forEach((item, index) => {
            formData.append(`milestones[${index}][id]`, item.id);
            formData.append(`milestones[${index}][year]`, item.year.trim());
            formData.append(`milestones[${index}][title_id]`, item.title_id.trim());
            formData.append(`milestones[${index}][desc_id]`, item.desc_id.trim());
            formData.append(`milestones[${index}][title_en]`, item.title_en.trim());
            formData.append(`milestones[${index}][desc_en]`, item.desc_en.trim());
            formData.append(`milestones[${index}][image]`, item.image ?? '');
            if (item.file) {
                formData.append(`images[${index}]`, item.file);
            }
        });

        router.post(route('admin.site-texts.about.milestones'), formData, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                setSavedBanner(true);
                setSaving(false);
            },
            onError: (errors) => {
                const firstError = Object.values(errors)[0];
                setErrorMsg(
                    typeof firstError === 'string'
                        ? firstError
                        : 'Gagal menyimpan kartu sejarah. Periksa kembali isian Anda.'
                );
                setSaving(false);
            },
        });
    };

    return (
        <section className="rounded-xl border-2 border-ocean/25 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-4">
                <div>
                    <h3 className="font-display text-lg font-bold text-navy">
                        Kartu Sejarah & Tonggak NSA ({items.length} Kartu)
                    </h3>
                    <p className="mt-1 text-sm text-slate">
                        Tambah, hapus, atau ubah urutan kartu tahun sejarah yang tampil di halaman{' '}
                        <span className="font-semibold text-navy">Tentang Kami</span>.
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                    <button
                        type="button"
                        onClick={addCard}
                        className="inline-flex items-center gap-2 rounded-lg border-2 border-ocean bg-ocean/5 px-4 py-2.5 text-sm font-semibold text-ocean transition hover:bg-ocean hover:text-white"
                    >
                        <Plus className="h-4 w-4" />
                        Tambah Kartu Sejarah
                    </button>
                    <button
                        type="button"
                        onClick={handleSave}
                        disabled={saving}
                        className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-50"
                    >
                        <Save className="h-4 w-4" />
                        {saving ? 'Menyimpan...' : 'Simpan Kartu Sejarah'}
                    </button>
                </div>
            </div>

            {errorMsg && (
                <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
                    {errorMsg}
                </div>
            )}

            {savedBanner && (
                <div className="mt-4 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                    Kartu sejarah berhasil disimpan dan langsung tampil di website.
                </div>
            )}

            <div className="mt-5 space-y-4">
                {items.map((item, index) => {
                    const displayImg = item.previewUrl || item.image_url || item.image || '/images/hero/tambak_udang.jpg';
                    return (
                        <div
                            key={item.id}
                            className="rounded-xl border border-line bg-soft/40 p-4 transition hover:border-ocean/40"
                        >
                            {/* Header Kartu */}
                            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line/70 pb-3">
                                <div className="flex items-center gap-2.5">
                                    <span className="inline-flex h-7 min-w-[2rem] items-center justify-center rounded-full bg-navy px-2.5 text-xs font-bold text-white">
                                        #{index + 1}
                                    </span>
                                    <span className="text-base font-bold text-navy">
                                        {item.year || 'Tahun'} — {item.title_id || 'Kartu Baru'}
                                    </span>
                                </div>

                                <div className="flex items-center gap-1.5">
                                    <button
                                        type="button"
                                        onClick={() => moveCard(index, -1)}
                                        disabled={index === 0}
                                        title="Geser ke atas"
                                        className="inline-flex items-center gap-1 rounded-lg border border-line bg-white px-2.5 py-1.5 text-xs font-medium text-ink transition hover:bg-soft disabled:opacity-40"
                                    >
                                        <ArrowUp className="h-3.5 w-3.5" />
                                        Naik
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => moveCard(index, 1)}
                                        disabled={index === items.length - 1}
                                        title="Geser ke bawah"
                                        className="inline-flex items-center gap-1 rounded-lg border border-line bg-white px-2.5 py-1.5 text-xs font-medium text-ink transition hover:bg-soft disabled:opacity-40"
                                    >
                                        <ArrowDown className="h-3.5 w-3.5" />
                                        Turun
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => removeCard(index)}
                                        disabled={items.length <= 1}
                                        className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-40"
                                    >
                                        <Trash2 className="h-3.5 w-3.5" />
                                        Hapus
                                    </button>
                                </div>
                            </div>

                            {/* Isi Kartu */}
                            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-12">
                                {/* Foto & Tahun */}
                                <div className="space-y-3 md:col-span-4">
                                    <div>
                                        <label className="mb-1 block text-sm font-semibold text-navy">
                                            Tahun
                                        </label>
                                        <input
                                            type="text"
                                            value={item.year}
                                            onChange={(e) => updateField(index, 'year', e.target.value)}
                                            placeholder="Contoh: 2026"
                                            className="w-full rounded-lg border border-line bg-white px-3.5 py-2.5 text-base font-bold text-navy focus:border-ocean focus:outline-none focus:ring-2 focus:ring-ocean/20"
                                        />
                                    </div>

                                    <div>
                                        <label className="mb-1 block text-sm font-semibold text-navy">
                                            Foto Kartu (Opsional)
                                        </label>
                                        <div className="flex items-center gap-3 rounded-lg border border-line bg-white p-2.5">
                                            <img
                                                src={displayImg}
                                                alt={item.title_id || `Kartu ${index + 1}`}
                                                className="h-16 w-16 shrink-0 rounded-lg object-cover border border-line"
                                            />
                                            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-ocean/30 bg-ocean/5 px-3 py-2 text-xs font-semibold text-ocean transition hover:bg-ocean hover:text-white">
                                                <ImagePlus className="h-4 w-4" />
                                                Ganti Foto
                                                <input
                                                    type="file"
                                                    accept="image/jpeg,image/png,image/webp"
                                                    className="hidden"
                                                    onChange={(e) =>
                                                        handleImageChange(
                                                            index,
                                                            e.target.files?.[0] ?? null
                                                        )
                                                    }
                                                />
                                            </label>
                                        </div>
                                    </div>
                                </div>

                                {/* Judul & Deskripsi Indonesia + Opsional Inggris */}
                                <div className="space-y-3 md:col-span-8">
                                    <div>
                                        <label className="mb-1 block text-sm font-semibold text-navy">
                                            Judul Kartu (Bahasa Indonesia)
                                        </label>
                                        <input
                                            type="text"
                                            value={item.title_id}
                                            onChange={(e) =>
                                                updateField(index, 'title_id', e.target.value)
                                            }
                                            placeholder="Contoh: Inisiasi dari Pematang Kolam"
                                            className="w-full rounded-lg border border-line bg-white px-3.5 py-2.5 text-[15px] text-ink focus:border-ocean focus:outline-none focus:ring-2 focus:ring-ocean/20"
                                        />
                                    </div>

                                    <div>
                                        <label className="mb-1 block text-sm font-semibold text-navy">
                                            Cerita Singkat (Bahasa Indonesia)
                                        </label>
                                        <textarea
                                            rows={3}
                                            value={item.desc_id}
                                            onChange={(e) =>
                                                updateField(index, 'desc_id', e.target.value)
                                            }
                                            placeholder="Tuliskan cerita singkat untuk tahun ini..."
                                            className="w-full rounded-lg border border-line bg-white px-3.5 py-2.5 text-[15px] leading-relaxed text-ink focus:border-ocean focus:outline-none focus:ring-2 focus:ring-ocean/20"
                                        />
                                    </div>

                                    <div>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                updateField(index, 'showEnglish', !item.showEnglish)
                                            }
                                            className="text-xs font-semibold text-ocean hover:underline"
                                        >
                                            {item.showEnglish
                                                ? '▾ Sembunyikan Versi Bahasa Inggris'
                                                : '▸ Edit Versi Bahasa Inggris (Opsional)'}
                                        </button>

                                        {item.showEnglish && (
                                            <div className="mt-2.5 space-y-2.5 rounded-lg border border-line bg-white p-3">
                                                <div>
                                                    <label className="mb-1 block text-xs font-semibold text-slate">
                                                        Judul (English)
                                                    </label>
                                                    <input
                                                        type="text"
                                                        value={item.title_en}
                                                        onChange={(e) =>
                                                            updateField(
                                                                index,
                                                                'title_en',
                                                                e.target.value
                                                            )
                                                        }
                                                        placeholder="Kosongkan bila sama dengan Indonesia"
                                                        className="w-full rounded-lg border border-line px-3 py-2 text-sm text-ink focus:border-ocean focus:outline-none"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="mb-1 block text-xs font-semibold text-slate">
                                                        Cerita Singkat (English)
                                                    </label>
                                                    <textarea
                                                        rows={2}
                                                        value={item.desc_en}
                                                        onChange={(e) =>
                                                            updateField(
                                                                index,
                                                                'desc_en',
                                                                e.target.value
                                                            )
                                                        }
                                                        placeholder="Kosongkan bila sama dengan Indonesia"
                                                        className="w-full rounded-lg border border-line px-3 py-2 text-sm text-ink focus:border-ocean focus:outline-none"
                                                    />
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
                <button
                    type="button"
                    onClick={addCard}
                    className="inline-flex items-center gap-2 rounded-lg border-2 border-ocean bg-ocean/5 px-4 py-2.5 text-sm font-semibold text-ocean transition hover:bg-ocean hover:text-white"
                >
                    <Plus className="h-4 w-4" />
                    Tambah Kartu Sejarah
                </button>
                <button
                    type="button"
                    onClick={handleSave}
                    disabled={saving}
                    className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-50"
                >
                    <Save className="h-4 w-4" />
                    {saving ? 'Menyimpan...' : 'Simpan Kartu Sejarah'}
                </button>
            </div>
        </section>
    );
}
