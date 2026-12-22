import Button from '@/Components/ui/Button';
import Card from '@/Components/ui/Card';
import Input from '@/Components/ui/Input';
import InputLabel from '@/Components/ui/InputLabel';
import Textarea from '@/Components/ui/Textarea';
import AdminLayout from '@/Layouts/AdminLayout';
import { Head, router } from '@inertiajs/react';
import { ArrowLeft, CheckCircle2, Clock, XCircle } from 'lucide-react';
import { useState, type FormEvent } from 'react';

interface RequestRow {
    id: number;
    user_name: string;
    user_email: string;
    member_number: string | null;
    status: 'pending' | 'approved' | 'rejected';
    status_label: string;
    reason: string;
    admin_note: string | null;
    reviewer_name: string | null;
    reviewed_at: string | null;
    expires_at: string | null;
    created_at: string | null;
}

interface StatusOption {
    value: string;
    label: string;
}

interface DownloadHistoryRow {
    id: number;
    user_name: string;
    user_email: string;
    member_number: string | null;
    report_title: string;
    period: string;
    mode: string;
    downloaded_at: string | null;
}

interface AccessRequestsProps {
    requests: RequestRow[];
    downloadHistory: DownloadHistoryRow[];
    statuses: StatusOption[];
    filters: {
        status: string;
    };
}

export default function AccessRequests({
    requests,
    downloadHistory = [],
    statuses,
    filters,
}: AccessRequestsProps) {
    const [statusFilter, setStatusFilter] = useState(filters.status);
    const [activeModal, setActiveModal] = useState<{
        mode: 'approve' | 'reject';
        row: RequestRow;
    } | null>(null);
    const [expiresAt, setExpiresAt] = useState('');
    const [adminNote, setAdminNote] = useState('');
    const [processing, setProcessing] = useState(false);

    const handleFilter = (nextStatus: string) => {
        setStatusFilter(nextStatus);
        router.get(
            route('admin.financial-reports.access-requests'),
            { status: nextStatus || undefined },
            { preserveState: true }
        );
    };

    const openModal = (mode: 'approve' | 'reject', row: RequestRow) => {
        setExpiresAt('');
        setAdminNote('');
        setActiveModal({ mode, row });
    };

    const handleReviewSubmit = (e: FormEvent) => {
        e.preventDefault();
        if (!activeModal) return;

        setProcessing(true);
        const isApprove = activeModal.mode === 'approve';
        const target = isApprove
            ? route('admin.financial-reports.access-requests.approve', activeModal.row.id)
            : route('admin.financial-reports.access-requests.reject', activeModal.row.id);

        router.post(
            target,
            isApprove
                ? { expires_at: expiresAt || null, admin_note: adminNote || null }
                : { admin_note: adminNote },
            {
                preserveScroll: true,
                onSuccess: () => setActiveModal(null),
                onFinish: () => setProcessing(false),
            }
        );
    };

    return (
        <AdminLayout title="Antrean Akses Laporan Detail">
            <Head title="Admin · Antrean Akses Laporan Detail" />

            <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
                <Button
                    href={route('admin.financial-reports.index')}
                    variant="ghost"
                    size="sm"
                    icon={<ArrowLeft className="h-4 w-4" />}
                >
                    Kembali ke Laporan Keuangan
                </Button>

                <div className="flex flex-wrap items-center gap-2">
                    <button
                        type="button"
                        onClick={() => handleFilter('')}
                        className={`h-9 rounded-full border px-3.5 text-xs font-semibold ${
                            statusFilter === ''
                                ? 'border-ocean bg-ocean text-white'
                                : 'border-line bg-white text-ink hover:border-ocean'
                        }`}
                    >
                        Semua
                    </button>
                    {statuses.map((st) => (
                        <button
                            key={st.value}
                            type="button"
                            onClick={() => handleFilter(st.value)}
                            className={`h-9 rounded-full border px-3.5 text-xs font-semibold ${
                                statusFilter === st.value
                                    ? 'border-ocean bg-ocean text-white'
                                    : 'border-line bg-white text-ink hover:border-ocean'
                            }`}
                        >
                            {st.label}
                        </button>
                    ))}
                </div>
            </div>

            <div className="space-y-4">
                {requests.length > 0 ? (
                    requests.map((row) => (
                        <Card key={row.id} className="border-line bg-white p-5 shadow-soft">
                            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                                <div className="space-y-1.5">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="font-display text-base font-bold text-navy">
                                            {row.user_name}
                                        </span>
                                        {row.member_number ? (
                                            <span className="rounded bg-mist px-2 py-0.5 font-mono text-xs font-semibold text-navy">
                                                {row.member_number}
                                            </span>
                                        ) : null}
                                        {row.status === 'pending' ? (
                                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-700">
                                                <Clock className="h-3 w-3" />
                                                {row.status_label}
                                            </span>
                                        ) : row.status === 'approved' ? (
                                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700">
                                                <CheckCircle2 className="h-3 w-3" />
                                                {row.status_label}
                                            </span>
                                        ) : (
                                            <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-bold text-rose-700">
                                                <XCircle className="h-3 w-3" />
                                                {row.status_label}
                                            </span>
                                        )}
                                    </div>

                                    <p className="text-xs text-slate">
                                        {row.user_email} &bull; Diajukan: {row.created_at}
                                    </p>

                                    <p className="pt-1 text-sm text-ink">
                                        <strong className="text-navy">Alasan:</strong> {row.reason}
                                    </p>

                                    {row.admin_note ? (
                                        <p className="text-xs text-slate">
                                            <strong>Catatan Admin:</strong> {row.admin_note}
                                        </p>
                                    ) : null}

                                    {row.expires_at ? (
                                        <p className="text-xs font-semibold text-ocean">
                                            Berlaku hingga: {row.expires_at}
                                        </p>
                                    ) : null}
                                </div>

                                {row.status === 'pending' ? (
                                    <div className="flex shrink-0 items-center gap-2">
                                        <Button
                                            type="button"
                                            size="sm"
                                            onClick={() => openModal('approve', row)}
                                            icon={<CheckCircle2 className="h-4 w-4" />}
                                        >
                                            Setujui
                                        </Button>
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant="danger"
                                            onClick={() => openModal('reject', row)}
                                            icon={<XCircle className="h-4 w-4" />}
                                        >
                                            Tolak
                                        </Button>
                                    </div>
                                ) : null}
                            </div>
                        </Card>
                    ))
                ) : (
                    <Card className="border-line bg-white p-10 text-center text-sm text-slate shadow-soft">
                        Belum ada permintaan akses pada filter ini.
                    </Card>
                )}
            </div>

            {/* Riwayat Unduhan & Pembukaan Laporan Detail */}
            <div className="mt-10">
                <h2 className="mb-4 font-display text-lg font-bold text-navy">
                    Riwayat Unduhan &amp; Pembukaan Laporan Detail
                </h2>
                <Card className="overflow-hidden border-line bg-white shadow-soft">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="border-b border-line bg-mist/60 text-xs font-bold uppercase tracking-wider text-slate">
                                <tr>
                                    <th className="px-4 py-3">Anggota</th>
                                    <th className="px-4 py-3">Laporan Detail</th>
                                    <th className="px-4 py-3">Periode</th>
                                    <th className="px-4 py-3">Aksi</th>
                                    <th className="px-4 py-3">Waktu</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-line">
                                {downloadHistory.length > 0 ? (
                                    downloadHistory.map((item) => (
                                        <tr key={item.id} className="hover:bg-mist/30">
                                            <td className="px-4 py-3">
                                                <div className="font-bold text-navy">
                                                    {item.user_name}
                                                </div>
                                                <div className="text-xs text-slate">
                                                    {item.user_email}
                                                    {item.member_number ? ` · ${item.member_number}` : ''}
                                                </div>
                                            </td>
                                            <td className="px-4 py-3 font-medium text-ink">
                                                {item.report_title}
                                            </td>
                                            <td className="px-4 py-3 font-mono text-xs text-navy">
                                                {item.period}
                                            </td>
                                            <td className="px-4 py-3">
                                                <span className="inline-flex rounded-full bg-ocean/10 px-2.5 py-0.5 text-xs font-semibold text-ocean">
                                                    {item.mode}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3 text-xs text-slate">
                                                {item.downloaded_at ?? '-'}
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan={5} className="px-4 py-8 text-center text-sm text-slate">
                                            Belum ada riwayat pembukaan atau unduhan laporan detail.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </Card>
            </div>

            {activeModal ? (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4">
                    <Card className="w-full max-w-md border-line bg-white p-6 shadow-lift">
                        <h3 className="font-display text-lg font-bold text-navy">
                            {activeModal.mode === 'approve'
                                ? `Setujui Akses: ${activeModal.row.user_name}`
                                : `Tolak Akses: ${activeModal.row.user_name}`}
                        </h3>

                        <form onSubmit={handleReviewSubmit} className="mt-4 space-y-4">
                            {activeModal.mode === 'approve' ? (
                                <div>
                                    <InputLabel
                                        htmlFor="expires_at"
                                        value="Masa Berlaku (opsional)"
                                    />
                                    <Input
                                        id="expires_at"
                                        type="datetime-local"
                                        value={expiresAt}
                                        onChange={(e) => setExpiresAt(e.target.value)}
                                        className="mt-1 w-full"
                                    />
                                </div>
                            ) : null}

                            <div>
                                <InputLabel
                                    htmlFor="admin_note"
                                    value={
                                        activeModal.mode === 'approve'
                                            ? 'Catatan Admin (opsional)'
                                            : 'Alasan Penolakan *'
                                    }
                                />
                                <Textarea
                                    id="admin_note"
                                    rows={3}
                                    value={adminNote}
                                    onChange={(e) => setAdminNote(e.target.value)}
                                    className="mt-1 w-full"
                                    required={activeModal.mode === 'reject'}
                                />
                            </div>

                            <div className="flex justify-end gap-2">
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="secondary"
                                    onClick={() => setActiveModal(null)}
                                >
                                    Batal
                                </Button>
                                <Button
                                    type="submit"
                                    size="sm"
                                    variant={activeModal.mode === 'approve' ? 'primary' : 'danger'}
                                    loading={processing}
                                    disabled={processing}
                                >
                                    {activeModal.mode === 'approve' ? 'Setujui Akses' : 'Tolak Akses'}
                                </Button>
                            </div>
                        </form>
                    </Card>
                </div>
            ) : null}
        </AdminLayout>
    );
}
