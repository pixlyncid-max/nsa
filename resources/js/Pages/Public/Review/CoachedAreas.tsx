import Container from '@/Components/layout/Container';
import PageHeader from '@/Components/layout/PageHeader';
import Section from '@/Components/layout/Section';
import EmptyState from '@/Components/ui/EmptyState';
import { useCopy } from '@/hooks/useCopy';
import PublicLayout from '@/Layouts/PublicLayout';
import { Head } from '@inertiajs/react';
import { MapPin } from 'lucide-react';

export default function CoachedAreas() {
    const { t } = useCopy();

    return (
        <PublicLayout>
            <Head title={t('review.coached_areas.title')} />
            <PageHeader
                eyebrow={t('review.coached_areas.eyebrow')}
                title={t('review.coached_areas.title')}
                description={t('review.coached_areas.subtitle')}
            />
            <Section tone="white" index="01" label={t('global.nav.review_coached_areas_label')}>
                <Container>
                    <EmptyState
                        icon={<MapPin className="h-6 w-6 text-ocean" />}
                        title={t('review.coached_areas.title')}
                        description={t('review.coached_areas.empty')}
                    />
                </Container>
            </Section>
        </PublicLayout>
    );
}
