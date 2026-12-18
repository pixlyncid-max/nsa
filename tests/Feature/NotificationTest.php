<?php

use App\Enums\MembershipStatus;
use App\Enums\Role;
use App\Models\User;
use App\Models\UserNotification;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

test('admin and superadmin can send expiry warning and announcement notifications', function () {
    $admin = User::factory()->create(['role' => Role::Admin]);
    $superadmin = User::factory()->create(['role' => Role::Superadmin]);
    $approvedMember = User::factory()->create([
        'role' => Role::User,
        'membership_status' => MembershipStatus::Approved,
    ]);
    $regularUser = User::factory()->create([
        'role' => Role::User,
        'membership_status' => MembershipStatus::NonMember,
    ]);

    // Admin mengirim pengingat masa aktif ke anggota aktif
    $this->actingAs($admin)
        ->post('/admin/notifikasi', [
            'type' => 'expiry_warning',
            'target' => 'approved_members',
            'title' => 'Masa Aktif Akun Mau Habis',
            'message' => 'Segera perpanjang keanggotaan Anda.',
            'action_url' => '/akun/keanggotaan',
        ])
        ->assertSessionHasNoErrors();

    $this->assertDatabaseHas('user_notifications', [
        'user_id' => $approvedMember->id,
        'type' => 'expiry_warning',
        'title' => 'Masa Aktif Akun Mau Habis',
    ]);
    $this->assertDatabaseMissing('user_notifications', [
        'user_id' => $regularUser->id,
        'type' => 'expiry_warning',
    ]);

    // Superadmin mengirim pengumuman ke semua pengguna
    $this->actingAs($superadmin)
        ->post('/admin/notifikasi', [
            'type' => 'announcement',
            'target' => 'all_users',
            'title' => 'Pengumuman Resmi NSA',
            'message' => 'Rapat tahunan akan dilaksanakan minggu depan.',
        ])
        ->assertSessionHasNoErrors();

    $this->assertDatabaseHas('user_notifications', [
        'user_id' => $regularUser->id,
        'type' => 'announcement',
        'title' => 'Pengumuman Resmi NSA',
    ]);
});

test('user can mark notifications as read and non-admin cannot access admin notifications', function () {
    $user = User::factory()->create(['role' => Role::User]);
    $otherUser = User::factory()->create(['role' => Role::User]);

    $this->actingAs($user)
        ->get('/admin/notifikasi')
        ->assertForbidden();

    $notif1 = UserNotification::create([
        'user_id' => $user->id,
        'type' => 'expiry_warning',
        'title' => 'Pengingat',
        'message' => 'Akun hampir habis.',
    ]);
    $notif2 = UserNotification::create([
        'user_id' => $user->id,
        'type' => 'announcement',
        'title' => 'Info',
        'message' => 'Pengumuman baru.',
    ]);
    $otherNotif = UserNotification::create([
        'user_id' => $otherUser->id,
        'type' => 'announcement',
        'title' => 'Milik Orang Lain',
        'message' => 'Rahasia.',
    ]);

    $this->actingAs($user)
        ->post("/akun/notifikasi/{$otherNotif->id}/baca")
        ->assertForbidden();

    $this->actingAs($user)
        ->post("/akun/notifikasi/{$notif1->id}/baca")
        ->assertRedirect();

    expect($notif1->fresh()->read_at)->not->toBeNull();
    expect($notif2->fresh()->read_at)->toBeNull();

    $this->actingAs($user)
        ->post('/akun/notifikasi/baca-semua')
        ->assertRedirect();

    expect($notif2->fresh()->read_at)->not->toBeNull();
});

test('publishing a new article or news automatically notifies all user accounts', function () {
    $admin = User::factory()->create(['role' => Role::Admin]);
    $user1 = User::factory()->create(['role' => Role::User]);
    $user2 = User::factory()->create(['role' => Role::User]);

    $this->actingAs($admin)
        ->post('/admin/pos', [
            'title' => 'Panduan Budidaya Berkelanjutan',
            'type' => 'news',
            'body' => '<p>Isi berita budidaya berkelanjutan.</p>',
            'status' => 'published',
        ])
        ->assertSessionHasNoErrors();

    $this->assertDatabaseHas('user_notifications', [
        'user_id' => $user1->id,
        'type' => 'new_post',
        'title' => 'Berita Baru: Panduan Budidaya Berkelanjutan',
        'action_url' => '/berita/panduan-budidaya-berkelanjutan',
    ]);
    $this->assertDatabaseHas('user_notifications', [
        'user_id' => $user2->id,
        'type' => 'new_post',
        'title' => 'Berita Baru: Panduan Budidaya Berkelanjutan',
    ]);
});
