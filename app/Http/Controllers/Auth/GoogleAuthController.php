<?php

namespace App\Http\Controllers\Auth;

use App\Actions\Auth\LinkGoogleAccount;
use App\Actions\Auth\ResolveGoogleUser;
use App\Actions\Auth\ResolveHomeRoute;
use App\Actions\Auth\UnlinkGoogleAccount;
use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Services\CartService;
use App\Services\CopyService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Str;
use Laravel\Socialite\Facades\Socialite;
use Laravel\Socialite\Two\InvalidStateException;

class GoogleAuthController extends Controller
{
    public function redirect(Request $request): RedirectResponse
    {
        $this->ensureGoogleEnabled();

        $locale = $this->resolveLocale($request->query('locale'));
        $intended = $this->sanitizeIntended($request->query('intended'));

        $request->session()->put('google_auth', [
            'intent' => 'login',
            'locale' => $locale,
            'intended' => $intended,
            'join_membership' => $request->boolean('join_membership'),
        ]);

        return Socialite::driver('google')
            ->scopes(['openid', 'email', 'profile'])
            ->redirect();
    }

    public function link(Request $request): RedirectResponse
    {
        $this->ensureGoogleEnabled();

        $user = $request->user();
        $locale = ($user?->locale ?: app()->getLocale()) === 'en' ? 'en' : 'id';
        $defaultSettingsUrl = $user?->isApprovedMember() ? '/anggota/pengaturan' : '/akun/pengaturan';
        $intended = $this->sanitizeIntended($request->query('intended')) ?? $defaultSettingsUrl;

        $request->session()->put('google_auth', [
            'intent' => 'link',
            'user_id' => $user?->id,
            'locale' => $locale,
            'intended' => $intended,
            'join_membership' => false,
        ]);

        return Socialite::driver('google')
            ->scopes(['openid', 'email', 'profile'])
            ->redirect();
    }

    public function unlink(Request $request, UnlinkGoogleAccount $unlinkGoogleAccount): RedirectResponse
    {
        $user = $request->user();
        $locale = ($user?->locale ?: app()->getLocale()) === 'en' ? 'en' : 'id';
        $result = $unlinkGoogleAccount->execute($user);

        if (! $result['ok']) {
            return back()->with('error', $this->copyMessage('auth.google.error.cannot_unlink', $locale));
        }

        return back()->with('success', $this->copyMessage('auth.google.unlinked', $locale));
    }

    public function callback(
        Request $request,
        ResolveGoogleUser $resolveGoogleUser,
        LinkGoogleAccount $linkGoogleAccount,
        ResolveHomeRoute $resolveHomeRoute,
    ): RedirectResponse {
        $this->ensureGoogleEnabled();

        /** @var array<string, mixed> $context */
        $context = $request->session()->pull('google_auth', []);
        $intent = ($context['intent'] ?? 'login') === 'link' ? 'link' : 'login';
        $locale = ($context['locale'] ?? app()->getLocale()) === 'en' ? 'en' : 'id';
        $intended = $this->sanitizeIntended($context['intended'] ?? null);
        $fallbackRoute = $intent === 'link'
            ? ($intended ?? '/akun/pengaturan')
            : '/login';

        if ($request->filled('error')) {
            $key = $request->input('error') === 'access_denied'
                ? 'auth.google.error.cancelled'
                : 'auth.google.error.failed';

            return redirect($fallbackRoute)->with('error', $this->copyMessage($key, $locale));
        }

        try {
            $googleUser = Socialite::driver('google')->user();
        } catch (InvalidStateException) {
            return redirect($fallbackRoute)->with('error', $this->copyMessage('auth.google.error.invalid_state', $locale));
        } catch (\Throwable) {
            return redirect($fallbackRoute)->with('error', $this->copyMessage('auth.google.error.failed', $locale));
        }

        if ($intent === 'link') {
            $user = $request->user();
            if (! $user || (isset($context['user_id']) && (int) $context['user_id'] !== (int) $user->id)) {
                return redirect('/login')->with('error', $this->copyMessage('auth.google.error.failed', $locale));
            }

            $linkResult = $linkGoogleAccount->execute($user, $googleUser);
            if (! $linkResult['ok']) {
                $reason = $linkResult['reason'] ?: 'failed';

                return redirect($fallbackRoute)->with('error', $this->copyMessage("auth.google.error.{$reason}", $locale));
            }

            return redirect($fallbackRoute)->with('success', $this->copyMessage('auth.google.linked', $locale));
        }

        $result = $resolveGoogleUser->execute($googleUser, $locale);
        if ($result['status'] === 'rejected' || ! $result['user']) {
            $reason = $result['reason'] ?: 'failed';

            return redirect('/login')->with('error', $this->copyMessage("auth.google.error.{$reason}", $locale));
        }

        $user = $result['user'];
        $guestSessionId = $request->session()->getId();

        Auth::login($user);
        $request->session()->regenerate();
        $request->session()->put('locale', $locale);

        app(CartService::class)->mergeGuestCart($user, $guestSessionId);
        ActivityLog::log('google_login', "Masuk melalui Google ({$result['status']})");

        if ($intended !== null) {
            $targetUrl = $intended;
        } elseif (! empty($context['join_membership'])) {
            $targetUrl = '/akun/keanggotaan/daftar';
        } else {
            $event = $result['status'] === 'created' ? 'register' : 'login';
            $targetUrl = $resolveHomeRoute->execute($user, $event);
            $targetPath = parse_url($targetUrl, PHP_URL_PATH) ?: '/';
            if ($locale === 'en' && $targetPath === '/') {
                $targetUrl = '/en';
            }
        }

        $welcomeMessage = $locale === 'en'
            ? "Welcome, {$user->name}."
            : "Selamat datang, {$user->name}.";

        return redirect($targetUrl)->with('success', $welcomeMessage);
    }

    private function ensureGoogleEnabled(): void
    {
        if (! config('social_auth.enabled') || blank(config('services.google.client_id'))) {
            abort(404);
        }
    }

    private function resolveLocale(mixed $candidate): string
    {
        if ($candidate === 'en') {
            return 'en';
        }
        if ($candidate === 'id') {
            return 'id';
        }

        return app()->getLocale() === 'en' ? 'en' : 'id';
    }

    private function sanitizeIntended(mixed $value): ?string
    {
        if (! is_string($value)) {
            return null;
        }

        $trimmed = trim($value);
        if ($trimmed === '' || ! Str::startsWith($trimmed, '/') || Str::startsWith($trimmed, '//')) {
            return null;
        }

        if (str_contains($trimmed, '\\') || preg_match('#^/[a-zA-Z][a-zA-Z0-9+.-]*:#', $trimmed)) {
            return null;
        }

        return $trimmed;
    }

    private function copyMessage(string $key, string $locale): string
    {
        return app(CopyService::class)->get($key, [], $locale);
    }
}
