<?php

namespace App\Http\Controllers\Public;

use App\Enums\PostType;
use App\Http\Controllers\Controller;
use App\Models\Dpc;
use App\Models\DppMember;
use App\Models\Dpw;
use App\Models\Page;
use App\Models\Post;
use App\Models\Product;
use App\Models\Program;
use App\Models\Setting;
use App\Models\SiteText;
use App\Support\LocaleUrl;
use Illuminate\Http\Response;
use Illuminate\Support\Carbon;

class SitemapController extends Controller
{
    private const NEWS_SITEMAP_LIMIT = 1000;

    private const NEWS_PUBLICATION_NAME = 'Nusantara Sustainable Aquatic';

    /**
     * Hasilkan Google News Sitemap (/news-sitemap.xml) untuk berita terbit 48 jam terakhir.
     * Otomatis memecah menjadi sitemapindex (/news-sitemap-{page}.xml) jika entri melebihi 1.000.
     */
    public function newsSitemap(?int $page = null): Response
    {
        $baseUrl = $this->resolveBaseUrl();
        $now = now();
        $cutoff = $now->copy()->subHours(48);

        $posts = Post::query()
            ->where('type', PostType::News)
            ->visiblePublicly()
            ->indexable()
            ->whereNotNull('published_at')
            ->where('published_at', '>=', $cutoff)
            ->withLocale('en')
            ->orderByDesc('published_at')
            ->orderByDesc('id')
            ->get(['id', 'slug', 'type', 'content_language', 'title', 'body', 'published_at', 'updated_at']);

        $entries = [];
        foreach ($posts as $post) {
            if (! $post->published_at) {
                continue;
            }

            $pubDate = $post->published_at->copy()->timezone('Asia/Makassar')->toAtomString();
            $primaryLang = in_array($post->content_language, ['id', 'en'], true)
                ? (string) $post->content_language
                : 'id';

            $entries[] = [
                'loc' => $baseUrl.'/berita/'.$post->slug,
                'language' => $primaryLang,
                'publication_date' => $pubDate,
                'title' => (string) $post->title,
            ];

            if ($primaryLang === 'id' && $post->hasCompleteTranslation('en', ['title', 'body'])) {
                $enTitle = (string) ($post->tr('title', 'en') ?? '');
                if (trim($enTitle) !== '') {
                    $entries[] = [
                        'loc' => $baseUrl.'/en/berita/'.$post->slug,
                        'language' => 'en',
                        'publication_date' => $pubDate,
                        'title' => $enTitle,
                    ];
                }
            }
        }

        $totalEntries = count($entries);
        $totalPages = max(1, (int) ceil($totalEntries / self::NEWS_SITEMAP_LIMIT));

        if ($page === null && $totalEntries > self::NEWS_SITEMAP_LIMIT) {
            $xml = '<?xml version="1.0" encoding="UTF-8"?>';
            $xml .= '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">';
            for ($i = 1; $i <= $totalPages; $i++) {
                $slice = array_slice($entries, ($i - 1) * self::NEWS_SITEMAP_LIMIT, self::NEWS_SITEMAP_LIMIT);
                $latestPub = $slice[0]['publication_date'] ?? null;
                $xml .= '<sitemap>';
                $xml .= '<loc>'.htmlspecialchars($baseUrl."/news-sitemap-{$i}.xml", ENT_XML1 | ENT_QUOTES, 'UTF-8').'</loc>';
                if ($latestPub !== null) {
                    $xml .= '<lastmod>'.$latestPub.'</lastmod>';
                }
                $xml .= '</sitemap>';
            }
            $xml .= '</sitemapindex>';

            return response($xml, 200, [
                'Content-Type' => 'application/xml; charset=UTF-8',
                'Cache-Control' => 'no-store, no-cache, must-revalidate, max-age=0',
                'X-LiteSpeed-Cache-Control' => 'no-cache',
            ]);
        }

        $targetPage = $page ?? 1;
        if ($targetPage < 1 || ($page !== null && $targetPage > $totalPages)) {
            abort(404);
        }

        $slice = array_slice($entries, ($targetPage - 1) * self::NEWS_SITEMAP_LIMIT, self::NEWS_SITEMAP_LIMIT);

        $xml = '<?xml version="1.0" encoding="UTF-8"?>';
        $xml .= '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">';

        foreach ($slice as $entry) {
            $xml .= '<url>';
            $xml .= '<loc>'.htmlspecialchars($entry['loc'], ENT_XML1 | ENT_QUOTES, 'UTF-8').'</loc>';
            $xml .= '<news:news>';
            $xml .= '<news:publication>';
            $xml .= '<news:name>'.htmlspecialchars(self::NEWS_PUBLICATION_NAME, ENT_XML1 | ENT_QUOTES, 'UTF-8').'</news:name>';
            $xml .= '<news:language>'.htmlspecialchars($entry['language'], ENT_XML1 | ENT_QUOTES, 'UTF-8').'</news:language>';
            $xml .= '</news:publication>';
            $xml .= '<news:publication_date>'.$entry['publication_date'].'</news:publication_date>';
            $xml .= '<news:title>'.htmlspecialchars($entry['title'], ENT_XML1 | ENT_QUOTES, 'UTF-8').'</news:title>';
            $xml .= '</news:news>';
            $xml .= '</url>';
        }

        $xml .= '</urlset>';

        return response($xml, 200, [
            'Content-Type' => 'application/xml; charset=UTF-8',
            'Cache-Control' => 'no-store, no-cache, must-revalidate, max-age=0',
            'X-LiteSpeed-Cache-Control' => 'no-cache',
        ]);
    }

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
            Program::query()->publicOnly()->published()->max('updated_at'),
        ])->filter()->max();

        $postStats = Post::query()
            ->visiblePublicly()
            ->indexable()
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
            'Cache-Control' => 'public, max-age=300',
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
            ->indexable()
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
                $item['lastmod'],
                $item['changefreq'],
                $item['priority'],
                $seenLocs
            );
        }

        $programs = Program::query()
            ->publicOnly()
            ->published()
            ->withLocale('en')
            ->latest('updated_at')
            ->get(['id', 'slug', 'title', 'body', 'updated_at']);

        foreach ($programs as $program) {
            $path = '/tinjau-kami/program-kerja/'.$program->slug;
            $lastmod = $program->updated_at?->toAtomString();

            $xml .= $program->hasCompleteTranslation('en', ['title', 'body'])
                ? $this->renderLocalizedPair($baseUrl, $path, $lastmod, 'monthly', '0.7', $seenLocs)
                : $this->renderSingleLocale($baseUrl, $path, $lastmod, 'monthly', '0.7', $seenLocs);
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
            'Cache-Control' => 'public, max-age=300',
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
                $item['lastmod'],
                $item['changefreq'],
                $item['priority'],
                $seenLocs
            );
        }

        $programs = Program::query()
            ->publicOnly()
            ->published()
            ->withLocale('en')
            ->latest('updated_at')
            ->get(['id', 'slug', 'title', 'body', 'updated_at']);

        foreach ($programs as $program) {
            $path = '/tinjau-kami/program-kerja/'.$program->slug;
            $lastmod = $program->updated_at?->toAtomString();

            $xml .= $program->hasCompleteTranslation('en', ['title', 'body'])
                ? $this->renderLocalizedPair($baseUrl, $path, $lastmod, 'monthly', '0.7', $seenLocs)
                : $this->renderSingleLocale($baseUrl, $path, $lastmod, 'monthly', '0.7', $seenLocs);
        }

        $xml .= '</urlset>';

        return response($xml, 200, [
            'Content-Type' => 'application/xml; charset=UTF-8',
            'Cache-Control' => 'public, max-age=300',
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
            ->indexable()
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
            'Cache-Control' => 'public, max-age=300',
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
            'Cache-Control' => 'public, max-age=300',
        ]);
    }

    /**
     * @return list<array{path: string, priority: string, changefreq: string, lastmod: ?string}>
     */
    private function staticPaths(): array
    {
        $toAtom = static function (mixed $value): ?string {
            return $value ? Carbon::parse($value)->toAtomString() : null;
        };

        $latestPostAt = Post::query()->visiblePublicly()->max('updated_at');
        $latestProductAt = Product::query()->active()->max('updated_at');
        $latestNewsAt = Post::query()->visiblePublicly()->where('type', PostType::News)->max('updated_at');
        $latestArticleAt = Post::query()->visiblePublicly()->where('type', PostType::Article)->max('updated_at');
        $latestSiteTextAt = SiteText::query()->max('updated_at');

        $homeLastmod = collect([$latestPostAt, $latestProductAt, $latestSiteTextAt])->filter()->max();
        $aboutLastmod = collect([Page::query()->where('slug', 'tentang-kami')->value('updated_at'), $latestSiteTextAt])->filter()->max();
        $contactLastmod = collect([Page::query()->where('slug', 'kontak')->value('updated_at'), $latestSiteTextAt])->filter()->max();

        return [
            ['path' => '/', 'priority' => '1.0', 'changefreq' => 'daily', 'lastmod' => $toAtom($homeLastmod)],
            ['path' => '/tentang-kami', 'priority' => '0.8', 'changefreq' => 'monthly', 'lastmod' => $toAtom($aboutLastmod)],
            ['path' => '/organisasi/dpp', 'priority' => '0.8', 'changefreq' => 'monthly', 'lastmod' => $toAtom(DppMember::query()->max('updated_at') ?? $latestSiteTextAt)],
            ['path' => '/organisasi/dpw', 'priority' => '0.8', 'changefreq' => 'monthly', 'lastmod' => $toAtom(Dpw::query()->max('updated_at') ?? $latestSiteTextAt)],
            ['path' => '/organisasi/dpc', 'priority' => '0.8', 'changefreq' => 'monthly', 'lastmod' => $toAtom(Dpc::query()->max('updated_at') ?? $latestSiteTextAt)],
            ['path' => '/produk', 'priority' => '0.9', 'changefreq' => 'daily', 'lastmod' => $toAtom($latestProductAt ?? $latestSiteTextAt)],
            ...(filter_var(Setting::get('partnership_page_enabled', '0'), FILTER_VALIDATE_BOOLEAN)
                ? [['path' => '/kemitraan', 'priority' => '0.8', 'changefreq' => 'monthly', 'lastmod' => $toAtom($latestSiteTextAt)]]
                : []),
            ['path' => '/artikel', 'priority' => '0.8', 'changefreq' => 'daily', 'lastmod' => $toAtom($latestArticleAt ?? $latestSiteTextAt)],
            ['path' => '/berita', 'priority' => '0.8', 'changefreq' => 'daily', 'lastmod' => $toAtom($latestNewsAt ?? $latestSiteTextAt)],
            ['path' => '/kontak', 'priority' => '0.7', 'changefreq' => 'monthly', 'lastmod' => $toAtom($contactLastmod)],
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
