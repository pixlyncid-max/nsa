<?php

use App\Enums\MembershipStatus;
use App\Enums\Role;
use App\Models\MemberApplication;
use App\Models\MemberBusiness;
use App\Models\MemberChangeRequest;
use App\Models\MemberLegalDocument;
use App\Models\User;

test('admin and superadmin can view data anggota with approved members and resolved nib', function () {
    $this->withoutVite();

    $admin = User::factory()->create(['role' => Role::Admin]);
    $superadmin = User::factory()->create(['role' => Role::Superadmin]);

    $approvedMember = User::factory()->create([
        'role' => Role::User,
        'membership_status' => MembershipStatus::Approved,
        'member_number' => 'NSA-2026-0001',
    ]);

    $application = MemberApplication::create([
        'user_id' => $approvedMember->id,
        'status' => MembershipStatus::Approved,
        'current_step' => 9,
    ]);

    $business = MemberBusiness::create([
        'application_id' => $application->id,
        'user_id' => $approvedMember->id,
        'name' => 'Dns Farms',
    ]);

    MemberLegalDocument::create([
        'business_id' => $business->id,
        'type' => 'nib',
        'number' => '1234567890123',
        'label' => 'NIB',
    ]);

    $pendingMember = User::factory()->create([
        'role' => Role::User,
        'name' => 'Pending Calon',
        'membership_status' => MembershipStatus::PendingReview,
    ]);

    foreach ([$admin, $superadmin] as $actor) {
        $response = $this->actingAs($actor)->get('/admin/data-anggota');

        $response->assertStatus(200);
        $response->assertInertia(fn ($page) => $page
            ->component('Admin/Members/Approved')
            ->where('approvedCount', 1)
            ->has('members.data', 1)
            ->where('members.data.0.id', $approvedMember->id)
            ->where('members.data.0.nib', '1234567890123')
        );
    }

    // Also verify NIB is resolved on Verifikasi Anggota (/admin/anggota)
    $verifyResponse = $this->actingAs($admin)->get('/admin/anggota?tab=disetujui');
    $verifyResponse->assertStatus(200);
    $verifyResponse->assertInertia(fn ($page) => $page
        ->where('members.data.0.nib', '1234567890123')
    );

    expect($pendingMember->membership_status)->toBe(MembershipStatus::PendingReview);
});

test('approved member critical change request appears in data anggota and can be approved or rejected', function () {
    $this->withoutVite();

    $admin = User::factory()->create(['role' => Role::Admin]);
    $member = User::factory()->create([
        'role' => Role::User,
        'name' => 'Budi Lama',
        'membership_status' => MembershipStatus::Approved,
        'member_number' => 'NSA-2026-0002',
    ]);

    // Member submits critical change request
    $this->actingAs($member)
        ->post('/anggota/profil/permohonan-perubahan', [
            'field' => 'name',
            'new_value' => 'Budi Baru',
            'reason' => 'Perbaikan ejaan sesuai KTP terbaru.',
        ])
        ->assertRedirect();

    $changeRequest = MemberChangeRequest::where('user_id', $member->id)->first();
    expect($changeRequest)->not->toBeNull();
    expect($changeRequest->status)->toBe('pending');

    // Appears in Data Anggota CMS
    $this->actingAs($admin)
        ->get('/admin/data-anggota')
        ->assertStatus(200)
        ->assertInertia(fn ($page) => $page
            ->where('pendingChangeCount', 1)
            ->has('changeRequests', 1)
            ->where('changeRequests.0.new_value', 'Budi Baru')
        );

    // Admin approves the change request
    $this->actingAs($admin)
        ->post("/admin/data-anggota/perubahan-data/{$changeRequest->id}/setujui", [
            'admin_note' => 'Sesuai KTP.',
        ])
        ->assertRedirect();

    expect($member->fresh()->name)->toBe('Budi Baru');
    expect($changeRequest->fresh()->status)->toBe('approved');

    // Another change request rejected
    $secondRequest = MemberChangeRequest::create([
        'user_id' => $member->id,
        'field' => 'membership_category',
        'old_value' => 'pembudidaya',
        'new_value' => 'eksportir',
        'reason' => 'Ingin ubah kategori.',
        'status' => 'pending',
    ]);

    $this->actingAs($admin)
        ->post("/admin/data-anggota/perubahan-data/{$secondRequest->id}/tolak", [
            'admin_note' => 'Dokumen pendukung belum lengkap.',
        ])
        ->assertRedirect();

    expect($secondRequest->fresh()->status)->toBe('rejected');
    expect($secondRequest->fresh()->admin_note)->toBe('Dokumen pendukung belum lengkap.');
});
