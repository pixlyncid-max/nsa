import AdminLayout from '@/Layouts/AdminLayout';
import Badge from '@/Components/ui/Badge';
import Button from '@/Components/ui/Button';
import Card from '@/Components/ui/Card';
import Modal from '@/Components/ui/Modal';
import { Link, router } from '@inertiajs/react';
import {
    AlertCircle,
    ArrowRight,
    CheckCircle2,
    Download,
    Eye,
    FileEdit,
    MapPin,
    RotateCcw,
    Search,
    Tag,
    UserCheck,
    XCircle,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';

interface ApprovedMemberRow {
    id: number;
    name: string;
    email: string;
    phone: string | null;
    member_number: string | null;
    business_name: string;
    nib: string;
    province: string;
    regency: string;
    membership_type: string;
    approved_at: string | null;
    pending_changes_count: number;
}

interface ChangeRequestRow {
    id: number;
    user_id: number;
    user_name: string;
    user_email: string;
    member_number: string;
    field: string;
    field_label: string;
    old_value: string;
    new_value: string;
    reason: string;
    status: 'pending' | 'approved' | 'rejected';
    admin_name: string | null;
    admin_note: string | null;
    created_at: string | null;
    reviewed_at: string | null;
}

interface PaginationLink {
    url: string | null;
    label: string;
    active: boolean;
}

interface Props {
    members: {
        data: ApprovedMemberRow[];
        links: PaginationLink[];
        total: number;
        from: number | null;
        to: number | null;
    };
    changeRequests: ChangeRequestRow[];
    approvedCount: number;
    pendingChangeCount: number;
    filters: {
        tab: string;
        search: string;
        province_id: string;
        membership_type: string;
        sort: string;
    };
    provinces: Array<{ id: number; name: string }>;
    membershipPlans: Array<{ id: number; name: string; slug: string }>;
}

export default function ApprovedMembers({
    members,
    changeRequests,
    approvedCount,
    pendingChangeCount,
    filters,
    provinces,
    membershipPlans,
}: Props) {
    const [activeTab, setActiveTab] = useState<'members' | 'changes'>(
        filters.tab === 'changes' ? 'changes' : 'members'
    );
    const [search, setSearch] = useState(filters.search || '');
    const [provinceId, setProvinceId] = useState(filters.province_id || '');
    const [membershipType, setMembershipType] = useState(
        filters.membership_type || ''
    );
    const [sort, setSort] = useState(filters.sort || 'newest');

    // Modal approval/penolakan perubahan data penting
    const [reviewModal, setReviewModal] = useState<{
        mode: 'approve' | 'reject';
        item: ChangeRequestRow;
    } | null>(null);
    const [adminNote, setAdminNote] = useState('');
    const [noteError, setNoteError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const applyFilters = (overrides: Record<string, string> = {}) => {
        router.get(
            '/admin/data-anggota',
            {
                tab: overrides.tab ?? activeTab,
                search: overrides.search ?? search,
                province_id: overrides.province_id ?? provinceId,
                membership_type: overrides.membership_type ?? membershipType,
                sort: overrides.sort ?? sort,
            },
            { preserveState: true, replace: true }
        );
    };

    const resetFilters = () => {
        setSearch('');
        setProvinceId('');
        setMembershipType('');
        setSort('newest');
        router.get(
            '/admin/data-anggota',
            { tab: activeTab },
            { preserveState: true, replace: true }
        );
    };

    const openReviewModal = (
        mode: 'approve' | 'reject',
        item: ChangeRequestRow
    ) => {
        setAdminNote('');
        setNoteError('');
        setReviewModal({ mode, item });
    };

    const handleReviewSubmit = (e: FormEvent) => {
        e.preventDefault();
        if (!reviewModal) return;

        if (reviewModal.mode === 'reject' && adminNote.trim().length < 3) {
            setNoteError('Alasan penolakan minimal 3 karakter.');
            return;
        }

        setSubmitting(true);
        const endpoint =
            reviewModal.mode === 'approve'
                ? `/admin/data-anggota/perubahan-data/${reviewModal.item.id}/setujui`
                : `/admin/data-anggota/perubahan-data/${reviewModal.item.id}/tolak`;

        router.post(
            endpoint,
            { admin_note: adminNote.trim() || null },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setReviewModal(null);
                    setAdminNote('');
                },
                onError: (errs) => {
                    if (errs.admin_note) setNoteError(errs.admin_note);
                },
                onFinish: () => setSubmitting(false),
            }
        );
    };

    return (
        <AdminLayout title="Data Anggota">
            <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="font-display text-2xl font-bold text-navy">
                            Data Anggota Resmi
                        </h1>
                        <p className="mt-1 text-sm text-slate">
                            Anggota yang telah lolos verifikasi beserta persetujuan perubahan data penting.
                        </p>
                    </div>
                    <a
                        href="/admin/anggota/ekspor-csv?status=approved"
                        className="inline-flex h-10 items-center justify-center gap-2 rounded-control border border-line bg-white px-4 text-xs font-semibold text-navy shadow-soft transition hover:bg-mist"
                    >
                        <Download className="h-4 w-4 text-ocean" />
                        Ekspor CSV Disetujui
                    </a>
                </div>

                {/* Tab Navigasi */}
                <div className="flex flex-wrap gap-2 border-b border-line pb-3">
                    <button
                        type="button"
                        onClick={() => {
                            setActiveTab('members');
                            applyFilters({ tab: 'members' });
                        }}
                        className={`inline-flex cursor-pointer items-center gap-2 rounded-control px-4 py-2 text-xs font-semibold transition ${
                            activeTab === 'members'
                                ? 'bg-navy text-white shadow-soft'
                                : 'bg-white text-slate hover:bg-mist hover:text-navy border border-line'
                        }`}
                    >
                        <UserCheck className="h-4 w-4" />
                        <span>Anggota Disetujui</span>
                        <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                                activeTab === 'members'
                                    ? 'bg-white/20 text-white'
                                    : 'bg-mist text-navy'
                            }`}
                        >
                            {approvedCount}
                        </span>
                    </button>

                    <button
                        type="button"
                        onClick={() => {
                            setActiveTab('changes');
                            applyFilters({ tab: 'changes' });
                        }}
                        className={`inline-flex cursor-pointer items-center gap-2 rounded-control px-4 py-2 text-xs font-semibold transition ${
                            activeTab === 'changes'
                                ? 'bg-navy text-white shadow-soft'
                                : 'bg-white text-slate hover:bg-mist hover:text-navy border border-line'
                        }`}
                    >
                        <FileEdit className="h-4 w-4" />
                        <span>Permohonan Perubahan Data</span>
                        {pendingChangeCount > 0 ? (
                            <span className="rounded-full bg-amber-500 px-2 py-0.5 text-[11px] font-bold text-white">
                                {pendingChangeCount} menunggu
                            </span>
                        ) : (
                            <span
                                className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                                    activeTab === 'changes'
                                        ? 'bg-white/20 text-white'
                                        : 'bg-mist text-slate'
                                }`}
                            >
                                0
                            </span>
                        )}
                    </button>
                </div>

                {/* TAB 1: DAFTAR ANGGOTA DISETUJUI */}
                {activeTab === 'members' ? (
                    <>
                        <Card className="p-4">
                            <form
                                onSubmit={(e) => {
                                    e.preventDefault();
                                    applyFilters();
                                }}
                                className="grid grid-cols-1 gap-3 md:grid-cols-12"
                            >
                                <div className="relative md:col-span-5">
                                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate" />
                                    <input
                                        type="text"
                                        value={search}
                                        onChange={(e) => setSearch(e.target.value)}
                                        placeholder="Cari nama, NTA, email, usaha, atau NIB..."
                                        className="h-10 w-full rounded-control border border-line bg-white pl-9 pr-3 text-sm text-ink focus:border-ocean focus:outline-none focus:ring-2 focus:ring-ocean/15"
                                    />
                                </div>

                                <div className="md:col-span-3">
                                    <select
                                        value={provinceId}
                                        onChange={(e) => {
                                            setProvinceId(e.target.value);
                                            applyFilters({
                                                province_id: e.target.value,
                                            });
                                        }}
                                        className="h-10 w-full rounded-control border border-line bg-white px-3 text-sm text-ink focus:border-ocean focus:outline-none"
                                    >
                                        <option value="">Semua Provinsi</option>
                                        {provinces.map((p) => (
                                            <option key={p.id} value={String(p.id)}>
                                                {p.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div className="md:col-span-2">
                                    <select
                                        value={membershipType}
                                        onChange={(e) => {
                                            setMembershipType(e.target.value);
                                            applyFilters({
                                                membership_type: e.target.value,
                                            });
                                        }}
                                        className="h-10 w-full rounded-control border border-line bg-white px-3 text-sm text-ink focus:border-ocean focus:outline-none"
                                    >
                                        <option value="">Semua Paket</option>
                                        {membershipPlans.map((plan) => (
                                            <option
                                                key={plan.id}
                                                value={String(plan.id)}
                                            >
                                                {plan.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div className="flex gap-2 md:col-span-2">
                                    <Button
                                        type="submit"
                                        variant="primary"
                                        size="sm"
                                        className="h-10 flex-1"
                                    >
                                        Cari
                                    </Button>
                                    <button
                                        type="button"
                                        onClick={resetFilters}
                                        title="Reset filter"
                                        className="grid h-10 w-10 cursor-pointer place-items-center rounded-control border border-line bg-white text-slate hover:bg-mist hover:text-navy"
                                    >
                                        <RotateCcw className="h-4 w-4" />
                                    </button>
                                </div>
                            </form>
                        </Card>

                        <Card className="overflow-hidden">
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm">
                                    <thead className="border-b border-line bg-mist text-xs font-semibold uppercase text-slate">
                                        <tr>
                                            <th className="px-4 py-3.5">Anggota</th>
                                            <th className="px-4 py-3.5">Usaha &amp; NIB</th>
                                            <th className="px-4 py-3.5">Keanggotaan</th>
                                            <th className="px-4 py-3.5">Lokasi</th>
                                            <th className="px-4 py-3.5">NTA &amp; Disetujui</th>
                                            <th className="px-4 py-3.5 text-right">Aksi</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-line">
                                        {members.data.length === 0 ? (
                                            <tr>
                                                <td
                                                    colSpan={6}
                                                    className="py-12 text-center text-slate"
                                                >
                                                    <UserCheck className="mx-auto mb-2 h-8 w-8 text-slate/40" />
                                                    <p className="font-medium text-navy">
                                                        Belum ada data anggota disetujui
                                                    </p>
                                                    <p className="text-xs text-slate">
                                                        Anggota yang lolos verifikasi akan muncul otomatis di sini.
                                                    </p>
                                                </td>
                                            </tr>
                                        ) : (
                                            members.data.map((m) => (
                                                <tr
                                                    key={m.id}
                                                    className="transition hover:bg-mist/30"
                                                >
                                                    <td className="px-4 py-3.5">
                                                        <div className="font-semibold text-navy">
                                                            {m.name}
                                                        </div>
                                                        <div className="text-xs text-slate">
                                                            {m.email}
                                                        </div>
                                                        {m.phone ? (
                                                            <div className="text-xs text-slate/80">
                                                                {m.phone}
                                                            </div>
                                                        ) : null}
                                                    </td>
                                                    <td className="px-4 py-3.5">
                                                        <div className="font-medium text-navy">
                                                            {m.business_name}
                                                        </div>
                                                        <div className="font-mono text-xs text-slate">
                                                            NIB:{' '}
                                                            {m.nib !== '-'
                                                                ? m.nib
                                                                : 'Belum diisi'}
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-3.5">
                                                        <span className="inline-flex items-center gap-1 rounded-md border border-light-blue/30 bg-light-blue/15 px-2 py-0.5 text-xs font-medium text-navy">
                                                            <Tag className="h-3 w-3 text-ocean" />
                                                            {m.membership_type}
                                                        </span>
                                                        {m.pending_changes_count > 0 ? (
                                                            <div className="mt-1">
                                                                <Badge tone="pending">
                                                                    {m.pending_changes_count} usulan ubah data
                                                                </Badge>
                                                            </div>
                                                        ) : null}
                                                    </td>
                                                    <td className="px-4 py-3.5 text-xs text-slate">
                                                        <div className="flex items-center gap-1 font-medium text-navy">
                                                            <MapPin className="h-3 w-3 text-ocean" />
                                                            {m.regency}
                                                        </div>
                                                        <div>{m.province}</div>
                                                    </td>
                                                    <td className="px-4 py-3.5">
                                                        <div className="font-mono text-xs font-bold text-ocean">
                                                            {m.member_number || '-'}
                                                        </div>
                                                        <div className="text-xs text-slate">
                                                            {m.approved_at || '-'}
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-3.5 text-right">
                                                        <Link
                                                            href={`/admin/anggota/${m.id}`}
                                                            className="inline-flex items-center gap-1.5 rounded-control border border-line bg-white px-3 py-1.5 text-xs font-semibold text-navy transition hover:bg-mist"
                                                        >
                                                            <Eye className="h-3.5 w-3.5 text-ocean" />
                                                            Detail
                                                        </Link>
                                                    </td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>

                            {members.links.length > 3 ? (
                                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3 text-xs text-slate">
                                    <span>
                                        Menampilkan {members.from ?? 0}–{members.to ?? 0} dari{' '}
                                        {members.total} anggota
                                    </span>
                                    <div className="flex flex-wrap gap-1">
                                        {members.links.map((link, idx) =>
                                            link.url ? (
                                                <Link
                                                    key={idx}
                                                    href={link.url}
                                                    preserveState
                                                    className={`rounded-control px-2.5 py-1 font-medium transition ${
                                                        link.active
                                                            ? 'bg-navy text-white'
                                                            : 'border border-line bg-white text-navy hover:bg-mist'
                                                    }`}
                                                    dangerouslySetInnerHTML={{
                                                        __html: link.label,
                                                    }}
                                                />
                                            ) : (
                                                <span
                                                    key={idx}
                                                    className="rounded-control px-2.5 py-1 text-slate/50"
                                                    dangerouslySetInnerHTML={{
                                                        __html: link.label,
                                                    }}
                                                />
                                            )
                                        )}
                                    </div>
                                </div>
                            ) : null}
                        </Card>
                    </>
                ) : (
                    /* TAB 2: PERMOHONAN PERUBAHAN DATA PENTING */
                    <Card className="overflow-hidden">
                        <div className="border-b border-line bg-mist/40 px-5 py-4">
                            <h2 className="font-display text-base font-bold text-navy">
                                Persetujuan Perubahan Data Penting Anggota
                            </h2>
                            <p className="mt-0.5 text-xs text-slate">
                                Pengajuan perubahan nama, kewarganegaraan, NIK/Paspor, atau kategori usaha dari anggota terverifikasi.
                            </p>
                        </div>

                        {changeRequests.length === 0 ? (
                            <div className="py-12 text-center text-slate">
                                <FileEdit className="mx-auto mb-2 h-8 w-8 text-slate/40" />
                                <p className="font-medium text-navy">
                                    Belum ada permohonan perubahan data
                                </p>
                                <p className="text-xs text-slate">
                                    Permohonan yang dikirim anggota dari portal akan tampil di sini.
                                </p>
                            </div>
                        ) : (
                            <div className="divide-y divide-line">
                                {changeRequests.map((cr) => (
                                    <div
                                        key={cr.id}
                                        className="flex flex-col gap-4 p-5 lg:flex-row lg:items-center lg:justify-between"
                                    >
                                        <div className="space-y-2">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <Link
                                                    href={`/admin/anggota/${cr.user_id}`}
                                                    className="font-display text-sm font-bold text-navy hover:text-ocean hover:underline"
                                                >
                                                    {cr.user_name}
                                                </Link>
                                                <span className="font-mono text-xs text-slate">
                                                    ({cr.member_number})
                                                </span>
                                                <Badge
                                                    tone={
                                                        cr.status === 'approved'
                                                            ? 'approved'
                                                            : cr.status === 'rejected'
                                                            ? 'rejected'
                                                            : 'pending'
                                                    }
                                                >
                                                    {cr.status === 'approved'
                                                        ? 'Disetujui'
                                                        : cr.status === 'rejected'
                                                        ? 'Ditolak'
                                                        : 'Menunggu Persetujuan'}
                                                </Badge>
                                                <span className="text-xs text-slate">
                                                    {cr.created_at}
                                                </span>
                                            </div>

                                            <div className="flex flex-wrap items-center gap-2 text-xs">
                                                <span className="rounded bg-mist px-2 py-0.5 font-semibold text-navy">
                                                    {cr.field_label}
                                                </span>
                                                <span className="text-slate line-through">
                                                    {cr.old_value}
                                                </span>
                                                <ArrowRight className="h-3.5 w-3.5 text-ocean" />
                                                <span className="font-bold text-navy">
                                                    {cr.new_value}
                                                </span>
                                            </div>

                                            <p className="text-xs text-slate">
                                                <strong className="text-navy">Alasan:</strong>{' '}
                                                {cr.reason}
                                            </p>

                                            {cr.status !== 'pending' && (cr.admin_note || cr.admin_name) ? (
                                                <p className="text-[11px] text-slate">
                                                    Diproses oleh{' '}
                                                    <strong className="text-navy">
                                                        {cr.admin_name || 'Admin'}
                                                    </strong>
                                                    {cr.reviewed_at ? ` pada ${cr.reviewed_at}` : ''}
                                                    {cr.admin_note ? ` — Catatan: ${cr.admin_note}` : ''}
                                                </p>
                                            ) : null}
                                        </div>

                                        {cr.status === 'pending' ? (
                                            <div className="flex shrink-0 items-center gap-2">
                                                <Button
                                                    type="button"
                                                    variant="secondary"
                                                    size="sm"
                                                    onClick={() => openReviewModal('reject', cr)}
                                                    className="!border-danger/30 !text-danger hover:!bg-danger/10"
                                                >
                                                    <XCircle className="mr-1.5 h-4 w-4" />
                                                    Tolak
                                                </Button>
                                                <Button
                                                    type="button"
                                                    variant="primary"
                                                    size="sm"
                                                    onClick={() => openReviewModal('approve', cr)}
                                                >
                                                    <CheckCircle2 className="mr-1.5 h-4 w-4" />
                                                    Setujui
                                                </Button>
                                            </div>
                                        ) : null}
                                    </div>
                                ))}
                            </div>
                        )}
                    </Card>
                )}
            </div>

            {/* Modal Konfirmasi Persetujuan / Penolakan Perubahan Data */}
            <Modal
                open={Boolean(reviewModal)}
                onClose={() => setReviewModal(null)}
                title={
                    reviewModal?.mode === 'approve'
                        ? 'Setujui Perubahan Data Penting'
                        : 'Tolak Perubahan Data Penting'
                }
            >
                {reviewModal ? (
                    <form onSubmit={handleReviewSubmit} className="space-y-4">
                        <div className="rounded-xl border border-line bg-mist/40 p-3.5 text-xs space-y-1.5">
                            <p className="font-bold text-navy">
                                {reviewModal.item.user_name} ({reviewModal.item.member_number})
                            </p>
                            <p className="text-slate">
                                Bidang: <strong className="text-navy">{reviewModal.item.field_label}</strong>
                            </p>
                            <p className="text-slate">
                                Perubahan:{' '}
                                <span className="line-through">{reviewModal.item.old_value}</span>{' '}
                                <span className="font-bold text-ocean">
                                    → {reviewModal.item.new_value}
                                </span>
                            </p>
                        </div>

                        {reviewModal.mode === 'approve' ? (
                            <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
                                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                                <span>
                                    Menyetujui permohonan ini akan langsung memperbarui data resmi anggota di sistem.
                                </span>
                            </div>
                        ) : null}

                        <div>
                            <label className="mb-1 block text-xs font-semibold text-navy">
                                {reviewModal.mode === 'reject'
                                    ? 'Alasan Penolakan (Wajib)'
                                    : 'Catatan Verifikator (Opsional)'}
                            </label>
                            <textarea
                                rows={3}
                                value={adminNote}
                                onChange={(e) => {
                                    setAdminNote(e.target.value);
                                    if (noteError) setNoteError('');
                                }}
                                placeholder={
                                    reviewModal.mode === 'reject'
                                        ? 'Jelaskan alasan penolakan permohonan...'
                                        : 'Tambahkan catatan bila diperlukan...'
                                }
                                required={reviewModal.mode === 'reject'}
                                className="w-full rounded-control border border-line bg-white p-3 text-sm text-ink focus:border-ocean focus:outline-none focus:ring-2 focus:ring-ocean/15"
                            />
                            {noteError ? (
                                <p className="mt-1 text-xs text-danger">{noteError}</p>
                            ) : null}
                        </div>

                        <div className="flex justify-end gap-2 pt-2">
                            <Button
                                type="button"
                                variant="secondary"
                                size="sm"
                                onClick={() => setReviewModal(null)}
                            >
                                Batal
                            </Button>
                            <Button
                                type="submit"
                                variant={reviewModal.mode === 'reject' ? 'danger' : 'primary'}
                                size="sm"
                                loading={submitting}
                            >
                                {reviewModal.mode === 'approve'
                                    ? 'Ya, Setujui & Terapkan'
                                    : 'Tolak Permohonan'}
                            </Button>
                        </div>
                    </form>
                ) : null}
            </Modal>
        </AdminLayout>
    );
}
