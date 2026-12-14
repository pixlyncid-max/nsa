<?php

namespace App\Console\Commands;

use App\Enums\PostType;
use App\Http\Controllers\Public\SitemapController;
use App\Models\Post;
use App\Models\Product;
use App\Models\Program;
use Illuminate\Console\Command;
use Illuminate\Http\Request;

class SeoAuditCommand extends Command
{
    protected $signature = 'seo:audit';

    protected $description = 'Audit teknis SEO: URL terindeks, broken link, orphan page, duplicate URL, canonical mismatch, dan halaman noindex.';

    public function handle(): int
    {
        $this->info('=== NSA Technical SEO Audit Report ===');

        $sitemapController = app(SitemapController::class);
        $indexXml = @simplexml_load_string((string) $sitemapController->sitemapIndex()->getContent());
        $allXml = @simplexml_load_string((string) $sitemapController->index()->getContent());

        $sitemapUrls = [];
        if ($allXml && isset($allXml->url)) {
            foreach ($allXml->url as $node) {
                $sitemapUrls[] = (string) $node->loc;
            }
        }

        $uniqueUrls = array_unique($sitemapUrls);
        $duplicateCount = count($sitemapUrls) - count($uniqueUrls);

        $this->line('Sub-sitemaps in sitemap_index.xml: '.($indexXml ? count($indexXml->sitemap) : 0));
        $this->line('Total indexable URLs in sitemap.xml: '.count($sitemapUrls));
        $this->line('Duplicate URLs in sitemap.xml: '.$duplicateCount);

        $publishedPosts = Post::query()->visiblePublicly()->count();
        $draftPosts = Post::query()->where('status', '!=', 'published')->count();
        $activeProducts = Product::query()->active()->count();
        $inactiveProducts = Product::query()->where('is_active', false)->count();
        $publicPrograms = Program::query()->publicOnly()->published()->count();

        $this->line("Published Posts (indexable): {$publishedPosts} | Non-published/Draft (excluded): {$draftPosts}");
        $this->line("Active Products (indexable): {$activeProducts} | Inactive (excluded): {$inactiveProducts}");
        $this->line("Public Published Programs (indexable): {$publicPrograms}");

        // Uji respons HTTP & canonical pada sampel URL sitemap
        $kernel = app(\Illuminate\Contracts\Http\Kernel::class);
        $broken = [];
        $canonicalMismatches = [];
        $noindexInSitemap = [];

        foreach ($uniqueUrls as $url) {
            $path = parse_url($url, PHP_URL_PATH) ?: '/';
            $req = Request::create($url, 'GET');
            $res = $kernel->handle($req);
            $status = $res->getStatusCode();

            if ($status !== 200) {
                $broken[] = "{$url} (HTTP {$status})";
                continue;
            }

            $html = (string) $res->getContent();
            if (preg_match('/<meta\s+name="robots"\s+content="([^"]+)"/i', $html, $m) && str_contains(strtolower($m[1]), 'noindex')) {
                $noindexInSitemap[] = $url;
            }

            if (preg_match('/<link\s+rel="canonical"\s+href="([^"]+)"/i', $html, $c)) {
                if ($c[1] !== $url) {
                    $canonicalMismatches[] = "{$url} -> {$c[1]}";
                }
            } else {
                $canonicalMismatches[] = "{$url} -> (missing canonical)";
            }

            if ($path === '/' && ! str_contains($html, '<h1')) {
                $this->warn('Warning: Homepage missing <h1> in initial HTML.');
            }
        }

        $this->line('Broken URLs in sitemap: '.count($broken));
        foreach ($broken as $item) {
            $this->error('  - '.$item);
        }

        $this->line('Canonical mismatches: '.count($canonicalMismatches));
        foreach ($canonicalMismatches as $item) {
            $this->error('  - '.$item);
        }

        $this->line('Noindex URLs accidentally in sitemap: '.count($noindexInSitemap));
        foreach ($noindexInSitemap as $item) {
            $this->error('  - '.$item);
        }

        // Cek orphan posts (tidak ada kategori / tidak terhubung)
        $orphanPosts = Post::query()->visiblePublicly()->whereNull('category_id')->count();
        $this->line("Posts without category (check internal linking): {$orphanPosts}");

        $untranslatedPosts = Post::query()
            ->visiblePublicly()
            ->withLocale('en')
            ->get(['id', 'slug', 'type', 'title', 'body'])
            ->filter(fn (Post $p) => ! $p->hasCompleteTranslation('en', ['title', 'body']))
            ->count();
        $this->line("Untranslated /en posts (auto noindex + excluded from sitemap): {$untranslatedPosts}");

        return (count($broken) === 0 && count($canonicalMismatches) === 0 && count($noindexInSitemap) === 0 && $duplicateCount === 0)
            ? self::SUCCESS
            : self::FAILURE;
    }
}
