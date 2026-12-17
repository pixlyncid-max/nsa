<?php

namespace App\Actions\Auth;

use App\Models\ActivityLog;
use App\Models\User;

class UnlinkGoogleAccount
{
    /**
     * @return array{ok: bool, reason: ?string}
     */
    public function execute(User $user): array
    {
        if (! $user->hasPassword()) {
            return ['ok' => false, 'reason' => 'cannot_unlink'];
        }

        $deleted = $user->socialAccounts()
            ->where('provider', 'google')
            ->delete();

        if ($deleted > 0) {
            ActivityLog::log('google_unlinked', 'Memutuskan koneksi akun Google');
        }

        return ['ok' => true, 'reason' => null];
    }
}
