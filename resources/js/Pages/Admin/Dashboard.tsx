import CountUp from '@/Components/motion/CountUp';
import ContourPattern from '@/Components/motion/ContourPattern';
import Badge from '@/Components/ui/Badge';
import Button from '@/Components/ui/Button';
import Card from '@/Components/ui/Card';
import AdminLayout from '@/Layouts/AdminLayout';
import { Link } from '@inertiajs/react';
import {
    Activity,
    AlertCircle,
    ArrowRight,
    CheckCircle2,
    Clock,
    Languages,
    Package,
    PackageCheck,
    PenLine,
    Settings,
    ShieldAlert,
    ShoppingBag,
    Users,
} from 'lucide-react';
import {
    Area,
    AreaChart,
    CartesianGrid,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';

interface MetricItem {
    approved_members: number;
    pending_members: number;
    total_revenue: number;
    pending_orders: number;
    total_products: number;
}

interface ChartItem {
    month: string;
    total: number;
    approved: number;
}

interface PendingMember {
    id: number;
    name: string;
    email: string;
    phone: string;
    province: string;
    created_at: string;
}

interface PendingOrder {
    id: number;
    code: string;
    user_name: string;
    total: number;
    payment_method: string;
    proof_path: string | null;
    created_at: string;
}

interface TranslationAlert {
    failedCount: number;
    threshold: number;
}

interface SuperadminSummary {
    admin_count: number;
    recent_logs_count: number;
    failed_translations_count: number;
}

interface DashboardProps {
    metrics: MetricItem;
    chart: ChartItem[];
    pendingMembers: PendingMember[];
    pendingOrders: PendingOrder[];
    translationAlert?: TranslationAlert | null;
    isSuperadmin?: boolean;
    superadminSummary?: SuperadminSummary | null;
}

export default function Dashboard({
    metrics,
    chart,
    pendingMembers,
    pendingOrders,
    translationAlert,
    isSuperadmin = false,
    superadminSummary,
}: DashboardProps) {
    const formatRupiah = (val: number) =>
        new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            maximumFractionDigits: 0,
        }).format(val);

    const totalAttentionCount = metrics.pending_members + metrics.pending_orders;

    const superadminShortcuts = [
        {
            label: 'Kelola Akun Admin',
            meta: `${superadminSummary?.admin_count ?? 0} akun aktif`,
            href: '/admin/kelola-admin',
            icon: ShieldAlert,
        },
        {
            label: 'Log Aktivitas',
            meta: `${superadminSummary?.recent_logs_count ?? 0} aksi 24 jam`,
            href: '/admin/log-aktivitas',
            icon: Activity,
        },
        {
            label: 'Pusat Terjemahan',
            meta:
                (superadminSummary?.failed_translations_count ?? 0) > 0
                    ? `${superadminSummary?.failed_translations_count} perlu ulang`
                    : 'Semua sinkron',
            href: '/admin/terjemahan',
            icon: Languages,
        },
        {
            label: 'Pengaturan & Teks',
            meta: 'Konfigurasi situs',
            href: '/admin/pengaturan',
            icon: Settings,
        },
    ];

    const adminShortcuts = [
        {
            label: 'Verifikasi Anggota',
            meta: `${metrics.pending_members} antrean`,
            href: '/admin/anggota',
            icon: Users,
        },
        {
            label: 'Pesanan Masuk',
            meta: `${metrics.pending_orders} perlu cek`,
            href: '/admin/pesanan',
            icon: ShoppingBag,
        },
        {
            label: 'Katalog Produk',
            meta: `${metrics.total_products} produk`,
            href: '/admin/produk',
            icon: Package,
        },
        {
            label: 'Berita & Artikel',
            meta: 'Kelola publikasi',
            href: '/admin/pos',
            icon: PenLine,
        },
    ];

    const shortcuts = isSuperadmin ? superadminShortcuts : adminShortcuts;

    return (
        <AdminLayout
            title={isSuperadmin ? 'Dasbor Superadmin NSA' : 'Dasbor Pengelola NSA'}
        >
            <div className="space-y-8">
                {translationAlert ? (
                    <div
                        role="alert"
                        className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-danger/30 bg-rose-50/80 px-4 py-3 text-sm text-danger"
                    >
                        <div className="flex items-center gap-2.5">
                            <AlertCircle className="h-5 w-5 shrink-0" />
                            <span>
                                <strong>{translationAlert.failedCount} terjemahan gagal</strong>{' '}
                                melampaui ambang batas ({translationAlert.threshold}). Tinjau dan jalankan ulang di Pusat Terjemahan.
                            </span>
                        </div>
                        <Link
                            href="/admin/terjemahan?tab=content&status=failed"
                            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-control bg-danger px-3 text-xs font-semibold text-white hover:bg-danger/90"
                        >
                            <span>Buka Pusat Terjemahan</span>
                            <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                    </div>
                ) : null}

                {/* Ringkasan Asimetris: Fokus Operasional (7) + Kendali Peran (5) */}
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                    <div className="relative overflow-hidden rounded-card bg-navy p-6 text-white lg:col-span-7">
                        <ContourPattern
                            tone="white"
                            opacity={0.07}
                            seed={11}
                            rings={10}
                            animate={false}
                            className="pointer-events-none absolute inset-0"
                        />
                        <div className="relative flex h-full flex-col justify-between gap-6">
                            <div className="flex flex-wrap items-start justify-between gap-3">
                                <div>
                                    <span className="t-eyebrow text-aqua">
                                        {isSuperadmin
                                            ? 'KENDALI PENUH SUPERADMIN'
                                            : 'RINGKASAN OPERASIONAL'}
                                    </span>
                                    <h2 className="mt-1.5 font-display text-2xl font-bold text-white">
                                        {totalAttentionCount > 0
                                            ? `${totalAttentionCount} antrean menunggu tindakan`
                                            : 'Seluruh antrean terverifikasi'}
                                    </h2>
                                </div>
                                <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold text-white">
                                    {metrics.total_products} Produk Aktif
                                </span>
                            </div>

                            <div className="grid grid-cols-2 gap-4 border-t border-white/15 pt-5 sm:grid-cols-4">
                                <div>
                                    <span className="text-xs text-white/70">Anggota Resmi</span>
                                    <p className="mt-1 font-display text-2xl font-bold tabular-nums text-white">
                                        <CountUp to={metrics.approved_members} />
                                    </p>
                                </div>
                                <div>
                                    <span className="text-xs text-white/70">Verifikasi Anggota</span>
                                    <p className="mt-1 font-display text-2xl font-bold tabular-nums text-aqua">
                                        <CountUp to={metrics.pending_members} />
                                    </p>
                                </div>
                                <div>
                                    <span className="text-xs text-white/70">Cek Pembayaran</span>
                                    <p className="mt-1 font-display text-2xl font-bold tabular-nums text-aqua">
                                        <CountUp to={metrics.pending_orders} />
                                    </p>
                                </div>
                                <div>
                                    <span className="text-xs text-white/70">Omzet Terbayar</span>
                                    <p className="mt-1 font-display text-lg font-bold tabular-nums text-white">
                                        {formatRupiah(metrics.total_revenue)}
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>

                    <Card className="flex flex-col justify-between p-5 lg:col-span-5">
                        <div className="flex items-center justify-between border-b border-line pb-3">
                            <div>
                                <p className="t-eyebrow text-ocean">
                                    {isSuperadmin ? 'Akses Superadmin' : 'Pintasan Pengelola'}
                                </p>
                                <p className="mt-0.5 text-xs text-slate">
                                    {isSuperadmin
                                        ? 'Tata kelola admin, audit log, dan konfigurasi sistem'
                                        : 'Navigasi cepat menu operasional harian'}
                                </p>
                            </div>
                            {isSuperadmin ? (
                                <Link
                                    href="/admin/teks-website"
                                    className="text-xs font-semibold text-ocean hover:text-navy"
                                >
                                    Teks Web →
                                </Link>
                            ) : null}
                        </div>

                        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                            {shortcuts.map((item) => {
                                const Icon = item.icon;
                                return (
                                    <Link
                                        key={item.href}
                                        href={item.href}
                                        className="group flex items-start gap-3 rounded-control border border-line bg-white p-3 transition-colors hover:border-ocean/50 hover:bg-mist/60"
                                    >
                                        <Icon
                                            className="mt-0.5 h-4 w-4 shrink-0 text-ocean"
                                            strokeWidth={1.75}
                                        />
                                        <div className="min-w-0">
                                            <p className="truncate text-xs font-bold text-navy group-hover:text-ocean">
                                                {item.label}
                                            </p>
                                            <p className="truncate text-[11px] text-slate">
                                                {item.meta}
                                            </p>
                                        </div>
                                    </Link>
                                );
                            })}
                        </div>
                    </Card>
                </div>

                {/* Grafik Pertumbuhan Pendaftaran Anggota */}
                <Card className="p-6">
                    <div className="mb-4 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                        <div>
                            <h3 className="font-display text-lg font-bold text-navy">
                                Tren Pendaftaran Anggota
                            </h3>
                            <p className="text-sm text-slate">
                                Perkembangan akun terdaftar dan disetujui selama 6 bulan terakhir
                            </p>
                        </div>
                        <div className="flex items-center gap-4 text-xs font-medium text-slate">
                            <span className="inline-flex items-center gap-1.5">
                                <span className="h-2.5 w-2.5 rounded-full bg-ocean" />
                                Pendaftar
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                                <span className="h-2.5 w-2.5 rounded-full bg-success" />
                                Disetujui
                            </span>
                        </div>
                    </div>

                    <div className="h-72 w-full pt-2">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart
                                data={chart}
                                margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                            >
                                <defs>
                                    <linearGradient id="totalGrad" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#056ED4" stopOpacity={0.22} />
                                        <stop offset="95%" stopColor="#056ED4" stopOpacity={0.0} />
                                    </linearGradient>
                                    <linearGradient id="approvedGrad" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#1E9E5A" stopOpacity={0.22} />
                                        <stop offset="95%" stopColor="#1E9E5A" stopOpacity={0.0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid
                                    strokeDasharray="3 3"
                                    stroke="#E1E9F2"
                                    vertical={false}
                                />
                                <XAxis
                                    dataKey="month"
                                    tick={{ fontSize: 12, fill: '#5B6B7F' }}
                                    axisLine={{ stroke: '#E1E9F2' }}
                                />
                                <YAxis
                                    tick={{ fontSize: 12, fill: '#5B6B7F' }}
                                    axisLine={false}
                                    tickLine={false}
                                />
                                <Tooltip
                                    contentStyle={{
                                        backgroundColor: '#FFFFFF',
                                        borderRadius: '10px',
                                        border: '1px solid #E1E9F2',
                                        boxShadow: '0 4px 12px rgba(1,64,129,0.08)',
                                        fontSize: '13px',
                                    }}
                                />
                                <Area
                                    type="monotone"
                                    dataKey="total"
                                    name="Pendaftar"
                                    stroke="#056ED4"
                                    strokeWidth={2}
                                    fillOpacity={1}
                                    fill="url(#totalGrad)"
                                />
                                <Area
                                    type="monotone"
                                    dataKey="approved"
                                    name="Disetujui"
                                    stroke="#1E9E5A"
                                    strokeWidth={2}
                                    fillOpacity={1}
                                    fill="url(#approvedGrad)"
                                />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </Card>

                {/* Bagian Perlu Tindakan */}
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                    <Card className="overflow-hidden p-6">
                        <div className="mb-4 flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <Clock className="h-5 w-5 text-warning" />
                                <h3 className="font-display text-base font-bold text-navy">
                                    Pendaftaran Anggota Pending
                                </h3>
                            </div>
                            <Button href="/admin/anggota?status=pending" variant="ghost" size="sm">
                                Lihat Semua
                            </Button>
                        </div>

                        {pendingMembers.length === 0 ? (
                            <div className="py-8 text-center text-sm text-slate">
                                <CheckCircle2 className="mx-auto mb-2 h-8 w-8 text-success" />
                                Tidak ada pendaftaran yang perlu ditinjau.
                            </div>
                        ) : (
                            <div className="divide-y divide-line overflow-hidden rounded-control border border-line">
                                {pendingMembers.map((m) => (
                                    <div
                                        key={m.id}
                                        className="flex items-center justify-between p-3 text-sm transition hover:bg-mist"
                                    >
                                        <div className="min-w-0 pr-4">
                                            <p className="truncate font-semibold text-ink">{m.name}</p>
                                            <p className="truncate text-xs text-slate">
                                                {m.province} &bull; {m.created_at}
                                            </p>
                                        </div>
                                        <Button
                                            href={`/admin/anggota/${m.id}`}
                                            variant="secondary"
                                            size="sm"
                                            className="shrink-0"
                                        >
                                            Verifikasi
                                        </Button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </Card>

                    <Card className="overflow-hidden p-6">
                        <div className="mb-4 flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <PackageCheck className="h-5 w-5 text-ocean" />
                                <h3 className="font-display text-base font-bold text-navy">
                                    Pesanan Menunggu Konfirmasi Bayar
                                </h3>
                            </div>
                            <Button
                                href="/admin/pesanan?status=pending_payment"
                                variant="ghost"
                                size="sm"
                            >
                                Lihat Semua
                            </Button>
                        </div>

                        {pendingOrders.length === 0 ? (
                            <div className="py-8 text-center text-sm text-slate">
                                <CheckCircle2 className="mx-auto mb-2 h-8 w-8 text-success" />
                                Semua konfirmasi pembayaran telah diproses.
                            </div>
                        ) : (
                            <div className="divide-y divide-line overflow-hidden rounded-control border border-line">
                                {pendingOrders.map((o) => (
                                    <div
                                        key={o.id}
                                        className="flex items-center justify-between p-3 text-sm transition hover:bg-mist"
                                    >
                                        <div className="min-w-0 pr-4">
                                            <div className="flex items-center gap-2">
                                                <span className="font-mono text-xs font-semibold text-navy">
                                                    #{o.code}
                                                </span>
                                                <Badge tone="pending">Konfirmasi</Badge>
                                            </div>
                                            <p className="mt-0.5 truncate text-xs text-slate tabular-nums">
                                                {o.user_name} &bull; {formatRupiah(o.total)}
                                            </p>
                                        </div>
                                        <Button
                                            href={`/admin/pesanan/${o.id}`}
                                            variant="secondary"
                                            size="sm"
                                            className="shrink-0"
                                        >
                                            Detail
                                        </Button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </Card>
                </div>
            </div>
        </AdminLayout>
    );
}
