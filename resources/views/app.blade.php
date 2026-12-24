@php
    $currentLocale = app()->getLocale();
    $localeMeta = config("locales.locales.{$currentLocale}", config('locales.locales.id'));
    $htmlLang = $localeMeta['html_lang'] ?? $currentLocale;
    $ogLocale = $localeMeta['og_locale'] ?? 'id_ID';
    $alternateOgLocale = $currentLocale === 'en' ? 'id_ID' : 'en_US';
    $isNonIndexableArea = request()->is(
        'admin', 'admin/*',
        'akun', 'akun/*',
        'anggota', 'anggota/*',
        'keranjang', 'keranjang/*',
        'checkout', 'checkout/*',
        'login', 'register', 'forgot-password', 'reset-password', 'reset-password/*',
        'verify-email', 'verify-email/*', 'confirm-password',
        'en/keranjang', 'en/keranjang/*',
        'en/checkout', 'en/checkout/*'
    );
    $seoData = is_array($seo ?? null) ? $seo : [];
    $hasEnTranslation = array_key_exists('has_en_translation', $seoData)
        ? (bool) $seoData['has_en_translation']
        : true;
    $isUntranslatedEnPage = ! $isNonIndexableArea && $currentLocale === 'en' && ! $hasEnTranslation;
    $seoCanonical = ! $isNonIndexableArea
        ? (filled($seoData['canonical_override'] ?? null)
            ? trim((string) $seoData['canonical_override'])
            : \App\Support\LocaleUrl::canonical(request(), $isUntranslatedEnPage ? 'id' : null))
        : null;
    $seoAlternates = ! $isNonIndexableArea && $hasEnTranslation && \App\Support\LocaleUrl::isLocalizedRoute(request())
        ? \App\Support\LocaleUrl::alternates(request())
        : null;
    $seoSiteName = \App\Support\Brand::shortName();
    $seoTitle = (string) ($seoData['title'] ?? \App\Support\Brand::name());
    $seoDescription = (string) ($seoData['description'] ?? \App\Support\Brand::tagline());
    $ogTitle = (string) ($seoData['og_title'] ?? $seoTitle);
    $ogDescription = (string) ($seoData['og_description'] ?? $seoDescription);
    $twitterTitle = (string) ($seoData['twitter_title'] ?? $ogTitle);
    $twitterDescription = (string) ($seoData['twitter_description'] ?? $ogDescription);
    $seoType = (string) ($seoData['type'] ?? 'website');
    $siteOrigin = \App\Support\LocaleUrl::canonicalOrigin(request());
    $seoUrl = (string) ($seoData['url'] ?? ($seoCanonical ?? \App\Support\LocaleUrl::toCanonicalUrl(request()->url(), request())));
    $rawSeoImage = $seoData['image'] ?? null;
    if (! $rawSeoImage && ! $isNonIndexableArea) {
        $rawSeoImage = app(\App\Services\SiteMediaService::class)->uploadedUrl('hero_desktop')
            ?? (file_exists(public_path('images/brand/logo-navbar@3x.png')) ? '/images/brand/logo-navbar@3x.png' : null);
    }
    $seoImage = null;
    $seoImageWidth = 1200;
    $seoImageHeight = 630;
    $seoImageType = null;
    if (is_string($rawSeoImage) && trim($rawSeoImage) !== '') {
        $preparedOg = app(\App\Services\OpenGraphImageService::class)->prepare($rawSeoImage);
        if ($preparedOg !== null) {
            $imgUrl = $preparedOg['url'];
            $seoImage = preg_match('/^https?:\/\//i', $imgUrl)
                ? $imgUrl
                : $siteOrigin.'/'.ltrim($imgUrl, '/');
            $seoImageWidth = $preparedOg['width'];
            $seoImageHeight = $preparedOg['height'];
            $seoImageType = $preparedOg['type'];
        }
    }
    $orgSchema = [
        '@context' => 'https://schema.org',
        '@type' => 'Organization',
        'name' => \App\Support\Brand::name(),
        'alternateName' => \App\Support\Brand::shortName(),
        'url' => $siteOrigin,
        'logo' => $siteOrigin.'/images/brand/logo-navbar@3x.png',
    ];
    $pageSchema = is_array($seoData['schema'] ?? null) ? $seoData['schema'] : null;
    $pageSchemas = [];
    if ($pageSchema !== null) {
        $pageSchemas = array_is_list($pageSchema) ? $pageSchema : [$pageSchema];
    }
    $articleMeta = is_array($seoData['article_meta'] ?? null) ? $seoData['article_meta'] : null;
    $seoImageAlt = (string) ($seoData['image_alt'] ?? $seoTitle);
    $noscriptArticle = is_array($seoData['noscript'] ?? null) ? $seoData['noscript'] : null;
    $ssrFallback = is_array($seoData['ssr'] ?? null) ? $seoData['ssr'] : null;
    $forceNoindex = (bool) ($seoData['noindex'] ?? false);
    $forceNofollow = (bool) ($seoData['nofollow'] ?? false);
    $robotsAdvanced = trim((string) ($seoData['robots_advanced'] ?? ''));
    if ($robotsAdvanced === '') {
        $robotsAdvanced = 'max-image-preview:large, max-snippet:-1, max-video-preview:-1';
    }
    $googleSiteVerification = (string) env('GOOGLE_SITE_VERIFICATION', '');
    $robotsDirective = $isNonIndexableArea
        ? 'noindex, nofollow'
        : ($forceNoindex
            ? ($forceNofollow ? 'noindex, nofollow' : 'noindex, follow')
            : ($isUntranslatedEnPage
                ? 'noindex, follow'
                : ($forceNofollow ? "index, nofollow, {$robotsAdvanced}" : "index, follow, {$robotsAdvanced}")));
@endphp
<!DOCTYPE html>
<html lang="{{ $htmlLang }}">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">

        <link rel="icon" type="image/png" sizes="48x48" href="/images/brand/favicon-48x48.png">
        <link rel="icon" type="image/png" sizes="96x96" href="/images/brand/favicon-96x96.png">
        <link rel="icon" type="image/png" sizes="192x192" href="/images/brand/favicon-192x192.png">
        <link rel="icon" type="image/png" sizes="32x32" href="/images/brand/favicon-32x32.png">
        <link rel="icon" type="image/png" sizes="16x16" href="/images/brand/favicon-16x16.png">
        <link rel="apple-touch-icon" sizes="180x180" href="/images/brand/apple-touch-icon.png">
        <link rel="shortcut icon" href="/favicon.ico">

        <title inertia>{{ $seoTitle }}</title>

        @if ($googleSiteVerification !== '' && ! $isNonIndexableArea)
            <meta name="google-site-verification" content="{{ $googleSiteVerification }}">
        @endif
        <meta name="robots" content="{{ $robotsDirective }}">

        @if (! $isNonIndexableArea)
            <meta name="description" content="{{ $seoDescription }}">
            <meta property="og:site_name" content="{{ $seoSiteName }}">
            <meta property="og:type" content="{{ $seoType }}">
            <meta property="og:title" content="{{ $ogTitle }}">
            <meta property="og:description" content="{{ $ogDescription }}">
            <meta property="og:url" content="{{ $seoUrl }}">
            @if ($seoImage)
                <meta property="og:image" content="{{ $seoImage }}">
                <meta property="og:image:secure_url" content="{{ $seoImage }}">
                @if ($seoImageType)
                    <meta property="og:image:type" content="{{ $seoImageType }}">
                @endif
                <meta property="og:image:width" content="{{ $seoImageWidth }}">
                <meta property="og:image:height" content="{{ $seoImageHeight }}">
                <meta property="og:image:alt" content="{{ $seoImageAlt }}">
            @endif
            @if ($seoType === 'article' && $articleMeta)
                @if (! empty($articleMeta['published_time']))
                    <meta property="article:published_time" content="{{ $articleMeta['published_time'] }}">
                @endif
                @if (! empty($articleMeta['modified_time']))
                    <meta property="article:modified_time" content="{{ $articleMeta['modified_time'] }}">
                @endif
                @if (! empty($articleMeta['author']))
                    <meta property="article:author" content="{{ $articleMeta['author'] }}">
                @endif
                @if (! empty($articleMeta['section']))
                    <meta property="article:section" content="{{ $articleMeta['section'] }}">
                @endif
                @if (! empty($articleMeta['tags']) && is_array($articleMeta['tags']))
                    @foreach ($articleMeta['tags'] as $tagItem)
                        <meta property="article:tag" content="{{ $tagItem }}">
                    @endforeach
                @endif
            @endif
            <meta name="twitter:card" content="{{ $seoImage ? 'summary_large_image' : 'summary' }}">
            <meta name="twitter:title" content="{{ $twitterTitle }}">
            <meta name="twitter:description" content="{{ $twitterDescription }}">
            @if ($seoImage)
                @php
                    $rawTwitterImg = $seoData['twitter_image'] ?? null;
                    $twitterImgUrl = is_string($rawTwitterImg) && trim($rawTwitterImg) !== ''
                        ? (preg_match('/^https?:\/\//i', trim($rawTwitterImg)) ? trim($rawTwitterImg) : $siteOrigin.'/'.ltrim(trim($rawTwitterImg), '/'))
                        : $seoImage;
                @endphp
                <meta name="twitter:image" content="{{ $twitterImgUrl }}">
                <meta name="twitter:image:alt" content="{{ $seoImageAlt }}">
            @endif
        @endif

        @if (! $isNonIndexableArea && $seoCanonical)
            <link rel="canonical" href="{{ $seoCanonical }}">
            <meta property="og:locale" content="{{ $ogLocale }}">
            @if ($hasEnTranslation)
                <meta property="og:locale:alternate" content="{{ $alternateOgLocale }}">
            @endif
        @endif

        @if ($seoAlternates)
            <link rel="alternate" hreflang="id" href="{{ strtok($seoAlternates['id'], '?') ?: $seoAlternates['id'] }}">
            <link rel="alternate" hreflang="en" href="{{ strtok($seoAlternates['en'], '?') ?: $seoAlternates['en'] }}">
            <link rel="alternate" hreflang="x-default" href="{{ strtok($seoAlternates['id'], '?') ?: $seoAlternates['id'] }}">
        @endif

        @if (! $isNonIndexableArea)
            <script type="application/ld+json">{!! json_encode($orgSchema, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE) !!}</script>
            @foreach ($pageSchemas as $schemaItem)
                <script type="application/ld+json">{!! json_encode($schemaItem, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE) !!}</script>
            @endforeach
        @endif

        <!-- Google Fonts: Bricolage Grotesque & Plus Jakarta Sans -->
        <link rel="preconnect" href="https://fonts.googleapis.com">
        <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
        <link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400..700&family=Plus+Jakarta+Sans:wght@400..700&display=swap" rel="stylesheet">

        <!-- Scripts -->
        @routes
        @viteReactRefresh
        @vite(['resources/css/app.css', 'resources/js/app.tsx'])
        @inertiaHead
    </head>
    <body class="font-sans antialiased bg-white text-ink selection:bg-ocean selection:text-white min-h-screen">
        @inertia
        @if ($ssrFallback || $noscriptArticle)
            <noscript>
                <main style="max-width:860px;margin:2rem auto;padding:0 1rem;font-family:sans-serif;line-height:1.7;">
                    <h1>{{ $ssrFallback['h1'] ?? $noscriptArticle['title'] ?? $seoTitle }}</h1>
                    @if (! empty($noscriptArticle['date']) || ! empty($noscriptArticle['author']))
                        <p>{{ trim(($noscriptArticle['date'] ?? '').' '.($noscriptArticle['author'] ?? '')) }}</p>
                    @endif
                    @if (! empty($ssrFallback['description']) || ! empty($noscriptArticle['excerpt']))
                        <p>{{ $ssrFallback['description'] ?? $noscriptArticle['excerpt'] }}</p>
                    @endif
                    @if (! empty($noscriptArticle['body']))
                        <p>{{ $noscriptArticle['body'] }}</p>
                    @endif
                    @if (! empty($ssrFallback['links']) && is_array($ssrFallback['links']))
                        <nav aria-label="Navigasi Utama">
                            <ul>
                                @foreach ($ssrFallback['links'] as $link)
                                    @if (! empty($link['href']) && ! empty($link['label']))
                                        <li><a href="{{ $link['href'] }}">{{ $link['label'] }}</a></li>
                                    @endif
                                @endforeach
                            </ul>
                        </nav>
                    @endif
                </main>
            </noscript>
        @endif
    </body>
</html>
