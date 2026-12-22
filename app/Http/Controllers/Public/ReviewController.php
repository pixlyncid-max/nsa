<?php

namespace App\Http\Controllers\Public;

use App\Enums\ProgramCategory;
use App\Http\Controllers\Controller;
use App\Models\Program;
use App\Services\PublicProgramService;
use App\Support\Brand;
use App\Support\LocaleUrl;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class ReviewController extends Controller
{
    public function __construct(
        private readonly PublicProgramService $programService,
    ) {}

    public function programs(Request $request): Response
    {
        $locale = app()->getLocale();
        $rawCategory = $request->query('category');
        $activeCategory = is_string($rawCategory) && ProgramCategory::tryFrom($rawCategory)
            ? $rawCategory
            : null;

        $programs = $this->programService->listPublic($activeCategory, $locale);
        $categories = $this->programService->categories($locale);

        $title = $locale === 'en' ? 'Work Programs' : 'Program Kerja';
        $description = $locale === 'en'
            ? 'Complete list of NSA public work programs, training, mentoring, and aquaculture supply chain initiatives.'
            : 'Daftar lengkap program kerja publik NSA mencakup pelatihan, pendampingan, dan penguatan rantai pasok akuakultur.';

        return Inertia::render('Public/Review/Programs', [
            'programs' => $programs,
            'categories' => $categories,
            'activeCategory' => $activeCategory,
        ])->withViewData('seo', [
            'title' => $title.' | '.Brand::shortName(),
            'description' => $description,
            'url' => LocaleUrl::canonical($request, $locale),
        ]);
    }

    public function programShow(string $slug, Request $request): Response|RedirectResponse
    {
        $locale = app()->getLocale();
        $program = Program::where('slug', $slug)->withLocale($locale)->firstOrFail();
        $user = $request->user();

        if ($program->status !== 'published' && (! $user || ! $user->isStaff())) {
            abort(404);
        }

        if (! $program->is_public) {
            if (! $user) {
                return redirect()->route('login')
                    ->with('info', 'Silakan masuk dengan akun anggota NSA Anda untuk mengakses program ini.');
            }

            if (! $user->isApprovedMember() && ! $user->isStaff()) {
                return redirect()->route('account.index')
                    ->with('error', 'Program ini khusus untuk anggota resmi NSA.');
            }
        }

        $detail = $this->programService->detail($program, $user, $locale);
        $payload = $detail['payload'];
        $hasEnTranslation = $program->hasCompleteTranslation('en', ['title', 'body']);
        $canonicalUrl = LocaleUrl::canonical(
            $request,
            ($locale === 'en' && ! $hasEnTranslation) ? 'id' : $locale
        );
        $seoSource = $payload['summary'] !== '' ? $payload['summary'] : $payload['body'];
        $seoDescription = Str::limit(
            trim((string) preg_replace('/\s+/', ' ', html_entity_decode(strip_tags($seoSource), ENT_QUOTES | ENT_HTML5, 'UTF-8'))),
            160
        );

        return Inertia::render('Public/Review/ProgramShow', [
            'program' => $payload,
            'isRegistered' => $detail['isRegistered'],
            'canRegister' => $detail['canRegister'],
        ])->withViewData('seo', [
            'title' => $payload['title'].' | '.Brand::shortName(),
            'description' => $seoDescription,
            'image' => $program->cover_url,
            'url' => $canonicalUrl,
            'has_en_translation' => $hasEnTranslation,
            'noindex' => ! $program->is_public || $program->status !== 'published',
            'ssr' => [
                'h1' => $payload['title'],
                'description' => $seoDescription,
                'links' => [
                    ['href' => LocaleUrl::route('review.programs', [], false, $locale), 'label' => $locale === 'en' ? 'Work Programs' : 'Program Kerja'],
                ],
            ],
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
