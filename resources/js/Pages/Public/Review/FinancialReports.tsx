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
import { useLocale, useLocalizedRoute } from '@/lib/lroute';
import type { PageProps } from '@/types';
import { Head, useForm, usePage } from '@inertiajs/react';
import {
    Calendar,
    CheckCircle2,
    Clock,
    Download,
    FileText,
    Lock,
    LogIn,
    Send,
    ShieldCheck,
    UserPlus,
    XCircle,
} from 'lucide-react';
import type { FormEvent } from 'react';

interface ReportCardItem {
    id: number;
    title: string;
    slug: string;
    period: string;
    summary: string;
    published_at: string | null;
    download_url: string;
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
    canViewDetail: boolean;
    isApprovedMember: boolean;
    canRequestAccess: boolean;
    accessRequest: AccessRequestInfo | null;
}

export default function FinancialReports({
    summaryReports = [],
    detailReports = [],
    canViewDetail = false,
    isApprovedMember = false,
    canRequestAccess = false,
    accessRequest = null,
}: FinancialReportsProps) {
    const { t } = useCopy();
    const { isEn } = useLocale();
    const lr = useLocalizedRoute();
    const user = usePage<PageProps>().props.auth?.user;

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

            {/* 01 Laporan Keuangan Ringkas (Terbuka untuk Publik) */}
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
                        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                            {summaryReports.map((report) => (
                                <Card
                                    key={report.id}
                                    className="flex flex-col justify-between border-line bg-white p-6 shadow-soft transition-all duration-200 hover:-translate-y-0.5 hover:border-ocean/50 hover:shadow-lift"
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

                                        <h3 className="mt-4 font-display text-lg font-bold text-navy">
                                            {report.title}
                                        </h3>

                                        {report.summary ? (
                                            <p className="mt-2 text-xs leading-relaxed text-slate sm:text-sm">
                                                {report.summary}
                                            </p>
                                        ) : null}
                                    </div>

                                    <div className="mt-6 border-t border-line pt-4">
                                        <Button
                                            href={report.download_url}
                                            size="sm"
                                            variant="secondary"
                                            fullWidth
                                            icon={<Download className="h-4 w-4" />}
                                        >
                                            {t('review.financial_reports.download_btn')}
                                        </Button>
                                    </div>
                                </Card>
                            ))}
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

            {/* 02 Laporan Keuangan Detail (Khusus Anggota Approved dengan Persetujuan Admin) */}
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
                                <div className="divide-y divide-line overflow-hidden rounded-card border border-line bg-white shadow-soft">
                                    {detailReports.map((report) => (
                                        <div
                                            key={report.id}
                                            className="flex flex-col justify-between gap-4 p-6 sm:flex-row sm:items-center"
                                        >
                                            <div className="space-y-1.5">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <span className="inline-flex items-center gap-1 rounded-full bg-navy/10 px-2.5 py-0.5 text-xs font-bold text-navy">
                                                        {report.period}
                                                    </span>
                                                    {report.published_at ? (
                                                        <span className="text-xs text-slate">
                                                            {report.published_at}
                                                        </span>
                                                    ) : null}
                                                </div>
                                                <h3 className="font-display text-lg font-bold text-navy">
                                                    {report.title}
                                                </h3>
                                                {report.summary ? (
                                                    <p className="measure text-xs text-slate sm:text-sm">
                                                        {report.summary}
                                                    </p>
                                                ) : null}
                                            </div>

                                            <div className="shrink-0">
                                                <Button
                                                    href={report.download_url}
                                                    size="sm"
                                                    icon={<Download className="h-4 w-4" />}
                                                >
                                                    {t('review.financial_reports.download_btn')}
                                                </Button>
                                            </div>
                                        </div>
                                    ))}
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
                            {/* Status Permintaan Akses */}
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
                                                    ? (isEn ? 'Expired' : 'Masa Berlaku Habis')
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

                            {/* Form Ajukan Akses */}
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
