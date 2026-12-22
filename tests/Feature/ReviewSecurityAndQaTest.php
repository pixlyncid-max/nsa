<?php

namespace Tests\Feature;

use App\Enums\FinancialReportAccessStatus;
use App\Enums\MembershipStatus;
use App\Enums\Role;
use App\Models\CoachedArea;
use App\Models\District;
use App\Models\FinancialReport;
use App\Models\FinancialReportAccessRequest;
use App\Models\Province;
use App\Models\Regency;
use App\Models\User;
use App\Models\Village;
use App\Services\CoachedAreaService;
use App\Services\FinancialReportService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class ReviewSecurityAndQaTest extends TestCase
{
    use RefreshDatabase;

    public function test_navbar_shares_review_copy_keys_in_id_and_en(): void
    {
        $idRes = $this->get('/')->assertStatus(200);
        $idCopy = $idRes->viewData('page')['props']['copy'] ?? [];
        $this->assertSame('Tinjau Kami', $idCopy['global.nav.review'] ?? null);
        $this->assertSame('Program Kerja', $idCopy['global.nav.review_programs_label'] ?? null);
        $this->assertSame('Wilayah Binaan Kami', $idCopy['global.nav.review_coached_areas_label'] ?? null);
        $this->assertSame('Laporan Keuangan', $idCopy['global.nav.review_financial_reports_label'] ?? null);

        $enRes = $this->get('/en')->assertStatus(200);
        $enCopy = $enRes->viewData('page')['props']['copy'] ?? [];
        $this->assertSame('Review Us', $enCopy['global.nav.review'] ?? null);
        $this->assertSame('Work Programs', $enCopy['global.nav.review_programs_label'] ?? null);
        $this->assertSame('Coached Areas', $enCopy['global.nav.review_coached_areas_label'] ?? null);
        $this->assertSame('Financial Reports', $enCopy['global.nav.review_financial_reports_label'] ?? null);
    }

    public function test_idor_and_role_authorization_checks_on_reports_and_requests(): void
    {
        Storage::fake('private');
        Storage::disk('private')->put('financial-reports/detail.pdf', '%PDF-1.4 detail');
        Storage::disk('private')->put('financial-reports/draft.pdf', '%PDF-1.4 draft');

        $detail = FinancialReport::factory()->detail()->create([
            'file_path' => 'financial-reports/detail.pdf',
        ]);
        $unpublishedSummary = FinancialReport::factory()->ringkas()->unpublished()->create([
            'file_path' => 'financial-reports/draft.pdf',
        ]);

        // IDOR: mencoba mengunduh laporan detail lewat endpoint ringkas ditolak (404)
        $this->get(route('review.financial_reports.download_summary', $detail))
            ->assertStatus(404);

        // IDOR: laporan ringkas belum terbit ditolak (403)
        $this->get(route('review.financial_reports.download_summary', $unpublishedSummary))
            ->assertStatus(403);

        // IDOR: update wilayah binaan dari area lain tidak dapat dihapus lewat ID area berbeda
        $areaA = CoachedArea::factory()->create();
        $areaB = CoachedArea::factory()->create();
        $updateB = $areaB->updates()->create([
            'date' => '2026-12-01',
            'title' => 'Update B',
            'percent' => 50,
        ]);
        $admin = User::factory()->create(['role' => Role::Admin]);
        $superadmin = User::factory()->create(['role' => Role::Superadmin]);
        $regularUser = User::factory()->create(['role' => Role::User]);

        $this->actingAs($admin)
            ->delete("/admin/wilayah-binaan/{$areaA->id}/updates/{$updateB->id}")
            ->assertStatus(404);

        // User biasa tidak dapat mengakses antrean permintaan akses
        $req = FinancialReportAccessRequest::factory()->create([
            'status' => FinancialReportAccessStatus::Pending,
        ]);

        $this->actingAs($regularUser)
            ->get('/admin/laporan-keuangan/permintaan-akses')
            ->assertStatus(403);

        $this->actingAs($regularUser)
            ->post("/admin/laporan-keuangan/permintaan-akses/{$req->id}/setujui")
            ->assertStatus(403);

        // Policy hapus permintaan akses hanya untuk superadmin
        $this->assertFalse($admin->can('delete', $req));
        $this->assertTrue($superadmin->can('delete', $req));
    }

    public function test_access_request_endpoint_is_rate_limited(): void
    {
        Mail::fake();

        $member = User::factory()->create([
            'role' => Role::User,
            'membership_status' => MembershipStatus::Approved,
        ]);

        for ($i = 0; $i < 5; $i++) {
            $this->actingAs($member)
                ->post('/tinjau-kami/laporan-keuangan/ajukan-akses', [
                    'reason' => 'Permintaan ke-'.$i.' untuk validasi rate limit.',
                ]);
        }

        $this->actingAs($member)
            ->post('/tinjau-kami/laporan-keuangan/ajukan-akses', [
                'reason' => 'Permintaan ke-6 harus terkena rate limit.',
            ])
            ->assertStatus(429);
    }

    public function test_coached_area_list_has_no_n_plus_one_queries(): void
    {
        $prov = Province::create(['id' => 32, 'name' => 'Jawa Barat', 'slug' => 'jawa-barat']);
        $reg = Regency::create(['id' => 3201, 'province_id' => 32, 'name' => 'Kab. Bogor', 'slug' => 'kab-bogor']);
        $dist = District::create(['id' => 320101, 'regency_id' => 3201, 'name' => 'Cibinong']);
        $vill = Village::create(['id' => 3201011001, 'district_id' => 320101, 'name' => 'Pakansari']);

        CoachedArea::factory()->count(8)->create([
            'village_id' => $vill->id,
            'is_published' => true,
        ]);

        $service = app(CoachedAreaService::class);

        DB::flushQueryLog();
        DB::enableQueryLog();
        $items = $service->listPublic($prov->id, null, null, null, 'id');
        $queries = DB::getQueryLog();
        DB::disableQueryLog();

        $this->assertCount(8, $items);
        // Eager loading membatasi jumlah query konstan (<= 6) meski jumlah baris 8+
        $this->assertLessThanOrEqual(6, count($queries));
    }

    public function test_financial_reports_public_payload_has_no_n_plus_one_queries(): void
    {
        $member = User::factory()->create([
            'role' => Role::User,
            'membership_status' => MembershipStatus::Approved,
        ]);

        FinancialReportAccessRequest::factory()->approved()->create([
            'user_id' => $member->id,
        ]);

        FinancialReport::factory()->ringkas()->count(5)->create();
        FinancialReport::factory()->detail()->count(5)->create();

        $service = app(FinancialReportService::class);

        DB::flushQueryLog();
        DB::enableQueryLog();
        $payload = $service->publicPayload($member, 'id');
        $queries = DB::getQueryLog();
        DB::disableQueryLog();

        $this->assertCount(5, $payload['summaryReports']);
        $this->assertCount(5, $payload['detailReports']);
        $this->assertLessThanOrEqual(8, count($queries));
    }
}
