<?php

namespace App\Http\Controllers\Public;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\PublicProgramService;
use App\Services\SiteMediaService;
use App\Services\StatisticService;
use App\Support\Brand;
use App\Support\LocaleUrl;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class HomeController extends Controller
{
    public function __construct(
        protected StatisticService $statisticService,
        protected SiteMediaService $siteMediaService,
        protected PublicProgramService $programService,
    ) {}

    /**
     * Tampilkan halaman Beranda utama NSA.
     */
    public function index(Request $request): Response
    {
        $locale = app()->getLocale();
        $homeData = $this->statisticService->getHomeData($locale);
        $homeData['heroConfig'] = $this->resolveHeroConfig();
        $homeData['featuredPrograms'] = $this->programService->featuredPreview($locale, 3)->values()->all();
        $homeData['ktaPreview'] = $this->resolveUserKtaPreview($request->user());

        $brandName = Brand::name();
        $brandShort = Brand::shortName();
        $siteOrigin = LocaleUrl::canonicalOrigin();
        $seoTitle = $locale === 'en'
            ? "{$brandName} ({$brandShort}) — Indonesian Aquaculture Association"
            : "{$brandName} ({$brandShort}) — Asosiasi Akuakultur Indonesia";
        $seoDescription = Brand::tagline();

        $ssrLinks = [
            ['href' => LocaleUrl::route('about', [], false, $locale), 'label' => $locale === 'en' ? 'About Us' : 'Tentang Kami'],
            ['href' => LocaleUrl::route('product.index', [], false, $locale), 'label' => $locale === 'en' ? 'Products' : 'Produk'],
            ['href' => LocaleUrl::route('article.index', [], false, $locale), 'label' => $locale === 'en' ? 'Articles' : 'Artikel'],
            ['href' => LocaleUrl::route('news.index', [], false, $locale), 'label' => $locale === 'en' ? 'News' : 'Berita'],
            ['href' => LocaleUrl::route('organization.dpp', [], false, $locale), 'label' => 'DPP'],
            ['href' => LocaleUrl::route('organization.dpw', [], false, $locale), 'label' => 'DPW'],
            ['href' => LocaleUrl::route('organization.dpc', [], false, $locale), 'label' => 'DPC'],
            ['href' => LocaleUrl::route('contact.index', [], false, $locale), 'label' => $locale === 'en' ? 'Contact' : 'Kontak'],
        ];

        foreach (collect($homeData['latestPosts'] ?? [])->take(6) as $post) {
            $routeName = ($post['type'] ?? 'article') === 'news' ? 'news.show' : 'article.show';
            $ssrLinks[] = [
                'href' => LocaleUrl::route($routeName, ['slug' => $post['slug']], false, $locale),
                'label' => (string) ($post['title'] ?? ''),
            ];
        }

        foreach (collect($homeData['featuredProducts'] ?? [])->take(4) as $prod) {
            $ssrLinks[] = [
                'href' => LocaleUrl::route('product.show', ['slug' => $prod['slug']], false, $locale),
                'label' => (string) ($prod['name'] ?? ''),
            ];
        }

        $websiteSchema = [
            '@context' => 'https://schema.org',
            '@type' => 'WebSite',
            'name' => $brandName,
            'alternateName' => $brandShort,
            'url' => $siteOrigin,
            'potentialAction' => [
                '@type' => 'SearchAction',
                'target' => $siteOrigin.'/artikel?q={search_term_string}',
                'query-input' => 'required name=search_term_string',
            ],
        ];

        return Inertia::render('Public/Home', $homeData)
            ->withViewData('seo', [
                'title' => $seoTitle,
                'description' => $seoDescription,
                'schema' => $websiteSchema,
                'ssr' => [
                    'h1' => $seoTitle,
                    'description' => $seoDescription,
                    'links' => $ssrLinks,
                ],
            ]);
    }

    /**
     * Bangun data pratinjau KTA dinamis jika pengguna sedang login.
     *
     * @return array<string, string>|null
     */
    private function resolveUserKtaPreview(?User $user): ?array
    {
        if (! $user) {
            return null;
        }

        $user->loadMissing([
            'profile.province',
            'profile.regency',
            'profile.district',
            'profile.domicileProvince',
            'profile.domicileRegency',
            'profile.domicileDistrict',
            'application.dpc.dpw',
            'application.membershipType',
            'application.membershipPlan',
            'application.locations.province',
            'application.locations.regency',
            'application.locations.district',
        ]);

        $profile = $user->profile;
        $app = $user->application;
        $location = $app?->locations?->first();

        $provinceName = $app?->dpc?->dpw?->province?->name
            ?? ($profile?->is_domicile_same === false ? $profile?->domicileProvince?->name : null)
            ?? $profile?->province?->name
            ?? $location?->province?->name;

        $regencyName = ($profile?->is_domicile_same === false ? $profile?->domicileRegency?->name : null)
            ?? $profile?->regency?->name
            ?? $location?->regency?->name;

        $districtName = ($profile?->is_domicile_same === false ? $profile?->domicileDistrict?->name : null)
            ?? $profile?->district?->name
            ?? $location?->district?->name;

        $dpwLabel = $app?->dpc?->dpw?->name
            ? strtoupper((string) $app->dpc->dpw->name)
            : ($provinceName ? 'DPW '.strtoupper((string) $provinceName) : 'DPW KALIMANTAN TIMUR');

        $dpcLabel = $app?->dpc?->name
            ? strtoupper((string) $app->dpc->name)
            : ($regencyName ? 'DPC '.strtoupper((string) preg_replace('/^(KABUPATEN|KAB\.|KOTA)\s+/i', '', (string) $regencyName)) : 'DPC SAMARINDA');

        $rawAddress = ($profile?->is_domicile_same === false ? $profile?->domicile_address : null)
            ?? $profile?->address
            ?? $location?->address;

        $regionLine = collect([$districtName, $regencyName, $provinceName])
            ->filter(fn ($v) => is_string($v) && trim($v) !== '')
            ->implode(', ');

        $token = $user->ensureVerificationToken();
        $registeredAt = ($app?->approved_at ?? $user->created_at ?? now())->format('d/m/Y');

        return [
            'member_number' => $user->member_number ?: $app?->member_number ?: 'NSA-6472-AB-2026-0001',
            'name' => strtoupper((string) $user->name),
            'membership_type' => $app?->membershipType?->name
                ?? $app?->membershipPlan?->name
                ?? 'Jenis Keanggotaan',
            'dpw' => $dpwLabel,
            'dpc' => $dpcLabel,
            'address_line_1' => is_string($rawAddress) && trim($rawAddress) !== ''
                ? trim($rawAddress)
                : 'Alamat anggota belum dilengkapi',
            'address_line_2' => $regionLine !== '' ? $regionLine : 'Indonesia',
            'registered_at' => $registeredAt,
            'qr_value' => LocaleUrl::canonicalOrigin().'/verifikasi/'.$token,
        ];
    }

    /**
     * Bangun metadata slot gambar Hero dari config/hero.php tanpa menghasilkan 404
     * selama gambar master belum ditempatkan di public/images/hero/.
     *
     * @return array<string, mixed>
     */
    private function resolveHeroConfig(): array
    {
        $desktop = $this->buildVariantPayload(
            config('hero.desktop', []),
            $this->siteMediaService->uploadedUrl('hero_desktop')
        );
        $mobile = $this->buildVariantPayload(
            config('hero.mobile', []),
            $this->siteMediaService->uploadedUrl('hero_mobile')
        );

        return [
            'hasDesktop' => $desktop['exists'],
            'hasMobile' => $mobile['exists'],
            'desktop' => $desktop,
            'mobile' => $mobile,
            'guidesEnabled' => app()->environment('local'),
        ];
    }

    /**
     * @param  array<string, mixed>  $cfg
     * @return array<string, mixed>
     */
    private function buildVariantPayload(array $cfg, ?string $cmsOverrideUrl = null): array
    {
        if ($cmsOverrideUrl !== null) {
            return [
                'exists' => true,
                'src' => $cmsOverrideUrl,
                'avifSrcSet' => '',
                'webpSrcSet' => '',
                'width' => (int) ($cfg['width'] ?? 2560),
                'height' => (int) ($cfg['height'] ?? 1100),
                'objectPosition' => (string) ($cfg['object_position'] ?? 'center'),
                'alt' => (string) ($cfg['alt'] ?? ''),
            ];
        }

        $master = (string) ($cfg['master'] ?? '');
        $base = (string) ($cfg['base'] ?? '');
        $widths = array_map('intval', (array) ($cfg['widths'] ?? []));

        $masterExists = $master !== '' && file_exists(public_path($master));
        $avifSources = [];
        $webpSources = [];

        foreach ($widths as $width) {
            $avifPath = "{$base}-{$width}.avif";
            if (file_exists(public_path($avifPath))) {
                $avifSources[] = '/'.$avifPath." {$width}w";
            }

            $webpPath = "{$base}-{$width}.webp";
            if (file_exists(public_path($webpPath))) {
                $webpSources[] = '/'.$webpPath." {$width}w";
            }
        }

        $exists = $masterExists || $avifSources !== [] || $webpSources !== [];

        return [
            'exists' => $exists,
            'src' => $masterExists ? '/'.$master : ($webpSources !== [] ? explode(' ', $webpSources[0])[0] : '/'.$master),
            'avifSrcSet' => implode(', ', $avifSources),
            'webpSrcSet' => implode(', ', $webpSources),
            'width' => (int) ($cfg['width'] ?? 2560),
            'height' => (int) ($cfg['height'] ?? 1100),
            'objectPosition' => (string) ($cfg['object_position'] ?? 'center'),
            'alt' => (string) ($cfg['alt'] ?? ''),
        ];
    }
}
