import BrandLogo from '@/Components/layout/BrandLogo';
import { useBrand } from '@/hooks/useBrand';
import { cx } from '@/lib/cx';
import { focusRing } from '@/lib/ui';
import { Link } from '@inertiajs/react';

interface LogoProps {
    /** `light` dipakai di atas latar navy. */
    tone?: 'dark' | 'light';
    href?: string;
    className?: string;
}

/** Logo resmi NSA (menggunakan BrandLogo dengan fallback manifest resmi). */
export default function Logo({
    tone = 'dark',
    href = '/',
    className,
}: LogoProps) {
    const brand = useBrand();
    const dark = tone === 'dark';

    return (
        <Link
            href={href}
            aria-label={`${brand.short_name}, ke beranda`}
            className={cx(
                'inline-flex items-center gap-2.5 rounded-control',
                focusRing,
                className
            )}
        >
            <BrandLogo
                variant={dark ? 'navbar' : 'footer'}
                withLink={false}
                className="h-9 w-auto sm:h-10"
            />
        </Link>
    );
}
