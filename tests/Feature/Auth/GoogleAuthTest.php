<?php

use App\Enums\MembershipStatus;
use App\Enums\Role;
use App\Mail\GoogleAccountLinkedMail;
use App\Models\SocialAccount;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Route;
use Inertia\Testing\AssertableInertia as Assert;
use Laravel\Socialite\Contracts\Provider;
use Laravel\Socialite\Facades\Socialite;
use Laravel\Socialite\Two\InvalidStateException;
use Laravel\Socialite\Two\User as SocialiteUser;

uses(RefreshDatabase::class);

function enableGoogleAuth(bool $enabled = true): void
{
    config()->set('social_auth.enabled', $enabled);
    config()->set('services.google.client_id', $enabled ? 'google-client-id' : null);
    config()->set('services.google.client_secret', $enabled ? 'google-client-secret' : null);
    config()->set('services.google.redirect', 'http://localhost:8000/auth/google/callback');
}

function fakeGoogleUser(array $overrides = []): SocialiteUser
{
    $raw = array_merge([
        'sub' => 'google-sub-123',
        'name' => 'Budi Santoso',
        'email' => 'budi@example.com',
        'email_verified' => true,
        'picture' => 'https://lh3.googleusercontent.com/avatar.jpg',
    ], $overrides);

    $user = new SocialiteUser;
    $user->map([
        'id' => $raw['sub'],
        'name' => $raw['name'],
        'email' => $raw['email'],
        'avatar' => $raw['picture'],
    ]);
    $user->setRaw($raw);

    return $user;
}

function mockSocialiteCallback(SocialiteUser|Throwable $result): void
{
    $provider = Mockery::mock(Provider::class);
    if ($result instanceof Throwable) {
        $provider->shouldReceive('user')->once()->andThrow($result);
    } else {
        $provider->shouldReceive('user')->once()->andReturn($result);
    }

    Socialite::shouldReceive('driver')->with('google')->once()->andReturn($provider);
}

test('new user via google is created as user non_member verified null password with session locale', function () {
    enableGoogleAuth();
    mockSocialiteCallback(fakeGoogleUser([
        'sub' => 'sub-new-001',
        'name' => 'Siti Nurbaya',
        'email' => 'Siti.Nurbaya@Example.COM',
        'email_verified' => true,
    ]));

    $response = $this->withSession([
        'google_auth' => [
            'intent' => 'login',
            'locale' => 'id',
            'intended' => null,
            'join_membership' => false,
        ],
    ])->get('/auth/google/callback');

    $response->assertRedirect('/');
    $this->assertAuthenticated();

    $user = User::where('email', 'siti.nurbaya@example.com')->firstOrFail();
    expect($user->role)->toBe(Role::User)
        ->and($user->membership_status)->toBe(MembershipStatus::NonMember)
        ->and($user->email_verified_at)->not->toBeNull()
        ->and($user->password)->toBeNull()
        ->and($user->hasPassword())->toBeFalse()
        ->and($user->getRawOriginal('avatar'))->toBeNull()
        ->and($user->locale)->toBe('id');

    expect(SocialAccount::where('user_id', $user->id)->where('provider_user_id', 'sub-new-001')->exists())->toBeTrue();
});

test('already linked user logs in via sub even if google email changed', function () {
    enableGoogleAuth();
    $user = User::factory()->create([
        'role' => Role::User,
        'email' => 'lama@example.com',
        'password' => null,
    ]);
    SocialAccount::create([
        'user_id' => $user->id,
        'provider' => 'google',
        'provider_user_id' => 'sub-fixed-99',
        'email' => 'lama@example.com',
    ]);

    mockSocialiteCallback(fakeGoogleUser([
        'sub' => 'sub-fixed-99',
        'email' => 'baru@example.com',
        'email_verified' => true,
    ]));

    $this->withSession([
        'google_auth' => [
            'intent' => 'login',
            'locale' => 'id',
        ],
    ])->get('/auth/google/callback')->assertRedirect('/');

    $this->assertAuthenticatedAs($user);
    expect($user->fresh()->email)->toBe('lama@example.com');
    expect(SocialAccount::where('user_id', $user->id)->value('email'))->toBe('baru@example.com');
});

test('linking existing verified user by email succeeds and sends notification mail', function () {
    enableGoogleAuth();
    Mail::fake();

    $user = User::factory()->create([
        'role' => Role::User,
        'email' => 'terverifikasi@example.com',
        'email_verified_at' => now(),
        'password' => Hash::make('secret-123'),
    ]);

    mockSocialiteCallback(fakeGoogleUser([
        'sub' => 'sub-link-existing',
        'email' => 'terverifikasi@example.com',
        'email_verified' => true,
    ]));

    $this->withSession([
        'google_auth' => ['intent' => 'login', 'locale' => 'id'],
    ])->get('/auth/google/callback')->assertRedirect('/');

    $this->assertAuthenticatedAs($user);
    expect($user->fresh()->password)->not->toBeNull();
    Mail::assertSent(GoogleAccountLinkedMail::class, fn ($mail) => $mail->hasTo('terverifikasi@example.com') && ! $mail->passwordCleared);
});

test('linking unverified existing user clears password revokes sessions and remember token and sends mail', function () {
    enableGoogleAuth();
    Mail::fake();

    $user = User::factory()->unverified()->create([
        'role' => Role::User,
        'email' => 'belumverif@example.com',
        'password' => Hash::make('old-password'),
        'remember_token' => 'old-remember-token',
    ]);

    DB::table('sessions')->insert([
        'id' => 'old-session-id',
        'user_id' => $user->id,
        'ip_address' => '127.0.0.1',
        'user_agent' => 'Test',
        'payload' => base64_encode('test'),
        'last_activity' => time(),
    ]);

    mockSocialiteCallback(fakeGoogleUser([
        'sub' => 'sub-unverified-old',
        'email' => 'belumverif@example.com',
        'email_verified' => true,
    ]));

    $this->withSession([
        'google_auth' => ['intent' => 'login', 'locale' => 'id'],
    ])->get('/auth/google/callback')->assertRedirect('/');

    $fresh = $user->fresh();
    expect($fresh->email_verified_at)->not->toBeNull()
        ->and($fresh->password)->toBeNull()
        ->and($fresh->remember_token)->toBeNull();

    expect(DB::table('sessions')->where('id', 'old-session-id')->exists())->toBeFalse();
    Mail::assertSent(GoogleAccountLinkedMail::class, fn ($mail) => $mail->hasTo('belumverif@example.com') && $mail->passwordCleared === true);
});

test('google user with unverified or missing email_verified is rejected', function () {
    enableGoogleAuth();

    mockSocialiteCallback(fakeGoogleUser([
        'sub' => 'sub-no-verify',
        'email' => 'noverify@example.com',
        'email_verified' => false,
    ]));

    $this->withSession([
        'google_auth' => ['intent' => 'login', 'locale' => 'id'],
    ])->get('/auth/google/callback')
        ->assertRedirect('/login')
        ->assertSessionHas('error');

    $this->assertGuest();
    expect(User::where('email', 'noverify@example.com')->exists())->toBeFalse();
});

test('admin and superadmin are rejected from google login without creating session', function () {
    enableGoogleAuth();

    $admin = User::factory()->create([
        'role' => Role::Admin,
        'email' => 'admin@nsa.test',
    ]);

    mockSocialiteCallback(fakeGoogleUser([
        'sub' => 'sub-admin-attempt',
        'email' => 'admin@nsa.test',
        'email_verified' => true,
    ]));

    $this->withSession([
        'google_auth' => ['intent' => 'login', 'locale' => 'id'],
    ])->get('/auth/google/callback')
        ->assertRedirect('/login')
        ->assertSessionHas('error', 'Akun ini harus masuk dengan email dan password.');

    $this->assertGuest();
    expect(SocialAccount::where('user_id', $admin->id)->exists())->toBeFalse();
});

test('cancelled google auth and invalid state return to login with toast error', function () {
    enableGoogleAuth();

    $this->withSession([
        'google_auth' => ['intent' => 'login', 'locale' => 'id'],
    ])->get('/auth/google/callback?error=access_denied')
        ->assertRedirect('/login')
        ->assertSessionHas('error');

    mockSocialiteCallback(new InvalidStateException('Invalid state'));

    $this->withSession([
        'google_auth' => ['intent' => 'login', 'locale' => 'id'],
    ])->get('/auth/google/callback')
        ->assertRedirect('/login')
        ->assertSessionHas('error');

    $this->assertGuest();
});

test('valid intended url is respected and external or double-slash intended is ignored', function () {
    enableGoogleAuth();

    $provider = Mockery::mock(Provider::class);
    $provider->shouldReceive('scopes')->with(['openid', 'email', 'profile'])->andReturnSelf();
    $provider->shouldReceive('redirect')->andReturn(redirect('https://accounts.google.com/o/oauth2/auth'));
    $provider->shouldReceive('user')->once()->andReturn(fakeGoogleUser([
        'sub' => 'sub-intended-1',
        'email' => 'intended@example.com',
    ]));
    Socialite::shouldReceive('driver')->with('google')->andReturn($provider);

    // Valid internal intended
    $this->get('/auth/google/redirect?intended=/keranjang');
    expect(session('google_auth.intended'))->toBe('/keranjang');

    // External URL & //host ignored
    $this->get('/auth/google/redirect?intended=https://evil.com');
    expect(session('google_auth.intended'))->toBeNull();

    $this->get('/auth/google/redirect?intended=//evil.com');
    expect(session('google_auth.intended'))->toBeNull();

    $this->withSession([
        'google_auth' => [
            'intent' => 'login',
            'locale' => 'id',
            'intended' => '/keranjang',
            'join_membership' => false,
        ],
    ])->get('/auth/google/callback')->assertRedirect('/keranjang');
});

test('english locale and join_membership flag are preserved across oauth flow', function () {
    enableGoogleAuth();

    mockSocialiteCallback(fakeGoogleUser([
        'sub' => 'sub-en-1',
        'email' => 'enuser@example.com',
    ]));

    $this->withSession([
        'google_auth' => [
            'intent' => 'login',
            'locale' => 'en',
            'intended' => null,
            'join_membership' => false,
        ],
    ])->get('/auth/google/callback')->assertRedirect('/en');

    $this->post('/logout');

    mockSocialiteCallback(fakeGoogleUser([
        'sub' => 'sub-join-1',
        'email' => 'join@example.com',
    ]));

    $this->withSession([
        'google_auth' => [
            'intent' => 'login',
            'locale' => 'id',
            'intended' => null,
            'join_membership' => true,
        ],
    ])->get('/auth/google/callback')->assertRedirect('/akun/keanggotaan/daftar');
});

test('unlinking google is rejected without password and succeeds when password exists', function () {
    enableGoogleAuth();

    $user = User::factory()->create([
        'role' => Role::User,
        'password' => null,
    ]);
    SocialAccount::create([
        'user_id' => $user->id,
        'provider' => 'google',
        'provider_user_id' => 'sub-unlink-1',
        'email' => $user->email,
    ]);

    $this->actingAs($user)
        ->delete('/auth/google/unlink')
        ->assertRedirect()
        ->assertSessionHas('error');

    expect($user->socialAccounts()->count())->toBe(1);

    // Buat password dulu tanpa current_password
    $this->actingAs($user)
        ->post('/akun/profil/password', [
            'password' => 'NewPassword123!',
            'password_confirmation' => 'NewPassword123!',
        ])
        ->assertRedirect()
        ->assertSessionHasNoErrors();

    expect($user->fresh()->hasPassword())->toBeTrue();

    // Sekarang unlink berhasil
    $this->actingAs($user->fresh())
        ->delete('/auth/google/unlink')
        ->assertRedirect()
        ->assertSessionHas('success');

    expect($user->fresh()->socialAccounts()->count())->toBe(0);
});

test('user with password still requires current_password when updating password', function () {
    $user = User::factory()->create([
        'role' => Role::User,
        'password' => Hash::make('OldPassword123!'),
    ]);

    $this->actingAs($user)
        ->post('/akun/profil/password', [
            'password' => 'NewPassword123!',
            'password_confirmation' => 'NewPassword123!',
        ])
        ->assertSessionHasErrors('current_password');
});

test('google button prop is disabled when GOOGLE_LOGIN_ENABLED is false', function () {
    enableGoogleAuth(false);

    $this->get('/login')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Auth/Login')
            ->where('googleAuthEnabled', false)
        );
});

test('google auth routes are outside /en prefix and protected by throttle', function () {
    $redirectRoute = Route::getRoutes()->getByName('auth.google.redirect');
    $callbackRoute = Route::getRoutes()->getByName('auth.google.callback');
    $linkRoute = Route::getRoutes()->getByName('auth.google.link');

    expect($redirectRoute)->not->toBeNull()
        ->and($redirectRoute->uri())->toBe('auth/google/redirect')
        ->and($callbackRoute->uri())->toBe('auth/google/callback')
        ->and($linkRoute->uri())->toBe('auth/google/link')
        ->and($redirectRoute->gatherMiddleware())->toContain('throttle:10,1');
});
