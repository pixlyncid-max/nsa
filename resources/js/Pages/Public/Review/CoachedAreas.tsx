import RegionSelect from '@/Components/form/RegionSelect';
import Container from '@/Components/layout/Container';
import PageHeader from '@/Components/layout/PageHeader';
import Section from '@/Components/layout/Section';
import Button from '@/Components/ui/Button';
import EmptyState from '@/Components/ui/EmptyState';
import { useCopy } from '@/hooks/useCopy';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import PublicLayout from '@/Layouts/PublicLayout';
import { cx } from '@/lib/cx';
import { useLocale, useLocalizedRoute } from '@/lib/lroute';
import { focusRing } from '@/lib/ui';
import { Head, Link, router } from '@inertiajs/react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, MapPin, RotateCcw } from 'lucide-react';

interface CoachedAreaItem {
    id: number;
    title: string;
    slug: string;
    summary: string;
    region_label: string;
    progress_percent: number;
    status: string;
    status_label: string;
    cover_url: string | null;
}

interface RegionFilters {
    province_id: number | null;
    regency_id: number | null;
    district_id: number | null;
    village_id: number | null;
}

interface CoachedAreasProps {
    areas: CoachedAreaItem[];
    filters: RegionFilters;
}

export default function CoachedAreas({ areas, filters }: CoachedAreasProps) {
    const { t } = useCopy();
    const { isEn } = useLocale();
    const lr = useLocalizedRoute();
    const reduced = usePrefersReducedMotion();

    const hasFilter = Boolean(
        filters.province_id ||
            filters.regency_id ||
            filters.district_id ||
            filters.village_id
    );

    const handleRegionChange = (next: RegionFilters) => {
        const params: Record<string, number> = {};
        if (next.province_id) params.province_id = next.province_id;
        if (next.regency_id) params.regency_id = next.regency_id;
        if (next.district_id) params.district_id = next.district_id;
        if (next.village_id) params.village_id = next.village_id;

        router.get(lr('review.coached_areas'), params, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    };

    const resetFilters = () => {
        router.get(lr('review.coached_areas'), {}, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    };

    const filterKey = `${filters.province_id ?? ''}-${filters.regency_id ?? ''}-${filters.district_id ?? ''}-${filters.village_id ?? ''}`;

    return (
        <PublicLayout>
            <Head title={t('review.coached_areas.title')} />

            <PageHeader
                breadcrumbs={[
                    { label: t('global.nav.home'), href: lr('home') },
                    { label: t('global.nav.review') },
                    { label: t('global.nav.review_coached_areas_label') },
                ]}
                eyebrow={t('review.coached_areas.eyebrow')}
                title={t('review.coached_areas.title')}
                description={t('review.coached_areas.subtitle')}
            />

            <Section
                tone="white"
                index="01"
                label={t('global.nav.review_coached_areas_label')}
            >
                <Container>
                    {/* Pemilih Wilayah Bertingkat */}
                    <div className="mb-10 rounded-card border border-line bg-mist/40 p-5 shadow-soft sm:p-6">
                        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                            <div>
                                <h2 className="font-display text-base font-bold text-navy sm:text-lg">
                                    {t('review.coached_areas.filter_heading')}
                                </h2>
                                <p className="mt-0.5 text-xs text-slate sm:text-sm">
                                    {t('review.coached_areas.filter_hint')}
                                </p>
                            </div>

                            {hasFilter ? (
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="secondary"
                                    onClick={resetFilters}
                                    icon={<RotateCcw className="h-3.5 w-3.5" />}
                                >
                                    {t('review.coached_areas.reset_filter')}
                                </Button>
                            ) : null}
                        </div>

                        <RegionSelect
                            provinceId={filters.province_id}
                            regencyId={filters.regency_id}
                            districtId={filters.district_id}
                            villageId={filters.village_id}
                            onChange={handleRegionChange}
                            required={false}
                        />
                    </div>

                    {/* Hasil Wilayah Binaan dengan Animasi Pergantian */}
                    <AnimatePresence mode="wait">
                        <motion.div
                            key={filterKey}
                            initial={reduced ? undefined : { opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={reduced ? undefined : { opacity: 0, y: -4 }}
                            transition={{ duration: reduced ? 0 : 0.22 }}
                        >
                            {areas.length > 0 ? (
                                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                                    {areas.map((area) => {
                                        const detailHref = lr('review.coached_area_show', {
                                            slug: area.slug,
                                        });

                                        return (
                                            <article
                                                key={area.id}
                                                className="group flex flex-col overflow-hidden rounded-card border border-line bg-white shadow-soft transition-all duration-200 hover:-translate-y-0.5 hover:border-ocean/50 hover:shadow-lift"
                                            >
                                                <Link
                                                    href={detailHref}
                                                    className={cx('block overflow-hidden bg-mist', focusRing)}
                                                >
                                                    {area.cover_url ? (
                                                        <img
                                                            src={area.cover_url}
                                                            alt={area.title}
                                                            loading="lazy"
                                                            className="aspect-[4/3] w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                                                        />
                                                    ) : (
                                                        <div className="flex aspect-[4/3] w-full items-center justify-center bg-gradient-to-br from-navy/5 to-ocean/10 text-ocean/40">
                                                            <MapPin className="h-10 w-10" />
                                                        </div>
                                                    )}
                                                </Link>

                                                <div className="flex flex-1 flex-col justify-between p-6">
                                                    <div>
                                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                                            <span className="inline-flex items-center rounded-full bg-ocean/10 px-2.5 py-0.5 text-[11px] font-bold text-ocean">
                                                                {area.status_label}
                                                            </span>
                                                            <span className="font-mono text-xs font-bold text-navy">
                                                                {area.progress_percent}%
                                                            </span>
                                                        </div>

                                                        <h3 className="mt-3 font-display text-lg font-bold text-navy transition-colors group-hover:text-ocean">
                                                            <Link
                                                                href={detailHref}
                                                                className={cx('hover:underline', focusRing)}
                                                            >
                                                                {area.title}
                                                            </Link>
                                                        </h3>

                                                        {area.region_label ? (
                                                            <p className="mt-1.5 flex items-start gap-1.5 text-xs font-medium text-slate">
                                                                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ocean" />
                                                                <span>{area.region_label}</span>
                                                            </p>
                                                        ) : null}

                                                        {area.summary ? (
                                                            <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-slate sm:text-sm">
                                                                {area.summary}
                                                            </p>
                                                        ) : null}
                                                    </div>

                                                    <div className="mt-5 space-y-4">
                                                        <div>
                                                            <div className="mb-1 flex items-center justify-between text-[11px] font-semibold text-slate">
                                                                <span>{isEn ? 'Mentoring Progress' : 'Progres Pendampingan'}</span>
                                                                <span className="text-navy">{area.progress_percent}%</span>
                                                            </div>
                                                            <div className="h-2 w-full overflow-hidden rounded-full bg-mist">
                                                                <div
                                                                    className="h-full rounded-full bg-ocean transition-all duration-300"
                                                                    style={{ width: `${area.progress_percent}%` }}
                                                                />
                                                            </div>
                                                        </div>

                                                        <Button
                                                            href={detailHref}
                                                            size="sm"
                                                            variant="secondary"
                                                            fullWidth
                                                            icon={<ArrowRight className="h-4 w-4" />}
                                                        >
                                                            {t('review.coached_areas.view_detail')}
                                                        </Button>
                                                    </div>
                                                </div>
                                            </article>
                                        );
                                    })}
                                </div>
                            ) : (
                                <EmptyState
                                    icon={<MapPin className="h-6 w-6 text-ocean" />}
                                    title={t('review.coached_areas.title')}
                                    description={
                                        hasFilter
                                            ? t('review.coached_areas.empty_filtered')
                                            : t('review.coached_areas.empty')
                                    }
                                    action={
                                        hasFilter ? (
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant="secondary"
                                                onClick={resetFilters}
                                                icon={<RotateCcw className="h-4 w-4" />}
                                            >
                                                {t('review.coached_areas.reset_filter')}
                                            </Button>
                                        ) : undefined
                                    }
                                />
                            )}
                        </motion.div>
                    </AnimatePresence>
                </Container>
            </Section>
        </PublicLayout>
    );
}
