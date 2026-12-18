import Button from '@/Components/ui/Button';
import Card from '@/Components/ui/Card';
import Input from '@/Components/ui/Input';
import Textarea from '@/Components/ui/Textarea';
import AdminLayout from '@/Layouts/AdminLayout';
import { router } from '@inertiajs/react';
import {
    AlertTriangle,
    Bell,
    CheckCircle2,
    Clock,
    Megaphone,
    Search,
    Send,
    Trash2,
    Users,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';

interface MemberOption {
    id: number;
    name: string;
    email: string;
    membership_status: string;
    member_number: string | null;
    approved_at: string | null;
    approved_at_formatted: string | null;
}

interface SentNotification {
    id: number;
    type: 'expiry_warning' | 'announcement' | string;
    title: string;
    message: string;
    action_url: string | null;
    read_at: string | null;
    created_at_formatted: string | null;
    recipient_name: string;
    recipient_email: string;
    sender_name: string;
}

interface NotificationsPageProps {
    members: MemberOption[];
    recentNotifications: SentNotification[];
}

export default function Index({
    members,
    recentNotifications,
}: NotificationsPageProps) {
    const [type, setType] = useState<'expiry_warning' | 'announcement'>('expiry_warning');
    const [target, setTarget] = useState<'approved_members' | 'all_users' | 'selected_users'>('approved_members');
    const [selectedUserIds, setSelectedUserIds] = useState<number[]>([]);
    const [searchMember, setSearchMember] = useState('');
    const [title, setTitle] = useState('Masa Aktif Keanggotaan Segera Berakhir');
    const [message, setMessage] = useState(
        'Masa aktif keanggotaan NSA Anda akan segera berakhir. Silakan periksa status keanggotaan dan lakukan perpanjangan agar akses manfaat anggota tetap aktif.',
    );
    const [actionUrl, setActionUrl] = useState('/akun/keanggotaan');
    const [sending, setSending] = useState(false);

    const handleTypeSwitch = (nextType: 'expiry_warning' | 'announcement') => {
        setType(nextType);
        if (nextType === 'expiry_warning') {
            setTitle('Masa Aktif Keanggotaan Segera Berakhir');
            setMessage(
                'Masa aktif keanggotaan NSA Anda akan segera berakhir. Silakan periksa status keanggotaan dan lakukan perpanjangan agar akses manfaat anggota tetap aktif.',
            );
            setActionUrl('/akun/keanggotaan');
        } else {
            setTitle('');
            setMessage('');
            setActionUrl('');
        }
    };

    const filteredMembers = useMemo(() => {
        const q = searchMember.trim().toLowerCase();
        if (!q) return members;
        return members.filter(
            (m) =>
                m.name.toLowerCase().includes(q) ||
                m.email.toLowerCase().includes(q) ||
                (m.member_number || '').toLowerCase().includes(q),
        );
    }, [members, searchMember]);

    const toggleUser = (id: number) => {
        setSelectedUserIds((prev) =>
            prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
        );
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setSending(true);
        router.post(
            '/admin/notifikasi',
            {
                type,
                target,
                user_ids: target === 'selected_users' ? selectedUserIds : [],
                title,
                message,
                action_url: actionUrl || null,
            },
            {
                preserveScroll: true,
                onFinish: () => setSending(false),
                onSuccess: () => {
                    if (type === 'announcement') {
                        setTitle('');
                        setMessage('');
                        setActionUrl('');
                    }
                    setSelectedUserIds([]);
                },
            },
        );
    };

    const handleDelete = (id: number) => {
        if (confirm('Hapus riwayat notifikasi ini dari daftar penerima?')) {
            router.delete(`/admin/notifikasi/${id}`, { preserveScroll: true });
        }
    };

    return (
        <AdminLayout title="Notifikasi & Pengumuman">
            <div className="space-y-6">
                <div>
                    <h2 className="text-xl font-bold text-navy tracking-tight font-display">
                        Notifikasi Masa Aktif &amp; Pengumuman
                    </h2>
                    <p className="text-sm text-steel mt-0.5">
                        Kirim pengingat masa aktif akun/keanggotaan yang akan habis maupun pengumuman resmi ke pengguna dan anggota.
                    </p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    {/* Form Kirim Notifikasi */}
                    <Card className="lg:col-span-5 p-5 sm:p-6">
                        <form onSubmit={handleSubmit} className="space-y-5">
                            <div>
                                <label className="block text-xs font-semibold text-navy mb-2">
                                    Jenis Notifikasi
                                </label>
                                <div className="grid grid-cols-2 gap-2.5">
                                    <button
                                        type="button"
                                        onClick={() => handleTypeSwitch('expiry_warning')}
                                        className={`flex items-center gap-2 p-3 rounded-xl border text-left transition ${
                                            type === 'expiry_warning'
                                                ? 'border-amber-500 bg-amber-50 text-amber-900 font-semibold'
                                                : 'border-sand bg-white text-steel hover:bg-sand/20'
                                        }`}
                                    >
                                        <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                                        <span className="text-xs leading-tight">Masa Aktif Mau Habis</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleTypeSwitch('announcement')}
                                        className={`flex items-center gap-2 p-3 rounded-xl border text-left transition ${
                                            type === 'announcement'
                                                ? 'border-ocean bg-ocean/10 text-navy font-semibold'
                                                : 'border-sand bg-white text-steel hover:bg-sand/20'
                                        }`}
                                    >
                                        <Megaphone className="w-4 h-4 text-ocean shrink-0" />
                                        <span className="text-xs leading-tight">Pengumuman Lainnya</span>
                                    </button>
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-navy mb-2">
                                    Target Penerima
                                </label>
                                <div className="space-y-2">
                                    <label className="flex items-center gap-2.5 p-2.5 rounded-lg border border-sand cursor-pointer hover:bg-sand/15">
                                        <input
                                            type="radio"
                                            name="target"
                                            value="approved_members"
                                            checked={target === 'approved_members'}
                                            onChange={() => setTarget('approved_members')}
                                            className="text-ocean focus:ring-ocean"
                                        />
                                        <span className="text-xs font-medium text-navy">
                                            Semua Anggota Aktif ({members.filter((m) => m.membership_status === 'approved').length})
                                        </span>
                                    </label>
                                    <label className="flex items-center gap-2.5 p-2.5 rounded-lg border border-sand cursor-pointer hover:bg-sand/15">
                                        <input
                                            type="radio"
                                            name="target"
                                            value="all_users"
                                            checked={target === 'all_users'}
                                            onChange={() => setTarget('all_users')}
                                            className="text-ocean focus:ring-ocean"
                                        />
                                        <span className="text-xs font-medium text-navy">
                                            Semua Pengguna Terdaftar ({members.length})
                                        </span>
                                    </label>
                                    <label className="flex items-center gap-2.5 p-2.5 rounded-lg border border-sand cursor-pointer hover:bg-sand/15">
                                        <input
                                            type="radio"
                                            name="target"
                                            value="selected_users"
                                            checked={target === 'selected_users'}
                                            onChange={() => setTarget('selected_users')}
                                            className="text-ocean focus:ring-ocean"
                                        />
                                        <span className="text-xs font-medium text-navy">
                                            Pilih Anggota / Pengguna Tertentu
                                        </span>
                                    </label>
                                </div>
                            </div>

                            {target === 'selected_users' && (
                                <div className="rounded-xl border border-sand p-3 space-y-2.5 bg-sand/10">
                                    <div className="relative">
                                        <Search className="w-3.5 h-3.5 text-steel absolute left-3 top-1/2 -translate-y-1/2" />
                                        <input
                                            type="text"
                                            value={searchMember}
                                            onChange={(e) => setSearchMember(e.target.value)}
                                            placeholder="Cari nama, email, atau nomor anggota..."
                                            className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-sand bg-white focus:outline-none focus:border-ocean"
                                        />
                                    </div>
                                    <div className="max-h-44 overflow-y-auto space-y-1 pr-1">
                                        {filteredMembers.map((m) => (
                                            <label
                                                key={m.id}
                                                className="flex items-center justify-between gap-2 p-2 rounded-lg bg-white border border-sand/60 cursor-pointer hover:border-ocean/40"
                                            >
                                                <div className="flex items-center gap-2 min-w-0">
                                                    <input
                                                        type="checkbox"
                                                        checked={selectedUserIds.includes(m.id)}
                                                        onChange={() => toggleUser(m.id)}
                                                        className="rounded border-sand text-ocean focus:ring-ocean"
                                                    />
                                                    <div className="min-w-0">
                                                        <p className="text-xs font-semibold text-navy truncate">
                                                            {m.name}
                                                        </p>
                                                        <p className="text-[11px] text-steel truncate">
                                                            {m.member_number ? `${m.member_number} · ` : ''}{m.email}
                                                        </p>
                                                    </div>
                                                </div>
                                                {m.approved_at_formatted && (
                                                    <span className="text-[10px] text-steel shrink-0">
                                                        Aktif: {m.approved_at_formatted}
                                                    </span>
                                                )}
                                            </label>
                                        ))}
                                    </div>
                                    <p className="text-[11px] text-steel">
                                        {selectedUserIds.length} pengguna dipilih
                                    </p>
                                </div>
                            )}

                            <Input
                                label="Judul Notifikasi"
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                placeholder="Contoh: Pengumuman Rapat Anggota Tahunan"
                                required
                            />

                            <Textarea
                                label="Isi Pesan"
                                value={message}
                                onChange={(e) => setMessage(e.target.value)}
                                placeholder="Tuliskan detail pengingat atau pengumuman untuk anggota..."
                                rows={4}
                                required
                            />

                            <Input
                                label="Tautan Tujuan (Opsional)"
                                value={actionUrl}
                                onChange={(e) => setActionUrl(e.target.value)}
                                placeholder="/akun/keanggotaan atau /artikel"
                            />

                            <Button
                                type="submit"
                                disabled={sending || (target === 'selected_users' && selectedUserIds.length === 0)}
                                className="w-full inline-flex items-center justify-center gap-2"
                            >
                                <Send className="w-4 h-4" />
                                {sending ? 'Mengirim...' : 'Kirim Notifikasi'}
                            </Button>
                        </form>
                    </Card>

                    {/* Riwayat Notifikasi Terkirim */}
                    <Card className="lg:col-span-7 overflow-hidden">
                        <div className="px-5 py-4 border-b border-sand flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <Bell className="w-4 h-4 text-ocean" />
                                <h3 className="text-sm font-bold text-navy">
                                    Riwayat Notifikasi Terkirim
                                </h3>
                            </div>
                            <span className="text-xs text-steel">
                                {recentNotifications.length} terbaru
                            </span>
                        </div>

                        <div className="divide-y divide-sand/60 max-h-[640px] overflow-y-auto">
                            {recentNotifications.length === 0 ? (
                                <div className="py-12 text-center text-sm text-steel">
                                    Belum ada notifikasi yang dikirim.
                                </div>
                            ) : (
                                recentNotifications.map((item) => (
                                    <div key={item.id} className="p-4 hover:bg-sand/10 transition-colors flex items-start justify-between gap-4">
                                        <div className="min-w-0 space-y-1">
                                            <div className="flex items-center gap-2 flex-wrap">
                                                {item.type === 'expiry_warning' ? (
                                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700">
                                                        <AlertTriangle className="w-3 h-3" /> Masa Aktif
                                                    </span>
                                                ) : (
                                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-ocean/10 text-ocean">
                                                        <Megaphone className="w-3 h-3" /> Pengumuman
                                                    </span>
                                                )}
                                                <span className="text-sm font-semibold text-navy">
                                                    {item.title}
                                                </span>
                                            </div>
                                            <p className="text-xs text-steel leading-relaxed">
                                                {item.message}
                                            </p>
                                            <div className="flex items-center gap-3 text-[11px] text-steel/80 pt-1 flex-wrap">
                                                <span className="inline-flex items-center gap-1">
                                                    <Users className="w-3 h-3" />
                                                    {item.recipient_name} ({item.recipient_email})
                                                </span>
                                                <span>Oleh: {item.sender_name}</span>
                                                <span>{item.created_at_formatted}</span>
                                                {item.read_at ? (
                                                    <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                                                        <CheckCircle2 className="w-3 h-3" /> Dibaca
                                                    </span>
                                                ) : (
                                                    <span className="inline-flex items-center gap-1 text-amber-700">
                                                        <Clock className="w-3 h-3" /> Belum dibaca
                                                    </span>
                                                )}
                                            </div>
                                        </div>

                                        <button
                                            type="button"
                                            onClick={() => handleDelete(item.id)}
                                            title="Hapus notifikasi"
                                            className="p-1.5 rounded-lg text-steel hover:text-red-600 hover:bg-red-50 transition-colors shrink-0"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </div>
                                ))
                            )}
                        </div>
                    </Card>
                </div>
            </div>
        </AdminLayout>
    );
}
