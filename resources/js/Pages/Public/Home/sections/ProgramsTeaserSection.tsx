import Section from '@/Components/layout/Section';
import SectionHeading from '@/Components/layout/SectionHeading';
import { GsapStaggerCascade } from '@/Components/motion/GsapScroll';
import { useCopy } from '@/hooks/useCopy';
import { useLocale, useLocalizedRoute } from '@/lib/lroute';
import { Link } from '@inertiajs/react';
import { ArrowRight, Award, Calendar, ChevronRight, Layers, TrendingUp } from 'lucide-react';

interface ProgramTeaserItem {
    id: number | string;
    index: string;
    title: string;
    category: string;
    summary: string;
    schedule: string;
    icon: typeof Award;
}

export default function ProgramsTeaserSection() {
    const { isEn } = useLocale();
    const lr = useLocalizedRoute();
    const { t } = useCopy();

    const defaultPrograms: ProgramTeaserItem[] = [
        {
            id: 1,
            index: '01',
            title: t('home.programs.p1.title'),
            category: t('home.programs.p1.category'),
            summary: t('home.programs.p1.summary'),
            schedule: t('home.programs.p1.schedule'),
            icon: Award,
        },
        {
            id: 2,
            index: '02',
            title: t('home.programs.p2.title'),
            category: t('home.programs.p2.category'),
            summary: t('home.programs.p2.summary'),
            schedule: t('home.programs.p2.schedule'),
            icon: Layers,
        },
        {
            id: 3,
            index: '03',
            title: t('home.programs.p3.title'),
            category: t('home.programs.p3.category'),
            summary: t('home.programs.p3.summary'),
            schedule: t('home.programs.p3.schedule'),
            icon: TrendingUp,
        },
    ];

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

            {/* Tiga Program Kerja dalam Baris Horizontal Bernomor */}
            <GsapStaggerCascade
                stagger={0.1}
                className="mt-12 divide-y divide-line rounded-card border border-line bg-white shadow-soft overflow-hidden"
            >
                {defaultPrograms.map((prog) => {
                    const Icon = prog.icon;
                    return (
                        <div
                            key={prog.id}
                            className="group relative flex flex-col gap-6 p-6 transition-all duration-200 hover:bg-mist/40 sm:flex-row sm:items-center sm:justify-between sm:p-8"
                        >
                            <div className="flex items-start gap-6">
                                {/* Nomor Indeks Besar */}
                                <span className="font-mono text-3xl sm:text-4xl font-extrabold tracking-tight text-ocean/80 shrink-0">
                                    {prog.index}
                                </span>

                                <div className="space-y-2">
                                    <div className="flex flex-wrap items-center gap-2.5">
                                        <span className="inline-flex items-center gap-1.5 rounded-full bg-ocean/10 px-3 py-0.5 text-xs font-semibold text-ocean">
                                            <Icon className="h-3 w-3" />
                                            {prog.category}
                                        </span>
                                        <span className="inline-flex items-center gap-1.5 text-xs text-slate font-medium">
                                            <Calendar className="h-3.5 w-3.5 text-ocean" />
                                            {prog.schedule}
                                        </span>
                                    </div>

                                    <h3 className="font-display text-lg sm:text-xl font-bold text-navy transition-colors group-hover:text-ocean">
                                        <Link href={lr('review.programs')}>
                                            {prog.title}
                                        </Link>
                                    </h3>

                                    <p className="measure text-xs sm:text-sm text-slate leading-relaxed">
                                        {prog.summary}
                                    </p>
                                </div>
                            </div>

                            <div className="shrink-0 self-end sm:self-center">
                                <Link
                                    href={lr('review.programs')}
                                    className="inline-flex items-center gap-1.5 rounded-control border border-line bg-white px-4 py-2 text-xs font-semibold text-navy transition-colors group-hover:border-ocean group-hover:bg-ocean group-hover:text-white shadow-xs"
                                >
                                    {isEn ? 'Program Details' : 'Rincian Program'}
                                    <ChevronRight className="h-3.5 w-3.5" />
                                </Link>
                            </div>
                        </div>
                    );
                })}
            </GsapStaggerCascade>
        </Section>
    );
}
