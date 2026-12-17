<?php

use App\Enums\Role;
use App\Models\Setting;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

test('privacy policy and terms pages render in indonesian and english', function () {
    $this->get('/kebijakan-privasi')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Public/Legal/Privacy')
            ->has('content')
        );

    $this->get('/en/kebijakan-privasi')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->component('Public/Legal/Privacy'));

    $this->get('/syarat-ketentuan')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Public/Legal/Terms')
            ->has('content')
        );

    $this->get('/en/syarat-ketentuan')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->component('Public/Legal/Terms'));
});

test('privacy policy and terms pages sync with cms settings content', function () {
    Setting::set('privacy_policy_content', '<ol><li><strong>Privasi Baru</strong></li></ol>');
    Setting::set('privacy_policy_content_en', '<ol><li><strong>New Privacy</strong></li></ol>');
    Setting::set('terms_content', '<ol><li><strong>Syarat Baru</strong></li></ol>');
    Setting::set('terms_content_en', '<ol><li><strong>New Terms</strong></li></ol>');

    $this->get('/kebijakan-privasi')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('content', '<ol><li><strong>Privasi Baru</strong></li></ol>')
        );

    $this->get('/en/kebijakan-privasi')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('content', '<ol><li><strong>New Privacy</strong></li></ol>')
        );

    $this->get('/syarat-ketentuan')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('content', '<ol><li><strong>Syarat Baru</strong></li></ol>')
        );

    $this->get('/en/syarat-ketentuan')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('content', '<ol><li><strong>New Terms</strong></li></ol>')
        );
});

test('superadmin can auto-translate custom indonesian legal html to english', function () {
    $superadmin = User::factory()->create(['role' => Role::Superadmin]);

    Http::fake([
        'translate.googleapis.com/*' => Http::response([
            [
                ['Custom Privacy Policy', 'Kebijakan Privasi Khusus', null, null, 1],
            ],
        ], 200),
    ]);

    $response = $this->actingAs($superadmin)
        ->postJson('/admin/pengaturan/terjemahkan-legal', [
            'content' => '<ol><li><strong>Kebijakan Privasi Khusus</strong></li></ol>',
        ]);

    $response->assertOk()
        ->assertJson([
            'translated' => '<ol><li><strong>Custom Privacy Policy</strong></li></ol>',
        ]);
});
