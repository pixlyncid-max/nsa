<?php

namespace Tests\Feature;

use App\Enums\PostType;
use App\Enums\Role;
use App\Models\ContentTranslation;
use App\Models\Post;
use App\Models\PostCategory;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class GoogleNewsSeoTest extends TestCase
{
    use RefreshDatabase;

    public function test_empty_news_sitemap_returns_valid_xml_without_fake_entries(): void
    {
        $res = $this->get('https://nsa.or.id/news-sitemap.xml');
        $res->assertOk();
        $this->assertStringContainsString('application/xml', (string) $res->headers->get('Content-Type'));

        $xml = simplexml_load_string($res->getContent());
        $this->assertNotFalse($xml);
        $this->assertCount(0, $xml->url ?? []);
    }

    public function test_news_sitemap_filters_48h_published_news_escapes_xml_and_handles_withdrawal(): void
    {
        $author = User::factory()->create();

        $recentNews = Post::withoutEvents(fn () => Post::create([
            'type' => PostType::News,
            'content_language' => 'id',
            'author_id' => $author->id,
            'title' => 'Panen Perdana & Kolaborasi Nelayan <Samarinda>',
            'slug' => 'panen-perdana-kolaborasi-nelayan',
            'excerpt' => 'Ringkasan panen perdana.',
            'body' => '<p>Isi berita panen perdana.</p>',
            'status' => 'published',
            'published_at' => now()->subHours(6),
        ]));

        $oldNews = Post::withoutEvents(fn () => Post::create([
            'type' => PostType::News,
            'author_id' => $author->id,
            'title' => 'Berita Lama Lebih Dari 48 Jam',
            'slug' => 'berita-lama-48-jam',
            'body' => '<p>Berita lama.</p>',
            'status' => 'published',
            'published_at' => now()->subHours(49),
        ]));

        $draftNews = Post::withoutEvents(fn () => Post::create([
            'type' => PostType::News,
            'author_id' => $author->id,
            'title' => 'Berita Draf',
            'slug' => 'berita-draf',
            'body' => '<p>Draf.</p>',
            'status' => 'draft',
            'published_at' => null,
        ]));

        $scheduledNews = Post::withoutEvents(fn () => Post::create([
            'type' => PostType::News,
            'author_id' => $author->id,
            'title' => 'Berita Terjadwal Besok',
            'slug' => 'berita-terjadwal-besok',
            'body' => '<p>Terjadwal.</p>',
            'status' => 'scheduled',
            'published_at' => now()->addHours(12),
        ]));

        $eduArticle = Post::withoutEvents(fn () => Post::create([
            'type' => PostType::Article,
            'author_id' => $author->id,
            'title' => 'Panduan Budidaya Lele Bioflok',
            'slug' => 'panduan-budidaya-lele-bioflok',
            'body' => '<p>Artikel edukasi.</p>',
            'status' => 'published',
            'published_at' => now()->subHours(2),
        ]));

        $res = $this->get('https://nsa.or.id/news-sitemap.xml');
        $res->assertOk();
        $content = $res->getContent();

        $xml = simplexml_load_string($content);
        $this->assertNotFalse($xml);

        $res->assertSee('https://nsa.or.id/berita/'.$recentNews->slug, false);
        $res->assertSee('<news:name>Nusantara Sustainable Aquatic</news:name>', false);
        $res->assertSee('<news:language>id</news:language>', false);
        $res->assertSee('+08:00</news:publication_date>', false);
        $res->assertSee('Panen Perdana &amp; Kolaborasi Nelayan &lt;Samarinda&gt;', false);

        $res->assertDontSee($oldNews->slug, false);
        $res->assertDontSee($draftNews->slug, false);
        $res->assertDontSee($scheduledNews->slug, false);
        $res->assertDontSee($eduArticle->slug, false);

        // Berita > 48 jam tetap ada di website & sitemap utama
        $this->withoutVite()->get('https://nsa.or.id/berita/'.$oldNews->slug)->assertOk();
        $this->get('https://nsa.or.id/sitemap.xml')->assertSee($oldNews->slug, false);

        // Penarikan berita (ubah ke draft) langsung menghapus dari news-sitemap.xml
        $recentNews->update(['status' => 'draft']);
        $afterWithdraw = $this->get('https://nsa.or.id/news-sitemap.xml');
        $afterWithdraw->assertOk();
        $afterWithdraw->assertDontSee($recentNews->slug, false);
    }

    public function test_news_sitemap_includes_en_version_only_when_translated(): void
    {
        $author = User::factory()->create();
        $news = Post::withoutEvents(fn () => Post::create([
            'type' => PostType::News,
            'content_language' => 'id',
            'author_id' => $author->id,
            'title' => 'Berita Nasional Akuakultur',
            'slug' => 'berita-nasional-akuakultur',
            'body' => '<p>Konten Indonesia.</p>',
            'status' => 'published',
            'published_at' => now()->subHour(),
        ]));

        $resBefore = $this->get('https://nsa.or.id/news-sitemap.xml');
        $resBefore->assertDontSee('/en/berita/'.$news->slug, false);

        ContentTranslation::create([
            'translatable_type' => $news->getMorphClass(),
            'translatable_id' => $news->id,
            'field' => 'title',
            'locale' => 'en',
            'value' => 'National Aquaculture News',
            'source_hash' => hash('sha256', $news->title),
            'status' => ContentTranslation::STATUS_DONE,
            'is_manual' => false,
        ]);
        ContentTranslation::create([
            'translatable_type' => $news->getMorphClass(),
            'translatable_id' => $news->id,
            'field' => 'body',
            'locale' => 'en',
            'value' => '<p>English content.</p>',
            'source_hash' => hash('sha256', $news->body),
            'status' => ContentTranslation::STATUS_DONE,
            'is_manual' => false,
        ]);

        $resAfter = $this->get('https://nsa.or.id/news-sitemap.xml');
        $resAfter->assertSee('https://nsa.or.id/en/berita/'.$news->slug, false);
        $resAfter->assertSee('<news:language>en</news:language>', false);
        $resAfter->assertSee('<news:title>National Aquaculture News</news:title>', false);
    }

    public function test_news_detail_renders_news_article_breadcrumb_and_og_article_tags(): void
    {
        $author = User::factory()->create();
        $category = PostCategory::create(['name' => 'Kemitraan', 'slug' => 'kemitraan']);

        $news = Post::withoutEvents(fn () => Post::create([
            'type' => PostType::News,
            'content_language' => 'id',
            'category_id' => $category->id,
            'tags' => 'kemitraan, budidaya, samarinda',
            'author_id' => $author->id,
            'publisher_name' => 'Budi Santoso',
            'seo_title' => 'Empat Kolam Kemitraan Berdiri di Samarinda',
            'title' => 'Wujudkan Komitmen Kemitraan Empat Kolam di Samarinda',
            'slug' => 'empat-kolam-kemitraan-samarinda',
            'excerpt' => 'Empat kolam swadaya dibangun bersama pembudidaya.',
            'meta_description' => 'Empat kolam swadaya dibangun bersama pembudidaya di Samarinda.',
            'body' => '<p>Isi lengkap berita kemitraan kolam perikanan di Samarinda.</p>',
            'status' => 'published',
            'published_at' => now()->subHours(3),
        ]));

        $res = $this->withoutVite()->get('https://nsa.or.id/berita/'.$news->slug);
        $res->assertOk();

        $html = $res->getContent();
        $this->assertStringContainsString('"@type":"NewsArticle"', $html);
        $this->assertStringContainsString('"@type":"BreadcrumbList"', $html);
        $this->assertStringContainsString('"inLanguage":"id-ID"', $html);
        $this->assertStringContainsString('"isAccessibleForFree":true', $html);
        $this->assertStringContainsString('"articleSection":"Kemitraan"', $html);
        $this->assertStringContainsString('<meta property="article:published_time"', $html);
        $this->assertStringContainsString('<meta property="article:section" content="Kemitraan">', $html);
        $this->assertStringContainsString('<meta property="article:tag" content="kemitraan">', $html);
        $this->assertStringContainsString('max-image-preview:large, max-snippet:-1, max-video-preview:-1', $html);

        // Berita tidak ditemukan mengembalikan 404
        $this->withoutVite()->get('https://nsa.or.id/berita/slug-tidak-ada')->assertNotFound();
    }

    public function test_robots_txt_contains_news_sitemap_and_admin_stores_seo_fields(): void
    {
        $robots = file_get_contents(public_path('robots.txt'));
        $this->assertIsString($robots);
        $this->assertStringContainsString('Sitemap: https://nsa.or.id/news-sitemap.xml', $robots);

        $admin = User::factory()->create(['role' => Role::Admin]);
        $res = $this->actingAs($admin)->post('/admin/pos', [
            'title' => 'Berita Uji SEO Admin',
            'seo_title' => 'Judul SEO Kustom',
            'meta_description' => 'Deskripsi meta kustom untuk Google Search.',
            'type' => 'news',
            'content_language' => 'id',
            'tags' => 'akuakultur, nsa',
            'publisher_name' => 'Tim Redaksi NSA',
            'source_name' => 'Humas NSA',
            'source_url' => 'https://nsa.or.id',
            'body' => '<p>Isi berita uji coba.</p>',
            'cover_alt' => 'Kolam ikan NSA',
            'cover_caption' => 'Kegiatan panen ikan',
            'cover_credit' => 'Dok. NSA',
            'status' => 'published',
        ]);

        $res->assertRedirect(route('admin.posts.index'));
        $this->assertDatabaseHas('posts', [
            'title' => 'Berita Uji SEO Admin',
            'seo_title' => 'Judul SEO Kustom',
            'tags' => 'akuakultur, nsa',
            'cover_alt' => 'Kolam ikan NSA',
            'source_name' => 'Humas NSA',
        ]);
    }
}
