<?php

namespace Tests\Feature;

use App\Enums\FinancialReportAccessStatus;
use App\Enums\FinancialReportType;
use App\Enums\MembershipStatus;
use App\Enums\Role;
use App\Mail\FinancialReportAccessRequestedMail;
use App\Mail\FinancialReportAccessReviewedMail;
use App\Models\FinancialReport;
use App\Models\FinancialReportAccessRequest;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\URL;
use Tests\TestCase;

class ReviewFinancialReportsTest extends TestCase
{
    use RefreshDatabase;

    public function test_guest_can_preview_summary_but_cannot_download_summary_or_view_detail(): void
    {
        Storage::fake('private');
        Storage::disk('private')->put('financial-reports/ringkas.pdf', '%PDF-1.4 summary');
        Storage::disk('private')->put('financial-reports/detail.pdf', '%PDF-1.4 detail');

        $ringkas = FinancialReport::factory()->ringkas()->create([
            'file_path' => 'financial-reports/ringkas.pdf',
        ]);

        $detail = FinancialReport::factory()->detail()->create([
            'file_path' => 'financial-reports/detail.pdf',
        ]);

        $this->get('/tinjau-kami/laporan-keuangan')
            ->assertStatus(200)
            ->assertInertia(fn ($page) => $page
                ->component('Public/Review/FinancialReports')
                ->has('summaryReports', 1)
                ->where('summaryReports.0.download_url', null)
                ->where('canDownloadSummary', false)
                ->has('detailReports', 0)
                ->where('canViewDetail', false)
            );

        // Umum boleh melihat pratinjau PDF inline
        $this->get(route('review.financial_reports.preview_summary', $ringkas))
            ->assertStatus(200);

        // Umum & non-anggota tidak boleh mengunduh laporan ringkas
        $this->get(route('review.financial_reports.download_summary', $ringkas))
            ->assertRedirect('/login');

        $signedUrl = URL::temporarySignedRoute(
            'review.financial_reports.download_detail',
            now()->addMinutes(5),
            ['financialReport' => $detail->id]
        );

        // Guest diarahkan ke login
        $this->get($signedUrl)->assertRedirect('/login');

        $nonMember = User::factory()->create([
            'role' => Role::User,
            'membership_status' => MembershipStatus::NonMember,
        ]);
        $this->actingAs($nonMember)
            ->get(route('review.financial_reports.download_summary', $ringkas))
            ->assertStatus(403);

        // Anggota resmi boleh mengunduh laporan ringkas
        $member = User::factory()->create([
            'role' => Role::User,
            'membership_status' => MembershipStatus::Approved,
        ]);
        $this->actingAs($member)
            ->get(route('review.financial_reports.download_summary', $ringkas))
            ->assertStatus(200);
    }

    public function test_only_approved_member_can_request_access_and_emails_are_sent(): void
    {
        Mail::fake();

        $admin = User::factory()->create(['role' => Role::Admin, 'locale' => 'id']);
        $nonMember = User::factory()->create([
            'role' => Role::User,
            'membership_status' => MembershipStatus::NonMember,
        ]);
        $member = User::factory()->create([
            'role' => Role::User,
            'membership_status' => MembershipStatus::Approved,
            'locale' => 'en',
        ]);

        $this->actingAs($nonMember)
            ->post('/tinjau-kami/laporan-keuangan/ajukan-akses', [
                'reason' => 'Ingin melihat laporan audit tahunan.',
            ])
            ->assertStatus(403);

        $this->actingAs($member)
            ->post('/tinjau-kami/laporan-keuangan/ajukan-akses', [
                'reason' => 'Evaluasi transparansi anggaran tahunan anggota.',
            ])
            ->assertRedirect();

        $accessReq = FinancialReportAccessRequest::where('user_id', $member->id)->firstOrFail();
        $this->assertSame(FinancialReportAccessStatus::Pending, $accessReq->status);

        Mail::assertSent(FinancialReportAccessRequestedMail::class, fn ($mail) => $mail->hasTo($admin->email));
    }

    public function test_approved_member_can_download_detail_via_signed_url_and_logs_activity(): void
    {
        Mail::fake();
        Storage::fake('private');
        Storage::disk('private')->put('financial-reports/detail.pdf', '%PDF-1.4 detail');

        $admin = User::factory()->create(['role' => Role::Admin]);
        $member = User::factory()->create([
            'role' => Role::User,
            'membership_status' => MembershipStatus::Approved,
            'locale' => 'en',
        ]);
        $otherMember = User::factory()->create([
            'role' => Role::User,
            'membership_status' => MembershipStatus::Approved,
        ]);

        $detail = FinancialReport::factory()->detail()->create([
            'title' => 'Laporan Detail Audit 2026',
            'file_path' => 'financial-reports/detail.pdf',
        ]);

        $accessReq = FinancialReportAccessRequest::factory()->create([
            'user_id' => $member->id,
            'status' => FinancialReportAccessStatus::Pending,
        ]);

        // Admin menyetujui permintaan
        $this->actingAs($admin)
            ->post("/admin/laporan-keuangan/permintaan-akses/{$accessReq->id}/setujui", [
                'expires_at' => now()->addDays(14)->format('Y-m-d H:i:s'),
                'admin_note' => 'Silakan ditinjau.',
            ])
            ->assertRedirect();

        Mail::assertSent(FinancialReportAccessReviewedMail::class, fn ($mail) => $mail->hasTo($member->email));

        // Anggota yang disetujui mendapat URL bertanda tangan
        $this->actingAs($member)
            ->get('/tinjau-kami/laporan-keuangan')
            ->assertStatus(200)
            ->assertInertia(fn ($page) => $page
                ->where('canViewDetail', true)
                ->has('detailReports', 1)
            );

        // Unduhan tanpa signature ditolak (403)
        $this->actingAs($member)
            ->get("/tinjau-kami/laporan-keuangan/detail-unduh/{$detail->id}")
            ->assertStatus(403);

        // Unduhan dengan signed URL berhasil & dicatat ke activity_logs
        $signedUrl = URL::temporarySignedRoute(
            'review.financial_reports.download_detail',
            now()->addMinutes(5),
            ['financialReport' => $detail->id]
        );

        $this->actingAs($member)->get($signedUrl)->assertStatus(200);

        $this->assertDatabaseHas('activity_logs', [
            'user_id' => $member->id,
            'action' => 'financial_report.downloaded',
        ]);

        // Riwayat unduhan detail tampil di halaman admin
        $this->actingAs($admin)
            ->get('/admin/laporan-keuangan/permintaan-akses')
            ->assertStatus(200)
            ->assertInertia(fn ($page) => $page
                ->has('downloadHistory', 1)
                ->where('downloadHistory.0.user_email', $member->email)
                ->where('downloadHistory.0.report_title', 'Laporan Detail Audit 2026')
            );

        // Anggota lain tanpa persetujuan ditolak oleh Policy meskipun punya signed URL
        $this->actingAs($otherMember)->get($signedUrl)->assertStatus(403);
    }

    public function test_admin_can_crud_financial_reports_on_private_disk(): void
    {
        Storage::fake('private');

        $admin = User::factory()->create(['role' => Role::Admin]);
        $user = User::factory()->create(['role' => Role::User]);

        $this->actingAs($user)
            ->get('/admin/laporan-keuangan')
            ->assertStatus(403);

        $pdf = UploadedFile::fake()->create('laporan-2026.pdf', 120, 'application/pdf');

        $this->actingAs($admin)
            ->post('/admin/laporan-keuangan', [
                'title' => 'Laporan Keuangan Q2 2026',
                'type' => FinancialReportType::Ringkas->value,
                'period' => '2026-Q2',
                'summary' => 'Ringkasan kuartal kedua.',
                'file' => $pdf,
                'is_published' => true,
            ])
            ->assertRedirect();

        $report = FinancialReport::where('title', 'Laporan Keuangan Q2 2026')->firstOrFail();
        Storage::disk('private')->assertExists($report->file_path);

        $this->actingAs($admin)
            ->delete("/admin/laporan-keuangan/{$report->id}")
            ->assertRedirect();

        $this->assertDatabaseMissing('financial_reports', ['id' => $report->id]);
        Storage::disk('private')->assertMissing($report->file_path);
    }
}
