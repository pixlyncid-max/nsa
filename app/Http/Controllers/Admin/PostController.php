<?php

namespace App\Http\Controllers\Admin;

use App\Enums\PostType;
use App\Enums\Role;
use App\Http\Controllers\Controller;
use App\Mail\NewArticlePublishedMail;
use App\Models\ActivityLog;
use App\Models\Post;
use App\Models\PostCategory;
use App\Models\User;
use App\Services\NotificationService;
use App\Services\StatisticService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class PostController extends Controller
{
    public function index(Request $request): Response
    {
        $query = Post::query()->with(['category', 'author']);

        if ($search = $request->input('search')) {
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                    ->orWhere('excerpt', 'like', "%{$search}%")
                    ->orWhere('focus_keyphrase', 'like', "%{$search}%");
            });
        }

        if ($type = $request->input('type')) {
            $query->where('type', $type);
        }

        if ($status = $request->input('status')) {
            $query->where('status', $status);
        }

        if ($seoStatus = $request->input('seo_status')) {
            if ($seoStatus === 'unanalyzed') {
                $query->where(function ($q) {
                    $q->whereNull('seo_status')->orWhere('seo_status', 'gray');
                });
            } elseif (in_array($seoStatus, ['green', 'orange', 'red'], true)) {
                $query->where('seo_status', $seoStatus);
            }
        }

        $posts = $query->latest('id')->paginate(12)->withQueryString()->through(function (Post $p) {
            return [
                'id' => $p->id,
                'title' => $p->title,
                'slug' => $p->slug,
                'type' => $p->type instanceof PostType ? $p->type->value : (string) $p->type,
                'category_name' => $p->category?->name ?? 'Umum',
                'author_name' => $p->publisher_name ?: ($p->author?->name ?? '-'),
                'status' => $p->status,
                'cover_url' => $p->coverUrl(),
                'published_at' => $p->published_at?->format('d/m/Y H:i'),
                'created_at' => $p->created_at?->format('d/m/Y'),
                'focus_keyphrase' => $p->focus_keyphrase,
                'seo_status' => $p->seo_status ?? 'gray',
                'seo_score' => $p->seo_score,
                'readability_status' => $p->readability_status ?? 'gray',
                'readability_score' => $p->readability_score,
                'seo_analyzed_at' => $p->seo_analyzed_at?->timezone('Asia/Makassar')->format('d/m/Y H:i'),
                'google_news' => $p->googleNewsReadiness(),
            ];
        });

        return Inertia::render('Admin/Posts/Index', [
            'posts' => $posts,
            'filters' => $request->only(['search', 'type', 'status', 'seo_status']),
            'categories' => PostCategory::orderBy('name')->get(),
        ]);
    }

    public function create(Request $request): Response
    {
        return Inertia::render('Admin/Posts/Form', [
            'post' => null,
            'categories' => PostCategory::orderBy('name')->get(),
            'canManageAdvancedSeo' => $request->user()?->isStaff() ?? false,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $this->validatePostRequest($request);

        $baseSlug = Str::slug(filled($validated['slug'] ?? null) ? (string) $validated['slug'] : $validated['title']);
        if ($baseSlug === '') {
            $baseSlug = 'pos-'.time();
        }
        $slug = $baseSlug;
        $counter = 1;
        while (Post::where('slug', $slug)->exists()) {
            $slug = $baseSlug.'-'.$counter++;
        }

        [$coverPath, $coverGallery] = $this->syncCoverGallery($request, []);

        $ogImagePath = $this->resolveUploadedOrStringImage($request, 'og_image_file', $validated['og_image'] ?? null);
        $twitterImagePath = $this->resolveUploadedOrStringImage($request, 'twitter_image_file', $validated['twitter_image'] ?? null);

        $publishedAt = match ($validated['status']) {
            'published' => ! empty($validated['published_at']) ? $validated['published_at'] : now(),
            'scheduled' => ! empty($validated['published_at']) ? $validated['published_at'] : now()->addDay(),
            default => null,
        };

        $hasAnalysis = filled($validated['seo_status'] ?? null) || filled($validated['readability_status'] ?? null);

        $post = Post::create([
            'title' => $validated['title'],
            'seo_title' => $this->nullableTrim($validated['seo_title'] ?? null),
            'slug' => $slug,
            'canonical_url' => $this->nullableTrim($validated['canonical_url'] ?? null),
            'type' => $validated['type'],
            'content_language' => $validated['content_language'] ?? 'id',
            'category_id' => $validated['category_id'] ?? null,
            'tags' => $this->nullableTrim($validated['tags'] ?? null),
            'focus_keyphrase' => $this->nullableTrim($validated['focus_keyphrase'] ?? null),
            'related_keyphrases' => $this->normalizeRelatedKeyphrases($validated['related_keyphrases'] ?? null),
            'author_id' => $request->user()->id,
            'publisher_name' => $this->nullableTrim($validated['publisher_name'] ?? null),
            'source_name' => $this->nullableTrim($validated['source_name'] ?? null),
            'source_url' => $this->nullableTrim($validated['source_url'] ?? null),
            'excerpt' => $validated['excerpt'] ?? null,
            'meta_description' => $this->nullableTrim($validated['meta_description'] ?? null),
            'body' => $validated['body'],
            'cover' => $coverPath,
            'cover_gallery' => $coverGallery,
            'cover_alt' => $this->nullableTrim($validated['cover_alt'] ?? null),
            'cover_caption' => $this->nullableTrim($validated['cover_caption'] ?? null),
            'cover_credit' => $this->nullableTrim($validated['cover_credit'] ?? null),
            'seo_image' => $this->nullableTrim($validated['seo_image'] ?? null),
            'og_title' => $this->nullableTrim($validated['og_title'] ?? null),
            'og_description' => $this->nullableTrim($validated['og_description'] ?? null),
            'og_image' => $ogImagePath,
            'twitter_title' => $this->nullableTrim($validated['twitter_title'] ?? null),
            'twitter_description' => $this->nullableTrim($validated['twitter_description'] ?? null),
            'twitter_image' => $twitterImagePath,
            'robots_index' => array_key_exists('robots_index', $validated) ? (bool) $validated['robots_index'] : true,
            'robots_follow' => array_key_exists('robots_follow', $validated) ? (bool) $validated['robots_follow'] : true,
            'robots_advanced' => $this->nullableTrim($validated['robots_advanced'] ?? null),
            'schema_type' => $this->nullableTrim($validated['schema_type'] ?? null),
            'breadcrumb_title' => $this->nullableTrim($validated['breadcrumb_title'] ?? null),
            'seo_status' => $validated['seo_status'] ?? 'gray',
            'seo_score' => $validated['seo_score'] ?? null,
            'readability_status' => $validated['readability_status'] ?? 'gray',
            'readability_score' => $validated['readability_score'] ?? null,
            'seo_analyzed_at' => $hasAnalysis ? now() : null,
            'seo_analyzer_version' => $this->nullableTrim($validated['seo_analyzer_version'] ?? null),
            'status' => $validated['status'],
            'published_at' => $publishedAt,
        ]);

        $post->syncLaravelSeo();

        ActivityLog::log(
            action: 'create_post',
            subject: "Menerbitkan pos: {$post->title}",
            meta: ['post_id' => $post->id, 'type' => $post->type->value ?? $post->type],
            userId: $request->user()->id,
        );

        app(StatisticService::class)->clearCache();

        if ($post->status === 'published') {
            $this->notifyUsersOfNewPost($post, $request->user()->id);
        }

        return redirect()->route('admin.posts.index')->with('success', "Pos {$post->title} berhasil disimpan.");
    }

    public function edit(Post $post, Request $request): Response
    {
        return Inertia::render('Admin/Posts/Form', [
            'post' => [
                'id' => $post->id,
                'title' => $post->title,
                'seo_title' => $post->seo_title,
                'slug' => $post->slug,
                'canonical_url' => $post->canonical_url,
                'type' => $post->type instanceof PostType ? $post->type->value : (string) $post->type,
                'content_language' => $post->content_language ?: 'id',
                'category_id' => $post->category_id,
                'tags' => $post->tags,
                'focus_keyphrase' => $post->focus_keyphrase,
                'related_keyphrases' => $post->related_keyphrases ?? [],
                'publisher_name' => $post->publisher_name,
                'source_name' => $post->source_name,
                'source_url' => $post->source_url,
                'excerpt' => $post->excerpt,
                'meta_description' => $post->meta_description,
                'body' => $post->body,
                'cover_url' => $post->coverUrl(),
                'cover_gallery' => collect($post->coverGalleryPaths())
                    ->map(fn (string $path) => [
                        'path' => $path,
                        'url' => Post::resolveMediaUrl($path),
                    ])
                    ->filter(fn (array $item) => $item['url'] !== null)
                    ->values()
                    ->all(),
                'cover_alt' => $post->cover_alt,
                'cover_caption' => $post->cover_caption,
                'cover_credit' => $post->cover_credit,
                'seo_image' => $post->seoImageUrl(),
                'og_title' => $post->og_title,
                'og_description' => $post->og_description,
                'og_image' => $post->ogImageUrl(),
                'twitter_title' => $post->twitter_title,
                'twitter_description' => $post->twitter_description,
                'twitter_image' => $post->twitterImageUrl(),
                'robots_index' => $post->robots_index ?? true,
                'robots_follow' => $post->robots_follow ?? true,
                'robots_advanced' => $post->robots_advanced ?? 'max-image-preview:large, max-snippet:-1, max-video-preview:-1',
                'schema_type' => $post->resolvedSchemaType(),
                'breadcrumb_title' => $post->breadcrumb_title,
                'seo_status' => $post->seo_status ?? 'gray',
                'seo_score' => $post->seo_score,
                'readability_status' => $post->readability_status ?? 'gray',
                'readability_score' => $post->readability_score,
                'seo_analyzed_at' => $post->seo_analyzed_at?->timezone('Asia/Makassar')->format('d/m/Y H:i'),
                'seo_analyzer_version' => $post->seo_analyzer_version,
                'status' => $post->status,
                'published_at' => $post->published_at?->format('Y-m-d\TH:i'),
            ],
            'categories' => PostCategory::orderBy('name')->get(),
            'canManageAdvancedSeo' => $request->user()?->isStaff() ?? false,
        ]);
    }

    public function update(Post $post, Request $request): RedirectResponse
    {
        $validated = $this->validatePostRequest($request);

        $slug = $post->slug;
        if (filled($validated['slug'] ?? null)) {
            $requestedSlug = Str::slug((string) $validated['slug']);
            if ($requestedSlug !== '' && $requestedSlug !== $post->slug) {
                $candidate = $requestedSlug;
                $counter = 1;
                while (Post::where('slug', $candidate)->where('id', '!=', $post->id)->exists()) {
                    $candidate = $requestedSlug.'-'.$counter++;
                }
                $slug = $candidate;
            }
        }

        [$coverPath, $coverGallery] = $this->syncCoverGallery($request, $post->coverGalleryPaths());

        $ogImagePath = $this->resolveUploadedOrStringImage($request, 'og_image_file', $validated['og_image'] ?? null, $post->og_image);
        $twitterImagePath = $this->resolveUploadedOrStringImage($request, 'twitter_image_file', $validated['twitter_image'] ?? null, $post->twitter_image);

        $publishedAt = match ($validated['status']) {
            'published' => ! empty($validated['published_at']) ? $validated['published_at'] : ($post->published_at ?? now()),
            'scheduled' => ! empty($validated['published_at']) ? $validated['published_at'] : now()->addDay(),
            default => null,
        };

        $wasPublished = $post->status === 'published';
        $hasAnalysis = filled($validated['seo_status'] ?? null) || filled($validated['readability_status'] ?? null);

        $post->update([
            'title' => $validated['title'],
            'seo_title' => $this->nullableTrim($validated['seo_title'] ?? null),
            'slug' => $slug,
            'canonical_url' => $this->nullableTrim($validated['canonical_url'] ?? null),
            'type' => $validated['type'],
            'content_language' => $validated['content_language'] ?? ($post->content_language ?: 'id'),
            'category_id' => $validated['category_id'] ?? null,
            'tags' => $this->nullableTrim($validated['tags'] ?? null),
            'focus_keyphrase' => $this->nullableTrim($validated['focus_keyphrase'] ?? null),
            'related_keyphrases' => $this->normalizeRelatedKeyphrases($validated['related_keyphrases'] ?? null),
            'publisher_name' => $this->nullableTrim($validated['publisher_name'] ?? null),
            'source_name' => $this->nullableTrim($validated['source_name'] ?? null),
            'source_url' => $this->nullableTrim($validated['source_url'] ?? null),
            'excerpt' => $validated['excerpt'] ?? null,
            'meta_description' => $this->nullableTrim($validated['meta_description'] ?? null),
            'body' => $validated['body'],
            'cover' => $coverPath,
            'cover_gallery' => $coverGallery,
            'cover_alt' => $this->nullableTrim($validated['cover_alt'] ?? null),
            'cover_caption' => $this->nullableTrim($validated['cover_caption'] ?? null),
            'cover_credit' => $this->nullableTrim($validated['cover_credit'] ?? null),
            'seo_image' => $this->nullableTrim($validated['seo_image'] ?? null),
            'og_title' => $this->nullableTrim($validated['og_title'] ?? null),
            'og_description' => $this->nullableTrim($validated['og_description'] ?? null),
            'og_image' => $ogImagePath,
            'twitter_title' => $this->nullableTrim($validated['twitter_title'] ?? null),
            'twitter_description' => $this->nullableTrim($validated['twitter_description'] ?? null),
            'twitter_image' => $twitterImagePath,
            'robots_index' => array_key_exists('robots_index', $validated) ? (bool) $validated['robots_index'] : ($post->robots_index ?? true),
            'robots_follow' => array_key_exists('robots_follow', $validated) ? (bool) $validated['robots_follow'] : ($post->robots_follow ?? true),
            'robots_advanced' => $this->nullableTrim($validated['robots_advanced'] ?? null),
            'schema_type' => $this->nullableTrim($validated['schema_type'] ?? null),
            'breadcrumb_title' => $this->nullableTrim($validated['breadcrumb_title'] ?? null),
            'seo_status' => $validated['seo_status'] ?? $post->seo_status ?? 'gray',
            'seo_score' => $validated['seo_score'] ?? $post->seo_score,
            'readability_status' => $validated['readability_status'] ?? $post->readability_status ?? 'gray',
            'readability_score' => $validated['readability_score'] ?? $post->readability_score,
            'seo_analyzed_at' => $hasAnalysis ? now() : $post->seo_analyzed_at,
            'seo_analyzer_version' => $this->nullableTrim($validated['seo_analyzer_version'] ?? null) ?? $post->seo_analyzer_version,
            'status' => $validated['status'],
            'published_at' => $publishedAt,
        ]);

        $post->syncLaravelSeo();

        ActivityLog::log(
            action: 'update_post',
            subject: "Memperbarui pos: {$post->title}",
            meta: ['post_id' => $post->id],
            userId: $request->user()->id,
        );

        app(StatisticService::class)->clearCache();

        if (! $wasPublished && $post->status === 'published') {
            $this->notifyUsersOfNewPost($post, $request->user()->id);
        }

        return redirect()->route('admin.posts.index')->with('success', "Pos {$post->title} berhasil diperbarui.");
    }

    public function destroy(Post $post, Request $request): RedirectResponse
    {
        $title = $post->title;
        foreach ($post->coverGalleryPaths() as $path) {
            if (! str_starts_with($path, 'http') && ! str_starts_with($path, '/')) {
                Storage::disk('public')->delete($path);
            }
        }

        ActivityLog::log(
            action: 'delete_post',
            subject: "Menghapus pos: {$title}",
            meta: ['post_id' => $post->id],
            userId: $request->user()->id,
        );

        $post->seo()->delete();
        $post->delete();
        app(StatisticService::class)->clearCache();

        return redirect()->route('admin.posts.index')->with('success', "Pos {$title} berhasil dihapus.");
    }

    /**
     * Periksa apakah focus keyphrase sudah pernah dipakai pada pos lain di database.
     */
    public function checkKeyphrase(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'keyphrase' => ['required', 'string', 'max:255'],
            'exclude_id' => ['nullable', 'integer'],
        ]);

        $normalized = mb_strtolower(trim($validated['keyphrase']));
        if ($normalized === '') {
            return response()->json(['used' => false, 'count' => 0, 'posts' => []]);
        }

        $matches = Post::query()
            ->whereNotNull('focus_keyphrase')
            ->whereRaw('LOWER(TRIM(focus_keyphrase)) = ?', [$normalized])
            ->when(! empty($validated['exclude_id']), fn ($q) => $q->where('id', '!=', (int) $validated['exclude_id']))
            ->latest('id')
            ->limit(5)
            ->get(['id', 'title', 'slug', 'type', 'status']);

        return response()->json([
            'used' => $matches->isNotEmpty(),
            'count' => $matches->count(),
            'posts' => $matches->map(fn (Post $p) => [
                'id' => $p->id,
                'title' => $p->title,
                'slug' => $p->slug,
                'type' => $p->type instanceof PostType ? $p->type->value : (string) $p->type,
                'status' => $p->status,
            ])->values(),
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function validatePostRequest(Request $request): array
    {
        return $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'seo_title' => ['nullable', 'string', 'max:255'],
            'slug' => ['nullable', 'string', 'max:255'],
            'canonical_url' => ['nullable', 'url', 'max:500'],
            'type' => ['required', 'in:news,article'],
            'content_language' => ['nullable', 'in:id,en'],
            'category_id' => ['nullable', 'exists:post_categories,id'],
            'tags' => ['nullable', 'string', 'max:500'],
            'focus_keyphrase' => ['nullable', 'string', 'max:255'],
            'related_keyphrases' => ['nullable', 'array', 'max:10'],
            'related_keyphrases.*' => ['string', 'max:255'],
            'publisher_name' => ['nullable', 'string', 'max:150'],
            'source_name' => ['nullable', 'string', 'max:255'],
            'source_url' => ['nullable', 'url', 'max:500'],
            'excerpt' => ['nullable', 'string', 'max:500'],
            'meta_description' => ['nullable', 'string', 'max:500'],
            'body' => ['required', 'string'],
            'cover' => ['nullable', 'image', 'max:5120'],
            'cover_order' => ['nullable', 'array', 'max:15'],
            'cover_order.*' => ['string', 'max:500'],
            'cover_files' => ['nullable', 'array', 'max:15'],
            'cover_files.*' => ['image', 'max:5120'],
            'cover_alt' => ['nullable', 'string', 'max:255'],
            'cover_caption' => ['nullable', 'string', 'max:500'],
            'cover_credit' => ['nullable', 'string', 'max:255'],
            'seo_image' => ['nullable', 'string', 'max:500'],
            'og_title' => ['nullable', 'string', 'max:255'],
            'og_description' => ['nullable', 'string', 'max:500'],
            'og_image' => ['nullable', 'string', 'max:500'],
            'og_image_file' => ['nullable', 'image', 'max:5120'],
            'twitter_title' => ['nullable', 'string', 'max:255'],
            'twitter_description' => ['nullable', 'string', 'max:500'],
            'twitter_image' => ['nullable', 'string', 'max:500'],
            'twitter_image_file' => ['nullable', 'image', 'max:5120'],
            'robots_index' => ['nullable', 'boolean'],
            'robots_follow' => ['nullable', 'boolean'],
            'robots_advanced' => ['nullable', 'string', 'max:255'],
            'schema_type' => ['nullable', 'in:NewsArticle,Article,BlogPosting'],
            'breadcrumb_title' => ['nullable', 'string', 'max:255'],
            'seo_status' => ['nullable', 'in:green,orange,red,gray'],
            'seo_score' => ['nullable', 'integer', 'min:0', 'max:100'],
            'readability_status' => ['nullable', 'in:green,orange,red,gray'],
            'readability_score' => ['nullable', 'integer', 'min:0', 'max:100'],
            'seo_analyzer_version' => ['nullable', 'string', 'max:32'],
            'status' => ['required', 'in:draft,published,scheduled'],
            'published_at' => ['nullable', 'date'],
        ]);
    }

    /**
     * Sinkronisasi urutan foto sampul (existing + upload baru) dan hapus file lama yang dibuang.
     *
     * @param  list<string>  $currentGallery
     * @return array{0: ?string, 1: ?list<string>}
     */
    private function syncCoverGallery(Request $request, array $currentGallery): array
    {
        if ($request->has('cover_order') || $request->boolean('cover_cleared')) {
            $order = $request->input('cover_order', []);
            $finalGallery = [];

            if (is_array($order)) {
                foreach ($order as $token) {
                    if (! is_string($token)) {
                        continue;
                    }
                    if (str_starts_with($token, 'existing:')) {
                        $path = substr($token, strlen('existing:'));
                        if ($path !== '' && in_array($path, $currentGallery, true) && ! in_array($path, $finalGallery, true)) {
                            $finalGallery[] = $path;
                        }
                    } elseif (str_starts_with($token, 'new:')) {
                        $idx = substr($token, strlen('new:'));
                        if ($idx !== '' && $request->hasFile("cover_files.{$idx}")) {
                            $stored = $request->file("cover_files.{$idx}")->store('posts', 'public');
                            if ($stored) {
                                $finalGallery[] = $stored;
                            }
                        }
                    }
                }
            }

            foreach ($currentGallery as $oldPath) {
                if (! in_array($oldPath, $finalGallery, true) && ! str_starts_with($oldPath, 'http') && ! str_starts_with($oldPath, '/')) {
                    Storage::disk('public')->delete($oldPath);
                }
            }

            return [$finalGallery[0] ?? null, $finalGallery !== [] ? $finalGallery : null];
        }

        if ($request->hasFile('cover')) {
            foreach ($currentGallery as $oldPath) {
                if (! str_starts_with($oldPath, 'http') && ! str_starts_with($oldPath, '/')) {
                    Storage::disk('public')->delete($oldPath);
                }
            }
            $stored = $request->file('cover')->store('posts', 'public');

            return [$stored, $stored ? [$stored] : null];
        }

        return [$currentGallery[0] ?? null, $currentGallery !== [] ? $currentGallery : null];
    }

    private function nullableTrim(mixed $value): ?string
    {
        if (! is_string($value)) {
            return null;
        }

        $trimmed = trim($value);

        return $trimmed !== '' ? $trimmed : null;
    }

    /**
     * @return list<string>|null
     */
    private function normalizeRelatedKeyphrases(mixed $value): ?array
    {
        if (! is_array($value)) {
            return null;
        }

        $cleaned = array_values(array_unique(array_filter(
            array_map(fn ($v) => is_string($v) ? trim($v) : '', $value),
            fn (string $v) => $v !== ''
        )));

        return $cleaned !== [] ? $cleaned : null;
    }

    private function resolveUploadedOrStringImage(
        Request $request,
        string $fileField,
        ?string $stringValue,
        ?string $existing = null
    ): ?string {
        if ($request->hasFile($fileField)) {
            if ($existing && ! str_starts_with($existing, 'http') && ! str_starts_with($existing, '/')) {
                Storage::disk('public')->delete($existing);
            }

            return $request->file($fileField)->store('posts/social', 'public');
        }

        if ($stringValue === '') {
            return null;
        }

        return $this->nullableTrim($stringValue) ?? $existing;
    }

    protected function notifyUsersOfNewPost(Post $post, int $senderId): void
    {
        $userIds = User::pluck('id');
        if ($userIds->isEmpty()) {
            return;
        }

        $postType = $post->type instanceof PostType ? $post->type->value : (string) $post->type;
        $prefix = $postType === 'news' ? 'Berita Baru: ' : 'Artikel Baru: ';
        $actionPath = $postType === 'news' ? "/berita/{$post->slug}" : "/artikel/{$post->slug}";
        $excerpt = filled($post->excerpt)
            ? trim((string) $post->excerpt)
            : Str::limit(trim(strip_tags((string) $post->body)), 140);

        $now = now();
        $rows = $userIds->map(fn (int $uid) => [
            'user_id' => $uid,
            'sender_id' => $senderId,
            'type' => 'new_post',
            'title' => $prefix.$post->title,
            'message' => $excerpt !== '' ? $excerpt : 'Baca selengkapnya di halaman artikel & berita NSA.',
            'action_url' => $actionPath,
            'created_at' => $now,
            'updated_at' => $now,
        ])->all();

        foreach (array_chunk($rows, 500) as $chunk) {
            DB::table('user_notifications')->insert($chunk);
        }

        $notifier = app(NotificationService::class);
        $mailable = new NewArticlePublishedMail($post);
        User::query()
            ->where('role', Role::User)
            ->whereNotNull('email')
            ->select(['id', 'email'])
            ->chunkById(100, function ($users) use ($notifier, $mailable) {
                foreach ($users as $recipient) {
                    $notifier->sendEmailSafe($recipient, $mailable);
                }
            });
    }
}
