import FieldShell, {
    describedBy,
    type FieldMeta,
} from '@/Components/ui/FieldShell';
import PasswordStrengthMeter from '@/Components/ui/PasswordStrengthMeter';
import { cx } from '@/lib/cx';
import { fieldBase, fieldState } from '@/lib/ui';
import { Eye, EyeOff } from 'lucide-react';
import { useId, useState, type ComponentProps, type ReactNode } from 'react';

type PasswordInputProps = Omit<ComponentProps<'input'>, 'type' | 'prefix'> &
    FieldMeta & {
        /** Ikon di sisi kiri input. */
        leading?: ReactNode;
        /** Tampilkan indikator kekuatan kata sandi di bawah input. */
        showStrength?: boolean;
        /** Styling error saat dipakai tanpa label/FieldShell. */
        isError?: boolean;
    };

export default function PasswordInput({
    label,
    required,
    error,
    hint,
    helperText,
    leading,
    showStrength = false,
    isError = false,
    className,
    id,
    value,
    ...props
}: PasswordInputProps) {
    const autoId = useId();
    const inputId = id ?? autoId;
    const [visible, setVisible] = useState(false);
    const resolvedHint = hint ?? helperText;
    const hasError = Boolean(error) || isError;
    const strengthId = showStrength ? `${inputId}-strength` : undefined;

    const baseDescribedBy = describedBy(inputId, error, resolvedHint);
    const ariaDescribedBy =
        [baseDescribedBy, strengthId].filter(Boolean).join(' ') || undefined;

    const inputControl = (
        <>
            <div className="relative">
                {leading ? (
                    <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-slate">
                        {leading}
                    </span>
                ) : null}
                <input
                    {...props}
                    id={inputId}
                    value={value}
                    type={visible ? 'text' : 'password'}
                    aria-required={required || undefined}
                    aria-invalid={hasError ? true : undefined}
                    aria-describedby={ariaDescribedBy}
                    className={cx(
                        'h-11 px-3.5 pr-11',
                        fieldBase,
                        fieldState(hasError),
                        Boolean(leading) && 'pl-10',
                        className
                    )}
                />
                <button
                    type="button"
                    onClick={() => setVisible((prev) => !prev)}
                    aria-label={
                        visible
                            ? 'Sembunyikan kata sandi'
                            : 'Lihat kata sandi'
                    }
                    aria-pressed={visible}
                    title={
                        visible
                            ? 'Sembunyikan kata sandi'
                            : 'Lihat kata sandi'
                    }
                    className="absolute inset-y-0 right-0 flex cursor-pointer items-center px-3 text-slate/70 transition-colors hover:text-navy focus:outline-none focus-visible:text-ocean focus-visible:ring-2 focus-visible:ring-ocean/40 rounded-r-control"
                >
                    {visible ? (
                        <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                        <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                </button>
            </div>
            {showStrength ? (
                <PasswordStrengthMeter
                    id={strengthId}
                    password={typeof value === 'string' ? value : String(value ?? '')}
                />
            ) : null}
        </>
    );

    if (label !== undefined) {
        return (
            <FieldShell
                id={inputId}
                label={label}
                required={required}
                error={error}
                hint={resolvedHint}
            >
                {inputControl}
            </FieldShell>
        );
    }

    return inputControl;
}
