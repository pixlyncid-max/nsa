<?php

namespace Tests\Feature;

use App\Enums\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Tests\TestCase;

class AboutMilestonesTest extends TestCase
{
    use RefreshDatabase;

    private User $superadmin;

    private User $admin;

    protected function setUp(): void
    {
        parent::setUp();

        Cache::flush();

        $this->superadmin = User::factory()->create(['role' => Role::Superadmin]);
        $this->admin = User::factory()->create(['role' => Role::Admin]);
    }

    public function test_superadmin_receives_default_about_milestones_in_teks_website(): void
    {
        $response = $this->actingAs($this->superadmin)
            ->get('/admin/teks-website/about');

        $response->assertStatus(200);
        $response->assertInertia(fn ($page) => $page
            ->component('Admin/SiteTexts/Index')
            ->has('aboutMilestones', 5)
        );
    }

    public function test_superadmin_can_add_and_remove_milestones_and_public_page_reflects_changes(): void
    {
        $sixItems = [
            ['id' => 'm-1', 'year' => '2018', 'title_id' => 'Awal Berdiri', 'desc_id' => 'Mulai di Samarinda', 'title_en' => 'Founded', 'desc_en' => 'Started in Samarinda'],
            ['id' => 'm-2', 'year' => '2019', 'title_id' => 'Badan Hukum', 'desc_id' => 'Resmi tercatat', 'title_en' => 'Legal Entity', 'desc_en' => 'Officially registered'],
            ['id' => 'm-3', 'year' => '2021', 'title_id' => 'Ekspansi', 'desc_id' => 'Jejaring daerah', 'title_en' => 'Expansion', 'desc_en' => 'Regional network'],
            ['id' => 'm-4', 'year' => '2023', 'title_id' => 'Digitalisasi', 'desc_id' => 'Portal anggota', 'title_en' => 'Digitalization', 'desc_en' => 'Member portal'],
            ['id' => 'm-5', 'year' => '2025', 'title_id' => 'Ekspor', 'desc_id' => 'Pasar internasional', 'title_en' => 'Export', 'desc_en' => 'International market'],
            ['id' => 'm-6', 'year' => '2026', 'title_id' => 'Program Baru 2026', 'desc_id' => 'Kemitraan kolam terpal', 'title_en' => 'New Program 2026', 'desc_en' => 'Tarpaulin pond partnership'],
        ];

        $this->actingAs($this->superadmin)
            ->post('/admin/teks-website/about/milestones', ['milestones' => $sixItems])
            ->assertRedirect();

        $this->get('/tentang-kami')
            ->assertStatus(200)
            ->assertInertia(fn ($page) => $page
                ->component('Public/About')
                ->has('milestones', 6)
                ->where('milestones.5.year', '2026')
                ->where('milestones.5.title', 'Program Baru 2026')
            );

        $this->get('/en/tentang-kami')
            ->assertStatus(200)
            ->assertInertia(fn ($page) => $page
                ->component('Public/About')
                ->has('milestones', 6)
                ->where('milestones.5.title', 'New Program 2026')
            );

        // Kurangi menjadi 2 kartu saja
        $twoItems = array_slice($sixItems, 0, 2);
        $this->actingAs($this->superadmin)
            ->post('/admin/teks-website/about/milestones', ['milestones' => $twoItems])
            ->assertRedirect();

        $this->get('/tentang-kami')
            ->assertStatus(200)
            ->assertInertia(fn ($page) => $page
                ->component('Public/About')
                ->has('milestones', 2)
            );
    }

    public function test_non_superadmin_cannot_update_about_milestones(): void
    {
        $this->actingAs($this->admin)
            ->post('/admin/teks-website/about/milestones', [
                'milestones' => [
                    ['year' => '2026', 'title_id' => 'Tes', 'desc_id' => 'Tes deskripsi'],
                ],
            ])
            ->assertForbidden();
    }
}
