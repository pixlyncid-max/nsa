export type PasswordStrengthLevel = 'empty' | 'weak' | 'medium' | 'strong';

export interface PasswordChecks {
    minLength: boolean;
    hasUpper: boolean;
    hasLower: boolean;
    hasNumber: boolean;
    hasSymbol: boolean;
}

export interface PasswordStrengthResult {
    level: PasswordStrengthLevel;
    label: string;
    percent: number;
    isStrong: boolean;
    checks: PasswordChecks;
    missing: string[];
}

export const STRONG_PASSWORD_ERROR =
    'Kata sandi harus kuat (minimal 8 karakter, huruf besar, huruf kecil, angka, dan simbol).';

/**
 * Evaluates password strength using the same 5 criteria enforced by Laravel
 * Password::defaults() (min 8 chars, mixed case, number, symbol).
 */
export function evaluatePasswordStrength(password: string): PasswordStrengthResult {
    const checks: PasswordChecks = {
        minLength: password.length >= 8,
        hasUpper: /[A-Z]/.test(password),
        hasLower: /[a-z]/.test(password),
        hasNumber: /[0-9]/.test(password),
        hasSymbol: /[^A-Za-z0-9]/.test(password),
    };

    if (password.length === 0) {
        return {
            level: 'empty',
            label: '',
            percent: 0,
            isStrong: false,
            checks,
            missing: [],
        };
    }

    const missing: string[] = [];
    if (!checks.minLength) missing.push('min. 8 karakter');
    if (!checks.hasUpper) missing.push('huruf besar');
    if (!checks.hasLower) missing.push('huruf kecil');
    if (!checks.hasNumber) missing.push('angka');
    if (!checks.hasSymbol) missing.push('simbol');

    const passedCount = Object.values(checks).filter(Boolean).length;

    if (passedCount === 5) {
        return {
            level: 'strong',
            label: 'KUAT',
            percent: 100,
            isStrong: true,
            checks,
            missing,
        };
    }

    if (checks.minLength && passedCount >= 3) {
        return {
            level: 'medium',
            label: 'SEDANG',
            percent: 66,
            isStrong: false,
            checks,
            missing,
        };
    }

    return {
        level: 'weak',
        label: 'LEMAH',
        percent: 33,
        isStrong: false,
        checks,
        missing,
    };
}

export function isPasswordStrong(password: string): boolean {
    return evaluatePasswordStrength(password).isStrong;
}
