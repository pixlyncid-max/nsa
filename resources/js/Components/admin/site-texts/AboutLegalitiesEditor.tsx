import { router } from '@inertiajs/react';
import {
    ArrowDown,
    ArrowUp,
    CheckCircle2,
    FileCheck2,
    Plus,
    Save,
    Trash2,
} from 'lucide-react';
import { useEffect, useState } from 'react';

export interface AboutLegalityAdminItem {
    id: string;
    label_id: string;
    value_id: string;
    label_en: string;
    value_en: string;
    is_active: boolean;
}

interface Props {
    initialItems: AboutLegalityAdminItem[];
}

interface EditableLegality extends AboutLegalityAdminItem {
    showEnglish?: boolean;
}

export default function AboutLegalitiesEditor({ initialItems }: Props) {
    const [items, setItems] = useState<EditableLegality[]>(() =>
        initialItems.map((item) => ({ ...item, showEnglish: false }))
    );
    const [saving, setSaving] = useState(false);
    const [savedBanner, setSavedBanner] = useState(false);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    useEffect(() => {
        setItems(initialItems.map((item) => ({ ...item, showEnglish: false })));
    }, [initialItems]);

    const activeCount = items.filter((item) => item.is_active).length;

    const addDocument = () => {
        const nextId = `leg-${Date.now()}`;
        setItems((prev) => [
            ...prev,
            {
                id: nextId,
                label_id: '',
                value_id: '',
                label_en: '',
                value_en: '',
                is_active: true,
                showEnglish: false,
            },
        ]);
        setSavedBanner(false);
        setErrorMsg(null);
    };

    const removeDocument = (index: number) => {
        const target = items[index];
        const label = target.label_id || `Dokumen #${index + 1}`;
        if (!window.confirm(`Hapus dokumen legalitas "${label}"?`)) {
            return;
        }
        setItems((prev) => prev.filter((_, i) => i !== index));
        setSavedBanner(false);
        setErrorMsg(null);
    };

    const moveDocument = (index: number, direction: -1 | 1) => {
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

    const updateField = <K extends keyof EditableLegality>(
        index: number,
        field: K,
        value: EditableLegality[K]
    ) => {
        setItems((prev) =>
            prev.map((item, i) => (i === index ? { ...item, [field]: value } : item))
        );
        setSavedBanner(false);
        setErrorMsg(null);
    };

    const handleSave = () => {
        for (let i = 0; i < items.length; i++) {
            if (!items[i].label_id.trim()) {
                setErrorMsg(`Nama dokumen pada baris #${i + 1} wajib diisi.`);
                return;
            }
            if (!items[i].value_id.trim()) {
                setErrorMsg(`Nomor / keterangan pada baris #${i + 1} wajib diisi.`);
                return;
            }
        }

        setSaving(true);
        setSavedBanner(false);
        setErrorMsg(null);

        router.post(
            route('admin.site-texts.about.legalities'),
            {
                legalities: items.map((item) => ({
                    id: item.id,
                    label_id: item.label_id,
                    value_id: item.value_id,
                    label_en: item.label_en,
                    value_en: item.value_en,
                    is_active: item.is_active,
                })),
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setSavedBanner(true);
                },
                onError: (errors) => {
                    const firstError = Object.values(errors)[0];
                    setErrorMsg(
                        typeof firstError === 'string'
                            ? firstError
                            : 'Gagal menyimpan daftar dokumen legalitas. Periksa kembali isian Anda.'
                    );
                },
                onFinish: () => {
                    setSaving(false);
                },
            }
        );
    };

    return (
        <section className="rounded-xl border border-line bg-white shadow-xs overflow-hidden">
            {/* Header Editor */}
            <div className="flex flex-col gap-3 border-b border-line bg-mist/40 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <div className="flex flex-wrap items-center gap-2">
                        <h3 className="flex items-center gap-2 font-display text-base font-bold text-navy">
                            <FileCheck2 className="h-4 w-4 text-ocean" />
                            Dokumen Legalitas &amp; Ketetapan Asosiasi
                        </h3>
                        <span className="rounded-full bg-ocean/10 px-2.5 py-0.5 text-[11px] font-bold text-ocean">
                            {activeCount} / {items.length} aktif
                        </span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate">
                        Aktifkan/nonaktifkan per dokumen (mis. Akta Notaris, SK Kemenkumham, NPWP, Izin Operasional), tambah dokumen baru, hapus, atau ubah urutannya untuk halaman <strong>Tentang Kami</strong>.
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <button
                        type="button"
                        onClick={addDocument}
                        disabled={items.length >= 30}
                        className="inline-flex h-9 items-center gap-1.5 rounded-control border border-ocean/30 bg-white px-3.5 text-xs font-semibold text-ocean hover:bg-ocean/5 disabled:opacity-50"
                    >
                        <Plus className="h-3.5 w-3.5" />
                        Tambah Dokumen
                    </button>
                    <button
                        type="button"
                        onClick={handleSave}
                        disabled={saving}
                        className="inline-flex h-9 items-center gap-1.5 rounded-control bg-navy px-4 text-xs font-semibold text-white hover:bg-ocean disabled:opacity-60"
                    >
                        <Save className="h-3.5 w-3.5" />
                        {saving ? 'Menyimpan...' : 'Simpan Daftar Dokumen'}
                    </button>
                </div>
            </div>

            {savedBanner && (
                <div className="flex items-center gap-2 border-b border-emerald-200 bg-emerald-50 px-5 py-2.5 text-xs font-semibold text-emerald-700">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    Daftar dokumen legalitas berhasil disimpan dan langsung aktif di halaman Tentang Kami.
                </div>
            )}

            {errorMsg && (
                <div className="border-b border-danger/20 bg-danger/10 px-5 py-2.5 text-xs font-semibold text-danger">
                    {errorMsg}
                </div>
            )}

            {/* Daftar Dokumen */}
            {items.length === 0 ? (
                <div className="p-8 text-center">
                    <p className="text-sm font-medium text-navy">
                        Belum ada dokumen legalitas.
                    </p>
                    <p className="mt-1 text-xs text-slate">
                        Bagian Legalitas pada halaman Tentang Kami akan disembunyikan sampai Anda menambahkan minimal satu dokumen aktif dan menyimpannya.
                    </p>
                </div>
            ) : (
                <div className="divide-y divide-line">
                    {items.map((item, idx) => (
                        <div
                            key={item.id}
                            className={`p-5 transition-colors ${
                                item.is_active ? 'bg-white' : 'bg-mist/40 opacity-80'
                            }`}
                        >
                            {/* Header Baris */}
                            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-2.5">
                                    <span className="inline-flex h-6 items-center rounded-md bg-navy/8 px-2 font-mono text-xs font-bold text-navy">
                                        DOC-{String(idx + 1).padStart(2, '0')}
                                    </span>

                                    <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-line bg-white px-2.5 py-1 text-xs font-semibold">
                                        <input
                                            type="checkbox"
                                            checked={item.is_active}
                                            onChange={(e) =>
                                                updateField(idx, 'is_active', e.target.checked)
                                            }
                                            className="rounded border-line text-ocean focus:ring-ocean"
                                        />
                                        <span
                                            className={
                                                item.is_active ? 'text-emerald-700' : 'text-slate'
                                            }
                                        >
                                            {item.is_active ? 'Aktif di Publik' : 'Nonaktif (Disembunyikan)'}
                                        </span>
                                    </label>
                                </div>

                                <div className="flex items-center gap-1.5">
                                    <button
                                        type="button"
                                        onClick={() => moveDocument(idx, -1)}
                                        disabled={idx === 0}
                                        title="Geser ke atas"
                                        className="inline-flex h-8 w-8 items-center justify-center rounded-control border border-line bg-white text-slate hover:text-navy disabled:opacity-40"
                                    >
                                        <ArrowUp className="h-3.5 w-3.5" />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => moveDocument(idx, 1)}
                                        disabled={idx === items.length - 1}
                                        title="Geser ke bawah"
                                        className="inline-flex h-8 w-8 items-center justify-center rounded-control border border-line bg-white text-slate hover:text-navy disabled:opacity-40"
                                    >
                                        <ArrowDown className="h-3.5 w-3.5" />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => removeDocument(idx)}
                                        title="Hapus dokumen"
                                        className="inline-flex h-8 w-8 items-center justify-center rounded-control border border-danger/20 bg-white text-danger hover:bg-danger/10"
                                    >
                                        <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                </div>
                            </div>

                            {/* Isian Bahasa Indonesia */}
                            <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
                                <div className="md:col-span-5">
                                    <label className="mb-1 block text-xs font-semibold text-ink">
                                        Nama Dokumen (ID)
                                    </label>
                                    <input
                                        type="text"
                                        value={item.label_id}
                                        onChange={(e) =>
                                            updateField(idx, 'label_id', e.target.value)
                                        }
                                        placeholder="Contoh: Akta Notaris Pendirian"
                                        className="h-9 w-full rounded-control border border-line bg-white px-3 text-sm text-ink focus:border-ocean focus:outline-none focus:ring-2 focus:ring-ocean/15"
                                    />
                                </div>
                                <div className="md:col-span-7">
                                    <label className="mb-1 block text-xs font-semibold text-ink">
                                        Nomor / Keterangan Ketetapan (ID)
                                    </label>
                                    <input
                                        type="text"
                                        value={item.value_id}
                                        onChange={(e) =>
                                            updateField(idx, 'value_id', e.target.value)
                                        }
                                        placeholder="Contoh: No.74 Tanggal 28 Oktober 2026 (...)"
                                        className="h-9 w-full rounded-control border border-line bg-white px-3 font-mono text-sm text-ink focus:border-ocean focus:outline-none focus:ring-2 focus:ring-ocean/15"
                                    />
                                </div>
                            </div>

                            {/* Toggle Terjemahan Bahasa Inggris */}
                            <div className="mt-3">
                                <button
                                    type="button"
                                    onClick={() =>
                                        updateField(idx, 'showEnglish', !item.showEnglish)
                                    }
                                    className="text-xs font-semibold text-ocean hover:underline"
                                >
                                    {item.showEnglish
                                        ? 'Sembunyikan Terjemahan Inggris (EN)'
                                        : 'Atur Terjemahan Inggris (EN) — opsional'}
                                </button>

                                {item.showEnglish && (
                                    <div className="mt-2.5 grid grid-cols-1 gap-3 rounded-lg border border-line bg-mist/30 p-3 md:grid-cols-12">
                                        <div className="md:col-span-5">
                                            <label className="mb-1 block text-xs font-semibold text-ink">
                                                Document Name (EN)
                                            </label>
                                            <input
                                                type="text"
                                                value={item.label_en}
                                                onChange={(e) =>
                                                    updateField(idx, 'label_en', e.target.value)
                                                }
                                                placeholder="Optional English label"
                                                className="h-9 w-full rounded-control border border-line bg-white px-3 text-sm text-ink focus:border-ocean focus:outline-none focus:ring-2 focus:ring-ocean/15"
                                            />
                                        </div>
                                        <div className="md:col-span-7">
                                            <label className="mb-1 block text-xs font-semibold text-ink">
                                                Decree Number / Details (EN)
                                            </label>
                                            <input
                                                type="text"
                                                value={item.value_en}
                                                onChange={(e) =>
                                                    updateField(idx, 'value_en', e.target.value)
                                                }
                                                placeholder="Optional English value (defaults to ID)"
                                                className="h-9 w-full rounded-control border border-line bg-white px-3 font-mono text-sm text-ink focus:border-ocean focus:outline-none focus:ring-2 focus:ring-ocean/15"
                                            />
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </section>
    );
}
