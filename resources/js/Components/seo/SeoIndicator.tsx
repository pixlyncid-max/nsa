import { cx } from '@/lib/cx';
import type { AssessmentStatus } from '@/services/seo/types';
import {
    AlertTriangle,
    CheckCircle2,
    HelpCircle,
    XCircle,
} from 'lucide-react';

interface SeoIndicatorProps {
    status: AssessmentStatus | string | null | undefined;
    label?: string;
    score?: number | null;
    compact?: boolean;
    title?: string;
}

const STATUS_CONFIG: Record<
    AssessmentStatus,
    {
        text: string;
        wrapClass: string;
        dotClass: string;
        Icon: typeof CheckCircle2;
    }
> = {
    green: {
        text: 'Baik',
        wrapClass: 'border-emerald-200 bg-emerald-50 text-emerald-800',
        dotClass: 'bg-emerald-600',
        Icon: CheckCircle2,
    },
    orange: {
        text: 'Perlu ditingkatkan',
        wrapClass: 'border-amber-200 bg-amber-50 text-amber-800',
        dotClass: 'bg-amber-500',
        Icon: AlertTriangle,
    },
    red: {
        text: 'Ada masalah',
        wrapClass: 'border-rose-200 bg-rose-50 text-rose-800',
        dotClass: 'bg-rose-600',
        Icon: XCircle,
    },
    gray: {
        text: 'Belum tersedia',
        wrapClass: 'border-line bg-mist text-slate',
        dotClass: 'bg-slate',
        Icon: HelpCircle,
    },
};

export function normalizeAssessmentStatus(value: string | null | undefined): AssessmentStatus {
    if (value === 'green' || value === 'orange' || value === 'red') {
        return value;
    }
    return 'gray';
}

export default function SeoIndicator({
    status,
    label,
    score,
    compact = false,
    title,
}: SeoIndicatorProps) {
    const normalized = normalizeAssessmentStatus(status);
    const config = STATUS_CONFIG[normalized];
    const Icon = config.Icon;

    return (
        <span
            title={title ?? `${label ? `${label}: ` : ''}${config.text}`}
            className={cx(
                'inline-flex items-center gap-1.5 rounded-full border font-semibold leading-none',
                compact ? 'px-2 py-1 text-[11px]' : 'px-2.5 py-1 text-xs',
                config.wrapClass
            )}
        >
            <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>
                {label ? `${label}: ` : ''}
                {config.text}
                {typeof score === 'number' && normalized !== 'gray' ? ` (${score})` : ''}
            </span>
        </span>
    );
}
