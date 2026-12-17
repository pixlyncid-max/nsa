<?php

namespace App\Actions\Auth;

use App\Enums\MembershipStatus;
use App\Enums\Role;
use App\Mail\GoogleAccountLinkedMail;
use App\Models\SocialAccount;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;
use Laravel\Socialite\Contracts\User as SocialiteUser;

class ResolveGoogleUser
{
    /**
     * @return array{user: ?User, status: string, reason: ?string}
     */
    public function execute(SocialiteUser $googleUser, string $locale = 'id'): array
    {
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

        $allowedRoles = config('social_auth.allowed_roles', ['user']);
        $normalizedLocale = in_array($locale, ['id', 'en'], true) ? $locale : 'id';

        if ($sub === '') {
            return [
                'user' => null,
                'status' => 'rejected',
                'reason' => 'failed',
            ];
        }

        // 1. Cari lewat ID unik Google (sub) lebih dulu
        $existingSocial = SocialAccount::query()
            ->where('provider', 'google')
            ->where('provider_user_id', $sub)
            ->with('user')
            ->first();

        if ($existingSocial && $existingSocial->user) {
            $user = $existingSocial->user;

            if (! in_array($user->role->value, $allowedRoles, true)) {
                return [
                    'user' => null,
                    'status' => 'rejected',
                    'reason' => 'role_not_allowed',
                ];
            }

            if ($email !== '' && $existingSocial->email !== $email) {
                $existingSocial->update(['email' => $email]);
            }

            return [
                'user' => $user,
                'status' => 'logged_in',
                'reason' => null,
            ];
        }

        // 2. Hubungkan atau buat akun baru HANYA bila Google menyatakan email terverifikasi
        if (! $emailVerified || $email === '') {
            return [
                'user' => null,
                'status' => 'rejected',
                'reason' => 'unverified_email',
            ];
        }

        // 3. Cari user lewat email (huruf kecil)
        $existingUser = User::query()
            ->whereRaw('LOWER(email) = ?', [$email])
            ->first();

        if ($existingUser) {
            if (! in_array($existingUser->role->value, $allowedRoles, true)) {
                return [
                    'user' => null,
                    'status' => 'rejected',
                    'reason' => 'role_not_allowed',
                ];
            }

            $alreadyLinkedOther = $existingUser->socialAccounts()
                ->where('provider', 'google')
                ->where('provider_user_id', '!=', $sub)
                ->exists();

            if ($alreadyLinkedOther) {
                return [
                    'user' => null,
                    'status' => 'rejected',
                    'reason' => 'already_linked_other',
                ];
            }

            $passwordCleared = false;

            DB::transaction(function () use ($existingUser, $sub, $email, &$passwordCleared): void {
                if (! $existingUser->hasVerifiedEmail()) {
                    $existingUser->forceFill([
                        'email_verified_at' => now(),
                        'password' => null,
                        'remember_token' => null,
                    ])->save();

                    if (Schema::hasTable('sessions')) {
                        DB::table('sessions')->where('user_id', $existingUser->id)->delete();
                    }

                    $passwordCleared = true;
                }

                SocialAccount::create([
                    'user_id' => $existingUser->id,
                    'provider' => 'google',
                    'provider_user_id' => $sub,
                    'email' => $email,
                ]);
            });

            Mail::to($existingUser->email)->send(
                new GoogleAccountLinkedMail($existingUser, $email, $passwordCleared)
            );

            return [
                'user' => $existingUser->fresh(),
                'status' => 'linked',
                'reason' => null,
            ];
        }

        // 4. Buat user baru
        $name = trim((string) $googleUser->getName());
        if ($name === '') {
            $name = Str::before($email, '@');
        }

        $user = DB::transaction(function () use ($name, $email, $normalizedLocale, $sub): User {
            $created = User::create([
                'name' => $name,
                'email' => $email,
                'password' => null,
                'role' => Role::User,
                'membership_status' => MembershipStatus::NonMember,
                'email_verified_at' => now(),
                'locale' => $normalizedLocale,
            ]);

            SocialAccount::create([
                'user_id' => $created->id,
                'provider' => 'google',
                'provider_user_id' => $sub,
                'email' => $email,
            ]);

            return $created;
        });

        return [
            'user' => $user,
            'status' => 'created',
            'reason' => null,
        ];
    }
}
