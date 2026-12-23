import ConnectedAccountsCard, {
    type GoogleAccountInfo,
} from '@/Components/auth/ConnectedAccountsCard';
import React, { useRef, useState } from 'react';
import PortalLayout, { defaultMemberMenuItems } from '@/Layouts/PortalLayout';
import PageBanner from '@/Components/layout/PageBanner';
import Card from '@/Components/ui/Card';
import Button from '@/Components/ui/Button';
import PasswordInput from '@/Components/ui/PasswordInput';
import { showAlert } from '@/lib/confirmDialog';
import { isPasswordStrong, STRONG_PASSWORD_ERROR } from '@/lib/passwordStrength';
import { router } from '@inertiajs/react';
import { Bell, KeyRound, Lock, LogOut, Shield } from 'lucide-react';

interface SettingProps {
    user: {
        name: string;
        email: string;
    };
    hasPassword?: boolean;
    googleAccount?: GoogleAccountInfo | null;
}

export default function MemberSettings({
    user,
    hasPassword = true,
    googleAccount = null,
}: SettingProps) {
    const passwordCardRef = useRef<HTMLDivElement>(null);
    // Password state
    const [currentPassword, setCurrentPassword] = useState('');
    const [password, setPassword] = useState('');
    const [passwordConfirmation, setPasswordConfirmation] = useState('');
    const [passwordError, setPasswordError] = useState('');
    const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);

    // Logout other devices
    const [logoutPassword, setLogoutPassword] = useState('');
    const [isLoggingOut, setIsLoggingOut] = useState(false);

    // Notification toggles
    const [notifyEmail, setNotifyEmail] = useState(true);
    const [notifyPrograms, setNotifyPrograms] = useState(true);

    const handlePasswordSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!isPasswordStrong(password)) {
            setPasswordError(STRONG_PASSWORD_ERROR);
            return;
        }
        setPasswordError('');
        setIsUpdatingPassword(true);
        router.post(
            '/anggota/pengaturan/password',
            {
                ...(hasPassword ? { current_password: currentPassword } : {}),
                password,
                password_confirmation: passwordConfirmation,
            },
            {
                onSuccess: () => {
                    setCurrentPassword('');
                    setPassword('');
                    setPasswordConfirmation('');
                },
                onError: (errs) => {
                    if (errs.password) setPasswordError(errs.password);
                },
                onFinish: () => setIsUpdatingPassword(false),
            }
        );
    };

    const focusPasswordCard = () => {
        passwordCardRef.current?.scrollIntoView({
            behavior: 'smooth',
            block: 'center',
        });
        const firstInput = passwordCardRef.current?.querySelector('input');
        firstInput?.focus();
    };

    const handleLogoutOtherDevices = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!logoutPassword) {
            await showAlert({
                title: 'Kata Sandi Diperlukan',
                message: 'Masukkan kata sandi saat ini untuk konfirmasi.',
                tone: 'warning',
            });
            return;
        }

        setIsLoggingOut(true);
        router.post(
            '/anggota/pengaturan/logout-other',
            { password: logoutPassword },
            {
                onSuccess: () => setLogoutPassword(''),
                onFinish: () => setIsLoggingOut(false),
            }
        );
    };

    return (
        <PortalLayout
            title="Pengaturan Akun"
            areaLabel="PORTAL ANGGOTA"
            menuItems={defaultMemberMenuItems}
        >
            <div className="space-y-8">
                {/* Banner */}
                <PageBanner
                    eyebrow="PENGATURAN"
                    title="Pengaturan Akun & Keamanan"
                    subtitle="Kelola kata sandi akun, preferensi notifikasi warta organisasi, dan sesi login perangkat Anda."
                />

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
                    <div className="space-y-6">
                        <ConnectedAccountsCard
                            googleAccount={googleAccount}
                            hasPassword={hasPassword}
                            onFocusPassword={focusPasswordCard}
                        />

                        {/* 1. Buat / Ganti Kata Sandi */}
                        <div ref={passwordCardRef}>
                            <Card className="p-6 border-line shadow-soft">
                                <div className="flex items-center gap-2.5 pb-4 mb-4 border-b border-line">
                                    <div className="w-8 h-8 rounded-lg bg-ocean/10 text-ocean flex items-center justify-center">
                                        <KeyRound className="w-4 h-4" />
                                    </div>
                                    <div>
                                        <h3 className="font-display text-base font-bold text-navy">
                                            {hasPassword ? 'Perbarui Kata Sandi' : 'Buat Kata Sandi'}
                                        </h3>
                                        <p className="text-xs text-slate">
                                            {hasPassword
                                                ? 'Pastikan kata sandi Anda kuat untuk mengamankan data keanggotaan.'
                                                : 'Buat kata sandi agar Anda juga bisa masuk dengan email dan password.'}
                                        </p>
                                    </div>
                                </div>

                                <form onSubmit={handlePasswordSubmit} className="space-y-4">
                                    {hasPassword ? (
                                        <div>
                                            <label className="block text-xs font-semibold text-navy mb-1">
                                                Kata Sandi Saat Ini
                                            </label>
                                            <PasswordInput
                                                value={currentPassword}
                                                onChange={(e) => setCurrentPassword(e.target.value)}
                                                required
                                            />
                                        </div>
                                    ) : null}

                                    <div>
                                        <label className="block text-xs font-semibold text-navy mb-1">
                                            Kata Sandi Baru
                                        </label>
                                        <PasswordInput
                                            value={password}
                                            showStrength
                                            isError={!!passwordError}
                                            onChange={(e) => {
                                                setPassword(e.target.value);
                                                if (passwordError) setPasswordError('');
                                            }}
                                            required
                                        />
                                        {passwordError ? (
                                            <p className="mt-1 text-xs text-danger">{passwordError}</p>
                                        ) : null}
                                    </div>

                                    <div>
                                        <label className="block text-xs font-semibold text-navy mb-1">
                                            Konfirmasi Kata Sandi Baru
                                        </label>
                                        <PasswordInput
                                            value={passwordConfirmation}
                                            onChange={(e) => setPasswordConfirmation(e.target.value)}
                                            required
                                        />
                                    </div>

                                    <div className="pt-2">
                                        <Button
                                            type="submit"
                                            variant="primary"
                                            disabled={isUpdatingPassword}
                                        >
                                            {isUpdatingPassword
                                                ? 'Memperbarui...'
                                                : hasPassword
                                                  ? 'Simpan Kata Sandi Baru'
                                                  : 'Buat Password'}
                                        </Button>
                                    </div>
                                </form>
                            </Card>
                        </div>
                    </div>

                    {/* 2. Preferensi Notifikasi & Logout Sesi */}
                    <div className="space-y-6">
                        {/* Preferensi Notifikasi */}
                        <Card className="p-6 border-line shadow-soft">
                            <div className="flex items-center gap-2.5 pb-4 mb-4 border-b border-line">
                                <div className="w-8 h-8 rounded-lg bg-ocean/10 text-ocean flex items-center justify-center">
                                    <Bell className="w-4 h-4" />
                                </div>
                                <div>
                                    <h3 className="font-display text-base font-bold text-navy">
                                        Preferensi Notifikasi
                                    </h3>
                                    <p className="text-xs text-slate">
                                        Pemberitahuan resmi yang dikirimkan ke email {user.email}.
                                    </p>
                                </div>
                            </div>

                            <div className="space-y-3">
                                <label className="flex items-center justify-between p-3 rounded-xl border border-line bg-mist/30 cursor-pointer">
                                    <div>
                                        <span className="text-xs font-bold text-navy block">
                                            Pengumuman & Warta Asosiasi
                                        </span>
                                        <span className="text-[11px] text-slate">
                                            Kabar berita, regulasi perikanan, dan informasi resmi.
                                        </span>
                                    </div>
                                    <input
                                        type="checkbox"
                                        checked={notifyEmail}
                                        onChange={(e) => setNotifyEmail(e.target.checked)}
                                        className="rounded text-ocean focus:ring-ocean"
                                    />
                                </label>

                                <label className="flex items-center justify-between p-3 rounded-xl border border-line bg-mist/30 cursor-pointer">
                                    <div>
                                        <span className="text-xs font-bold text-navy block">
                                            Undangan Program & Pelatihan
                                        </span>
                                        <span className="text-[11px] text-slate">
                                            Pemberitahuan pembukaan pendaftaran program baru.
                                        </span>
                                    </div>
                                    <input
                                        type="checkbox"
                                        checked={notifyPrograms}
                                        onChange={(e) => setNotifyPrograms(e.target.checked)}
                                        className="rounded text-ocean focus:ring-ocean"
                                    />
                                </label>
                            </div>
                        </Card>

                        {/* Keluar dari Semua Perangkat Lain */}
                        <Card className="p-6 border-line shadow-soft">
                            <div className="flex items-center gap-2.5 pb-4 mb-4 border-b border-line">
                                <div className="w-8 h-8 rounded-lg bg-rose-50 text-danger flex items-center justify-center">
                                    <LogOut className="w-4 h-4" />
                                </div>
                                <div>
                                    <h3 className="font-display text-base font-bold text-navy">
                                        Sesi Login Perangkat
                                    </h3>
                                    <p className="text-xs text-slate">
                                        Keluar dari akun Anda di semua peramban dan perangkat lain.
                                    </p>
                                </div>
                            </div>

                            <form onSubmit={handleLogoutOtherDevices} className="space-y-3">
                                <div>
                                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate mb-1">
                                        Konfirmasi Kata Sandi Anda
                                    </label>
                                    <PasswordInput
                                        placeholder="Ketik kata sandi untuk verifikasi..."
                                        value={logoutPassword}
                                        onChange={(e) => setLogoutPassword(e.target.value)}
                                        required
                                    />
                                </div>

                                <Button
                                    type="submit"
                                    variant="danger"
                                    size="sm"
                                    disabled={isLoggingOut}
                                    className="!bg-rose-50 !text-danger hover:!bg-danger hover:!text-white border border-rose-200"
                                >
                                    {isLoggingOut ? 'Memproses...' : 'Keluar Dari Semua Perangkat Lain'}
                                </Button>
                            </form>
                        </Card>
                    </div>
                </div>
            </div>
        </PortalLayout>
    );
}
