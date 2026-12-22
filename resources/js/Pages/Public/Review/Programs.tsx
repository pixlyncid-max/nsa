import Container from '@/Components/layout/Container';
import PageHeader from '@/Components/layout/PageHeader';
import Section from '@/Components/layout/Section';
import EmptyState from '@/Components/ui/EmptyState';
import { useCopy } from '@/hooks/useCopy';
import PublicLayout from '@/Layouts/PublicLayout';
import { Head } from '@inertiajs/react';
import { ClipboardCheck } from 'lucide-react';

export default function Programs() {
    const { t } = useCopy();

    return (
        <PublicLayout>
            <Head title={t('review.programs.title')} />
            <PageHeader
                eyebrow={t('review.programs.eyebrow')}
                title={t('review.programs.title')}
                description={t('review.programs.subtitle')}
            />
            <Section tone="white" index="01" label={t('global.nav.review_programs_label')}>
                <Container>
                    <EmptyState
                        icon={<ClipboardCheck className="h-6 w-6 text-ocean" />}
                        title={t('review.programs.title')}
                        description={t('review.programs.empty')}
                    />
                </Container>
            </Section>
        </PublicLayout>
    );
}
