import { useCopy } from '@/hooks/useCopy';
import { cx } from '@/lib/cx';
import { focusRing } from '@/lib/ui';
import type { PageProps } from '@/types';
import { usePage } from '@inertiajs/react';
import { Loader2 } from 'lucide-react';
import { useMemo, useState } from 'react';

interface GoogleButtonProps {
    variant: 'login' | 'signup' | 'link';
    className?: string;
}

export default function GoogleButton({ variant, className }: GoogleButtonProps) {
    const { props } = usePage<PageProps>();
    const { t } = useCopy();
    const [loading, setLoading] = useState(false);

    const enabled = props.googleAuthEnabled === true;
    const locale = props.locale === 'en' ? 'en' : 'id';

    const href = useMemo(() => {
        const basePath =
            variant === 'link' ? '/auth/google/link' : '/auth/google/redirect';
        const params = new URLSearchParams();
        params.set('locale', locale);

        if (typeof window !== 'undefined') {
            const currentParams = new URLSearchParams(window.location.search);
            const intended = currentParams.get('intended');
            if (intended) {
                params.set('intended', intended);
            }
            if (currentParams.get('join_membership') === '1') {
                params.set('join_membership', '1');
            }
        }

        return `${basePath}?${params.toString()}`;
    }, [variant, locale]);

    if (!enabled) {
        return null;
    }

    const labelKey =
        variant === 'signup'
            ? 'auth.google.signup'
            : variant === 'link'
              ? 'auth.google.link'
              : 'auth.google.login';

    return (
        <a
            href={href}
            aria-disabled={loading}
            onClick={(e) => {
                if (loading) {
                    e.preventDefault();
                    return;
                }
                setLoading(true);
            }}
            className={cx(
                'inline-flex h-12 w-full items-center justify-center gap-3 rounded-[10px] border border-[#dadce0] bg-white px-4 text-sm font-semibold text-[#1f1f1f] transition-colors hover:bg-[#f8f9fa]',
                loading && 'pointer-events-none opacity-75',
                focusRing,
                className
            )}
        >
            {loading ? (
                <Loader2 className="h-5 w-5 shrink-0 animate-spin text-[#4285F4]" />
            ) : (
                <svg
                    viewBox="0 0 24 24"
                    className="h-5 w-5 shrink-0"
                    aria-hidden="true"
                >
                    <path
                        fill="#4285F4"
                        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                    />
                    <path
                        fill="#34A853"
                        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                    />
                    <path
                        fill="#FBBC05"
                        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                    />
                    <path
                        fill="#EA4335"
                        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                    />
                </svg>
            )}
            <span className="whitespace-nowrap">{t(labelKey)}</span>
        </a>
    );
}
