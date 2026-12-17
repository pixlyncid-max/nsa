<?php

use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

test('privacy policy and terms pages render in indonesian and english', function () {
    $this->get('/kebijakan-privasi')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->component('Public/Legal/Privacy'));

    $this->get('/en/kebijakan-privasi')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->component('Public/Legal/Privacy'));

    $this->get('/syarat-ketentuan')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->component('Public/Legal/Terms'));

    $this->get('/en/syarat-ketentuan')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->component('Public/Legal/Terms'));
});
