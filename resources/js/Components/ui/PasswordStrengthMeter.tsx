import {
    evaluatePasswordStrength,
    type PasswordStrengthLevel,
} from '@/lib/passwordStrength';

interface PasswordStrengthMeterProps {
    password: string;
    id?: string;
}

const BAR_GRADIENT: Record<Exclude<PasswordStrengthLevel, 'empty'>, string> = {
    weak: 'linear-gradient(90deg, #ef4444 0%, #f97316 100%)',
    medium: 'linear-gradient(90deg, #ef4444 0%, #f59e0b 55%, #eab308 100%)',
    strong: 'linear-gradient(90deg, #ef4444 0%, #eab308 50%, #22c55e 100%)',
};

const LABEL_COLOR: Record<Exclude<PasswordStrengthLevel, 'empty'>, string> = {
    weak: 'text-[#dc2626]',
    medium: 'text-[#b45309]',
    strong: 'text-[#15803d]',
};

export default function PasswordStrengthMeter({
    password,
    id,
}: PasswordStrengthMeterProps) {
    const result = evaluatePasswordStrength(password);

    if (result.level === 'empty') {
        return (
            <p id={id} className="mt-1.5 text-xs text-slate">
                Wajib kuat: minimal 8 karakter, huruf besar, huruf kecil, angka, dan simbol.
            </p>
        );
    }

    return (
        <div id={id} className="mt-2 space-y-1.5" aria-live="polite">
            <div
                className="h-2 w-full overflow-hidden rounded-full bg-line"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={result.percent}
                aria-label={`Kekuatan kata sandi: ${result.label}`}
            >
                <div
                    className="h-full rounded-full transition-all duration-300 ease-out"
                    style={{
                        width: `${result.percent}%`,
                        background: BAR_GRADIENT[result.level],
                    }}
                />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[11px] leading-snug">
                <span
                    className={`font-bold tracking-wide uppercase ${LABEL_COLOR[result.level]}`}
                >
                    {result.label}
                </span>
                {result.isStrong ? (
                    <span className="text-[#15803d] font-medium">
                        Kata sandi kuat, siap digunakan
                    </span>
                ) : (
                    <span className="text-slate">
                        Tambahkan: {result.missing.join(', ')}
                    </span>
                )}
            </div>
        </div>
    );
}
