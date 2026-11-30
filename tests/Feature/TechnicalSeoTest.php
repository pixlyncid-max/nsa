<?php

namespace Tests\Feature;

use App\Enums\PostType;
use App\Enums\ProductType;
use App\Models\ContentTranslation;
use App\Models\Post;
use App\Models\Product;
use App\Models\ProductCategory;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class TechnicalSeoTest extends TestCase
{
    use RefreshDatabase;

    public function test_untranslated_en_news_prevents_duplicate_canonical_and_is_excluded_from_sitemap(): void
    {
        $author = User::factory()->create();
        $news = Post::withoutEvents(fn () => Post::create([
            'type' => PostType::News,
            'author_id' => $author->id,
            'title' => 'Wujudkan Komitmen Kemitraan Empat Kolam Perikanan',
            'slug' => 'wujudkan-komitmen-kemitraan-empat-kolam',
            'excerpt' => 'Empat kolam perikanan swadaya berdiri di Bukit Pinang.',
            'body' => '<p>Isi berita Bahasa Indonesia.</p>',
            'status' => 'published',
            'published_at' => now(),
        ]));

        // Versi Indonesia tetap index, follow dengan self-canonical dan tanpa hreflang="en"
        $idRes = $this->withoutVite()->get('https://nsa.or.id/berita/'.$news->slug.'?utm_source=wa&fbclid=xyz');
        $idRes->assertOk();
        $idRes->assertSee('<meta name="robots" content="index, follow">', false);
        $idRes->assertSee('<link rel="canonical" href="https://nsa.or.id/berita/'.$news->slug.'">', false);
        $idRes->assertDontSee('hreflang="en"', false);
        $this->assertSame(1, substr_count($idRes->getContent(), 'rel="canonical"'));

        // Versi Inggris yang belum diterjemahkan: tetap 200 OK untuk UX, tapi noindex + canonical ke ID + tanpa hreflang
        $enRes = $this->withoutVite()->get('https://nsa.or.id/en/berita/'.$news->slug);
        $enRes->assertOk();
        $enRes->assertSee('<meta name="robots" content="noindex, follow">', false);
        $enRes->assertSee('<link rel="canonical" href="https://nsa.or.id/berita/'.$news->slug.'">', false);
        $enRes->assertDontSee('hreflang="en"', false);

        // Sitemap hanya memuat versi ID, tidak memuat /en/berita/... yang belum diterjemahkan
        $sitemap = $this->get('https://nsa.or.id/sitemap.xml');
        $sitemap->assertOk();
        $sitemap->assertSee('<loc>https://nsa.or.id/berita/'.$news->slug.'</loc>', false);
        $sitemap->assertDontSee('/en/berita/'.$news->slug, false);

        $postsSitemap = $this->get('https://nsa.or.id/sitemap-posts.xml');
        $postsSitemap->assertOk();
        $postsSitemap->assertSee('<loc>https://nsa.or.id/berita/'.$news->slug.'</loc>', false);
        $postsSitemap->assertDontSee('/en/berita/'.$news->slug, false);
    }

    public function test_translated_en_news_has_self_canonical_reciprocal_hreflang_and_appears_in_sitemap(): void
    {
        $author = User::factory()->create();
        $news = Post::withoutEvents(fn () => Post::create([
            'type' => PostType::News,
            'author_id' => $author->id,
            'title' => 'Empat Kolam Perikanan Berdiri di Bukit Pinang',
            'slug' => 'empat-kolam-bukit-pinang',
            'excerpt' => 'Ringkasan berita.',
            'body' => '<p>Isi berita lengkap.</p>',
            'status' => 'published',
            'published_at' => now(),
        ]));

        ContentTranslation::create([
            'translatable_type' => $news->getMorphClass(),
            'translatable_id' => $news->id,
            'field' => 'title',
            'locale' => 'en',
            'value' => 'Four Fish Ponds Built in Bukit Pinang',
            'source_hash' => hash('sha256', $news->title),
            'status' => ContentTranslation::STATUS_DONE,
            'is_manual' => false,
        ]);
        ContentTranslation::create([
            'translatable_type' => $news->getMorphClass(),
            'translatable_id' => $news->id,
            'field' => 'body',
            'locale' => 'en',
            'value' => '<p>Full translated English news content.</p>',
            'source_hash' => hash('sha256', $news->body),
            'status' => ContentTranslation::STATUS_DONE,
            'is_manual' => false,
        ]);

        // Versi ID: index, follow + self-canonical + reciprocal hreflang
        $idRes = $this->withoutVite()->get('https://nsa.or.id/berita/'.$news->slug);
        $idRes->assertOk();
        $idRes->assertSee('<meta name="robots" content="index, follow">', false);
        $idRes->assertSee('<link rel="canonical" href="https://nsa.or.id/berita/'.$news->slug.'">', false);
        $idRes->assertSee('<link rel="alternate" hreflang="id" href="https://nsa.or.id/berita/'.$news->slug.'">', false);
        $idRes->assertSee('<link rel="alternate" hreflang="en" href="https://nsa.or.id/en/berita/'.$news->slug.'">', false);
        $idRes->assertSee('<link rel="alternate" hreflang="x-default" href="https://nsa.or.id/berita/'.$news->slug.'">', false);

        // Versi EN: index, follow + self-canonical + reciprocal hreflang + judul Inggris
        $enRes = $this->withoutVite()->get('https://nsa.or.id/en/berita/'.$news->slug);
        $enRes->assertOk();
        $enRes->assertSee('<html lang="en">', false);
        $enRes->assertSee('<meta name="robots" content="index, follow">', false);
        $enRes->assertSee('<link rel="canonical" href="https://nsa.or.id/en/berita/'.$news->slug.'">', false);
        $enRes->assertSee('<link rel="alternate" hreflang="id" href="https://nsa.or.id/berita/'.$news->slug.'">', false);
        $enRes->assertSee('<link rel="alternate" hreflang="en" href="https://nsa.or.id/en/berita/'.$news->slug.'">', false);
        $enRes->assertSee('Four Fish Ponds Built in Bukit Pinang', false);

        // Sitemap memuat kedua versi ID & EN
        $sitemap = $this->get('https://nsa.or.id/sitemap.xml');
        $sitemap->assertOk();
        $sitemap->assertSee('<loc>https://nsa.or.id/berita/'.$news->slug.'</loc>', false);
        $sitemap->assertSee('<loc>https://nsa.or.id/en/berita/'.$news->slug.'</loc>', false);
    }

    public function test_canonical_always_normalizes_www_and_http_to_non_www_https_and_product_alias(): void
    {
        $category = ProductCategory::create([
            'name' => 'Pakan Ikan',
            'slug' => 'pakan-ikan',
            'group' => 'freshwater',
        ]);
        $product = Product::withoutEvents(fn () => Product::create([
            'category_id' => $category->id,
            'name' => 'Pakan Apung 781',
            'slug' => 'pakan-apung-781',
            'type' => ProductType::Physical,
            'description' => 'Pakan ikan berkualitas.',
            'price' => 150000,
            'stock' => 10,
            'is_active' => true,
        ]));

        // Simulasi akses via www & http tetap menghasilkan canonical, og:url, dan hreflang non-www HTTPS
        $homeWww = $this->withoutVite()->get('http://www.nsa.or.id/?utm_medium=social&gclid=999');
        $homeWww->assertOk();
        $homeWww->assertSee('<link rel="canonical" href="https://nsa.or.id/">', false);
        $homeWww->assertSee('<link rel="alternate" hreflang="id" href="https://nsa.or.id/">', false);
        $homeWww->assertSee('<meta property="og:url" content="https://nsa.or.id/">', false);

        // Rute alias /produk/{slug} harus mengarah canonical ke /produk/detail/{slug}
        $aliasRes = $this->withoutVite()->get('https://nsa.or.id/produk/'.$product->slug);
        $aliasRes->assertOk();
        $aliasRes->assertSee('<link rel="canonical" href="https://nsa.or.id/produk/detail/'.$product->slug.'">', false);
    }

    public function test_private_and_transactional_pages_emit_noindex_nofollow(): void
    {
        foreach (['/login', '/keranjang'] as $path) {
            $res = $this->withoutVite()->get('https://nsa.or.id'.$path);
            $res->assertOk();
            $res->assertSee('<meta name="robots" content="noindex, nofollow">', false);
            $res->assertDontSee('rel="canonical"', false);
        }
    }

    public function test_all_sitemaps_are_valid_xml_and_htaccess_and_robots_contain_required_rules(): void
    {
        foreach (['/sitemap_index.xml', '/sitemap.xml', '/sitemap-pages.xml', '/sitemap-posts.xml', '/sitemap-products.xml'] as $uri) {
            $res = $this->get('https://nsa.or.id'.$uri);
            $res->assertOk();
            $res->assertHeader('Content-Type', 'application/xml; charset=UTF-8');
            $xml = @simplexml_load_string($res->getContent());
            $this->assertNotFalse($xml, "Sitemap {$uri} bukan XML valid.");
            $this->assertStringNotContainsString('www.nsa.or.id', $res->getContent());
            $this->assertStringNotContainsString('/admin', $res->getContent());
            $this->assertStringNotContainsString('/anggota', $res->getContent());
        }

        $htaccess = file_get_contents(base_path('.htaccess'));
        $this->assertIsString($htaccess);
        $this->assertStringContainsString('RewriteCond %{HTTP_HOST} ^www\.nsa\.or\.id$ [NC]', $htaccess);
        $this->assertStringContainsString('RewriteRule ^ https://nsa.or.id%{REQUEST_URI} [R=301,L]', $htaccess);

        $robots = file_get_contents(base_path('robots.txt'));
        $this->assertIsString($robots);
        $this->assertStringContainsString('Allow: /', $robots);
        $this->assertStringContainsString('Disallow: /admin/', $robots);
        $this->assertStringContainsString('Disallow: /anggota/', $robots);
        $this->assertStringContainsString('Sitemap: https://nsa.or.id/sitemap_index.xml', $robots);
        $this->assertStringContainsString('Sitemap: https://nsa.or.id/sitemap.xml', $robots);
    }
}
