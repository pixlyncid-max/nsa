<?php

use App\Http\Controllers\Api\RegionController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\Public\AboutController;
use App\Http\Controllers\Public\CartController;
use App\Http\Controllers\Public\CheckoutController;
use App\Http\Controllers\Public\ContactController;
use App\Http\Controllers\Public\DpcController;
use App\Http\Controllers\Public\DppController;
use App\Http\Controllers\Public\DpwController;
use App\Http\Controllers\Public\HomeController;
use App\Http\Controllers\Public\LegalController;
use App\Http\Controllers\Public\LocaleController;
use App\Http\Controllers\Public\PartnershipController;
use App\Http\Controllers\Public\PostController;
use App\Http\Controllers\Public\ProductController;
use App\Http\Controllers\Public\ProgramController;
use App\Http\Controllers\Public\ReviewController;
use App\Http\Controllers\Public\SitemapController;
use App\Http\Controllers\Public\VerificationController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

// Pemilih Bahasa (simpan cookie 'locale' & users.locale)
Route::post('/locale', [LocaleController::class, 'update'])->name('locale.update');

// =========================================================================
// Halaman Publik Terlokalisasi (id tanpa awalan, en berawalan /en)
// =========================================================================
Route::localized(function () {
    Route::get('/', [HomeController::class, 'index'])->name('home');

    // Halaman Konten Statis & Informasi
    Route::get('/tentang-kami', [AboutController::class, 'index'])->name('about');
    Route::get('/kebijakan-privasi', [LegalController::class, 'privacy'])->name('legal.privacy');
    Route::get('/syarat-ketentuan', [LegalController::class, 'terms'])->name('legal.terms');

    // Program Kerja NSA (rute lama dialihkan permanen 301 ke /tinjau-kami/program-kerja/{slug})
    Route::get('/program/{slug}', fn (string $slug) => redirect(
        lroute('review.program_show', ['slug' => $slug]),
        301
    ))->name('program.show');
    Route::post('/program/{slug}/daftar', [ProgramController::class, 'register'])
        ->middleware('auth')
        ->name('program.register');

    // Tinjau Kami (Program Kerja, Wilayah Binaan, Laporan Keuangan)
    Route::prefix('tinjau-kami')->name('review.')->group(function () {
        Route::get('/program-kerja', [ReviewController::class, 'programs'])->name('programs');
        Route::get('/program-kerja/{slug}', [ReviewController::class, 'programShow'])->name('program_show');
        Route::post('/program-kerja/{slug}/daftar', [ProgramController::class, 'register'])
            ->middleware(['auth', 'throttle:10,1'])
            ->name('program_register');
        Route::get('/wilayah-binaan', [ReviewController::class, 'coachedAreas'])->name('coached_areas');
        Route::get('/wilayah-binaan/{slug}', [ReviewController::class, 'coachedAreaShow'])->name('coached_area_show');
        Route::get('/laporan-keuangan', [ReviewController::class, 'financialReports'])->name('financial_reports');
        Route::post('/laporan-keuangan/ajukan-akses', [ReviewController::class, 'requestFinancialAccess'])
            ->middleware(['auth', 'throttle:5,1'])
            ->name('financial_reports.request_access');
    });

    // Verifikasi Publik Kartu Anggota NSA (KTA)
    Route::get('/verifikasi/{token}', [VerificationController::class, 'verify'])->name('member.verify');

    Route::get('/kemitraan', [PartnershipController::class, 'index'])->name('partnership.index');
    Route::post('/kemitraan', [PartnershipController::class, 'store'])
        ->middleware('throttle:10,1')
        ->name('partnership.store');

    Route::get('/artikel', fn (Request $request) => app(PostController::class)->index($request, 'article'))->name('article.index');
    Route::get('/artikel/{slug}', fn (Request $request, string $slug) => app(PostController::class)->show($request, $slug, 'article'))->name('article.show');

    Route::get('/berita', fn (Request $request) => app(PostController::class)->index($request, 'news'))->name('news.index');
    Route::get('/berita/{slug}', fn (Request $request, string $slug) => app(PostController::class)->show($request, $slug, 'news'))->name('news.show');

    Route::get('/kontak', [ContactController::class, 'index'])->name('contact.index');
    Route::post('/kontak', [ContactController::class, 'store'])
        ->middleware('throttle:5,1')
        ->name('contact.store');

    Route::prefix('organisasi')->name('organization.')->group(function () {
        Route::get('/', fn () => redirect(lroute('organization.dpp'), 301))->name('index');
        Route::get('/dpp', [DppController::class, 'index'])->name('dpp');
        Route::get('/dpw', [DpwController::class, 'index'])->name('dpw');
        Route::get('/dpc', [DpcController::class, 'index'])->name('dpc');
        Route::get('/dpc/regencies', [DpcController::class, 'regencies'])->name('dpc.regencies');
    });

    // Produk NSA
    Route::prefix('produk')->name('product.')->group(function () {
        Route::get('/', [ProductController::class, 'index'])->name('index');
        Route::get('/detail/{slug}', [ProductController::class, 'show'])->name('show');
        Route::get('/{group}', [ProductController::class, 'group'])
            ->where('group', 'air-tawar|air-laut|lain-lain')
            ->name('group');
        Route::get('/{group}/{subCategory}', [ProductController::class, 'subCategory'])
            ->where('group', 'air-tawar|air-laut|lain-lain')
            ->name('subCategory');
        Route::get('/{slug}', [ProductController::class, 'show'])->name('show.slug');
    });

    // Keranjang Belanja
    Route::prefix('keranjang')->name('cart.')->group(function () {
        Route::get('/', [CartController::class, 'index'])->name('index');
        Route::get('/data', [CartController::class, 'data'])->name('data');
        Route::post('/tambah', [CartController::class, 'add'])->middleware('throttle:60,1')->name('add');
        Route::patch('/item/{cartItem}', [CartController::class, 'update'])->middleware('throttle:60,1')->name('update');
        Route::delete('/item/{cartItem}', [CartController::class, 'remove'])->middleware('throttle:60,1')->name('remove');
        Route::post('/kosongkan', [CartController::class, 'clear'])->middleware('throttle:30,1')->name('clear');
    });

    // Checkout (Wajib Login)
    Route::middleware('auth')->prefix('checkout')->name('checkout.')->group(function () {
        Route::get('/', [CheckoutController::class, 'index'])->name('index');
        Route::post('/', [CheckoutController::class, 'store'])->middleware('throttle:10,1')->name('store');
        Route::get('/sukses/{order:code}', [CheckoutController::class, 'success'])->name('success');
    });
});

// Pratinjau & Unduhan Laporan Keuangan
// Ringkas: pratinjau terbuka untuk umum, unduhan hanya untuk anggota approved / staff
Route::get('/tinjau-kami/laporan-keuangan/pratinjau/{financialReport}', [ReviewController::class, 'previewSummaryReport'])
    ->middleware('throttle:60,1')
    ->name('review.financial_reports.preview_summary');
Route::get('/tinjau-kami/laporan-keuangan/unduh/{financialReport}', [ReviewController::class, 'downloadSummaryReport'])
    ->middleware(['auth', 'throttle:30,1'])
    ->name('review.financial_reports.download_summary');
Route::get('/tinjau-kami/laporan-keuangan/detail-pratinjau/{financialReport}', [ReviewController::class, 'previewDetailReport'])
    ->middleware(['auth', 'signed', 'throttle:60,1'])
    ->name('review.financial_reports.preview_detail');
Route::get('/tinjau-kami/laporan-keuangan/detail-unduh/{financialReport}', [ReviewController::class, 'downloadDetailReport'])
    ->middleware(['auth', 'signed', 'throttle:30,1'])
    ->name('review.financial_reports.download_detail');

// Sitemap XML (memuat sitemap_index.xml, sitemap.xml gabungan, sub-sitemap per kategori, dan news-sitemap.xml)
Route::get('/sitemap_index.xml', [SitemapController::class, 'sitemapIndex'])->name('sitemap.index');
Route::get('/sitemap.xml', [SitemapController::class, 'index'])->name('sitemap');
Route::get('/sitemap-pages.xml', [SitemapController::class, 'pages'])->name('sitemap.pages');
Route::get('/sitemap-posts.xml', [SitemapController::class, 'posts'])->name('sitemap.posts');
Route::get('/sitemap-products.xml', [SitemapController::class, 'products'])->name('sitemap.products');
Route::get('/news-sitemap.xml', [SitemapController::class, 'newsSitemap'])->name('sitemap.news');
Route::get('/news-sitemap-{page}.xml', [SitemapController::class, 'newsSitemap'])
    ->whereNumber('page')
    ->name('sitemap.news.page');

// API Wilayah Indonesia (Cascading)
Route::get('/api/wilayah/{level}', [RegionController::class, 'wilayah'])
    ->middleware('throttle:120,1')
    ->name('api.wilayah');

Route::prefix('api/regions')->middleware('throttle:120,1')->name('api.regions.')->group(function () {
    Route::get('/provinces', [RegionController::class, 'provinces'])->name('provinces');
    Route::get('/regencies', [RegionController::class, 'regencies'])->name('regencies');
    Route::get('/districts', [RegionController::class, 'districts'])->name('districts');
    Route::get('/villages', [RegionController::class, 'villages'])->name('villages');
});

Route::get('/desain', function () {
    abort_unless(app()->environment('local'), 404);

    return Inertia::render('Design/Gallery');
})->name('design');

Route::get('/dashboard', function () {
    return view('dashboard');
})->middleware(['auth', 'verified'])->name('dashboard');

Route::middleware('auth')->group(function () {
    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::delete('/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');
});

require __DIR__.'/auth.php';
