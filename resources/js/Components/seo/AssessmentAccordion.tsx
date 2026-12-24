import { cx } from '@/lib/cx';
import { focusRing } from '@/lib/ui';
import type { AssessmentStatus, SeoAssessmentItem } from '@/services/seo/types';
import {
    AlertTriangle,
    ArrowUpRight,
    CheckCircle2,
    ChevronDown,
    ChevronUp,
    HelpCircle,
    XCircle,
} from 'lucide-react';
import { useState } from 'react';

interface AssessmentAccordionProps {
    items: SeoAssessmentItem[];
    onJumpToField?: (fieldId: string, tab?: SeoAssessmentItem['targetTab']) => void;
}

interface GroupConfig {
    key: AssessmentStatus;
    title: string;
    emptyText: string;
    badgeClass: string;
    Icon: typeof XCircle;
    iconClass: string;
    defaultOpen: boolean;
}

const GROUPS: GroupConfig[] = [
    {
        key: 'red',
        title: 'Masalah (Perlu Diperbaiki)',
        emptyText: 'Tidak ada masalah kritis.',
        badgeClass: 'bg-rose-100 text-rose-800',
        Icon: XCircle,
        iconClass: 'text-rose-600',
        defaultOpen: true,
    },
    {
        key: 'orange',
        title: 'Perlu Ditingkatkan',
        emptyText: 'Tidak ada saran peningkatan tambahan.',
        badgeClass: 'bg-amber-100 text-amber-800',
        Icon: AlertTriangle,
        iconClass: 'text-amber-600',
        defaultOpen: true,
    },
    {
        key: 'green',
        title: 'Hasil Baik',
        emptyText: 'Belum ada pemeriksaan yang berstatus baik.',
        badgeClass: 'bg-emerald-100 text-emerald-800',
        Icon: CheckCircle2,
        iconClass: 'text-emerald-600',
        defaultOpen: false,
    },
    {
        key: 'gray',
        title: 'Belum Dianalisis / Tidak Tersedia',
        emptyText: 'Semua pemeriksaan tersedia.',
        badgeClass: 'bg-mist text-slate',
        Icon: HelpCircle,
        iconClass: 'text-slate',
        defaultOpen: false,
    },
];

export default function AssessmentAccordion({
    items,
    onJumpToField,
}: AssessmentAccordionProps) {
    const [openGroups, setOpenGroups] = useState<Record<AssessmentStatus, boolean>>({
        red: true,
        orange: true,
        green: false,
        gray: false,
    });

    const toggleGroup = (key: AssessmentStatus) => {
        setOpenGroups((prev) => ({ ...prev, [key]: !prev[key] }));
    };

    return (
        <div className="space-y-2.5">
            {GROUPS.map((group) => {
                const groupItems = items.filter((item) => item.status === group.key);
                if (groupItems.length === 0 && group.key === 'gray') {
                    return null;
                }

                const isOpen = openGroups[group.key];
                const GroupIcon = group.Icon;

                return (
                    <div
                        key={group.key}
                        className="overflow-hidden rounded-lg border border-line bg-white"
                    >
                        <button
                            type="button"
                            onClick={() => toggleGroup(group.key)}
                            aria-expanded={isOpen}
                            className={cx(
                                'flex min-h-[44px] w-full cursor-pointer items-center justify-between gap-3 px-4 py-2.5 text-left transition-colors hover:bg-mist/50',
                                focusRing
                            )}
                        >
                            <div className="flex items-center gap-2.5">
                                <GroupIcon className={cx('h-4 w-4 shrink-0', group.iconClass)} aria-hidden="true" />
                                <span className="text-xs font-bold text-navy">{group.title}</span>
                                <span
                                    className={cx(
                                        'rounded-full px-2 py-0.5 text-[11px] font-bold',
                                        group.badgeClass
                                    )}
                                >
                                    {groupItems.length}
                                </span>
                            </div>
                            {isOpen ? (
                                <ChevronUp className="h-4 w-4 shrink-0 text-slate" aria-hidden="true" />
                            ) : (
                                <ChevronDown className="h-4 w-4 shrink-0 text-slate" aria-hidden="true" />
                            )}
                        </button>

                        {isOpen && (
                            <div className="divide-y divide-line border-t border-line">
                                {groupItems.length === 0 ? (
                                    <p className="px-4 py-3 text-xs text-slate">{group.emptyText}</p>
                                ) : (
                                    groupItems.map((item) => (
                                        <div key={item.id} className="space-y-1.5 px-4 py-3">
                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                <div className="flex items-center gap-2">
                                                    <GroupIcon
                                                        className={cx('h-4 w-4 shrink-0', group.iconClass)}
                                                        aria-hidden="true"
                                                    />
                                                    <span className="text-xs font-semibold text-navy">
                                                        {item.title}
                                                    </span>
                                                </div>
                                                <span className="rounded border border-line bg-mist px-2 py-0.5 text-[10px] font-semibold text-slate">
                                                    {item.source}
                                                </span>
                                            </div>

                                            <p className="text-xs leading-relaxed text-ink">
                                                {item.description}
                                            </p>

                                            {item.actualValue ? (
                                                <p className="text-[11px] text-slate">
                                                    <span className="font-semibold text-navy">Nilai aktual:</span>{' '}
                                                    {item.actualValue}
                                                </p>
                                            ) : null}

                                            {item.recommendation && item.status !== 'green' ? (
                                                <p className="text-[11px] text-slate">
                                                    <span className="font-semibold text-navy">Saran:</span>{' '}
                                                    {item.recommendation}
                                                </p>
                                            ) : null}

                                            {item.targetFieldId && onJumpToField ? (
                                                <div className="pt-0.5">
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            onJumpToField(item.targetFieldId!, item.targetTab)
                                                        }
                                                        className={cx(
                                                            'inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-ocean hover:text-navy',
                                                            focusRing
                                                        )}
                                                    >
                                                        <span>Menuju kolom terkait</span>
                                                        <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                                                    </button>
                                                </div>
                                            ) : null}
                                        </div>
                                    ))
                                )}
                            </div>
                        )}
                    </div>
                );
            })}
        </div>
    );
}
