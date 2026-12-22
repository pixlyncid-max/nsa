<?php

namespace Tests\Feature;

use App\Enums\CoachedAreaStatus;
use App\Enums\FinancialReportAccessStatus;
use App\Enums\FinancialReportType;
use App\Enums\MembershipStatus;
use App\Enums\Role;
use App\Models\CoachedArea;
use App\Models\CoachedAreaUpdate;
use App\Models\District;
use App\Models\FinancialReport;
use App\Models\FinancialReportAccessRequest;
use App\Models\Province;
use App\Models\Regency;
use App\Models\User;
use App\Models\Village;
use Database\Seeders\CoachedAreaSeeder;
use Database\Seeders\FinancialReportSeeder;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class ReviewFoundationTest extends TestCase
{
    use RefreshDatabase;

    public function test_localized_review_routes_render_and_share_review_copy_group(): void
    {
        $routes = [
            '/tinjau-kami/program-kerja' => 'Public/Review/Programs',
            '/tinjau-kami/wilayah-binaan' => 'Public/Review/CoachedAreas',
            '/tinjau-kami/laporan-keuangan' => 'Public/Review/FinancialReports',
            '/en/tinjau-kami/program-kerja' => 'Public/Review/Programs',
            '/en/tinjau-kami/wilayah-binaan' => 'Public/Review/CoachedAreas',
            '/en/tinjau-kami/laporan-keuangan' => 'Public/Review/FinancialReports',
        ];

        foreach ($routes as $url => $component) {
            $this->get($url)
                ->assertStatus(200)
                ->assertInertia(fn ($page) => $page->component($component));
        }
    }

    public function test_coached_area_stores_only_deepest_region_and_derives_hierarchy(): void
    {
        $province = Province::create(['id' => 32, 'name' => 'Jawa Barat', 'slug' => 'jawa-barat']);
        $regency = Regency::create(['id' => 3201, 'province_id' => 32, 'name' => 'Kab. Bogor', 'slug' => 'kab-bogor']);
        $district = District::create(['id' => 320101, 'regency_id' => 3201, 'name' => 'Cibinong']);
        $village = Village::create(['id' => 3201011001, 'district_id' => 320101, 'name' => 'Pakansari']);

        $area = CoachedArea::create([
            'title' => 'Tambak Percontohan Pakansari',
            'slug' => 'tambak-percontohan-pakansari',
            'province_id' => $province->id,
            'regency_id' => $regency->id,
            'district_id' => $district->id,
            'village_id' => $village->id,
            'progress_percent' => 60,
            'status' => CoachedAreaStatus::Active,
            'is_published' => true,
        ]);

        $this->assertNull($area->province_id);
        $this->assertNull($area->regency_id);
        $this->assertNull($area->district_id);
        $this->assertSame($village->id, $area->village_id);

        $hierarchy = $area->resolvedHierarchy();
        $this->assertSame('Jawa Barat', $hierarchy['province']?->name);
        $this->assertSame('Kab. Bogor', $hierarchy['regency']?->name);
        $this->assertSame('Cibinong', $hierarchy['district']?->name);
        $this->assertSame('Pakansari', $hierarchy['village']?->name);
        $this->assertSame('Pakansari, Cibinong, Kab. Bogor, Jawa Barat', $area->regionLabel());
    }

    public function test_new_public_models_use_has_auto_translations(): void
    {
        $area = CoachedArea::factory()->create([
            'title' => 'Wilayah Binaan Uji',
            'summary' => 'Ringkasan wilayah binaan.',
        ]);

        $update = CoachedAreaUpdate::factory()->create([
            'coached_area_id' => $area->id,
            'title' => 'Tahap Pertama',
            'note' => 'Pemasangan aerator selesai.',
        ]);

        $report = FinancialReport::factory()->ringkas()->create([
            'title' => 'Laporan Ringkas 2026',
            'summary' => 'Ikhtisar keuangan.',
        ]);

        $this->assertSame('[EN] Wilayah Binaan Uji', $area->fresh()->tr('title', 'en'));
        $this->assertSame('[EN] Tahap Pertama', $update->fresh()->tr('title', 'en'));
        $this->assertSame('[EN] Laporan Ringkas 2026', $report->fresh()->tr('title', 'en'));
    }

    public function test_financial_report_policy_enforces_ringkas_vs_detail_and_approval(): void
    {
        $user = User::factory()->create(['role' => Role::User]);
        $staff = User::factory()->create(['role' => Role::Admin]);

        $ringkas = FinancialReport::factory()->ringkas()->create();
        $detail = FinancialReport::factory()->detail()->create();
        $draft = FinancialReport::factory()->ringkas()->unpublished()->create();

        $this->assertTrue($user->can('view', $ringkas));
        $this->assertFalse($user->can('view', $detail));
        $this->assertFalse($user->can('view', $draft));
        $this->assertTrue($staff->can('view', $detail));
        $this->assertTrue($staff->can('view', $draft));

        $req = FinancialReportAccessRequest::factory()->approved($staff)->create([
            'user_id' => $user->id,
        ]);

        $this->assertTrue($user->can('view', $detail));

        $req->update(['expires_at' => now()->subDay()]);
        $this->assertFalse($user->can('view', $detail));
    }

    public function test_only_one_active_financial_report_access_request_is_allowed_per_user(): void
    {
        $user = User::factory()->create([
            'role' => Role::User,
            'membership_status' => MembershipStatus::Approved,
        ]);
        $staff = User::factory()->create(['role' => Role::Admin]);

        $this->assertTrue($user->can('create', FinancialReportAccessRequest::class));

        $first = FinancialReportAccessRequest::factory()->create([
            'user_id' => $user->id,
            'status' => FinancialReportAccessStatus::Pending,
        ]);

        $this->assertFalse($user->can('create', FinancialReportAccessRequest::class));

        $this->expectException(QueryException::class);
        FinancialReportAccessRequest::factory()->create([
            'user_id' => $user->id,
            'status' => FinancialReportAccessStatus::Pending,
        ]);
    }

    public function test_user_can_create_new_request_after_previous_request_is_rejected(): void
    {
        $user = User::factory()->create([
            'role' => Role::User,
            'membership_status' => MembershipStatus::Approved,
        ]);
        $staff = User::factory()->create(['role' => Role::Admin]);

        $first = FinancialReportAccessRequest::factory()->create([
            'user_id' => $user->id,
            'status' => FinancialReportAccessStatus::Pending,
        ]);

        $first->update([
            'status' => FinancialReportAccessStatus::Rejected,
            'reviewed_by' => $staff->id,
            'reviewed_at' => now(),
            'admin_note' => 'Alasan kurang jelas.',
        ]);

        $this->assertTrue($user->can('create', FinancialReportAccessRequest::class));

        $second = FinancialReportAccessRequest::factory()->create([
            'user_id' => $user->id,
            'status' => FinancialReportAccessStatus::Pending,
        ]);

        $this->assertNotNull($second->id);
    }

    public function test_review_seeders_populate_sample_data(): void
    {
        Storage::fake('private');

        $this->seed(CoachedAreaSeeder::class);
        $this->seed(FinancialReportSeeder::class);

        $this->assertGreaterThanOrEqual(3, CoachedArea::count());
        $this->assertGreaterThanOrEqual(4, CoachedAreaUpdate::count());
        $this->assertGreaterThanOrEqual(4, FinancialReport::count());
    }
}
