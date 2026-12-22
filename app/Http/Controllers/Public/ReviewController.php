<?php

namespace App\Http\Controllers\Public;

use App\Http\Controllers\Controller;
use App\Support\Brand;
use App\Support\LocaleUrl;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ReviewController extends Controller
{
    public function programs(Request $request): Response
    {
        $locale = app()->getLocale();
        $title = $locale === 'en' ? 'Work Programs' : 'Program Kerja';

        return Inertia::render('Public/Review/Programs')->withViewData('seo', [
            'title' => $title.' | '.Brand::shortName(),
            'url' => LocaleUrl::canonical($request, $locale),
        ]);
    }

    public function coachedAreas(Request $request): Response
    {
        $locale = app()->getLocale();
        $title = $locale === 'en' ? 'Coached Areas' : 'Wilayah Binaan Kami';

        return Inertia::render('Public/Review/CoachedAreas')->withViewData('seo', [
            'title' => $title.' | '.Brand::shortName(),
            'url' => LocaleUrl::canonical($request, $locale),
        ]);
    }

    public function financialReports(Request $request): Response
    {
        $locale = app()->getLocale();
        $title = $locale === 'en' ? 'Financial Reports' : 'Laporan Keuangan';

        return Inertia::render('Public/Review/FinancialReports')->withViewData('seo', [
            'title' => $title.' | '.Brand::shortName(),
            'url' => LocaleUrl::canonical($request, $locale),
        ]);
    }
}
