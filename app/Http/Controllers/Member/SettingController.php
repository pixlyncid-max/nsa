<?php

namespace App\Http\Controllers\Member;

use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rules\Password;
use Inertia\Inertia;
use Inertia\Response;

class SettingController extends Controller
{
    /**
     * Tampilkan halaman pengaturan akun anggota.
     */
    public function edit(Request $request): Response
    {
        $user = $request->user();

        $googleAccount = $user->socialAccounts()
            ->where('provider', 'google')
            ->first(['id', 'email', 'created_at']);

        return Inertia::render('Member/Settings', [
            'user' => [
                'name' => $user->name,
                'email' => $user->email,
            ],
            'hasPassword' => $user->hasPassword(),
            'googleAccount' => $googleAccount ? [
                'email' => $googleAccount->email,
                'connected_at' => $googleAccount->created_at?->translatedFormat('d M Y, H:i'),
            ] : null,
        ]);
    }

    /**
     * Perbarui kata sandi akun anggota.
     */
    public function updatePassword(Request $request): RedirectResponse
    {
        $rules = [
            'password' => ['required', Password::defaults(), 'confirmed'],
        ];

        if ($request->user()->hasPassword()) {
            $rules['current_password'] = ['required', 'current_password'];
        }

        $validated = $request->validate($rules, [
            'current_password.required' => 'Kata sandi saat ini wajib diisi.',
            'current_password.current_password' => 'Kata sandi saat ini salah.',
            'password.confirmed' => 'Konfirmasi kata sandi baru tidak cocok.',
        ]);

        $request->user()->update([
            'password' => Hash::make($validated['password']),
        ]);

        return back()->with('success', 'Kata sandi akun Anda berhasil diperbarui.');
    }

    /**
     * Keluar dari semua perangkat lain (logout other devices).
     */
    public function logoutOtherDevices(Request $request): RedirectResponse
    {
        $request->validate([
            'password' => ['required'],
        ]);

        if (! Hash::check($request->input('password'), $request->user()->password)) {
            return back()->withErrors(['password' => 'Kata sandi tidak sesuai.']);
        }

        Auth::logoutOtherDevices($request->input('password'));

        return back()->with('success', 'Anda telah berhasil keluar dari seluruh perangkat lain.');
    }
}
