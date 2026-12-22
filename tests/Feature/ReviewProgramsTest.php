<?php

namespace Tests\Feature;

use App\Enums\MembershipStatus;
use App\Enums\ProgramCategory;
use App\Enums\Role;
use App\Models\Program;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ReviewProgramsTest extends TestCase
{
    use RefreshDatabase;

    public function test_programs_list_renders_only_public_published_and_filters_by_category(): void
    {
        Program::factory()->create([
            'title' => 'Pelatihan Bioflok',
            'slug' => 'pelatihan-bioflok',
            'category' => ProgramCategory::Pelatihan,
            'status' => 'published',
            'is_public' => true,
        ]);

        Program::factory()->create([
            'title' => 'Pendampingan CBIB',
            'slug' => 'pendampingan-cbib',
            'category' => ProgramCategory::Pendampingan,
            'status' => 'published',
            'is_public' => true,
        ]);

        Program::factory()->create([
            'title' => 'Program Internal',
            'slug' => 'program-internal',
            'category' => ProgramCategory::Pelatihan,
            'status' => 'published',
            'is_public' => false,
        ]);

        Program::factory()->create([
            'title' => 'Program Draf',
            'slug' => 'program-draf',
            'category' => ProgramCategory::Pelatihan,
            'status' => 'draft',
            'is_public' => true,
        ]);

        $this->get('/tinjau-kami/program-kerja')
            ->assertStatus(200)
            ->assertInertia(fn ($page) => $page
                ->component('Public/Review/Programs')
                ->has('programs', 2)
                ->where('activeCategory', null)
            );

        $this->get('/tinjau-kami/program-kerja?category=pelatihan')
            ->assertStatus(200)
            ->assertInertia(fn ($page) => $page
                ->component('Public/Review/Programs')
                ->has('programs', 1)
                ->where('programs.0.slug', 'pelatihan-bioflok')
                ->where('activeCategory', 'pelatihan')
            );
    }

    public function test_program_detail_renders_localized_and_enforces_visibility(): void
    {
        $publicProgram = Program::factory()->create([
            'title' => 'Pelatihan Kualitas Air',
            'slug' => 'pelatihan-kualitas-air',
            'category' => ProgramCategory::Pelatihan,
            'status' => 'published',
            'is_public' => true,
        ]);

        $draftProgram = Program::factory()->create([
            'slug' => 'draf-rahasia',
            'status' => 'draft',
            'is_public' => true,
        ]);

        $this->get('/tinjau-kami/program-kerja/'.$publicProgram->slug)
            ->assertStatus(200)
            ->assertInertia(fn ($page) => $page
                ->component('Public/Review/ProgramShow')
                ->where('program.slug', $publicProgram->slug)
            );

        $this->get('/en/tinjau-kami/program-kerja/'.$publicProgram->slug)
            ->assertStatus(200)
            ->assertInertia(fn ($page) => $page
                ->component('Public/Review/ProgramShow')
                ->where('program.title', '[EN] Pelatihan Kualitas Air')
            );

        $this->get('/tinjau-kami/program-kerja/'.$draftProgram->slug)
            ->assertStatus(404);
    }

    public function test_old_program_route_redirects_301_to_new_localized_route(): void
    {
        $program = Program::factory()->create([
            'slug' => 'program-lama-uji',
            'status' => 'published',
            'is_public' => true,
        ]);

        $this->get('/program/'.$program->slug)
            ->assertStatus(301)
            ->assertRedirect('/tinjau-kami/program-kerja/'.$program->slug);

        $this->get('/en/program/'.$program->slug)
            ->assertStatus(301)
            ->assertRedirect('/en/tinjau-kami/program-kerja/'.$program->slug);
    }

    public function test_approved_member_can_register_via_new_program_route(): void
    {
        $member = User::factory()->create([
            'role' => Role::User,
            'membership_status' => MembershipStatus::Approved,
        ]);

        $program = Program::factory()->create([
            'slug' => 'program-anggota-uji',
            'status' => 'published',
            'is_public' => true,
        ]);

        $this->actingAs($member)
            ->post('/tinjau-kami/program-kerja/'.$program->slug.'/daftar')
            ->assertRedirect();

        $this->assertDatabaseHas('program_registrations', [
            'program_id' => $program->id,
            'user_id' => $member->id,
        ]);
    }

    public function test_about_page_shows_at_most_four_featured_programs_preview(): void
    {
        Program::factory()->count(6)->create([
            'status' => 'published',
            'is_public' => true,
        ]);

        $this->get('/tentang-kami')
            ->assertStatus(200)
            ->assertInertia(fn ($page) => $page
                ->component('Public/About')
                ->has('programs', 4)
            );
    }

    public function test_home_page_syncs_featured_programs_with_database(): void
    {
        $this->get('/')
            ->assertStatus(200)
            ->assertInertia(fn ($page) => $page
                ->component('Public/Home')
                ->has('featuredPrograms', 0)
            );

        Program::factory()->count(5)->create([
            'status' => 'published',
            'is_public' => true,
        ]);

        $this->get('/')
            ->assertStatus(200)
            ->assertInertia(fn ($page) => $page
                ->component('Public/Home')
                ->has('featuredPrograms', 3)
            );
    }
}
