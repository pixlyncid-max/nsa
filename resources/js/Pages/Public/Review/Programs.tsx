import Container from '@/Components/layout/Container';
import PageHeader from '@/Components/layout/PageHeader';
import Section from '@/Components/layout/Section';
import Button from '@/Components/ui/Button';
import EmptyState from '@/Components/ui/EmptyState';
import { useCopy } from '@/hooks/useCopy';
import PublicLayout from '@/Layouts/PublicLayout';
import { cx } from '@/lib/cx';
import { useLocale, useLocalizedRoute } from '@/lib/lroute';
import { focusRing } from '@/lib/ui';
import { Head, Link, router } from '@inertiajs/react';
import { ArrowRight, Calendar, ClipboardCheck, Tag } from 'lucide-react';

interface ProgramItem {
    id: number;
    title: string;
    slug: string;
    category: string;
    category_label: string;
    summary: string | null;
    cover_url: string | null;
    is_public: boolean;
    schedule: string | null;
    order: number;
}

interface CategoryOption {
    value: string;
    label: string;
}

interface ProgramsPageProps {
    programs: ProgramItem[];
    categories: CategoryOption[];
    activeCategory: string | null;
}

export default function Programs({
    programs,
    categories,
    activeCategory,
}: ProgramsPageProps) {
    const { t } = useCopy();
    const { isEn } = useLocale();
    const lr = useLocalizedRoute();

    const selectCategory = (category: string | null) => {
        router.get(
            lr('review.programs'),
            category ? { category } : {},
            { preserveState: true, preserveScroll: true }
        );
    };

    return (
        <PublicLayout>
            <Head title={t('review.programs.title')} />

            <PageHeader
                breadcrumbs={[
                    { label: t('global.nav.home'), href: lr('home') },
                    { label: t('global.nav.review') },
                    { label: t('global.nav.review_programs_label') },
                ]}
                eyebrow={t('review.programs.eyebrow')}
                title={t('review.programs.title')}
                description={t('review.programs.subtitle')}
            />

            <Section
                tone="white"
                index="01"
                label={t('global.nav.review_programs_label')}
            >
                <Container>
                    {/* Filter Kategori */}
                    <div
                        role="group"
                        aria-label={isEn ? 'Filter by category' : 'Filter kategori program'}
                        className="mb-8 flex flex-wrap items-center gap-2"
                    >
                        <button
                            type="button"
                            onClick={() => selectCategory(null)}
                            aria-pressed={activeCategory === null}
                            className={cx(
                                'inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-4 text-xs font-semibold transition-colors',
                                focusRing,
                                activeCategory === null
                                    ? 'border-ocean bg-ocean text-white shadow-xs'
                                    : 'border-line bg-white text-ink hover:border-ocean/50 hover:bg-mist'
                            )}
                        >
                            {t('review.programs.filter_all')}
                        </button>

                        {categories.map((cat) => {
                            const active = activeCategory === cat.value;
                            return (
                                <button
                                    key={cat.value}
                                    type="button"
                                    onClick={() => selectCategory(cat.value)}
                                    aria-pressed={active}
                                    className={cx(
                                        'inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-4 text-xs font-semibold transition-colors',
                                        focusRing,
                                        active
                                            ? 'border-ocean bg-ocean text-white shadow-xs'
                                            : 'border-line bg-white text-ink hover:border-ocean/50 hover:bg-mist'
                                    )}
                                >
                                    <Tag className="h-3.5 w-3.5 shrink-0" />
                                    {cat.label}
                                </button>
                            );
                        })}
                    </div>

                    {programs.length > 0 ? (
                        <div className="divide-y divide-line overflow-hidden rounded-card border border-line bg-white shadow-soft">
                            {programs.map((program, idx) => {
                                const detailHref = lr('review.program_show', {
                                    slug: program.slug,
                                });

                                return (
                                    <article
                                        key={program.id}
                                        className="group grid gap-6 p-6 transition-colors hover:bg-mist/35 sm:p-8 lg:grid-cols-12 lg:items-center"
                                    >
                                        <div className="flex items-start gap-5 lg:col-span-8">
                                            <span className="hidden font-display text-3xl font-extrabold tracking-tight text-ocean/40 sm:block sm:w-12 sm:shrink-0">
                                                {String(idx + 1).padStart(2, '0')}
                                            </span>

                                            <div className="min-w-0 flex-1 space-y-2.5">
                                                <div className="flex flex-wrap items-center gap-2.5">
                                                    <span className="inline-flex items-center gap-1.5 rounded-full bg-ocean/10 px-3 py-0.5 text-xs font-bold text-ocean">
                                                        <Tag className="h-3 w-3 shrink-0" />
                                                        {program.category_label}
                                                    </span>
                                                    {program.schedule ? (
                                                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate">
                                                            <Calendar className="h-3.5 w-3.5 shrink-0 text-ocean" />
                                                            {program.schedule}
                                                        </span>
                                                    ) : null}
                                                </div>

                                                <h2 className="font-display text-xl font-bold text-navy transition-colors group-hover:text-ocean sm:text-2xl">
                                                    <Link
                                                        href={detailHref}
                                                        className={cx('hover:underline', focusRing)}
                                                    >
                                                        {program.title}
                                                    </Link>
                                                </h2>

                                                {program.summary ? (
                                                    <p className="measure text-sm leading-relaxed text-slate">
                                                        {program.summary}
                                                    </p>
                                                ) : null}

                                                <div className="pt-2">
                                                    <Button
                                                        href={detailHref}
                                                        size="sm"
                                                        variant="secondary"
                                                        icon={<ArrowRight className="h-4 w-4" />}
                                                    >
                                                        {t('review.programs.view_detail')}
                                                    </Button>
                                                </div>
                                            </div>
                                        </div>

                                        {program.cover_url ? (
                                            <Link
                                                href={detailHref}
                                                className={cx(
                                                    'block overflow-hidden rounded-card border border-line lg:col-span-4',
                                                    focusRing
                                                )}
                                            >
                                                <img
                                                    src={program.cover_url}
                                                    alt={program.title}
                                                    loading="lazy"
                                                    className="aspect-[4/3] w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                                                />
                                            </Link>
                                        ) : null}
                                    </article>
                                );
                            })}
                        </div>
                    ) : (
                        <EmptyState
                            icon={<ClipboardCheck className="h-6 w-6 text-ocean" />}
                            title={t('review.programs.title')}
                            description={t('review.programs.empty')}
                        />
                    )}
                </Container>
            </Section>
        </PublicLayout>
    );
}
