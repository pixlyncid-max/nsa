<?php

namespace App\Http\Controllers\Public;

use App\Enums\FinancialReportType;
use App\Enums\ProgramCategory;
use App\Http\Controllers\Controller;
use App\Http\Requests\Public\StoreFinancialReportAccessRequest;
use App\Models\CoachedArea;
use App\Models\FinancialReport;
use App\Models\Program;
use App\Services\CoachedAreaService;
use App\Services\FinancialReportService;
use App\Services\PublicProgramService;
use App\Support\Brand;
use App\Support\LocaleUrl;
use Illuminate\Foundation\Auth\Access\AuthorizesRequests;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ReviewController extends Controller
{
    use AuthorizesRequests;

    public function __construct(
        private readonly PublicProgramService $programService,
        private readonly CoachedAreaService $coachedAreaService,
        private readonly FinancialReportService $financialReportService,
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
        $provinceId = $request->integer('province_id') ?: null;
        $regencyId = $request->integer('regency_id') ?: null;
        $districtId = $request->integer('district_id') ?: null;
        $villageId = $request->integer('village_id') ?: null;

        $areas = $this->coachedAreaService->listPublic(
            $provinceId,
            $regencyId,
            $districtId,
            $villageId,
            $locale,
        );

        $title = $locale === 'en' ? 'Our Coached Areas' : 'Wilayah Binaan Kami';
        $description = $locale === 'en'
            ? 'Explore ponds, biofloc clusters, and aquaculture centers actively mentored by NSA across Indonesia.'
            : 'Jelajahi tambak, kolam bioflok, dan sentra budidaya perikanan yang sedang didampingi oleh NSA di berbagai daerah.';

        return Inertia::render('Public/Review/CoachedAreas', [
            'areas' => $areas,
            'filters' => [
                'province_id' => $provinceId,
                'regency_id' => $regencyId,
                'district_id' => $districtId,
                'village_id' => $villageId,
            ],
        ])->withViewData('seo', [
            'title' => $title.' | '.Brand::shortName(),
            'description' => $description,
            'url' => LocaleUrl::canonical($request, $locale),
        ]);
    }

    public function coachedAreaShow(string $slug, Request $request): Response
    {
        $locale = app()->getLocale();
        $area = CoachedArea::where('slug', $slug)->withLocale($locale)->firstOrFail();
        $user = $request->user();

        if (! $area->is_published && (! $user || ! $user->isStaff())) {
            abort(404);
        }

        $detail = $this->coachedAreaService->detail($area, $locale);
        $hasEnTranslation = $area->hasCompleteTranslation('en', ['title']);
        $canonicalUrl = LocaleUrl::canonical(
            $request,
            ($locale === 'en' && ! $hasEnTranslation) ? 'id' : $locale
        );

        return Inertia::render('Public/Review/CoachedAreaShow', [
            'area' => $detail,
        ])->withViewData('seo', [
            'title' => $detail['title'].' | '.Brand::shortName(),
            'description' => Str::limit($detail['summary'], 160),
            'image' => $detail['cover_url'],
            'url' => $canonicalUrl,
            'has_en_translation' => $hasEnTranslation,
            'noindex' => ! $area->is_published,
        ]);
    }

    public function financialReports(Request $request): Response
    {
        $locale = app()->getLocale();
        $title = $locale === 'en' ? 'Financial Reports' : 'Laporan Keuangan';
        $payload = $this->financialReportService->publicPayload($request->user(), $locale);

        return Inertia::render('Public/Review/FinancialReports', $payload)->withViewData('seo', [
            'title' => $title.' | '.Brand::shortName(),
            'url' => LocaleUrl::canonical($request, $locale),
        ]);
    }

    public function requestFinancialAccess(StoreFinancialReportAccessRequest $request): RedirectResponse
    {
        $this->financialReportService->submitAccessRequest(
            $request->user(),
            (string) $request->validated('reason'),
        );

        $locale = app()->getLocale();

        return back()->with(
            'success',
            $locale === 'en'
                ? 'Your detailed financial report access request has been submitted.'
                : 'Permintaan akses laporan keuangan detail berhasil dikirim.'
        );
    }

    public function previewSummaryReport(FinancialReport $financialReport, Request $request): StreamedResponse
    {
        abort_unless($financialReport->type === FinancialReportType::Ringkas, 404);
        $this->authorize('view', $financialReport);

        return $this->financialReportService->streamDownload($financialReport, $request->user(), true);
    }

    public function downloadSummaryReport(FinancialReport $financialReport, Request $request): StreamedResponse
    {
        abort_unless($financialReport->type === FinancialReportType::Ringkas, 404);
        $this->authorize('download', $financialReport);

        $user = $request->user();
        abort_unless($user && ($user->isApprovedMember() || $user->isStaff()), 403);

        return $this->financialReportService->streamDownload($financialReport, $user, false);
    }

    public function previewDetailReport(FinancialReport $financialReport, Request $request): StreamedResponse
    {
        abort_unless($financialReport->type === FinancialReportType::Detail, 404);
        $this->authorize('view', $financialReport);

        return $this->financialReportService->streamDownload($financialReport, $request->user(), true);
    }

    public function downloadDetailReport(FinancialReport $financialReport, Request $request): StreamedResponse
    {
        abort_unless($financialReport->type === FinancialReportType::Detail, 404);
        $this->authorize('download', $financialReport);

        return $this->financialReportService->streamDownload($financialReport, $request->user(), false);
    }
}
