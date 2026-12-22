<?php

namespace Tests\Feature;

use App\Enums\CoachedAreaStatus;
use App\Enums\Role;
use App\Models\CoachedArea;
use App\Models\District;
use App\Models\Province;
use App\Models\Regency;
use App\Models\User;
use App\Models\Village;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class ReviewCoachedAreasTest extends TestCase
{
    use RefreshDatabase;

    public function test_public_coached_areas_filters_hierarchically_including_descendants(): void
    {
        $provA = Province::create(['id' => 32, 'name' => 'Jawa Barat', 'slug' => 'jawa-barat']);
        $regA = Regency::create(['id' => 3201, 'province_id' => 32, 'name' => 'Kab. Bogor', 'slug' => 'kab-bogor']);
        $distA = District::create(['id' => 320101, 'regency_id' => 3201, 'name' => 'Cibinong']);
        $villA = Village::create(['id' => 3201011001, 'district_id' => 320101, 'name' => 'Pakansari']);

        $provB = Province::create(['id' => 35, 'name' => 'Jawa Timur', 'slug' => 'jawa-timur']);

        CoachedArea::factory()->create([
            'title' => 'Tambak Pakansari',
            'slug' => 'tambak-pakansari',
            'village_id' => $villA->id,
            'is_published' => true,
        ]);

        CoachedArea::factory()->create([
            'title' => 'Tambak Jawa Timur',
            'slug' => 'tambak-jatim',
            'province_id' => $provB->id,
            'is_published' => true,
        ]);

        CoachedArea::factory()->unpublished()->create([
            'title' => 'Tambak Draf',
            'slug' => 'tambak-draf',
            'province_id' => $provA->id,
        ]);

        // Tanpa filter: tampilkan semua yang terbit (2)
        $this->get('/tinjau-kami/wilayah-binaan')
            ->assertStatus(200)
            ->assertInertia(fn ($page) => $page
                ->component('Public/Review/CoachedAreas')
                ->has('areas', 2)
            );

        // Filter Provinsi A: harus menemukan Tambak Pakansari (turunan desa) dan tidak menampilkan Jawa Timur atau Draf
        $this->get('/tinjau-kami/wilayah-binaan?province_id='.$provA->id)
            ->assertStatus(200)
            ->assertInertia(fn ($page) => $page
                ->component('Public/Review/CoachedAreas')
                ->has('areas', 1)
                ->where('areas.0.slug', 'tambak-pakansari')
            );

        // Filter Kabupaten A: tetap menemukan Tambak Pakansari
        $this->get('/tinjau-kami/wilayah-binaan?province_id='.$provA->id.'&regency_id='.$regA->id)
            ->assertStatus(200)
            ->assertInertia(fn ($page) => $page
                ->has('areas', 1)
                ->where('areas.0.slug', 'tambak-pakansari')
            );
    }

    public function test_public_coached_area_detail_renders_timeline_and_hides_unpublished(): void
    {
        $area = CoachedArea::factory()->create([
            'title' => 'Klaster Bioflok',
            'slug' => 'klaster-bioflok',
            'progress_percent' => 80,
            'is_published' => true,
        ]);

        $area->updates()->create([
            'date' => '2026-12-01',
            'title' => 'Instalasi Kolam Selesai',
            'note' => '10 kolam bundar terpasang.',
            'percent' => 80,
        ]);

        $draft = CoachedArea::factory()->unpublished()->create([
            'slug' => 'klaster-draf',
        ]);

        $this->get('/tinjau-kami/wilayah-binaan/'.$area->slug)
            ->assertStatus(200)
            ->assertInertia(fn ($page) => $page
                ->component('Public/Review/CoachedAreaShow')
                ->where('area.slug', 'klaster-bioflok')
                ->has('area.updates', 1)
            );

        $this->get('/en/tinjau-kami/wilayah-binaan/'.$area->slug)
            ->assertStatus(200)
            ->assertInertia(fn ($page) => $page
                ->component('Public/Review/CoachedAreaShow')
                ->where('area.title', '[EN] Klaster Bioflok')
            );

        $this->get('/tinjau-kami/wilayah-binaan/'.$draft->slug)
            ->assertStatus(404);
    }

    public function test_admin_can_crud_coached_area_upload_photos_and_add_updates(): void
    {
        Storage::fake('public');

        $admin = User::factory()->create(['role' => Role::Admin]);
        $user = User::factory()->create(['role' => Role::User]);

        $province = Province::create(['id' => 33, 'name' => 'Jawa Tengah', 'slug' => 'jawa-tengah']);
        $regency = Regency::create(['id' => 3301, 'province_id' => 33, 'name' => 'Kab. Cilacap', 'slug' => 'kab-cilacap']);

        $this->actingAs($user)
            ->get('/admin/wilayah-binaan')
            ->assertStatus(403);

        $cover = UploadedFile::fake()->image('cover.jpg', 800, 600);
        $gallery1 = UploadedFile::fake()->image('gal1.jpg', 800, 600);

        $this->actingAs($admin)
            ->post('/admin/wilayah-binaan', [
                'title' => 'Tambak Bandeng Cilacap',
                'summary' => 'Pendampingan tambak bandeng terpadu.',
                'description' => '<p>Detail pendampingan.</p>',
                'province_id' => $province->id,
                'regency_id' => $regency->id,
                'progress_percent' => 35,
                'status' => CoachedAreaStatus::Active->value,
                'cover' => $cover,
                'gallery_files' => [$gallery1],
                'is_published' => true,
            ])
            ->assertRedirect();

        $area = CoachedArea::where('title', 'Tambak Bandeng Cilacap')->firstOrFail();
        $this->assertNull($area->province_id);
        $this->assertSame($regency->id, $area->regency_id);
        $this->assertNotNull($area->cover);
        $this->assertCount(1, $area->gallery);
        Storage::disk('public')->assertExists($area->cover);
        Storage::disk('public')->assertExists($area->gallery[0]);

        // Tambah pembaruan progres (otomatis sinkron ke progress_percent)
        $this->actingAs($admin)
            ->post("/admin/wilayah-binaan/{$area->id}/updates", [
                'date' => '2026-12-10',
                'title' => 'Panen Parsial Tahap 1',
                'note' => 'Hasil panen sesuai target.',
                'percent' => 70,
            ])
            ->assertRedirect();

        $area->refresh();
        $this->assertSame(70, $area->progress_percent);
        $this->assertCount(1, $area->updates);

        // Hapus pembaruan
        $updateId = $area->updates->first()->id;
        $this->actingAs($admin)
            ->delete("/admin/wilayah-binaan/{$area->id}/updates/{$updateId}")
            ->assertRedirect();
        $this->assertCount(0, $area->fresh()->updates);

        // Hapus wilayah binaan
        $this->actingAs($admin)
            ->delete("/admin/wilayah-binaan/{$area->id}")
            ->assertRedirect();
        $this->assertDatabaseMissing('coached_areas', ['id' => $area->id]);
    }
}
