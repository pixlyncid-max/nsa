import GoogleButton from '@/Components/auth/GoogleButton';
import Badge from '@/Components/ui/Badge';
import Button from '@/Components/ui/Button';
import Card from '@/Components/ui/Card';
import Modal from '@/Components/ui/Modal';
import type { PageProps } from '@/types';
import { router, usePage } from '@inertiajs/react';
import { Link2, Unlink } from 'lucide-react';
import { useState } from 'react';

export interface GoogleAccountInfo {
    email: string | null;
    connected_at: string | null;
}

interface ConnectedAccountsCardProps {
    googleAccount: GoogleAccountInfo | null;
    hasPassword: boolean;
    onFocusPassword?: () => void;
}

export default function ConnectedAccountsCard({
    googleAccount,
    hasPassword,
    onFocusPassword,
}: ConnectedAccountsCardProps) {
    const { props } = usePage<PageProps>();
    const googleAuthEnabled = props.googleAuthEnabled === true;
    const isEn = props.locale === 'en';
    const [confirmOpen, setConfirmOpen] = useState(false);
    const [unlinking, setUnlinking] = useState(false);

    if (!googleAuthEnabled && !googleAccount) {
        return null;
    }

    const handleUnlink = () => {
        setUnlinking(true);
        router.delete('/auth/google/unlink', {
            preserveScroll: true,
            onSuccess: () => setConfirmOpen(false),
            onFinish: () => setUnlinking(false),
        });
    };

    return (
        <>
            <Card className="p-6 border-line shadow-soft">
                <div className="flex items-center justify-between gap-3 border-b border-line pb-4">
                    <div className="flex items-center gap-2.5">
                        <div className="grid h-9 w-9 place-items-center rounded-control bg-ocean/10 text-ocean">
                            <Link2 className="h-5 w-5" />
                        </div>
                        <div>
                            <h2 className="font-display text-base font-bold text-navy">
                                {isEn ? 'Connected Accounts' : 'Akun Terhubung'}
                            </h2>
                            <p className="text-xs text-slate">
                                {isEn
                                    ? 'Manage your Google sign-in connection.'
                                    : 'Kelola koneksi masuk menggunakan akun Google.'}
                            </p>
                        </div>
                    </div>

                    <Badge tone={googleAccount ? 'approved' : 'neutral'}>
                        {googleAccount
                            ? isEn
                                ? 'Connected'
                                : 'Terhubung'
                            : isEn
                              ? 'Not Connected'
                              : 'Belum Terhubung'}
                    </Badge>
                </div>

                <div className="mt-5 space-y-4">
                    {googleAccount ? (
                        <>
                            <div className="rounded-control border border-line bg-mist/40 p-4">
                                <p className="text-xs font-semibold text-slate">
                                    {isEn ? 'Google Account' : 'Akun Google'}
                                </p>
                                <p className="mt-1 text-sm font-bold text-navy">
                                    {googleAccount.email || '-'}
                                </p>
                                {googleAccount.connected_at ? (
                                    <p className="mt-1 text-xs text-slate">
                                        {isEn ? 'Connected on' : 'Terhubung pada'}{' '}
                                        {googleAccount.connected_at}
                                    </p>
                                ) : null}
                            </div>

                            {!hasPassword ? (
                                <div className="rounded-control border border-warning/30 bg-warning/10 p-3.5 text-xs text-ink space-y-2">
                                    <p>
                                        {isEn
                                            ? 'Create a password first before disconnecting your Google account so you can still sign in.'
                                            : 'Buat password terlebih dahulu sebelum memutuskan koneksi Google agar Anda tetap bisa masuk.'}
                                    </p>
                                    {onFocusPassword ? (
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant="secondary"
                                            onClick={onFocusPassword}
                                        >
                                            {isEn
                                                ? 'Create password first'
                                                : 'Buat password dulu'}
                                        </Button>
                                    ) : null}
                                </div>
                            ) : null}

                            <div className="flex justify-end">
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="danger"
                                    disabled={!hasPassword}
                                    onClick={() => setConfirmOpen(true)}
                                    iconLeft={<Unlink className="h-3.5 w-3.5" />}
                                >
                                    {isEn ? 'Disconnect' : 'Putuskan'}
                                </Button>
                            </div>
                        </>
                    ) : (
                        <div className="space-y-3">
                            <p className="text-xs leading-relaxed text-slate">
                                {isEn
                                    ? 'Connect your Google account for faster one-click sign-in.'
                                    : 'Hubungkan akun Google Anda untuk masuk lebih cepat ke portal NSA.'}
                            </p>
                            <GoogleButton variant="link" />
                        </div>
                    )}
                </div>
            </Card>

            <Modal
                open={confirmOpen}
                onClose={() => !unlinking && setConfirmOpen(false)}
                title={isEn ? 'Disconnect Google Account' : 'Putuskan Akun Google'}
            >
                <div className="space-y-4">
                    <p className="text-sm text-ink">
                        {isEn
                            ? `Are you sure you want to disconnect ${googleAccount?.email ?? 'Google'} from your account?`
                            : `Apakah Anda yakin ingin memutuskan koneksi akun Google (${googleAccount?.email ?? 'Google'}) dari akun Anda?`}
                    </p>
                    <div className="flex items-center justify-end gap-2">
                        <Button
                            type="button"
                            variant="secondary"
                            onClick={() => setConfirmOpen(false)}
                            disabled={unlinking}
                        >
                            {isEn ? 'Cancel' : 'Batal'}
                        </Button>
                        <Button
                            type="button"
                            variant="danger"
                            loading={unlinking}
                            onClick={handleUnlink}
                        >
                            {isEn ? 'Disconnect' : 'Putuskan'}
                        </Button>
                    </div>
                </div>
            </Modal>
        </>
    );
}
