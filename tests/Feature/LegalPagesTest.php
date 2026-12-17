<?php

use App\Models\Setting;
use Illuminate\Foundation\Testing\RefreshDatabase;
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
