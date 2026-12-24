<?php

namespace Tests\Feature;

use App\Enums\PostType;
use App\Enums\ProductType;
use App\Enums\ProgramCategory;
use App\Models\ContentTranslation;
use App\Models\Post;
use App\Models\Product;
use App\Models\ProductCategory;
use App\Models\Program;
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
        $idRes->assertSee('<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1">', false);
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
        $idRes->assertSee('<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1">', false);
        $idRes->assertSee('<link rel="canonical" href="https://nsa.or.id/berita/'.$news->slug.'">', false);
        $idRes->assertSee('<link rel="alternate" hreflang="id" href="https://nsa.or.id/berita/'.$news->slug.'">', false);
        $idRes->assertSee('<link rel="alternate" hreflang="en" href="https://nsa.or.id/en/berita/'.$news->slug.'">', false);
        $idRes->assertSee('<link rel="alternate" hreflang="x-default" href="https://nsa.or.id/berita/'.$news->slug.'">', false);

        // Versi EN: index, follow + self-canonical + reciprocal hreflang + judul Inggris
        $enRes = $this->withoutVite()->get('https://nsa.or.id/en/berita/'.$news->slug);
        $enRes->assertOk();
        $enRes->assertSee('<html lang="en">', false);
        $enRes->assertSee('<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1">', false);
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

    public function test_sitemap_index_excludes_empty_sub_sitemaps_and_uses_real_content_lastmod(): void
    {
        // Tanpa post & produk: hanya sitemap-pages.xml yang muncul di sitemap_index.xml
        $emptyIndex = $this->get('https://nsa.or.id/sitemap_index.xml');
        $emptyIndex->assertOk();
        $emptyIndex->assertSee('https://nsa.or.id/sitemap-pages.xml', false);
        $emptyIndex->assertDontSee('sitemap-posts.xml', false);
        $emptyIndex->assertDontSee('sitemap-products.xml', false);

        // Produk non-aktif tidak memunculkan sitemap-products.xml
        $category = ProductCategory::create([
            'name' => 'Pakan Ikan',
            'slug' => 'pakan-ikan',
            'group' => 'freshwater',
        ]);
        $inactiveProduct = Product::withoutEvents(fn () => Product::create([
            'category_id' => $category->id,
            'name' => 'Produk Draft',
            'slug' => 'produk-draft',
            'type' => ProductType::Physical,
            'description' => 'Draft.',
            'price' => 10000,
            'stock' => 5,
            'is_active' => false,
        ]));

        $this->get('https://nsa.or.id/sitemap_index.xml')
            ->assertOk()
            ->assertDontSee('sitemap-products.xml', false);

        // Aktifkan produk dengan updated_at spesifik: sitemap-products.xml otomatis masuk dengan lastmod akurat
        $fixedTime = now()->subDays(5)->startOfSecond();
        $inactiveProduct->forceFill([
            'is_active' => true,
            'updated_at' => $fixedTime,
        ])->saveQuietly();

        $withProductIndex = $this->get('https://nsa.or.id/sitemap_index.xml');
        $withProductIndex->assertOk();
        $withProductIndex->assertSee('https://nsa.or.id/sitemap-products.xml', false);
        $withProductIndex->assertSee('<lastmod>'.$fixedTime->toAtomString().'</lastmod>', false);
    }

    public function test_all_sitemap_urls_are_unique_http_200_indexable_canonical_and_not_blocked(): void
    {
        $author = User::factory()->create();
        $post = Post::withoutEvents(fn () => Post::create([
            'type' => PostType::News,
            'author_id' => $author->id,
            'title' => 'Berita Uji SEO Teknis',
            'slug' => 'berita-uji-seo-teknis',
            'excerpt' => 'Ringkasan berita uji.',
            'body' => '<p>Konten berita uji.</p>',
            'status' => 'published',
            'published_at' => now()->subDay(),
        ]));

        $category = ProductCategory::create([
            'name' => 'Benih Ikan',
            'slug' => 'benih-ikan',
            'group' => 'freshwater',
        ]);
        $product = Product::withoutEvents(fn () => Product::create([
            'category_id' => $category->id,
            'name' => 'Benih Nila Unggul',
            'slug' => 'benih-nila-unggul',
            'type' => ProductType::Physical,
            'description' => 'Benih nila sehat.',
            'price' => 50000,
            'stock' => 100,
            'is_active' => true,
        ]));

        ContentTranslation::create([
            'translatable_type' => $product->getMorphClass(),
            'translatable_id' => $product->id,
            'field' => 'name',
            'locale' => 'en',
            'value' => 'Superior Tilapia Seed',
            'source_hash' => hash('sha256', $product->name),
            'status' => ContentTranslation::STATUS_DONE,
            'is_manual' => false,
        ]);

        // Ambil daftar sub-sitemap dari sitemap_index.xml
        $indexRes = $this->get('https://nsa.or.id/sitemap_index.xml');
        $indexRes->assertOk();
        $indexXml = simplexml_load_string($indexRes->getContent());
        $this->assertNotFalse($indexXml);

        $subSitemapUrls = [];
        foreach ($indexXml->sitemap as $sm) {
            $subSitemapUrls[] = (string) $sm->loc;
        }
        $this->assertContains('https://nsa.or.id/sitemap-pages.xml', $subSitemapUrls);
        $this->assertContains('https://nsa.or.id/sitemap-posts.xml', $subSitemapUrls);
        $this->assertContains('https://nsa.or.id/sitemap-products.xml', $subSitemapUrls);

        // Baca aturan Disallow dari robots.txt
        $robotsLines = file(base_path('robots.txt'), FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) ?: [];
        $disallowedPrefixes = [];
        foreach ($robotsLines as $line) {
            if (str_starts_with($line, 'Disallow:')) {
                $disallowedPrefixes[] = trim(substr($line, strlen('Disallow:')));
            }
        }

        // Validasi setiap sub-sitemap & seluruh URL di dalamnya
        foreach ([...$subSitemapUrls, 'https://nsa.or.id/sitemap.xml'] as $sitemapUrl) {
            $smRes = $this->get($sitemapUrl);
            $smRes->assertOk();
            $smXml = simplexml_load_string($smRes->getContent());
            $this->assertNotFalse($smXml);

            $locs = [];
            foreach ($smXml->url as $urlNode) {
                $loc = (string) $urlNode->loc;
                $locs[] = $loc;

                $this->assertStringStartsWith('https://nsa.or.id', $loc);
                $this->assertStringNotContainsString('www.nsa.or.id', $loc);

                $path = parse_url($loc, PHP_URL_PATH) ?: '/';
                foreach ($disallowedPrefixes as $prefix) {
                    $this->assertFalse(
                        str_starts_with($path, $prefix),
                        "URL sitemap {$loc} diblokir oleh robots.txt ({$prefix})"
                    );
                }

                // Pastikan seluruh URL di sub-sitemap mengembalikan 200, index follow, dan self-canonical
                if ($sitemapUrl !== 'https://nsa.or.id/sitemap.xml') {
                    $pageRes = $this->withoutVite()->get($loc);
                    $pageRes->assertOk();

                    $xRobots = (string) $pageRes->headers->get('X-Robots-Tag', '');
                    $this->assertStringNotContainsStringIgnoringCase('noindex', $xRobots);

                    $html = $pageRes->getContent();
                    $this->assertStringContainsString('<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1">', $html);
                    $this->assertStringContainsString('<link rel="canonical" href="'.$loc.'">', $html);
                    $this->assertStringNotContainsString('www.nsa.or.id', $html);

                    $expectedLang = ($path === '/en' || str_starts_with($path, '/en/')) ? 'en' : 'id';
                    $this->assertStringContainsString('<html lang="'.$expectedLang.'">', $html);

                    $xhtmlLinks = $urlNode->children('http://www.w3.org/1999/xhtml')->link;
                    if (count($xhtmlLinks) > 0) {
                        $this->assertStringContainsString('hreflang="id"', $html);
                        $this->assertStringContainsString('hreflang="en"', $html);
                        $this->assertStringContainsString('hreflang="x-default"', $html);
                    }
                }
            }

            // Pastikan tidak ada URL duplikat di dalam sitemap
            $this->assertSame(count($locs), count(array_unique($locs)), "Terdapat URL duplikat pada {$sitemapUrl}");
        }

        // Berita tanpa terjemahan EN tetap tidak masuk sitemap versi EN
        $postsSm = $this->get('https://nsa.or.id/sitemap-posts.xml')->getContent();
        $this->assertStringContainsString('https://nsa.or.id/berita/'.$post->slug, $postsSm);
        $this->assertStringNotContainsString('/en/berita/'.$post->slug, $postsSm);
    }

    public function test_initial_html_renders_h1_meta_canonical_and_internal_links_for_public_pages(): void
    {
        $author = User::factory()->create();
        Post::withoutEvents(fn () => Post::create([
            'type' => PostType::News,
            'author_id' => $author->id,
            'title' => 'Berita Awal SSR',
            'slug' => 'berita-awal-ssr',
            'excerpt' => 'Ringkasan berita SSR.',
            'body' => '<p>Konten berita.</p>',
            'status' => 'published',
            'published_at' => now(),
        ]));

        foreach (['/', '/tentang-kami', '/artikel', '/berita', '/produk', '/organisasi/dpp', '/kontak'] as $path) {
            $res = $this->withoutVite()->get('https://nsa.or.id'.$path);
            $res->assertOk();
            $html = $res->getContent();
            $this->assertStringContainsString('<h1>', $html, "Halaman {$path} tidak memiliki <h1> di HTML awal.");
            $this->assertStringContainsString('<meta name="description"', $html, "Halaman {$path} tidak memiliki meta description.");
            $this->assertStringContainsString('<link rel="canonical"', $html, "Halaman {$path} tidak memiliki canonical.");
            $this->assertStringContainsString('<a href="', $html, "Halaman {$path} tidak memiliki internal link <a> di HTML awal.");
        }

        // Halaman pencarian memancarkan noindex, follow agar tidak terjadi duplikasi indeks
        $searchRes = $this->withoutVite()->get('https://nsa.or.id/artikel?q=ikan');
        $searchRes->assertOk();
        $searchRes->assertSee('<meta name="robots" content="noindex, follow">', false);

        // Redirect permanen 301 dari /organisasi ke /organisasi/dpp
        $orgRedirect = $this->get('https://nsa.or.id/organisasi');
        $orgRedirect->assertStatus(301);

        // .htaccess memiliki kompresi & browser caching, dan public/robots.txt sinkron
        $htaccess = file_get_contents(base_path('.htaccess'));
        $this->assertIsString($htaccess);
        $this->assertStringContainsString('mod_deflate.c', $htaccess);
        $this->assertStringContainsString('mod_expires.c', $htaccess);
        $this->assertFileExists(public_path('robots.txt'));
    }

    public function test_public_programs_appear_in_sitemap_and_respect_translation_status(): void
    {
        $program = Program::withoutEvents(fn () => Program::create([
            'title' => 'Pelatihan Bioflok Nasional',
            'slug' => 'pelatihan-bioflok-nasional',
            'category' => ProgramCategory::Pelatihan,
            'summary' => 'Pelatihan budidaya sistem bioflok.',
            'body' => '<p>Materi pelatihan lengkap.</p>',
            'status' => 'published',
            'is_public' => true,
        ]));

        $pagesSm = $this->get('https://nsa.or.id/sitemap-pages.xml')->getContent();
        $this->assertStringContainsString('https://nsa.or.id/tinjau-kami/program-kerja/'.$program->slug, $pagesSm);
        $this->assertStringNotContainsString('/en/tinjau-kami/program-kerja/'.$program->slug, $pagesSm);

        // Versi /en/tinjau-kami/program-kerja yang belum diterjemahkan harus noindex, follow dan canonical ke ID
        $enProg = $this->withoutVite()->get('https://nsa.or.id/en/tinjau-kami/program-kerja/'.$program->slug);
        $enProg->assertOk();
        $enProg->assertSee('<meta name="robots" content="noindex, follow">', false);
        $enProg->assertSee('<link rel="canonical" href="https://nsa.or.id/tinjau-kami/program-kerja/'.$program->slug.'">', false);
    }
}
