<?php

namespace App\Models;

use App\Enums\PostType;
use App\Models\Concerns\HasAutoTranslations;
use App\Support\Brand;
use App\Support\LocaleUrl;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Str;
use RalphJSmit\Laravel\SEO\Support\HasSEO;
use RalphJSmit\Laravel\SEO\Support\SEOData;

class Post extends Model
{
    use HasAutoTranslations, HasFactory, HasSEO;

    /** @var list<string> */
    protected array $translatable = ['title', 'excerpt', 'body'];

    /** @var list<string> */
    protected array $translatableHtml = ['body'];

    protected $fillable = [
        'type',
        'content_language',
        'category_id',
        'tags',
        'focus_keyphrase',
        'related_keyphrases',
        'author_id',
        'publisher_name',
        'source_name',
        'source_url',
        'title',
        'seo_title',
        'slug',
        'canonical_url',
        'excerpt',
        'meta_description',
        'body',
        'cover',
        'cover_gallery',
        'cover_alt',
        'cover_caption',
        'cover_credit',
        'seo_image',
        'og_title',
        'og_description',
        'og_image',
        'twitter_title',
        'twitter_description',
        'twitter_image',
        'robots_index',
        'robots_follow',
        'robots_advanced',
        'schema_type',
        'breadcrumb_title',
        'seo_status',
        'seo_score',
        'readability_status',
        'readability_score',
        'seo_analyzed_at',
        'seo_analyzer_version',
        'status',
        'published_at',
    ];

    protected function casts(): array
    {
        return [
            'type' => PostType::class,
            'published_at' => 'datetime',
            'related_keyphrases' => 'array',
            'cover_gallery' => 'array',
            'robots_index' => 'boolean',
            'robots_follow' => 'boolean',
            'seo_score' => 'integer',
            'readability_score' => 'integer',
            'seo_analyzed_at' => 'datetime',
        ];
    }

    public function scopeVisiblePublicly(Builder $query): Builder
    {
        return $query->where(function (Builder $q) {
            $q->where('status', 'published')
                ->orWhere(function (Builder $scheduled) {
                    $scheduled->where('status', 'scheduled')
                        ->whereNotNull('published_at')
                        ->where('published_at', '<=', now());
                });
        });
    }

    public function scopeIndexable(Builder $query): Builder
    {
        return $query->where(function (Builder $q) {
            $q->whereNull('robots_index')->orWhere('robots_index', true);
        });
    }

    public function coverUrl(): ?string
    {
        return self::resolveMediaUrl($this->cover);
    }

    /**
     * @return list<string>
     */
    public function coverGalleryPaths(): array
    {
        $gallery = is_array($this->cover_gallery) ? $this->cover_gallery : [];
        $paths = array_values(array_unique(array_filter(
            array_map(fn ($item) => is_string($item) ? trim($item) : '', $gallery),
            fn (string $path) => $path !== ''
        )));

        if ($paths === [] && is_string($this->cover) && trim($this->cover) !== '') {
            $paths[] = trim($this->cover);
        }

        return $paths;
    }

    /**
     * @return list<string>
     */
    public function coverGalleryUrls(): array
    {
        return array_values(array_filter(
            array_map(fn (string $path) => self::resolveMediaUrl($path), $this->coverGalleryPaths()),
            fn (?string $url) => $url !== null
        ));
    }

    public function seoImageUrl(): ?string
    {
        return self::resolveMediaUrl($this->seo_image) ?? $this->coverUrl();
    }

    public function ogImageUrl(): ?string
    {
        return self::resolveMediaUrl($this->og_image) ?? $this->seoImageUrl();
    }

    public function twitterImageUrl(): ?string
    {
        return self::resolveMediaUrl($this->twitter_image) ?? $this->ogImageUrl();
    }

    public static function resolveMediaUrl(?string $path): ?string
    {
        if (! is_string($path) || trim($path) === '') {
            return null;
        }

        $trimmed = trim($path);
        if (str_starts_with($trimmed, 'http://') || str_starts_with($trimmed, 'https://') || str_starts_with($trimmed, '/')) {
            return $trimmed;
        }

        return '/storage/'.ltrim($trimmed, '/');
    }

    public function resolvedRobots(): string
    {
        $index = ($this->robots_index ?? true) ? 'index' : 'noindex';
        $follow = ($this->robots_follow ?? true) ? 'follow' : 'nofollow';
        $advanced = trim((string) ($this->robots_advanced ?? ''));

        if ($advanced === '') {
            $advanced = 'max-image-preview:large, max-snippet:-1, max-video-preview:-1';
        }

        return "{$index}, {$follow}, {$advanced}";
    }

    public function resolvedSchemaType(): string
    {
        $allowed = ['NewsArticle', 'Article', 'BlogPosting'];
        if (is_string($this->schema_type) && in_array($this->schema_type, $allowed, true)) {
            return $this->schema_type;
        }

        return $this->type === PostType::News ? 'NewsArticle' : 'Article';
    }

    public function resolvedCanonicalUrl(?string $locale = null): string
    {
        if (filled($this->canonical_url)) {
            return trim((string) $this->canonical_url);
        }

        $origin = LocaleUrl::canonicalOrigin();
        $prefix = $this->type === PostType::News ? '/berita/' : '/artikel/';
        $langPrefix = $locale === 'en' ? '/en' : '';

        return $origin.$langPrefix.$prefix.$this->slug;
    }

    /**
     * Ringkasan status kesiapan Google News berbasis data aktual pos.
     *
     * @return array{code: string, label: string}
     */
    public function googleNewsReadiness(): array
    {
        $postType = $this->type instanceof PostType ? $this->type : PostType::tryFrom((string) $this->type);
        if ($postType !== PostType::News) {
            return ['code' => 'not_news', 'label' => 'Artikel (Bukan Berita)'];
        }

        if ($this->robots_index === false) {
            return ['code' => 'noindex', 'label' => 'Noindex (Dikecualikan)'];
        }

        if ($this->status === 'draft') {
            return ['code' => 'draft', 'label' => 'Belum Terbit (Draf)'];
        }

        if ($this->status === 'scheduled' && ($this->published_at === null || $this->published_at->isFuture())) {
            return ['code' => 'scheduled', 'label' => 'Terjadwal'];
        }

        if ($this->published_at && $this->published_at->lt(now()->subHours(48))) {
            return ['code' => 'expired_48h', 'label' => 'Lewat 48 Jam (Sitemap Utama)'];
        }

        if (trim((string) $this->title) === '' || trim(strip_tags((string) $this->body)) === '') {
            return ['code' => 'incomplete', 'label' => 'Konten Belum Lengkap'];
        }

        return ['code' => 'in_news_sitemap', 'label' => 'Memenuhi News Sitemap'];
    }

    /**
     * Data SEO dinamis untuk integrasi ralphjsmit/laravel-seo.
     */
    public function getDynamicSEOData(): SEOData
    {
        $title = filled($this->seo_title) ? trim((string) $this->seo_title) : (string) $this->title;
        $rawDesc = filled($this->meta_description)
            ? (string) $this->meta_description
            : (filled($this->excerpt) ? (string) $this->excerpt : strip_tags((string) $this->body));
        $description = Str::limit(trim((string) preg_replace('/\s+/', ' ', html_entity_decode($rawDesc, ENT_QUOTES | ENT_HTML5, 'UTF-8'))), 160);
        $tagList = array_values(array_filter(array_map('trim', explode(',', (string) ($this->tags ?? '')))));

        return new SEOData(
            title: $title,
            description: $description,
            author: filled($this->publisher_name) ? trim((string) $this->publisher_name) : Brand::name(),
            image: $this->ogImageUrl(),
            url: $this->resolvedCanonicalUrl(),
            published_time: $this->published_at ?? $this->created_at,
            modified_time: $this->updated_at,
            section: $this->category?->name,
            tags: $tagList !== [] ? $tagList : null,
            type: 'article',
            site_name: Brand::name(),
            locale: $this->content_language === 'en' ? 'en_US' : 'id_ID',
            robots: $this->resolvedRobots(),
            canonical_url: $this->resolvedCanonicalUrl(),
            openGraphTitle: filled($this->og_title) ? trim((string) $this->og_title) : $title,
        );
    }

    /**
     * Sinkronkan metadata utama ke tabel morph `seo` milik ralphjsmit/laravel-seo.
     */
    public function syncLaravelSeo(): void
    {
        $seoData = $this->getDynamicSEOData();

        $this->seo()->updateOrCreate([], [
            'title' => $seoData->title,
            'description' => $seoData->description,
            'image' => $seoData->image,
            'author' => $seoData->author,
            'robots' => $seoData->robots,
            'canonical_url' => $seoData->canonical_url,
        ]);
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(PostCategory::class, 'category_id');
    }

    public function author(): BelongsTo
    {
        return $this->belongsTo(User::class, 'author_id');
    }
}
