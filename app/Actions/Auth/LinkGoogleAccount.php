<?php

namespace App\Actions\Auth;

use App\Mail\GoogleAccountLinkedMail;
use App\Models\ActivityLog;
use App\Models\SocialAccount;
use App\Models\User;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Laravel\Socialite\Contracts\User as SocialiteUser;

class LinkGoogleAccount
{
    /**
     * @return array{ok: bool, reason: ?string}
     */
    public function execute(User $user, SocialiteUser $googleUser): array
    {
        $allowedRoles = config('social_auth.allowed_roles', ['user']);
        if (! in_array($user->role->value, $allowedRoles, true)) {
            return ['ok' => false, 'reason' => 'role_not_allowed'];
        }

        $sub = trim((string) $googleUser->getId());
        $email = Str::lower(trim((string) $googleUser->getEmail()));
        $raw = method_exists($googleUser, 'getRaw')
            ? $googleUser->getRaw()
            : ($googleUser->user ?? []);
        $emailVerified = filter_var(
            $raw['email_verified'] ?? false,
            FILTER_VALIDATE_BOOLEAN,
            FILTER_NULL_ON_FAILURE
        ) === true;

        if ($sub === '' || ! $emailVerified || $email === '') {
            return ['ok' => false, 'reason' => 'unverified_email'];
        }

        $takenByOther = SocialAccount::query()
            ->where('provider', 'google')
            ->where('provider_user_id', $sub)
            ->where('user_id', '!=', $user->id)
            ->exists();

        if ($takenByOther) {
            return ['ok' => false, 'reason' => 'google_in_use'];
        }

        $existingForUser = $user->socialAccounts()
            ->where('provider', 'google')
            ->first();

        if ($existingForUser) {
            if ($existingForUser->provider_user_id === $sub) {
                return ['ok' => true, 'reason' => null];
            }

            return ['ok' => false, 'reason' => 'already_linked_other'];
        }

        SocialAccount::create([
            'user_id' => $user->id,
            'provider' => 'google',
            'provider_user_id' => $sub,
            'email' => $email,
        ]);

        ActivityLog::log('google_linked', "Menghubungkan akun Google ({$email})");

        Mail::to($user->email)->send(
            new GoogleAccountLinkedMail($user, $email, false)
        );

        return ['ok' => true, 'reason' => null];
    }
}
