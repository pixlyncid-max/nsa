<?php

namespace App\Support;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

class LocaleUrl
{
    private const PRODUCTION_HOST = 'nsa.or.id';

    /**
     * Menghasilkan URL route sesuai bahasa aktif (atau locale tertentu).
     */
    public static function route(string $name, mixed $parameters = [], bool $absolute = true, ?string $locale = null): string
    {
        $targetLocale = self::normalizeLocale($locale ?? app()->getLocale());
        $baseName = str_starts_with($name, 'en.') ? substr($name, 3) : $name;

        if ($targetLocale === 'en' && Route::has('en.'.$baseName)) {
            return route('en.'.$baseName, $parameters, $absolute);
        }

        return route($baseName, $parameters, $absolute);
    }

    /**
     * Mengembalikan origin kanonik: selalu https://nsa.or.id untuk domain production (www/non-www),
     * dan tetap mempertahankan host lokal pada lingkungan development/testing.
     */
    public static function canonicalOrigin(?Request $request = null): string
    {
        $req = $request ?? request();
        $host = strtolower((string) $req->getHost());

        if ($host === self::PRODUCTION_HOST || $host === 'www.'.self::PRODUCTION_HOST) {
            return 'https://'.self::PRODUCTION_HOST;
        }

        $schemeAndHost = $req->getSchemeAndHttpHost();

        return is_string($schemeAndHost) && $schemeAndHost !== ''
            ? rtrim($schemeAndHost, '/')
            : rtrim((string) config('app.url', 'https://'.self::PRODUCTION_HOST), '/');
    }

    /**
     * Menormalisasi URL absolut ke origin kanonik (HTTPS + non-www di production).
     */
    public static function toCanonicalUrl(string $url, ?Request $request = null): string
    {
        $origin = self::canonicalOrigin($request);
        $path = (string) (parse_url($url, PHP_URL_PATH) ?? '/');
        $query = parse_url($url, PHP_URL_QUERY);

        $normalized = $origin.($path === '' ? '/' : $path);

        return is_string($query) && $query !== '' ? $normalized.'?'.$query : $normalized;
    }

    /**
     * Menghasilkan peta URL padanan (id & en) untuk halaman saat ini,
     * mempertahankan parameter rute dan query string.
     *
     * @return array<string, string>
     */
    public static function alternates(Request $request): array
    {
        $route = $request->route();
        $routeName = $route?->getName();
        $queryString = $request->getQueryString();
        $suffix = $queryString ? '?'.$queryString : '';

        if (is_string($routeName) && $routeName !== '') {
            $baseName = str_starts_with($routeName, 'en.') ? substr($routeName, 3) : $routeName;
            // Normalisasi alias rute produk (/produk/{slug} -> /produk/detail/{slug})
            if ($baseName === 'product.show.slug') {
                $baseName = 'product.show';
            }

            $params = $route->parameters();

            if (Route::has($baseName) && Route::has('en.'.$baseName)) {
                return [
                    'id' => self::toCanonicalUrl(route($baseName, $params, true).$suffix, $request),
                    'en' => self::toCanonicalUrl(route('en.'.$baseName, $params, true).$suffix, $request),
                ];
            }
        }

        $current = self::toCanonicalUrl($request->fullUrl(), $request);

        return [
            'id' => $current,
            'en' => $current,
        ];
    }

    /**
     * Memeriksa apakah halaman saat ini merupakan rute publik yang dilokalisasi.
     */
    public static function isLocalizedRoute(Request $request): bool
    {
        $routeName = $request->route()?->getName();
        if (! is_string($routeName) || $routeName === '') {
            return false;
        }

        $baseName = str_starts_with($routeName, 'en.') ? substr($routeName, 3) : $routeName;
        if ($baseName === 'product.show.slug') {
            $baseName = 'product.show';
        }

        return Route::has($baseName) && Route::has('en.'.$baseName);
    }

    /**
     * Mengembalikan URL canonical bersih (HTTPS, non-www di production, bebas parameter tracking).
     */
    public static function canonical(Request $request, ?string $forceLocale = null): string
    {
        $locale = self::normalizeLocale($forceLocale ?? app()->getLocale());
        $alternates = self::alternates($request);
        $url = $alternates[$locale] ?? self::toCanonicalUrl($request->url(), $request);

        return strtok($url, '?') ?: $url;
    }

    public static function normalizeLocale(?string $locale): string
    {
        $supported = (array) config('locales.supported', ['id', 'en']);
        $default = (string) config('locales.default', 'id');

        if (is_string($locale) && in_array($locale, $supported, true)) {
            return $locale;
        }

        return $default;
    }
}
