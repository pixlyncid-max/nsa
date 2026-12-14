<?php

namespace App\Http\Controllers\Public;

use App\Enums\PostType;
use App\Http\Controllers\Controller;
use App\Models\Page;
use App\Models\Post;
use App\Models\Product;
use App\Models\Setting;
use App\Models\SiteText;
use App\Support\LocaleUrl;
use Illuminate\Http\Response;
use Illuminate\Support\Carbon;

class SitemapController extends Controller
{
    /**
     * Hasilkan sitemap_index.xml yang menunjuk ke sub-sitemap halaman, artikel/berita, dan produk.
     */
    public function sitemapIndex(): Response
    {
        $baseUrl = $this->resolveBaseUrl();

        $latestPageAt = collect([
            SiteText::query()->max('updated_at'),
            Setting::query()->max('updated_at'),
            Page::query()->max('updated_at'),
        ])->filter()->max();

        $postStats = Post::query()
            ->visiblePublicly()
            ->selectRaw('COUNT(*) as total, MAX(updated_at) as latest_at')
            ->first();

        $productStats = Product::query()
            ->active()
            ->selectRaw('COUNT(*) as total, MAX(updated_at) as latest_at')
            ->first();

        $sitemaps = [
            [
                'loc' => $baseUrl.'/sitemap-pages.xml',
                'lastmod' => $latestPageAt ? Carbon::parse($latestPageAt)->toAtomString() : null,
            ],
        ];

        if ((int) ($postStats?->total ?? 0) > 0) {
            $sitemaps[] = [
                'loc' => $baseUrl.'/sitemap-posts.xml',
                'lastmod' => $postStats->latest_at ? Carbon::parse($postStats->latest_at)->toAtomString() : null,
            ];
        }

        if ((int) ($productStats?->total ?? 0) > 0) {
            $sitemaps[] = [
                'loc' => $baseUrl.'/sitemap-products.xml',
                'lastmod' => $productStats->latest_at ? Carbon::parse($productStats->latest_at)->toAtomString() : null,
            ];
        }

        $xml = '<?xml version="1.0" encoding="UTF-8"?>';
        $xml .= '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">';

        foreach ($sitemaps as $item) {
            $xml .= '<sitemap>';
            $xml .= '<loc>'.htmlspecialchars($item['loc'], ENT_XML1).'</loc>';
            if ($item['lastmod'] !== null) {
                $xml .= '<lastmod>'.$item['lastmod'].'</lastmod>';
            }
            $xml .= '</sitemap>';
        }

        $xml .= '</sitemapindex>';

        return response($xml, 200, [
            'Content-Type' => 'application/xml; charset=UTF-8',
        ]);
    }

    /**
     * Hasilkan XML sitemap gabungan untuk mesin pencari (hanya mencantumkan URL /en yang benar-benar diterjemahkan).
     */
    public function index(): Response
    {
        $baseUrl = $this->resolveBaseUrl();

        $posts = Post::query()
            ->visiblePublicly()
            ->withLocale('en')
            ->latest('updated_at')
            ->get(['id', 'slug', 'type', 'title', 'body', 'updated_at']);

        $products = Product::query()
            ->active()
            ->withLocale('en')
            ->latest('updated_at')
            ->get(['id', 'slug', 'name', 'updated_at']);

        $seenLocs = [];
        $xml = '<?xml version="1.0" encoding="UTF-8"?>';
        $xml .= '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">';

        foreach ($this->staticPaths() as $item) {
            $xml .= $this->renderLocalizedPair(
                $baseUrl,
                $item['path'],
                null,
                $item['changefreq'],
                $item['priority'],
                $seenLocs
            );
        }

        foreach ($posts as $post) {
            $prefix = $post->type === PostType::News ? '/berita/' : '/artikel/';
            $path = $prefix.$post->slug;
            $lastmod = $post->updated_at?->toAtomString();

            $xml .= $post->hasCompleteTranslation('en', ['title', 'body'])
                ? $this->renderLocalizedPair($baseUrl, $path, $lastmod, 'weekly', '0.8', $seenLocs)
                : $this->renderSingleLocale($baseUrl, $path, $lastmod, 'weekly', '0.8', $seenLocs);
        }

        foreach ($products as $prod) {
            $path = '/produk/detail/'.$prod->slug;
            $lastmod = $prod->updated_at?->toAtomString();

            $xml .= $prod->hasCompleteTranslation('en', ['name'])
                ? $this->renderLocalizedPair($baseUrl, $path, $lastmod, 'weekly', '0.7', $seenLocs)
                : $this->renderSingleLocale($baseUrl, $path, $lastmod, 'weekly', '0.7', $seenLocs);
        }

        $xml .= '</urlset>';

        return response($xml, 200, [
            'Content-Type' => 'application/xml; charset=UTF-8',
        ]);
    }

    /**
     * Sub-sitemap khusus halaman statis utama.
     */
    public function pages(): Response
    {
        $baseUrl = $this->resolveBaseUrl();
        $seenLocs = [];

        $xml = '<?xml version="1.0" encoding="UTF-8"?>';
        $xml .= '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">';

        foreach ($this->staticPaths() as $item) {
            $xml .= $this->renderLocalizedPair(
                $baseUrl,
                $item['path'],
                null,
                $item['changefreq'],
                $item['priority'],
                $seenLocs
            );
        }

        $xml .= '</urlset>';

        return response($xml, 200, [
            'Content-Type' => 'application/xml; charset=UTF-8',
        ]);
    }

    /**
     * Sub-sitemap khusus artikel & berita organisasi.
     */
    public function posts(): Response
    {
        $baseUrl = $this->resolveBaseUrl();
        $seenLocs = [];

        $posts = Post::query()
            ->visiblePublicly()
            ->withLocale('en')
            ->latest('updated_at')
            ->get(['id', 'slug', 'type', 'title', 'body', 'updated_at']);

        $xml = '<?xml version="1.0" encoding="UTF-8"?>';
        $xml .= '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">';

        foreach ($posts as $post) {
            $prefix = $post->type === PostType::News ? '/berita/' : '/artikel/';
            $path = $prefix.$post->slug;
            $lastmod = $post->updated_at?->toAtomString();

            $xml .= $post->hasCompleteTranslation('en', ['title', 'body'])
                ? $this->renderLocalizedPair($baseUrl, $path, $lastmod, 'weekly', '0.8', $seenLocs)
                : $this->renderSingleLocale($baseUrl, $path, $lastmod, 'weekly', '0.8', $seenLocs);
        }

        $xml .= '</urlset>';

        return response($xml, 200, [
            'Content-Type' => 'application/xml; charset=UTF-8',
        ]);
    }

    /**
     * Sub-sitemap khusus produk aktif.
     */
    public function products(): Response
    {
        $baseUrl = $this->resolveBaseUrl();
        $seenLocs = [];

        $products = Product::query()
            ->active()
            ->withLocale('en')
            ->latest('updated_at')
            ->get(['id', 'slug', 'name', 'updated_at']);

        $xml = '<?xml version="1.0" encoding="UTF-8"?>';
        $xml .= '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">';

        foreach ($products as $prod) {
            $path = '/produk/detail/'.$prod->slug;
            $lastmod = $prod->updated_at?->toAtomString();

            $xml .= $prod->hasCompleteTranslation('en', ['name'])
                ? $this->renderLocalizedPair($baseUrl, $path, $lastmod, 'weekly', '0.7', $seenLocs)
                : $this->renderSingleLocale($baseUrl, $path, $lastmod, 'weekly', '0.7', $seenLocs);
        }

        $xml .= '</urlset>';

        return response($xml, 200, [
            'Content-Type' => 'application/xml; charset=UTF-8',
        ]);
    }

    /**
     * @return list<array{path: string, priority: string, changefreq: string}>
     */
    private function staticPaths(): array
    {
        return [
            ['path' => '/', 'priority' => '1.0', 'changefreq' => 'daily'],
            ['path' => '/tentang-kami', 'priority' => '0.8', 'changefreq' => 'monthly'],
            ['path' => '/organisasi/dpp', 'priority' => '0.8', 'changefreq' => 'monthly'],
            ['path' => '/organisasi/dpw', 'priority' => '0.8', 'changefreq' => 'monthly'],
            ['path' => '/organisasi/dpc', 'priority' => '0.8', 'changefreq' => 'monthly'],
            ['path' => '/produk', 'priority' => '0.9', 'changefreq' => 'daily'],
            ...(filter_var(Setting::get('partnership_page_enabled', '0'), FILTER_VALIDATE_BOOLEAN)
                ? [['path' => '/kemitraan', 'priority' => '0.8', 'changefreq' => 'monthly']]
                : []),
            ['path' => '/artikel', 'priority' => '0.8', 'changefreq' => 'daily'],
            ['path' => '/berita', 'priority' => '0.8', 'changefreq' => 'daily'],
            ['path' => '/kontak', 'priority' => '0.7', 'changefreq' => 'monthly'],
        ];
    }

    private function resolveBaseUrl(): string
    {
        return LocaleUrl::canonicalOrigin();
    }

    /**
     * @param  array<string, true>  $seenLocs
     */
    private function renderSingleLocale(
        string $baseUrl,
        string $path,
        ?string $lastmod,
        string $changefreq,
        string $priority,
        array &$seenLocs = []
    ): string {
        $idUrl = $path === '/' ? $baseUrl.'/' : $baseUrl.$path;
        if (isset($seenLocs[$idUrl])) {
            return '';
        }
        $seenLocs[$idUrl] = true;

        $lastmodTag = $lastmod ? '<lastmod>'.$lastmod.'</lastmod>' : '';

        return '<url>'
            .'<loc>'.htmlspecialchars($idUrl, ENT_XML1).'</loc>'
            .$lastmodTag
            .'<changefreq>'.$changefreq.'</changefreq>'
            .'<priority>'.$priority.'</priority>'
            .'</url>';
    }

    /**
     * @param  array<string, true>  $seenLocs
     */
    private function renderLocalizedPair(
        string $baseUrl,
        string $path,
        ?string $lastmod,
        string $changefreq,
        string $priority,
        array &$seenLocs = []
    ): string {
        $idUrl = $path === '/' ? $baseUrl.'/' : $baseUrl.$path;
        $enUrl = $path === '/' ? $baseUrl.'/en' : $baseUrl.'/en'.$path;

        $links = '<xhtml:link rel="alternate" hreflang="id" href="'.htmlspecialchars($idUrl, ENT_XML1).'" />'
            .'<xhtml:link rel="alternate" hreflang="en" href="'.htmlspecialchars($enUrl, ENT_XML1).'" />'
            .'<xhtml:link rel="alternate" hreflang="x-default" href="'.htmlspecialchars($idUrl, ENT_XML1).'" />';

        $lastmodTag = $lastmod ? '<lastmod>'.$lastmod.'</lastmod>' : '';

        $out = '';
        foreach ([$idUrl, $enUrl] as $loc) {
            if (isset($seenLocs[$loc])) {
                continue;
            }
            $seenLocs[$loc] = true;

            $out .= '<url>';
            $out .= '<loc>'.htmlspecialchars($loc, ENT_XML1).'</loc>';
            $out .= $lastmodTag;
            $out .= '<changefreq>'.$changefreq.'</changefreq>';
            $out .= '<priority>'.$priority.'</priority>';
            $out .= $links;
            $out .= '</url>';
        }

        return $out;
    }
}
