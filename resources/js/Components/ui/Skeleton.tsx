import { cx } from '@/lib/cx';

interface SkeletonProps {
    className?: string;
}

export default function Skeleton({ className }: SkeletonProps) {
    return (
        <div
            aria-hidden="true"
            className={cx(
                'animate-pulse rounded-control bg-line/70 motion-reduce:animate-none',
                className
            )}
        />
    );
}

export function SkeletonText({
    lines = 3,
    className,
}: {
    lines?: number;
    className?: string;
}) {
    return (
        <div
            className={cx('space-y-2.5', className)}
            role="status"
            aria-label="Memuat konten"
        >
            {Array.from({ length: lines }, (_, index) => (
                <Skeleton
                    key={index}
                    className={cx(
                        'h-3.5',
                        index === lines - 1 ? 'w-2/3' : 'w-full'
                    )}
                />
            ))}
        </div>
    );
}

export function SkeletonCard({ className }: { className?: string }) {
    return (
        <div
            aria-hidden="true"
            className={cx(
                'rounded-card border border-line bg-white p-5 shadow-xs space-y-4',
                className
            )}
        >
            <Skeleton className="h-40 w-full rounded-xl" />
            <div className="space-y-2.5">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3.5 w-full" />
                <Skeleton className="h-3.5 w-2/3" />
            </div>
        </div>
    );
}

export function SkeletonGrid({
    count = 3,
    className,
}: {
    count?: number;
    className?: string;
}) {
    return (
        <div
            role="status"
            aria-label="Memuat halaman"
            className={cx(
                'grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3',
                className
            )}
        >
            {Array.from({ length: count }, (_, index) => (
                <SkeletonCard key={index} />
            ))}
        </div>
    );
}
