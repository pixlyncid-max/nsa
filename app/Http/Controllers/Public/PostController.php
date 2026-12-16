<?php

namespace App\Http\Controllers\Public;

use App\Enums\PostType;
use App\Http\Controllers\Controller;
use App\Models\ActivityPhoto;
use App\Models\ContentTranslation;
use App\Models\Post;
use App\Models\PostCategory;
use App\Support\Brand;
use App\Support\LocaleUrl;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class PostController extends Controller
{
    /**
     * Tampilkan daftar postingan untuk /artikel atau /berita.
     */
    public function index(Request $request, string $type = 'article'): Response
    {
        $locale = app()->getLocale();
        $sourceLocale = (string) config('translation.source_locale', 'id');
        $postType = $type === 'news' ? PostType::News : PostType::Article;
        $typeLabel = $locale === 'en'
            ? ($postType === PostType::News ? 'News' : 'Articles')
            : ($postType === PostType::News ? 'Berita' : 'Artikel');

        $query = Post::query()
            ->where('type', $postType)
            ->visiblePublicly()
            ->withLocale($locale)
            ->with([
                'category' => fn ($q) => $q->select(['id', 'name', 'slug'])->withLocale($locale),
                'author:id,name',
            ]);

        // Filter Kategori (tetap memakai slug yang sama)
        if ($categorySlug = $request->input('category')) {
            $query->whereHas('category', function ($q) use ($categorySlug) {
                $q->where('slug', $categorySlug);
            });
        }

        // Pencarian Kata Kunci: cari pada teks Indonesia DAN terjemahan bahasa aktif
        if ($keyword = $request->input('q')) {
            $query->where(function ($q) use ($keyword, $locale, $sourceLocale) {
                $q->where('title', 'like', "%{$keyword}%")
                    ->orWhere('excerpt', 'like', "%{$keyword}%")
                    ->orWhere('body', 'like', "%{$keyword}%");

                if ($locale !== $sourceLocale) {
                    $q->orWhereHas('translations', function ($tr) use ($keyword, $locale) {
                        $tr->where('locale', $locale)
                            ->whereIn('status', [
                                ContentTranslation::STATUS_DONE,
                                ContentTranslation::STATUS_MANUAL,
                            ])
                            ->where('value', 'like', "%{$keyword}%");
                    });
                }
            });
        }

        $posts = $query->latest('published_at')->paginate(9)->withQueryString();

        // Transformasi field terlokalisasi + estimasi waktu baca
        $posts->getCollection()->transform(function (Post $post) use ($locale) {
            $localizedBody = (string) ($post->tr('body', $locale) ?? '');
            $wordCount = str_word_count(strip_tags($localizedBody));

            return [
                'id' => $post->id,
                'type' => $post->type?->value ?? (string) $post->type,
                'title' => $post->tr('title', $locale),
                'slug' => $post->slug,
                'excerpt' => $post->tr('excerpt', $locale),
                'body' => $localizedBody,
                'cover' => $post->coverUrl(),
                'status' => $post->status,
                'published_at' => $post->published_at,
                'reading_time' => max(1, (int) ceil($wordCount / 200)),
                'category' => $post->category ? [
                    'id' => $post->category->id,
                    'name' => $post->category->tr('name', $locale),
                    'slug' => $post->category->slug,
                ] : null,
                'author' => $post->publisher_name ? [
                    'id' => 0,
                    'name' => $post->publisher_name,
                ] : null,
            ];
        });

        $categories = PostCategory::whereHas('posts', function ($q) use ($postType) {
            $q->where('type', $postType)
                ->visiblePublicly();
        })
            ->withLocale($locale)
            ->get(['id', 'name', 'slug'])
            ->map(fn (PostCategory $cat) => [
                'id' => $cat->id,
                'name' => $cat->tr('name', $locale),
                'slug' => $cat->slug,
            ]);

        $postLinks = $posts->getCollection()->map(fn (array $item) => [
            'href' => LocaleUrl::route($postType === PostType::News ? 'news.show' : 'article.show', ['slug' => $item['slug']], false, $locale),
            'label' => (string) $item['title'],
        ])->all();
        $postLinks[] = [
            'href' => LocaleUrl::route('home', [], false, $locale),
            'label' => $locale === 'en' ? 'Home' : 'Beranda',
        ];
        $postLinks[] = [
            'href' => LocaleUrl::route($postType === PostType::News ? 'article.index' : 'news.index', [], false, $locale),
            'label' => $postType === PostType::News ? ($locale === 'en' ? 'Articles' : 'Artikel') : ($locale === 'en' ? 'News' : 'Berita'),
        ];

        $seoTitle = $typeLabel.' | '.Brand::shortName();
        $seoDescription = $locale === 'en'
            ? "Latest {$typeLabel} on Indonesian aquaculture, fish farming technology, and ".Brand::shortName().' updates.'
            : "Kumpulan {$typeLabel} terbaru seputar budidaya perikanan, teknologi akuakultur, dan kegiatan ".Brand::shortName().'.';

        $activityPhotos = collect();
        try {
            if (Schema::hasTable('activity_photos')) {
                $activityPhotos = ActivityPhoto::query()
                    ->active()
                    ->ordered()
                    ->limit(24)
                    ->get()
                    ->map(fn (ActivityPhoto $photo) => [
                        'id' => $photo->id,
                        'title' => $photo->title,
                        'caption' => $photo->caption,
                        'location' => $photo->location,
                        'activity_date' => $photo->activity_date?->translatedFormat('d M Y'),
                        'image_url' => $photo->imageUrl(),
                    ])
                    ->filter(fn (array $item) => filled($item['image_url']))
                    ->values();
            }
        } catch (\Throwable) {
            $activityPhotos = collect();
        }

        return Inertia::render('Public/Post/Index', [
            'type' => $type,
            'typeLabel' => $typeLabel,
            'posts' => $posts,
            'categories' => $categories,
            'activityPhotos' => $activityPhotos,
            'filters' => [
                'category' => $request->input('category', ''),
                'q' => $request->input('q', ''),
            ],
        ])->withViewData('seo', [
            'title' => $seoTitle,
            'description' => $seoDescription,
            'noindex' => filled($request->input('q')),
            'ssr' => [
                'h1' => $typeLabel.' '.Brand::shortName(),
                'description' => $seoDescription,
                'links' => $postLinks,
            ],
        ]);
    }

    /**
     * Tampilkan detail artikel atau berita berdasarkan slug.
     */
    public function show(Request $request, string $slug, string $type = 'article'): Response
    {
        $locale = app()->getLocale();
        $postType = $type === 'news' ? PostType::News : PostType::Article;

        $postQuery = Post::query()
            ->where('slug', $slug)
            ->where('type', $postType)
            ->withLocale($locale)
            ->with([
                'category' => fn ($q) => $q->select(['id', 'name', 'slug'])->withLocale($locale),
                'author:id,name',
            ]);

        // Jika bukan admin/staff, hanya postingan published yang bisa dibuka
        $user = $request->user();
        if (! $user || ! $user->isStaff()) {
            $postQuery->visiblePublicly();
        }

        $post = $postQuery->firstOrFail();

        $localizedBody = (string) ($post->tr('body', $locale) ?? '');
        $wordCount = str_word_count(strip_tags($localizedBody));
        $readingTime = max(1, (int) ceil($wordCount / 200));

        // Artikel / Berita Terkait (prioritas kategori sama, fallback ke postingan terbaru bertipe sama jika < 3)
        $relatedCollection = Post::query()
            ->where('type', $postType)
            ->visiblePublicly()
            ->where('id', '!=', $post->id)
            ->when($post->category_id, fn ($q) => $q->where('category_id', $post->category_id))
            ->latest('published_at')
            ->take(3)
            ->withLocale($locale)
            ->with([
                'category' => fn ($q) => $q->select(['id', 'name', 'slug'])->withLocale($locale),
                'author:id,name',
            ])
            ->get();

        if ($relatedCollection->count() < 3) {
            $excludeIds = $relatedCollection->pluck('id')->push($post->id)->all();
            $fallbackRelated = Post::query()
                ->where('type', $postType)
                ->visiblePublicly()
                ->whereNotIn('id', $excludeIds)
                ->latest('published_at')
                ->take(3 - $relatedCollection->count())
                ->withLocale($locale)
                ->with([
                    'category' => fn ($q) => $q->select(['id', 'name', 'slug'])->withLocale($locale),
                    'author:id,name',
                ])
                ->get();
            $relatedCollection = $relatedCollection->concat($fallbackRelated);
        }

        $relatedPosts = $relatedCollection->map(fn (Post $rel) => [
            'id' => $rel->id,
            'title' => $rel->tr('title', $locale),
            'slug' => $rel->slug,
            'excerpt' => $rel->tr('excerpt', $locale),
            'cover' => $rel->coverUrl(),
            'published_at' => $rel->published_at,
            'category' => $rel->category ? [
                'id' => $rel->category->id,
                'name' => $rel->category->tr('name', $locale),
                'slug' => $rel->category->slug,
            ] : null,
            'author' => $rel->publisher_name ? [
                'id' => 0,
                'name' => $rel->publisher_name,
            ] : null,
        ]);

        $localizedTitle = (string) ($post->tr('title', $locale) ?? $post->title);
        $localizedExcerpt = (string) ($post->tr('excerpt', $locale) ?? '');
        $seoDescription = Str::limit(
            trim((string) preg_replace('/\s+/', ' ', html_entity_decode(strip_tags($localizedExcerpt !== '' ? $localizedExcerpt : $localizedBody), ENT_QUOTES | ENT_HTML5, 'UTF-8'))),
            160
        );

        $hasEnTranslation = $post->hasCompleteTranslation('en', ['title', 'body']);
        $siteOrigin = LocaleUrl::canonicalOrigin($request);
        $canonicalUrl = LocaleUrl::canonical(
            $request,
            ($locale === 'en' && ! $hasEnTranslation) ? 'id' : $locale
        );

        $plainArticleBody = trim((string) preg_replace('/\s+/', ' ', html_entity_decode(strip_tags($localizedBody), ENT_QUOTES | ENT_HTML5, 'UTF-8')));
        $absoluteCover = $post->coverUrl()
            ? (preg_match('/^https?:\/\//i', (string) $post->coverUrl())
                ? $post->coverUrl()
                : $siteOrigin.'/'.ltrim((string) $post->coverUrl(), '/'))
            : null;
        $brandName = Brand::name();
        $authorName = $post->publisher_name ?: $brandName;

        $articleSchema = array_filter([
            '@context' => 'https://schema.org',
            '@type' => $postType === PostType::News ? 'NewsArticle' : 'Article',
            'headline' => $localizedTitle,
            'description' => $seoDescription,
            'image' => $absoluteCover ? [$absoluteCover] : null,
            'datePublished' => ($post->published_at ?? $post->created_at)?->toAtomString(),
            'dateModified' => $post->updated_at?->toAtomString(),
            'author' => [
                '@type' => $post->publisher_name ? 'Person' : 'Organization',
                'name' => $authorName,
            ],
            'publisher' => [
                '@type' => 'Organization',
                'name' => $brandName,
                'url' => $siteOrigin,
                'logo' => [
                    '@type' => 'ImageObject',
                    'url' => $siteOrigin.'/images/brand/logo-navbar@3x.png',
                ],
            ],
            'mainEntityOfPage' => [
                '@type' => 'WebPage',
                '@id' => $canonicalUrl,
            ],
            'articleBody' => Str::limit($plainArticleBody, 5000),
        ], fn ($v) => $v !== null);

        return Inertia::render('Public/Post/Show', [
            'type' => $type,
            'typeLabel' => $locale === 'en'
                ? ($postType === PostType::News ? 'News' : 'Article')
                : ($postType === PostType::News ? 'Berita' : 'Artikel'),
            'post' => [
                'id' => $post->id,
                'title' => $localizedTitle,
                'slug' => $post->slug,
                'excerpt' => $localizedExcerpt,
                'body' => $localizedBody,
                'cover' => $post->coverUrl(),
                'published_at' => $post->published_at?->translatedFormat('d F Y') ?? '',
                'category' => $post->category ? [
                    'id' => $post->category->id,
                    'name' => $post->category->tr('name', $locale),
                    'slug' => $post->category->slug,
                ] : null,
                'author' => $post->publisher_name ? [
                    'id' => 0,
                    'name' => $post->publisher_name,
                ] : null,
                'reading_time' => $readingTime,
            ],
            'relatedPosts' => $relatedPosts,
        ])->withViewData('seo', [
            'type' => 'article',
            'title' => $localizedTitle.' | '.Brand::shortName(),
            'description' => $seoDescription,
            'image' => $post->coverUrl(),
            'url' => $canonicalUrl,
            'has_en_translation' => $hasEnTranslation,
            'schema' => $articleSchema,
            'noscript' => [
                'title' => $localizedTitle,
                'date' => $post->published_at?->translatedFormat('d F Y') ?? '',
                'author' => $post->publisher_name,
                'excerpt' => $localizedExcerpt,
                'body' => $plainArticleBody,
            ],
            'ssr' => [
                'h1' => $localizedTitle,
                'description' => $localizedExcerpt,
                'links' => collect($relatedPosts)->map(fn (array $rel) => [
                    'href' => LocaleUrl::route($postType === PostType::News ? 'news.show' : 'article.show', ['slug' => $rel['slug']], false, $locale),
                    'label' => (string) $rel['title'],
                ])->all(),
            ],
        ]);
    }
}
