import Container from '@/Components/layout/Container';
import PageHeader from '@/Components/layout/PageHeader';
import Section from '@/Components/layout/Section';
import Button from '@/Components/ui/Button';
import Card from '@/Components/ui/Card';
import EmptyState from '@/Components/ui/EmptyState';
import InputError from '@/Components/ui/InputError';
import InputLabel from '@/Components/ui/InputLabel';
import Textarea from '@/Components/ui/Textarea';
import { useCopy } from '@/hooks/useCopy';
import PublicLayout from '@/Layouts/PublicLayout';
import { cx } from '@/lib/cx';
import { useLocale, useLocalizedRoute } from '@/lib/lroute';
import type { PageProps } from '@/types';
import { Head, useForm, usePage } from '@inertiajs/react';
import {
    Calendar,
    CheckCircle2,
    Clock,
    Download,
    Eye,
    FileText,
    Lock,
    LogIn,
    Send,
    ShieldCheck,
    UserPlus,
    XCircle,
} from 'lucide-react';
import { lazy, Suspense, useState, type FormEvent } from 'react';

const PdfPageViewer = lazy(() => import('@/Components/ui/PdfPageViewer'));

interface ReportCardItem {
    id: number;
    title: string;
    slug: string;
    period: string;
    summary: string;
    published_at: string | null;
    is_pdf: boolean;
    preview_url: string;
    download_url: string | null;
}

interface AccessRequestInfo {
    id: number;
    status: 'pending' | 'approved' | 'rejected';
    status_label: string;
    reason: string;
    admin_note: string | null;
    expires_at: string | null;
    is_expired: boolean;
}

interface FinancialReportsProps {
    summaryReports: ReportCardItem[];
    detailReports: ReportCardItem[];
    canDownloadSummary: boolean;
    canViewDetail: boolean;
    isApprovedMember: boolean;
    canRequestAccess: boolean;
    accessRequest: AccessRequestInfo | null;
}

export default function FinancialReports({
    summaryReports = [],
    detailReports = [],
    canDownloadSummary = false,
    canViewDetail = false,
    isApprovedMember = false,
    canRequestAccess = false,
    accessRequest = null,
}: FinancialReportsProps) {
    const { t } = useCopy();
    const { isEn } = useLocale();
    const lr = useLocalizedRoute();
    const user = usePage<PageProps>().props.auth?.user;

    // Pratinjau PDF langsung terbuka dari unggahan terbaru (indeks 0)
    const [activeSummaryId, setActiveSummaryId] = useState<number | null>(
        summaryReports[0]?.id ?? null
    );
    const [activeDetailId, setActiveDetailId] = useState<number | null>(
        detailReports[0]?.id ?? null
    );

    const activeSummary =
        summaryReports.find((r) => r.id === activeSummaryId) ??
        summaryReports[0] ??
        null;
    const activeDetail =
        detailReports.find((r) => r.id === activeDetailId) ??
        detailReports[0] ??
        null;

    const form = useForm({
        reason: '',
    });

    const handleSubmitRequest = (e: FormEvent) => {
        e.preventDefault();
        form.post(lr('review.financial_reports.request_access'), {
            preserveScroll: true,
            onSuccess: () => form.reset(),
        });
    };

    return (
        <PublicLayout>
            <Head title={t('review.financial_reports.title')} />

            <PageHeader
                breadcrumbs={[
                    { label: t('global.nav.home'), href: lr('home') },
                    { label: t('global.nav.review') },
                    { label: t('global.nav.review_financial_reports_label') },
                ]}
                eyebrow={t('review.financial_reports.eyebrow')}
                title={t('review.financial_reports.title')}
                description={t('review.financial_reports.subtitle')}
            />

            {/* 01 Laporan Keuangan Ringkas (Pratinjau Terbuka, Unduhan Khusus Anggota) */}
            <Section
                tone="white"
                index="01"
                label={t('review.financial_reports.summary_section')}
            >
                <Container>
                    <div className="mb-8 max-w-2xl">
                        <h2 className="font-display text-2xl font-bold text-navy sm:text-3xl">
                            {t('review.financial_reports.summary_section')}
                        </h2>
                        <p className="mt-2 text-sm text-slate sm:text-base">
                            {t('review.financial_reports.summary_desc')}
                        </p>
                    </div>

                    {summaryReports.length > 0 ? (
                        <div className="grid gap-6 lg:grid-cols-12">
                            {/* Daftar Laporan Ringkas (4 Kolom) */}
                            <div className="space-y-4 lg:col-span-4">
                                {summaryReports.map((report) => {
                                    const isActive = activeSummary?.id === report.id;
                                    return (
                                        <Card
                                            key={report.id}
                                            className={cx(
                                                'flex flex-col justify-between p-5 shadow-soft transition-all duration-200',
                                                isActive
                                                    ? 'border-ocean bg-mist/40 ring-2 ring-ocean/15'
                                                    : 'border-line bg-white hover:border-ocean/50'
                                            )}
                                        >
                                            <div>
                                                <div className="flex items-center justify-between gap-2">
                                                    <span className="inline-flex items-center gap-1.5 rounded-full bg-ocean/10 px-3 py-0.5 text-xs font-bold text-ocean">
                                                        <Calendar className="h-3.5 w-3.5 shrink-0" />
                                                        {report.period}
                                                    </span>
                                                    {report.published_at ? (
                                                        <span className="text-xs text-slate">
                                                            {report.published_at}
                                                        </span>
                                                    ) : null}
                                                </div>

                                                <h3 className="mt-3 font-display text-base font-bold text-navy sm:text-lg">
                                                    {report.title}
                                                </h3>

                                                {report.summary ? (
                                                    <p className="mt-1.5 text-xs leading-relaxed text-slate">
                                                        {report.summary}
                                                    </p>
                                                ) : null}
                                            </div>

                                            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-3">
                                                <Button
                                                    type="button"
                                                    size="sm"
                                                    variant={isActive ? 'primary' : 'secondary'}
                                                    onClick={() => setActiveSummaryId(report.id)}
                                                    icon={<Eye className="h-4 w-4" />}
                                                >
                                                    {t('review.financial_reports.preview_btn')}
                                                </Button>

                                                {canDownloadSummary && report.download_url ? (
                                                    <a
                                                        href={report.download_url}
                                                        download
                                                        className="inline-flex h-10 shrink-0 flex-nowrap items-center justify-center gap-2 whitespace-nowrap rounded-control border-[1.5px] border-navy bg-white px-3.5 text-sm font-semibold leading-none text-navy transition-colors hover:bg-mist"
                                                    >
                                                        {t('review.financial_reports.download_btn')}
                                                        <Download className="h-4 w-4 shrink-0" />
                                                    </a>
                                                ) : null}
                                            </div>
                                        </Card>
                                    );
                                })}
                            </div>

                            {/* Panel Pratinjau PDF Langsung Terbuka (8 Kolom) */}
                            {activeSummary ? (
                                <Card className="border-line bg-white p-5 shadow-soft lg:col-span-8 sm:p-6">
                                    <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
                                        <div>
                                            <span className="text-xs font-bold uppercase tracking-wider text-ocean">
                                                {activeSummary.period}
                                            </span>
                                            <h3 className="font-display text-lg font-bold text-navy">
                                                {activeSummary.title}
                                            </h3>
                                        </div>

                                        {canDownloadSummary && activeSummary.download_url ? (
                                            <a
                                                href={activeSummary.download_url}
                                                download
                                                className="inline-flex h-10 shrink-0 flex-nowrap items-center justify-center gap-2 whitespace-nowrap rounded-control bg-navy px-3.5 text-sm font-semibold leading-none text-white shadow-soft transition-colors hover:bg-ocean"
                                            >
                                                {t('review.financial_reports.download_btn')}
                                                <Download className="h-4 w-4 shrink-0" />
                                            </a>
                                        ) : (
                                            <span className="inline-flex items-center gap-1.5 rounded-full bg-mist px-3 py-1 text-xs font-semibold text-slate">
                                                <Lock className="h-3.5 w-3.5 shrink-0 text-ocean" />
                                                {t('review.financial_reports.preview_only_note')}
                                            </span>
                                        )}
                                    </div>

                                    {activeSummary.is_pdf ? (
                                        <Suspense
                                            fallback={
                                                <div className="flex h-64 items-center justify-center rounded-control border border-line bg-mist/40 text-sm text-slate">
                                                    {isEn ? 'Loading preview...' : 'Memuat pratinjau...'}
                                                </div>
                                            }
                                        >
                                            <PdfPageViewer
                                                key={activeSummary.id}
                                                url={activeSummary.preview_url}
                                                title={activeSummary.title}
                                                allowDownload={canDownloadSummary}
                                                isEn={isEn}
                                            />
                                        </Suspense>
                                    ) : (
                                        <div className="rounded-control border border-line bg-mist/40 p-8 text-center text-sm text-slate">
                                            {isEn
                                                ? 'Inline preview is available for PDF documents. Verified members may download the spreadsheet file.'
                                                : 'Pratinjau langsung tersedia untuk dokumen PDF. Anggota resmi dapat mengunduh berkas spreadsheet ini.'}
                                        </div>
                                    )}
                                </Card>
                            ) : null}
                        </div>
                    ) : (
                        <EmptyState
                            icon={<FileText className="h-6 w-6 text-ocean" />}
                            title={t('review.financial_reports.summary_section')}
                            description={t('review.financial_reports.empty')}
                        />
                    )}
                </Container>
            </Section>

            {/* 02 Laporan Keuangan Detail (Terkunci — Khusus Anggota Approved dengan Persetujuan Admin) */}
            <Section
                tone="mist"
                index="02"
                label={t('review.financial_reports.detail_section')}
            >
                <Container>
                    <div className="mb-8 max-w-2xl">
                        <h2 className="font-display text-2xl font-bold text-navy sm:text-3xl">
                            {t('review.financial_reports.detail_section')}
                        </h2>
                        <p className="mt-2 text-sm text-slate sm:text-base">
                            {t('review.financial_reports.detail_desc')}
                        </p>
                    </div>

                    {canViewDetail ? (
                        <div className="space-y-6">
                            {accessRequest?.status === 'approved' ? (
                                <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-emerald-200 bg-emerald-50/80 px-5 py-4 text-xs text-emerald-900 sm:text-sm">
                                    <div className="flex items-center gap-2.5 font-semibold">
                                        <ShieldCheck className="h-5 w-5 shrink-0 text-emerald-600" />
                                        <span>
                                            {isEn
                                                ? 'Your access to detailed financial reports is active.'
                                                : 'Akses Anda ke laporan keuangan detail sedang aktif.'}
                                        </span>
                                    </div>
                                    {accessRequest.expires_at ? (
                                        <span className="font-mono text-xs font-semibold">
                                            {isEn ? 'Valid until: ' : 'Berlaku hingga: '}
                                            {accessRequest.expires_at}
                                        </span>
                                    ) : null}
                                </div>
                            ) : null}

                            {detailReports.length > 0 ? (
                                <div className="grid gap-6 lg:grid-cols-12">
                                    <div className="space-y-4 lg:col-span-4">
                                        {detailReports.map((report) => {
                                            const isActive = activeDetail?.id === report.id;
                                            return (
                                                <Card
                                                    key={report.id}
                                                    className={cx(
                                                        'flex flex-col justify-between p-5 shadow-soft transition-all duration-200',
                                                        isActive
                                                            ? 'border-ocean bg-white ring-2 ring-ocean/15'
                                                            : 'border-line bg-white hover:border-ocean/50'
                                                    )}
                                                >
                                                    <div>
                                                        <div className="flex items-center justify-between gap-2">
                                                            <span className="inline-flex items-center rounded-full bg-navy/10 px-2.5 py-0.5 text-xs font-bold text-navy">
                                                                {report.period}
                                                            </span>
                                                            {report.published_at ? (
                                                                <span className="text-xs text-slate">
                                                                    {report.published_at}
                                                                </span>
                                                            ) : null}
                                                        </div>
                                                        <h3 className="mt-3 font-display text-base font-bold text-navy">
                                                            {report.title}
                                                        </h3>
                                                        {report.summary ? (
                                                            <p className="mt-1.5 text-xs text-slate">
                                                                {report.summary}
                                                            </p>
                                                        ) : null}
                                                    </div>

                                                    <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-3">
                                                        <Button
                                                            type="button"
                                                            size="sm"
                                                            variant={isActive ? 'primary' : 'secondary'}
                                                            onClick={() => setActiveDetailId(report.id)}
                                                            icon={<Eye className="h-4 w-4" />}
                                                        >
                                                            {t('review.financial_reports.preview_btn')}
                                                        </Button>
                                                        {report.download_url ? (
                                                            <a
                                                                href={report.download_url}
                                                                download
                                                                className="inline-flex h-10 shrink-0 flex-nowrap items-center justify-center gap-2 whitespace-nowrap rounded-control border-[1.5px] border-navy bg-white px-3.5 text-sm font-semibold leading-none text-navy transition-colors hover:bg-mist"
                                                            >
                                                                {t('review.financial_reports.download_btn')}
                                                                <Download className="h-4 w-4 shrink-0" />
                                                            </a>
                                                        ) : null}
                                                    </div>
                                                </Card>
                                            );
                                        })}
                                    </div>

                                    {activeDetail ? (
                                        <Card className="border-line bg-white p-5 shadow-soft lg:col-span-8 sm:p-6">
                                            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
                                                <div>
                                                    <span className="text-xs font-bold uppercase tracking-wider text-ocean">
                                                        {activeDetail.period}
                                                    </span>
                                                    <h3 className="font-display text-lg font-bold text-navy">
                                                        {activeDetail.title}
                                                    </h3>
                                                </div>
                                                {activeDetail.download_url ? (
                                                    <a
                                                        href={activeDetail.download_url}
                                                        download
                                                        className="inline-flex h-10 shrink-0 flex-nowrap items-center justify-center gap-2 whitespace-nowrap rounded-control bg-navy px-3.5 text-sm font-semibold leading-none text-white shadow-soft transition-colors hover:bg-ocean"
                                                    >
                                                        {t('review.financial_reports.download_btn')}
                                                        <Download className="h-4 w-4 shrink-0" />
                                                    </a>
                                                ) : null}
                                            </div>

                                            {activeDetail.is_pdf ? (
                                                <Suspense
                                                    fallback={
                                                        <div className="flex h-64 items-center justify-center rounded-control border border-line bg-mist/40 text-sm text-slate">
                                                            {isEn ? 'Loading preview...' : 'Memuat pratinjau...'}
                                                        </div>
                                                    }
                                                >
                                                    <PdfPageViewer
                                                        key={activeDetail.id}
                                                        url={activeDetail.preview_url}
                                                        title={activeDetail.title}
                                                        allowDownload
                                                        isEn={isEn}
                                                    />
                                                </Suspense>
                                            ) : (
                                                <div className="rounded-control border border-line bg-mist/40 p-8 text-center text-sm text-slate">
                                                    {isEn
                                                        ? 'Click Download to open this financial spreadsheet.'
                                                        : 'Klik Unduh untuk membuka berkas laporan keuangan ini.'}
                                                </div>
                                            )}
                                        </Card>
                                    ) : null}
                                </div>
                            ) : (
                                <EmptyState
                                    icon={<FileText className="h-6 w-6 text-ocean" />}
                                    title={t('review.financial_reports.detail_section')}
                                    description={t('review.financial_reports.empty')}
                                />
                            )}
                        </div>
                    ) : !user ? (
                        <Card className="flex flex-col items-start justify-between gap-6 border-line bg-white p-6 shadow-soft sm:flex-row sm:items-center sm:p-8">
                            <div className="flex items-start gap-4">
                                <div className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-ocean/10 text-ocean">
                                    <Lock className="h-5 w-5" />
                                </div>
                                <div>
                                    <h3 className="font-display text-lg font-bold text-navy">
                                        {t('review.financial_reports.guest_title')}
                                    </h3>
                                    <p className="mt-1 max-w-xl text-sm text-slate">
                                        {t('review.financial_reports.guest_desc')}
                                    </p>
                                </div>
                            </div>
                            <Button
                                href="/login"
                                size="md"
                                icon={<LogIn className="h-4 w-4" />}
                            >
                                {t('global.button.login')}
                            </Button>
                        </Card>
                    ) : !isApprovedMember ? (
                        <Card className="flex flex-col items-start justify-between gap-6 border-line bg-white p-6 shadow-soft sm:flex-row sm:items-center sm:p-8">
                            <div className="flex items-start gap-4">
                                <div className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-ocean/10 text-ocean">
                                    <UserPlus className="h-5 w-5" />
                                </div>
                                <div>
                                    <h3 className="font-display text-lg font-bold text-navy">
                                        {t('review.financial_reports.non_member_title')}
                                    </h3>
                                    <p className="mt-1 max-w-xl text-sm text-slate">
                                        {t('review.financial_reports.non_member_desc')}
                                    </p>
                                </div>
                            </div>
                            <Button
                                href="/akun/keanggotaan/daftar"
                                size="md"
                                icon={<UserPlus className="h-4 w-4" />}
                            >
                                {t('global.banner.join_cta')}
                            </Button>
                        </Card>
                    ) : (
                        <div className="grid gap-6 lg:grid-cols-12">
                            {accessRequest ? (
                                <Card className="border-line bg-white p-6 shadow-soft lg:col-span-5">
                                    <h3 className="font-display text-base font-bold text-navy">
                                        {isEn ? 'Latest Request Status' : 'Status Permintaan Terakhir'}
                                    </h3>
                                    <div className="mt-4 flex items-center gap-2">
                                        {accessRequest.status === 'pending' ? (
                                            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700">
                                                <Clock className="h-3.5 w-3.5 shrink-0" />
                                                {accessRequest.status_label}
                                            </span>
                                        ) : accessRequest.status === 'rejected' ? (
                                            <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-3 py-1 text-xs font-bold text-rose-700">
                                                <XCircle className="h-3.5 w-3.5 shrink-0" />
                                                {accessRequest.status_label}
                                            </span>
                                        ) : (
                                            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate/10 px-3 py-1 text-xs font-bold text-slate">
                                                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                                                {accessRequest.is_expired
                                                    ? isEn
                                                        ? 'Expired'
                                                        : 'Masa Berlaku Habis'
                                                    : accessRequest.status_label}
                                            </span>
                                        )}
                                    </div>

                                    <p className="mt-3 text-xs text-slate">
                                        <strong>{isEn ? 'Reason: ' : 'Alasan: '}</strong>
                                        {accessRequest.reason}
                                    </p>

                                    {accessRequest.admin_note ? (
                                        <div className="mt-3 rounded-control border border-line bg-mist/50 p-3 text-xs text-ink">
                                            <strong className="block text-navy">
                                                {isEn ? 'Admin Note:' : 'Catatan Admin:'}
                                            </strong>
                                            {accessRequest.admin_note}
                                        </div>
                                    ) : null}
                                </Card>
                            ) : null}

                            {canRequestAccess ? (
                                <Card
                                    className={
                                        accessRequest
                                            ? 'border-line bg-white p-6 shadow-soft lg:col-span-7'
                                            : 'border-line bg-white p-6 shadow-soft lg:col-span-12'
                                    }
                                >
                                    <h3 className="font-display text-lg font-bold text-navy">
                                        {t('review.financial_reports.request_title')}
                                    </h3>
                                    <p className="mt-1 text-sm text-slate">
                                        {t('review.financial_reports.request_desc')}
                                    </p>

                                    <form onSubmit={handleSubmitRequest} className="mt-4 space-y-4">
                                        <div>
                                            <InputLabel
                                                htmlFor="reason"
                                                value={t('review.financial_reports.reason_label')}
                                            />
                                            <Textarea
                                                id="reason"
                                                rows={3}
                                                value={form.data.reason}
                                                onChange={(e) => form.setData('reason', e.target.value)}
                                                placeholder={
                                                    isEn
                                                        ? 'Briefly explain your purpose for reviewing detailed financial reports...'
                                                        : 'Jelaskan secara singkat keperluan Anda mengakses laporan keuangan detail...'
                                                }
                                                className="mt-1.5 w-full"
                                                required
                                            />
                                            <InputError message={form.errors.reason} className="mt-1" />
                                        </div>

                                        <Button
                                            type="submit"
                                            size="md"
                                            loading={form.processing}
                                            disabled={form.processing}
                                            icon={<Send className="h-4 w-4" />}
                                        >
                                            {t('review.financial_reports.request_cta')}
                                        </Button>
                                    </form>
                                </Card>
                            ) : null}
                        </div>
                    )}
                </Container>
            </Section>
        </PublicLayout>
    );
}
