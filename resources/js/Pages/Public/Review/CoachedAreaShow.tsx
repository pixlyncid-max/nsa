import Container from '@/Components/layout/Container';
import PageHeader from '@/Components/layout/PageHeader';
import Section from '@/Components/layout/Section';
import Button from '@/Components/ui/Button';
import Card from '@/Components/ui/Card';
import RichText from '@/Components/ui/RichText';
import { useCopy } from '@/hooks/useCopy';
import PublicLayout from '@/Layouts/PublicLayout';
import { useLocale, useLocalizedRoute } from '@/lib/lroute';
import { Head } from '@inertiajs/react';
import { ArrowLeft, Calendar, MapPin } from 'lucide-react';

interface CoachedAreaUpdateItem {
    id: number;
    date: string | null;
    title: string;
    note: string;
    percent: number;
}

interface CoachedAreaDetail {
    id: number;
    title: string;
    slug: string;
    summary: string;
    description: string;
    region_label: string;
    progress_percent: number;
    status: string;
    status_label: string;
    cover_url: string | null;
    gallery_urls: string[];
    updates: CoachedAreaUpdateItem[];
}

interface CoachedAreaShowProps {
    area: CoachedAreaDetail;
}

export default function CoachedAreaShow({ area }: CoachedAreaShowProps) {
    const { t } = useCopy();
    const { isEn } = useLocale();
    const lr = useLocalizedRoute();

    return (
        <PublicLayout>
            <Head title={`${area.title} · ${t('global.nav.review_coached_areas_label')}`}>
                <meta name="description" content={area.summary || area.title} />
            </Head>

            <PageHeader
                breadcrumbs={[
                    { label: t('global.nav.home'), href: lr('home') },
                    {
                        label: t('global.nav.review_coached_areas_label'),
                        href: lr('review.coached_areas'),
                    },
                    { label: area.title },
                ]}
                eyebrow={t('review.coached_areas.eyebrow')}
                title={area.title}
                description={area.summary || undefined}
                variant={area.cover_url ? 'with-image' : 'default'}
                imageSrc={area.cover_url ?? undefined}
                imageAlt={area.title}
            >
                <div className="flex flex-wrap items-center gap-2.5">
                    <span className="inline-flex items-center rounded-full bg-ocean/10 px-3 py-1 text-xs font-bold text-ocean">
                        {area.status_label}
                    </span>
                    {area.region_label ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1 text-xs font-medium text-slate">
                            <MapPin className="h-3.5 w-3.5 shrink-0 text-ocean" />
                            {area.region_label}
                        </span>
                    ) : null}
                </div>
            </PageHeader>

            <Section
                index="01"
                label={t('review.coached_areas.detail_section')}
                tone="white"
            >
                <Container>
                    <div className="mb-6">
                        <Button
                            href={lr('review.coached_areas')}
                            variant="ghost"
                            size="sm"
                            icon={<ArrowLeft className="h-4 w-4" />}
                        >
                            {t('review.coached_areas.back_to_list')}
                        </Button>
                    </div>

                    <div className="grid gap-8 lg:grid-cols-12">
                        {/* Kolom Kiri: Penjelasan, Linimasa, Galeri */}
                        <div className="space-y-6 lg:col-span-8">
                            <Card className="border-line bg-white p-6 shadow-soft sm:p-8">
                                <h2 className="border-b border-line pb-3 font-display text-lg font-bold text-navy">
                                    {t('review.coached_areas.detail_section')}
                                </h2>

                                {area.description ? (
                                    <div className="pt-5">
                                        <RichText content={area.description} />
                                    </div>
                                ) : (
                                    <p className="pt-4 text-sm leading-relaxed text-slate">
                                        {area.summary ||
                                            (isEn
                                                ? 'Detailed mentoring notes will be updated by the NSA field team.'
                                                : 'Penjelasan lengkap pendampingan akan diperbarui oleh tim lapangan NSA.')}
                                    </p>
                                )}
                            </Card>

                            {/* Linimasa Pembaruan Progres */}
                            <Card className="border-line bg-white p-6 shadow-soft sm:p-8">
                                <h2 className="border-b border-line pb-3 font-display text-lg font-bold text-navy">
                                    {t('review.coached_areas.timeline_section')}
                                </h2>

                                {area.updates.length > 0 ? (
                                    <ol className="mt-6 space-y-6 border-l-2 border-line pl-6">
                                        {area.updates.map((upd) => (
                                            <li key={upd.id} className="relative">
                                                <span
                                                    aria-hidden="true"
                                                    className="absolute -left-[31px] top-1 h-3.5 w-3.5 rounded-full border-2 border-white bg-ocean shadow-xs"
                                                />
                                                <div className="flex flex-wrap items-center justify-between gap-2">
                                                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ocean">
                                                        <Calendar className="h-3.5 w-3.5 shrink-0" />
                                                        {upd.date}
                                                    </span>
                                                    <span className="rounded-full bg-mist px-2.5 py-0.5 font-mono text-xs font-bold text-navy">
                                                        {upd.percent}%
                                                    </span>
                                                </div>
                                                <h3 className="mt-1.5 font-display text-base font-bold text-navy">
                                                    {upd.title}
                                                </h3>
                                                {upd.note ? (
                                                    <p className="mt-1 text-sm leading-relaxed text-slate">
                                                        {upd.note}
                                                    </p>
                                                ) : null}
                                            </li>
                                        ))}
                                    </ol>
                                ) : (
                                    <p className="pt-4 text-sm text-slate">
                                        {isEn
                                            ? 'No progress updates have been recorded yet.'
                                            : 'Belum ada catatan pembaruan progres untuk wilayah ini.'}
                                    </p>
                                )}
                            </Card>

                            {/* Galeri Foto */}
                            {area.gallery_urls.length > 0 ? (
                                <Card className="border-line bg-white p-6 shadow-soft sm:p-8">
                                    <h2 className="border-b border-line pb-3 font-display text-lg font-bold text-navy">
                                        {t('review.coached_areas.gallery_section')}
                                    </h2>
                                    <div className="mt-5 grid gap-4 sm:grid-cols-2">
                                        {area.gallery_urls.map((url, idx) => (
                                            <img
                                                key={`${url}-${idx}`}
                                                src={url}
                                                alt={`${area.title} ${idx + 1}`}
                                                loading="lazy"
                                                className="aspect-[4/3] w-full rounded-card border border-line object-cover"
                                            />
                                        ))}
                                    </div>
                                </Card>
                            ) : null}
                        </div>

                        {/* Kolom Kanan: Ringkasan & Bar Progres */}
                        <aside
                            className="space-y-6 lg:sticky lg:col-span-4"
                            style={{ top: 'calc(var(--header-h, 72px) + 20px)' }}
                        >
                            <Card className="border-line bg-white p-6 shadow-soft">
                                <h3 className="font-display text-base font-bold text-navy">
                                    {isEn ? 'Mentoring Progress' : 'Progres Pendampingan'}
                                </h3>

                                <div className="mt-4">
                                    <div className="mb-2 flex items-baseline justify-between">
                                        <span className="text-xs font-medium text-slate">
                                            {area.status_label}
                                        </span>
                                        <span className="font-display text-3xl font-extrabold text-navy">
                                            {area.progress_percent}%
                                        </span>
                                    </div>
                                    <div className="h-3 w-full overflow-hidden rounded-full bg-mist">
                                        <div
                                            className="h-full rounded-full bg-ocean transition-all duration-300"
                                            style={{ width: `${area.progress_percent}%` }}
                                        />
                                    </div>
                                </div>

                                <div className="mt-6 divide-y divide-line border-t border-line pt-2 text-xs">
                                    <div className="flex justify-between gap-3 py-2.5">
                                        <span className="text-slate">{isEn ? 'Region' : 'Lokasi'}</span>
                                        <span className="text-right font-semibold text-navy">
                                            {area.region_label || '-'}
                                        </span>
                                    </div>
                                    <div className="flex justify-between gap-3 py-2.5">
                                        <span className="text-slate">{isEn ? 'Updates' : 'Pembaruan'}</span>
                                        <span className="font-semibold text-navy">
                                            {area.updates.length}
                                        </span>
                                    </div>
                                </div>
                            </Card>
                        </aside>
                    </div>
                </Container>
            </Section>
        </PublicLayout>
    );
}
