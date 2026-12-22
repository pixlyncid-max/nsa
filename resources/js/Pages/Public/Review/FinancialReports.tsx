import Container from '@/Components/layout/Container';
import PageHeader from '@/Components/layout/PageHeader';
import Section from '@/Components/layout/Section';
import EmptyState from '@/Components/ui/EmptyState';
import { useCopy } from '@/hooks/useCopy';
import PublicLayout from '@/Layouts/PublicLayout';
import { Head } from '@inertiajs/react';
import { FileText } from 'lucide-react';

export default function FinancialReports() {
    const { t } = useCopy();

    return (
        <PublicLayout>
            <Head title={t('review.financial_reports.title')} />
            <PageHeader
                eyebrow={t('review.financial_reports.eyebrow')}
                title={t('review.financial_reports.title')}
                description={t('review.financial_reports.subtitle')}
            />
            <Section tone="white" index="01" label={t('global.nav.review_financial_reports_label')}>
                <Container>
                    <EmptyState
                        icon={<FileText className="h-6 w-6 text-ocean" />}
                        title={t('review.financial_reports.title')}
                        description={t('review.financial_reports.empty')}
                    />
                </Container>
            </Section>
        </PublicLayout>
    );
}
