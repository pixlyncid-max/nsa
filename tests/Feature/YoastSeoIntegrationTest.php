<?php

namespace Tests\Feature;

use App\Enums\PostType;
use App\Enums\Role;
use App\Models\Post;
use App\Models\PostCategory;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class YoastSeoIntegrationTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_create_news_with_yoast_seo_and_sync_laravel_seo(): void
    {
        $admin = User::factory()->create(['role' => Role::Admin]);
        $category = PostCategory::create([
            'name' => 'Akuakultur',
            'slug' => 'akuakultur',
        ]);

        $response = $this->actingAs($admin)->post('/admin/pos', [
            'title' => 'Budidaya Ikan Air Tawar Berkelanjutan di Kalimantan',
            'seo_title' => 'Budidaya Ikan Air Tawar Berkelanjutan | NSA',
            'slug' => 'budidaya-ikan-air-tawar-kalimantan',
            'canonical_url' => 'https://nsa.or.id/berita/budidaya-ikan-air-tawar-kalimantan',
            'type' => 'news',
            'content_language' => 'id',
            'category_id' => $category->id,
            'tags' => 'budidaya ikan, akuakultur, kalimantan',
            'focus_keyphrase' => 'budidaya ikan air tawar',
            'related_keyphrases' => ['kolam bioflok', 'perikanan berkelanjutan'],
            'publisher_name' => 'Tim Redaksi NSA',
            'excerpt' => 'Panduan budidaya ikan air tawar berkelanjutan untuk pembudidaya.',
            'meta_description' => 'Pelajari praktik budidaya ikan air tawar berkelanjutan bersama Nusantara Sustainable Aquatic.',
            'body' => '<h2>Pendahuluan Budidaya Ikan Air Tawar</h2><p>Budidaya ikan air tawar menjadi pilar ketahanan pangan perikanan.</p>',
            'cover_alt' => 'Kolam budidaya ikan air tawar binaan NSA',
            'og_title' => 'OG Budidaya Ikan Air Tawar NSA',
            'og_description' => 'Deskripsi khusus Open Graph untuk WhatsApp dan Facebook.',
            'twitter_title' => 'Twitter Budidaya Ikan Air Tawar NSA',
            'twitter_description' => 'Deskripsi khusus X / Twitter.',
            'robots_index' => '1',
            'robots_follow' => '1',
            'robots_advanced' => 'max-image-preview:large, max-snippet:-1, max-video-preview:-1',
            'schema_type' => 'NewsArticle',
            'breadcrumb_title' => 'Budidaya Ikan Air Tawar',
            'seo_status' => 'green',
            'seo_score' => 85,
            'readability_status' => 'green',
            'readability_score' => 90,
            'seo_analyzer_version' => 'yoastseo-3.7.0',
            'status' => 'published',
        ]);

        $response->assertRedirect('/admin/pos');

        $post = Post::where('slug', 'budidaya-ikan-air-tawar-kalimantan')->firstOrFail();
        $this->assertSame('budidaya ikan air tawar', $post->focus_keyphrase);
        $this->assertSame(['kolam bioflok', 'perikanan berkelanjutan'], $post->related_keyphrases);
        $this->assertSame('green', $post->seo_status);
        $this->assertSame(85, $post->seo_score);
        $this->assertSame('NewsArticle', $post->schema_type);
        $this->assertNotNull($post->seo_analyzed_at);

        // Pastikan tabel morph `seo` milik ralphjsmit/laravel-seo ikut tersinkron
        $this->assertDatabaseHas('seo', [
            'model_type' => Post::class,
            'model_id' => $post->id,
            'title' => 'Budidaya Ikan Air Tawar Berkelanjutan | NSA',
            'canonical_url' => 'https://nsa.or.id/berita/budidaya-ikan-air-tawar-kalimantan',
        ]);
    }

    public function test_regular_user_cannot_access_keyphrase_check_or_admin_posts(): void
    {
        $user = User::factory()->create(['role' => Role::User]);

        $this->actingAs($user)
            ->postJson('/admin/pos/cek-keyphrase', ['keyphrase' => 'budidaya ikan'])
            ->assertStatus(403);

        $this->actingAs($user)
            ->get('/admin/pos')
            ->assertStatus(403);
    }

    public function test_keyphrase_check_detects_duplicates_and_excludes_current_post(): void
    {
        $superadmin = User::factory()->create(['role' => Role::Superadmin]);

        $existing = Post::create([
            'type' => PostType::Article,
            'content_language' => 'id',
            'author_id' => $superadmin->id,
            'title' => 'Panduan Bioflok Nila',
            'slug' => 'panduan-bioflok-nila',
            'body' => '<p>Konten bioflok nila.</p>',
            'focus_keyphrase' => 'Budidaya Ikan Nila',
            'status' => 'published',
            'published_at' => now(),
        ]);

        // Cek untuk post baru (tanpa exclude_id) -> terdeteksi
        $resNew = $this->actingAs($superadmin)
            ->postJson('/admin/pos/cek-keyphrase', [
                'keyphrase' => 'budidaya ikan nila',
            ])
            ->assertOk();

        $resNew->assertJson([
            'used' => true,
            'count' => 1,
        ]);

        // Cek sambil mengedit post yang sama (exclude_id = $existing->id) -> tidak dianggap duplikat
        $resEdit = $this->actingAs($superadmin)
            ->postJson('/admin/pos/cek-keyphrase', [
                'keyphrase' => 'budidaya ikan nila',
                'exclude_id' => $existing->id,
            ])
            ->assertOk();

        $resEdit->assertJson([
            'used' => false,
            'count' => 0,
        ]);
    }

    public function test_legacy_posts_without_seo_fields_still_render_in_admin_and_public(): void
    {
        $admin = User::factory()->create(['role' => Role::Admin]);

        $legacy = Post::create([
            'type' => PostType::Article,
            'author_id' => $admin->id,
            'title' => 'Artikel Lama Tanpa SEO',
            'slug' => 'artikel-lama-tanpa-seo',
            'body' => '<p>Isi artikel lama yang masih valid.</p>',
            'status' => 'published',
            'published_at' => now()->subDays(10),
        ]);

        $this->actingAs($admin)
            ->get("/admin/pos/{$legacy->id}/edit")
            ->assertOk();

        $publicRes = $this->get("/artikel/{$legacy->slug}")->assertOk();
        $html = $publicRes->getContent();

        $this->assertStringContainsString('<title inertia>Artikel Lama Tanpa SEO | NSA</title>', $html);
        $this->assertSame(1, substr_count($html, '<link rel="canonical"'));
        $this->assertSame(1, substr_count($html, '<meta name="description"'));
    }

    public function test_public_html_renders_metadata_and_json_ld_without_duplicates(): void
    {
        $admin = User::factory()->create(['role' => Role::Admin]);

        $post = Post::create([
            'type' => PostType::News,
            'content_language' => 'id',
            'author_id' => $admin->id,
            'publisher_name' => 'Tim Redaksi NSA',
            'title' => 'Panen Raya Udang Vaname',
            'seo_title' => 'Panen Raya Udang Vaname Berkelanjutan',
            'slug' => 'panen-raya-udang-vaname',
            'meta_description' => 'Laporan panen raya udang vaname ramah lingkungan di Sulawesi.',
            'og_title' => 'OG Panen Udang Vaname',
            'twitter_title' => 'Twitter Panen Udang Vaname',
            'body' => '<p>Panen raya berjalan lancar.</p>',
            'schema_type' => 'NewsArticle',
            'breadcrumb_title' => 'Panen Udang Vaname',
            'robots_index' => true,
            'robots_follow' => true,
            'status' => 'published',
            'published_at' => now()->subHours(2),
        ]);

        $res = $this->get("/berita/{$post->slug}")->assertOk();
        $html = $res->getContent();

        $this->assertSame(1, substr_count($html, '<title '));
        $this->assertSame(1, substr_count($html, '<link rel="canonical"'));
        $this->assertSame(1, substr_count($html, '<meta name="description"'));
        $this->assertStringContainsString('property="og:title" content="OG Panen Udang Vaname"', $html);
        $this->assertStringContainsString('name="twitter:title" content="Twitter Panen Udang Vaname"', $html);
        $this->assertStringContainsString('"@type":"NewsArticle"', $html);
        $this->assertStringContainsString('"@type":"BreadcrumbList"', $html);
        $this->assertStringContainsString('+08:00', $html);
    }

    public function test_noindex_post_is_excluded_from_sitemaps_and_news_sitemap_respects_48h_window(): void
    {
        $admin = User::factory()->create(['role' => Role::Admin]);

        $freshNews = Post::create([
            'type' => PostType::News,
            'content_language' => 'id',
            'author_id' => $admin->id,
            'title' => 'Berita Terbaru 48 Jam',
            'slug' => 'berita-terbaru-48-jam',
            'body' => '<p>Konten berita terbaru.</p>',
            'robots_index' => true,
            'status' => 'published',
            'published_at' => now()->subHours(5),
        ]);

        $oldNews = Post::create([
            'type' => PostType::News,
            'content_language' => 'id',
            'author_id' => $admin->id,
            'title' => 'Berita Lama Lewat 48 Jam',
            'slug' => 'berita-lama-lewat-48-jam',
            'body' => '<p>Konten berita lama.</p>',
            'robots_index' => true,
            'status' => 'published',
            'published_at' => now()->subHours(72),
        ]);

        $noindexNews = Post::create([
            'type' => PostType::News,
            'content_language' => 'id',
            'author_id' => $admin->id,
            'title' => 'Berita Noindex',
            'slug' => 'berita-noindex',
            'body' => '<p>Tidak boleh masuk sitemap.</p>',
            'robots_index' => false,
            'status' => 'published',
            'published_at' => now()->subHours(1),
        ]);

        $newsSitemap = $this->get('/news-sitemap.xml')->assertOk()->getContent();
        $this->assertStringContainsString($freshNews->slug, $newsSitemap);
        $this->assertStringNotContainsString($oldNews->slug, $newsSitemap);
        $this->assertStringNotContainsString($noindexNews->slug, $newsSitemap);

        $postsSitemap = $this->get('/sitemap-posts.xml')->assertOk()->getContent();
        $this->assertStringContainsString($freshNews->slug, $postsSitemap);
        $this->assertStringContainsString($oldNews->slug, $postsSitemap);
        $this->assertStringNotContainsString($noindexNews->slug, $postsSitemap);
    }

    public function test_admin_posts_index_filters_by_seo_status(): void
    {
        $admin = User::factory()->create(['role' => Role::Admin]);

        Post::create([
            'type' => PostType::Article,
            'author_id' => $admin->id,
            'title' => 'Artikel Hijau',
            'slug' => 'artikel-hijau',
            'body' => '<p>Konten.</p>',
            'seo_status' => 'green',
            'status' => 'published',
            'published_at' => now(),
        ]);

        Post::create([
            'type' => PostType::Article,
            'author_id' => $admin->id,
            'title' => 'Artikel Merah',
            'slug' => 'artikel-merah',
            'body' => '<p>Konten.</p>',
            'seo_status' => 'red',
            'status' => 'published',
            'published_at' => now(),
        ]);

        $res = $this->actingAs($admin)->get('/admin/pos?seo_status=green')->assertOk();
        $props = $res->viewData('page')['props'] ?? [];
        $titles = collect($props['posts']['data'] ?? [])->pluck('title')->all();

        $this->assertContains('Artikel Hijau', $titles);
        $this->assertNotContains('Artikel Merah', $titles);
    }
}
