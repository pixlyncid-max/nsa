import Section from '@/Components/layout/Section';
import SectionHeading from '@/Components/layout/SectionHeading';
import { GsapStaggerCascade } from '@/Components/motion/GsapScroll';
import EmptyState from '@/Components/ui/EmptyState';
import { useCopy } from '@/hooks/useCopy';
import { useLocale, useLocalizedRoute } from '@/lib/lroute';
import { Link } from '@inertiajs/react';
import { ArrowRight, Calendar, ChevronRight, ClipboardCheck, Tag } from 'lucide-react';

export interface ProgramTeaserItem {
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

interface ProgramsTeaserSectionProps {
    programs?: ProgramTeaserItem[];
}

export default function ProgramsTeaserSection({
    programs = [],
}: ProgramsTeaserSectionProps) {
    const { isEn } = useLocale();
    const lr = useLocalizedRoute();
    const { t } = useCopy();

    return (
        <Section
            id="program-kerja"
            index="06"
            label={isEn ? 'Work Programs' : 'Program Kerja'}
            tone="white"
            bleed={false}
            className="border-b border-line"
        >
            <SectionHeading
                eyebrow={t('home.programs.eyebrow')}
                title={t('home.programs.title')}
                description={t('home.programs.subtitle')}
                align="split"
                actions={
                    <Link
                        href={lr('review.programs')}
                        className="group inline-flex items-center gap-2 text-sm font-semibold text-ocean transition-colors hover:text-navy"
                    >
                        {t('home.programs.cta')}
                        <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                    </Link>
                }
            />

            {programs.length > 0 ? (
                <GsapStaggerCascade
                    stagger={0.1}
                    className="mt-12 divide-y divide-line overflow-hidden rounded-card border border-line bg-white shadow-soft"
                >
                    {programs.slice(0, 3).map((prog, idx) => {
                        const detailHref = lr('review.program_show', {
                            slug: prog.slug,
                        });

                        return (
                            <div
                                key={prog.id}
                                className="group relative flex flex-col gap-6 p-6 transition-all duration-200 hover:bg-mist/40 sm:flex-row sm:items-center sm:justify-between sm:p-8"
                            >
                                <div className="flex items-start gap-6">
                                    <span className="shrink-0 font-mono text-3xl font-extrabold tracking-tight text-ocean/80 sm:text-4xl">
                                        {String(idx + 1).padStart(2, '0')}
                                    </span>

                                    <div className="space-y-2">
                                        <div className="flex flex-wrap items-center gap-2.5">
                                            <span className="inline-flex items-center gap-1.5 rounded-full bg-ocean/10 px-3 py-0.5 text-xs font-semibold text-ocean">
                                                <Tag className="h-3 w-3 shrink-0" />
                                                {prog.category_label}
                                            </span>
                                            {prog.schedule ? (
                                                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate">
                                                    <Calendar className="h-3.5 w-3.5 shrink-0 text-ocean" />
                                                    {prog.schedule}
                                                </span>
                                            ) : null}
                                        </div>

                                        <h3 className="font-display text-lg font-bold text-navy transition-colors group-hover:text-ocean sm:text-xl">
                                            <Link href={detailHref}>{prog.title}</Link>
                                        </h3>

                                        {prog.summary ? (
                                            <p className="measure text-xs leading-relaxed text-slate sm:text-sm">
                                                {prog.summary}
                                            </p>
                                        ) : null}
                                    </div>
                                </div>

                                <div className="shrink-0 self-end sm:self-center">
                                    <Link
                                        href={detailHref}
                                        className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-control border border-line bg-white px-4 py-2 text-xs font-semibold text-navy shadow-xs transition-colors group-hover:border-ocean group-hover:bg-ocean group-hover:text-white"
                                    >
                                        {isEn ? 'Program Details' : 'Rincian Program'}
                                        <ChevronRight className="h-3.5 w-3.5 shrink-0" />
                                    </Link>
                                </div>
                            </div>
                        );
                    })}
                </GsapStaggerCascade>
            ) : (
                <div className="mt-10">
                    <EmptyState
                        icon={<ClipboardCheck className="h-6 w-6 text-ocean" />}
                        title={t('home.programs.title')}
                        description={
                            isEn
                                ? 'No public work programs have been published in the CMS yet.'
                                : 'Belum ada program kerja publik yang diterbitkan di CMS.'
                        }
                    />
                </div>
            )}
        </Section>
    );
}
