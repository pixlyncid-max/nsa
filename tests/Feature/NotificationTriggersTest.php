<?php

use App\Enums\MembershipStatus;
use App\Enums\OrderStatus;
use App\Enums\Role;
use App\Mail\MemberChangeRequestReviewedMail;
use App\Mail\NewArticlePublishedMail;
use App\Mail\OrderStatusUpdatedMail;
use App\Models\FinancialReport;
use App\Models\MemberChangeRequest;
use App\Models\Order;
use App\Models\User;
use App\Models\UserNotification;
use App\Services\FinancialReportService;
use Illuminate\Support\Facades\Mail;

test('admin and superadmin receive web notifications for contact, report access, and data change', function () {
    Mail::fake();

    $admin = User::factory()->create(['role' => Role::Admin]);
    $superadmin = User::factory()->create(['role' => Role::Superadmin]);
    $member = User::factory()->create([
        'role' => Role::User,
        'membership_status' => MembershipStatus::Approved,
    ]);

    // 1. Contact message
    $this->post('/kontak', [
        'name' => 'Pengunjung Uji',
        'email' => 'pengunjung@example.com',
        'topic' => 'Umum',
        'message' => 'Halo admin, saya ingin menanyakan informasi program.',
    ])->assertRedirect();

    expect(UserNotification::where('user_id', $admin->id)->where('type', 'contact_message')->exists())->toBeTrue();
    expect(UserNotification::where('user_id', $superadmin->id)->where('type', 'contact_message')->exists())->toBeTrue();

    // 2. Member data change request
    $this->actingAs($member)->post('/anggota/profil/permohonan-perubahan', [
        'field' => 'name',
        'new_value' => 'Nama Baru',
        'reason' => 'Sesuai identitas terbaru.',
    ])->assertRedirect();

    expect(UserNotification::where('user_id', $admin->id)->where('type', 'change_request')->exists())->toBeTrue();
    expect(UserNotification::where('user_id', $superadmin->id)->where('type', 'change_request')->exists())->toBeTrue();

    // 3. Financial report access request
    $accessRequest = app(FinancialReportService::class)->submitAccessRequest(
        $member,
        'Audit internal anggota.'
    );

    expect(UserNotification::where('user_id', $admin->id)->where('type', 'report_access_request')->exists())->toBeTrue();
    expect(UserNotification::where('user_id', $superadmin->id)->where('type', 'report_access_request')->exists())->toBeTrue();

    // 4. Approve report access -> user receives web notification
    app(FinancialReportService::class)->approveAccessRequest($accessRequest, $admin);
    expect(UserNotification::where('user_id', $member->id)->where('type', 'report_access')->exists())->toBeTrue();
});

test('user receives web and email notifications for data approval, order processing, and new article', function () {
    Mail::fake();

    $admin = User::factory()->create(['role' => Role::Admin]);
    $user = User::factory()->create([
        'role' => Role::User,
        'membership_status' => MembershipStatus::Approved,
    ]);

    // 1. Change request approved
    $cr = MemberChangeRequest::create([
        'user_id' => $user->id,
        'field' => 'name',
        'old_value' => $user->name,
        'new_value' => 'Nama Terverifikasi',
        'reason' => 'Perbaikan nama.',
        'status' => 'pending',
    ]);

    $this->actingAs($admin)
        ->post("/admin/data-anggota/perubahan-data/{$cr->id}/setujui")
        ->assertRedirect();

    expect(UserNotification::where('user_id', $user->id)->where('type', 'data_approved')->exists())->toBeTrue();
    Mail::assertSent(MemberChangeRequestReviewedMail::class);

    // 2. Order status updated -> processing
    $order = Order::create([
        'user_id' => $user->id,
        'code' => 'ORD-TEST-001',
        'status' => OrderStatus::Paid,
        'subtotal' => 100000,
        'shipping_cost' => 0,
        'total' => 100000,
        'address' => ['city' => 'Jakarta'],
    ]);

    $this->actingAs($admin)
        ->patch("/admin/pesanan/{$order->id}/status", ['status' => 'processing'])
        ->assertRedirect();

    expect(UserNotification::where('user_id', $user->id)->where('type', 'order_status')->exists())->toBeTrue();
    Mail::assertSent(OrderStatusUpdatedMail::class);

    // 3. New article published
    $this->actingAs($admin)
        ->post('/admin/pos', [
            'title' => 'Panduan Budidaya Modern',
            'type' => 'article',
            'body' => 'Isi artikel panduan budidaya perikanan berkelanjutan.',
            'status' => 'published',
        ])
        ->assertRedirect();

    expect(UserNotification::where('user_id', $user->id)->where('type', 'new_post')->exists())->toBeTrue();
    Mail::assertSent(NewArticlePublishedMail::class);
});
