<?php

use App\Enums\Role;
use App\Models\ActivityPhoto;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

test('admin and superadmin can manage activity photos', function () {
    Storage::fake('public');

    $admin = User::factory()->create(['role' => Role::Admin]);
    $superadmin = User::factory()->create(['role' => Role::Superadmin]);
    $member = User::factory()->create(['role' => Role::User]);

    // Member tidak boleh mengakses CMS Foto / Gambar Kegiatan
    $this->actingAs($member)
        ->get('/admin/foto-kegiatan')
        ->assertForbidden();

    // Admin dapat mengakses dan menambahkan foto kegiatan
    $this->actingAs($admin)
        ->get('/admin/foto-kegiatan')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->component('Admin/ActivityPhotos/Index'));

    $file = UploadedFile::fake()->image('panen.jpg', 800, 600);

    $this->actingAs($admin)
        ->post('/admin/foto-kegiatan', [
            'title' => 'Panen Raya Nila',
            'location' => 'Samarinda',
            'activity_date' => '2026-12-10',
            'caption' => 'Kegiatan panen bersama anggota.',
            'sort_order' => 1,
            'is_active' => true,
            'image' => $file,
        ])
        ->assertRedirect();

    $photo = ActivityPhoto::firstOrFail();
    expect($photo->title)->toBe('Panen Raya Nila');
    Storage::disk('public')->assertExists($photo->image_path);

    // Superadmin dapat memperbarui dan menghapus foto kegiatan
    $this->actingAs($superadmin)
        ->put("/admin/foto-kegiatan/{$photo->id}", [
            'title' => 'Panen Raya Nila Merah',
            'location' => 'Kutai Kartanegara',
            'is_active' => true,
            'sort_order' => 2,
        ])
        ->assertRedirect();

    expect($photo->fresh()->title)->toBe('Panen Raya Nila Merah');

    $this->actingAs($superadmin)
        ->delete("/admin/foto-kegiatan/{$photo->id}")
        ->assertRedirect();

    expect(ActivityPhoto::count())->toBe(0);
    Storage::disk('public')->assertMissing($photo->image_path);
});

test('public articles and news pages receive active activity photos only', function () {
    Storage::fake('public');

    ActivityPhoto::create([
        'title' => 'Kegiatan Aktif',
        'image_path' => 'activity-photos/aktif.jpg',
        'is_active' => true,
        'sort_order' => 1,
    ]);

    ActivityPhoto::create([
        'title' => 'Kegiatan Draft',
        'image_path' => 'activity-photos/draft.jpg',
        'is_active' => false,
        'sort_order' => 2,
    ]);

    $this->get('/berita')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Public/Post/Index')
            ->has('activityPhotos', 1)
            ->where('activityPhotos.0.title', 'Kegiatan Aktif')
        );

    $this->get('/artikel')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Public/Post/Index')
            ->has('activityPhotos', 1)
        );
});
