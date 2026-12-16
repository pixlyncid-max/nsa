import ContourPattern from '@/Components/motion/ContourPattern';
import PageBanner from '@/Components/layout/PageBanner';
import Button from '@/Components/ui/Button';
import Card from '@/Components/ui/Card';
import PortalLayout, { defaultMemberMenuItems } from '@/Layouts/PortalLayout';
import { Link } from '@inertiajs/react';
import {
    Calendar,
    CheckCircle2,
    Compass,
    ExternalLink,
    IdCard,
    Newspaper,
    Receipt,
} from 'lucide-react';

interface SummaryData {
    name: string;
    email: string;
    phone?: string;
    member_number?: string;
    membership_status: string;
    status_label: string;
    membership_type: string;
    membership_tier?: string | null;
    approved_at: string;
    valid_until: string;
    enrolled_programs_count: number;
    enrolled_programs: Array<{
        id: number;
        program_id: number;
        title: string;
        slug: string;
        category: string;
        status: string;
        registered_at: string;
    }>;
    unpaid_invoices_count: number;
    unpaid_invoices_total: number;
    business_name?: string;
    province_name?: string;
    announcements: Array<{
        id: number;
        title: string;
        slug: string;
        excerpt?: string;
        cover_image?: string;
        date: string;
    }>;
}

interface MemberDashboardProps {
    summary: SummaryData;
    brand: {
        short_name: string;
        name: string;
    };
}

export default function MemberDashboard({ summary, brand }: MemberDashboardProps) {
    return (
        <PortalLayout
            title="Dashboard Anggota"
            areaLabel="PORTAL ANGGOTA"
            menuItems={defaultMemberMenuItems}
        >
            <div className="space-y-8">
                <PageBanner
                    eyebrow="PORTAL ANGGOTA RESMI"
                    title={`Halo, ${summary.name}`}
                    subtitle={`Selamat datang di area khusus anggota resmi ${brand.name}. Akses dokumen legalitas, program kemitraan, kartu anggota, dan riwayat iuran Anda.`}
                    action={
                        <Link href="/anggota/kartu">
                            <Button
                                variant="secondary"
                                className="!bg-white !text-navy hover:!bg-white/90 font-display text-xs"
                            >
                                <IdCard className="mr-2 h-4 w-4 text-ocean" />
                                Buka KTA Digital
                            </Button>
                        </Link>
                    }
                />

                {/* Identitas Anggota (5) + Ringkasan Operasional (7) */}
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                    <div className="relative overflow-hidden rounded-card bg-navy p-6 text-white lg:col-span-5">
                        <ContourPattern
                            tone="white"
                            opacity={0.08}
                            seed={7}
                            rings={10}
                            animate={false}
                            className="pointer-events-none absolute inset-0"
                        />
                        <div className="relative flex h-full flex-col justify-between gap-5">
                            <div className="flex items-start justify-between gap-3">
                                <div>
                                    <span className="t-eyebrow text-aqua">KARTU IDENTITAS RESMI</span>
                                    <p className="mt-1.5 font-display text-lg font-bold text-white">
                                        {summary.membership_tier || summary.membership_type}
                                    </p>
                                    {summary.membership_tier && (
                                        <p className="text-xs text-white/75">{summary.membership_type}</p>
                                    )}
                                </div>
                                <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-400/40 bg-emerald-500/20 px-2.5 py-0.5 text-xs font-bold text-white">
                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                    Aktif
                                </span>
                            </div>

                            <div className="border-t border-white/15 pt-4 flex items-end justify-between gap-3">
                                <div>
                                    <span className="text-[11px] uppercase tracking-wider text-white/65">
                                        Nomor Anggota (NTA)
                                    </span>
                                    <p className="mt-0.5 font-mono text-base font-bold tracking-wide text-aqua">
                                        {summary.member_number || 'NSA-MEMBER'}
                                    </p>
                                </div>
                                <Link
                                    href="/anggota/kartu"
                                    className="text-xs font-semibold text-white underline-offset-4 hover:text-aqua hover:underline"
                                >
                                    Detail KTA →
                                </Link>
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:col-span-7">
                        <Card className="flex flex-col justify-between p-5 border-line">
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-semibold uppercase tracking-wider text-slate">
                                    Masa Berlaku
                                </span>
                                <Calendar className="h-4 w-4 text-ocean" />
                            </div>
                            <div className="mt-4">
                                <p className="font-display text-lg font-bold text-navy">
                                    {summary.valid_until}
                                </p>
                                <p className="mt-0.5 text-xs text-slate">
                                    Sejak {summary.approved_at}
                                </p>
                            </div>
                        </Card>

                        <Link href="/anggota/program" className="group block">
                            <Card className="flex h-full flex-col justify-between p-5 border-line transition-colors group-hover:border-ocean/40">
                                <div className="flex items-center justify-between">
                                    <span className="text-xs font-semibold uppercase tracking-wider text-slate">
                                        Program NSA
                                    </span>
                                    <Compass className="h-4 w-4 text-ocean" />
                                </div>
                                <div className="mt-4">
                                    <p className="font-display text-lg font-bold tabular-nums text-navy">
                                        {summary.enrolled_programs_count} Program
                                    </p>
                                    <p className="mt-0.5 text-xs font-medium text-ocean">
                                        Lihat daftar program →
                                    </p>
                                </div>
                            </Card>
                        </Link>

                        <Link href="/anggota/iuran" className="group block">
                            <Card className="flex h-full flex-col justify-between p-5 border-line transition-colors group-hover:border-ocean/40">
                                <div className="flex items-center justify-between">
                                    <span className="text-xs font-semibold uppercase tracking-wider text-slate">
                                        Iuran &amp; Tagihan
                                    </span>
                                    <Receipt className="h-4 w-4 text-ocean" />
                                </div>
                                <div className="mt-4">
                                    <p className="font-display text-lg font-bold tabular-nums text-navy">
                                        {summary.unpaid_invoices_count > 0 ? (
                                            <span className="text-danger">
                                                Rp {summary.unpaid_invoices_total.toLocaleString('id-ID')}
                                            </span>
                                        ) : (
                                            <span className="text-success">Lunas</span>
                                        )}
                                    </p>
                                    <p className="mt-0.5 text-xs text-slate">
                                        {summary.unpaid_invoices_count > 0
                                            ? `${summary.unpaid_invoices_count} tagihan menunggu bayar`
                                            : 'Tidak ada tagihan tertunggak'}
                                    </p>
                                </div>
                            </Card>
                        </Link>
                    </div>
                </div>

                {/* Program yang Sedang Diikuti & Pengumuman Terbaru */}
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                    <Card className="flex flex-col justify-between border-line p-6">
                        <div>
                            <div className="mb-4 flex items-center justify-between border-b border-line pb-4">
                                <div className="flex items-center gap-2.5">
                                    <Compass className="h-5 w-5 text-ocean" />
                                    <div>
                                        <h3 className="font-display text-base font-bold text-navy">
                                            Program yang Diikuti
                                        </h3>
                                        <p className="text-xs text-slate">
                                            Kegiatan pembinaan, sertifikasi, dan kemitraan aktif Anda.
                                        </p>
                                    </div>
                                </div>
                                <Link
                                    href="/anggota/program"
                                    className="text-xs font-semibold text-ocean transition hover:text-navy"
                                >
                                    Semua Program →
                                </Link>
                            </div>

                            {summary.enrolled_programs && summary.enrolled_programs.length > 0 ? (
                                <div className="divide-y divide-line overflow-hidden rounded-control border border-line">
                                    {summary.enrolled_programs.map((prog) => (
                                        <div
                                            key={prog.id}
                                            className="flex items-center justify-between bg-white p-3.5"
                                        >
                                            <div className="min-w-0 pr-3">
                                                <span className="mb-0.5 block text-[10px] font-bold uppercase tracking-wider text-ocean">
                                                    {prog.category}
                                                </span>
                                                <h4 className="truncate text-sm font-bold text-navy">
                                                    {prog.title}
                                                </h4>
                                                <span className="text-[11px] text-slate">
                                                    Terdaftar sejak: {prog.registered_at}
                                                </span>
                                            </div>
                                            <span className="shrink-0 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold capitalize text-emerald-800">
                                                {prog.status}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="py-8 text-center">
                                    <Compass className="mx-auto mb-2 h-9 w-9 text-slate/40" />
                                    <p className="text-sm font-semibold text-navy">
                                        Belum Mengikuti Program
                                    </p>
                                    <p className="mx-auto mt-1 max-w-sm text-xs text-slate">
                                        Ikuti berbagai pelatihan budidaya, sertifikasi mutu, dan perluasan jaringan pasar bersama NSA.
                                    </p>
                                    <Link href="/anggota/program" className="mt-4 inline-block">
                                        <Button size="sm" variant="primary">
                                            Jelajahi Program NSA
                                        </Button>
                                    </Link>
                                </div>
                            )}
                        </div>
                    </Card>

                    <Card className="flex flex-col justify-between border-line p-6">
                        <div>
                            <div className="mb-4 flex items-center justify-between border-b border-line pb-4">
                                <div className="flex items-center gap-2.5">
                                    <Newspaper className="h-5 w-5 text-ocean" />
                                    <div>
                                        <h3 className="font-display text-base font-bold text-navy">
                                            Pengumuman &amp; Warta NSA
                                        </h3>
                                        <p className="text-xs text-slate">
                                            Informasi resmi dan kabar terbaru perikanan akuakultur.
                                        </p>
                                    </div>
                                </div>
                                <Link
                                    href="/berita"
                                    className="text-xs font-semibold text-ocean transition hover:text-navy"
                                >
                                    Lihat Berita →
                                </Link>
                            </div>

                            {summary.announcements && summary.announcements.length > 0 ? (
                                <div className="divide-y divide-line overflow-hidden rounded-control border border-line">
                                    {summary.announcements.map((post) => (
                                        <Link
                                            key={post.id}
                                            href={`/berita/${post.slug}`}
                                            className="flex items-center gap-3 bg-white p-3.5 transition hover:bg-mist/60"
                                        >
                                            <div className="min-w-0 flex-1">
                                                <h4 className="truncate text-sm font-bold text-navy transition hover:text-ocean">
                                                    {post.title}
                                                </h4>
                                                <span className="mt-0.5 block text-[11px] text-slate">
                                                    {post.date}
                                                </span>
                                            </div>
                                            <ExternalLink className="h-4 w-4 shrink-0 text-slate" />
                                        </Link>
                                    ))}
                                </div>
                            ) : (
                                <div className="py-8 text-center">
                                    <Newspaper className="mx-auto mb-2 h-9 w-9 text-slate/40" />
                                    <p className="text-sm font-semibold text-navy">
                                        Belum Ada Pengumuman Baru
                                    </p>
                                    <p className="mt-1 text-xs text-slate">
                                        Pemberitahuan resmi asosiasi akan ditampilkan di sini.
                                    </p>
                                </div>
                            )}
                        </div>
                    </Card>
                </div>
            </div>
        </PortalLayout>
    );
}
