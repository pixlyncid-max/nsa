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
                    ->orWhere('excerpt', 'like', "%{$search}%");
            });
        }

        if ($type = $request->input('type')) {
            $query->where('type', $type);
        }

        if ($status = $request->input('status')) {
            $query->where('status', $status);
        }

        $posts = $query->latest('id')->paginate(12)->withQueryString()->through(function ($p) {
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
            ];
        });

        return Inertia::render('Admin/Posts/Index', [
            'posts' => $posts,
            'filters' => $request->only(['search', 'type', 'status']),
            'categories' => PostCategory::orderBy('name')->get(),
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('Admin/Posts/Form', [
            'post' => null,
            'categories' => PostCategory::orderBy('name')->get(),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'seo_title' => ['nullable', 'string', 'max:255'],
            'slug' => ['nullable', 'string', 'max:255'],
            'type' => ['required', 'in:news,article'],
            'content_language' => ['nullable', 'in:id,en'],
            'category_id' => ['nullable', 'exists:post_categories,id'],
            'tags' => ['nullable', 'string', 'max:500'],
            'publisher_name' => ['nullable', 'string', 'max:150'],
            'source_name' => ['nullable', 'string', 'max:255'],
            'source_url' => ['nullable', 'url', 'max:500'],
            'excerpt' => ['nullable', 'string', 'max:500'],
            'meta_description' => ['nullable', 'string', 'max:500'],
            'body' => ['required', 'string'],
            'cover' => ['nullable', 'image', 'max:5120'],
            'cover_alt' => ['nullable', 'string', 'max:255'],
            'cover_caption' => ['nullable', 'string', 'max:500'],
            'cover_credit' => ['nullable', 'string', 'max:255'],
            'status' => ['required', 'in:draft,published,scheduled'],
            'published_at' => ['nullable', 'date'],
        ]);

        $baseSlug = Str::slug(filled($validated['slug'] ?? null) ? (string) $validated['slug'] : $validated['title']);
        if ($baseSlug === '') {
            $baseSlug = 'pos-'.time();
        }
        $slug = $baseSlug;
        $counter = 1;
        while (Post::where('slug', $slug)->exists()) {
            $slug = $baseSlug.'-'.$counter++;
        }

        $coverPath = null;
        if ($request->hasFile('cover')) {
            $coverPath = $request->file('cover')->store('posts', 'public');
        }

        $publishedAt = match ($validated['status']) {
            'published' => ! empty($validated['published_at']) ? $validated['published_at'] : now(),
            'scheduled' => ! empty($validated['published_at']) ? $validated['published_at'] : now()->addDay(),
            default => null,
        };

        $post = Post::create([
            'title' => $validated['title'],
            'seo_title' => filled($validated['seo_title'] ?? null) ? trim((string) $validated['seo_title']) : null,
            'slug' => $slug,
            'type' => $validated['type'],
            'content_language' => $validated['content_language'] ?? 'id',
            'category_id' => $validated['category_id'] ?? null,
            'tags' => filled($validated['tags'] ?? null) ? trim((string) $validated['tags']) : null,
            'author_id' => $request->user()->id,
            'publisher_name' => filled($validated['publisher_name'] ?? null) ? trim((string) $validated['publisher_name']) : null,
            'source_name' => filled($validated['source_name'] ?? null) ? trim((string) $validated['source_name']) : null,
            'source_url' => filled($validated['source_url'] ?? null) ? trim((string) $validated['source_url']) : null,
            'excerpt' => $validated['excerpt'] ?? null,
            'meta_description' => filled($validated['meta_description'] ?? null) ? trim((string) $validated['meta_description']) : null,
            'body' => $validated['body'],
            'cover' => $coverPath,
            'cover_alt' => filled($validated['cover_alt'] ?? null) ? trim((string) $validated['cover_alt']) : null,
            'cover_caption' => filled($validated['cover_caption'] ?? null) ? trim((string) $validated['cover_caption']) : null,
            'cover_credit' => filled($validated['cover_credit'] ?? null) ? trim((string) $validated['cover_credit']) : null,
            'status' => $validated['status'],
            'published_at' => $publishedAt,
        ]);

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

    public function edit(Post $post): Response
    {
        return Inertia::render('Admin/Posts/Form', [
            'post' => [
                'id' => $post->id,
                'title' => $post->title,
                'seo_title' => $post->seo_title,
                'slug' => $post->slug,
                'type' => $post->type instanceof PostType ? $post->type->value : (string) $post->type,
                'content_language' => $post->content_language ?: 'id',
                'category_id' => $post->category_id,
                'tags' => $post->tags,
                'publisher_name' => $post->publisher_name,
                'source_name' => $post->source_name,
                'source_url' => $post->source_url,
                'excerpt' => $post->excerpt,
                'meta_description' => $post->meta_description,
                'body' => $post->body,
                'cover_url' => $post->coverUrl(),
                'cover_alt' => $post->cover_alt,
                'cover_caption' => $post->cover_caption,
                'cover_credit' => $post->cover_credit,
                'status' => $post->status,
                'published_at' => $post->published_at?->format('Y-m-d\TH:i'),
            ],
            'categories' => PostCategory::orderBy('name')->get(),
        ]);
    }

    public function update(Post $post, Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'seo_title' => ['nullable', 'string', 'max:255'],
            'slug' => ['nullable', 'string', 'max:255'],
            'type' => ['required', 'in:news,article'],
            'content_language' => ['nullable', 'in:id,en'],
            'category_id' => ['nullable', 'exists:post_categories,id'],
            'tags' => ['nullable', 'string', 'max:500'],
            'publisher_name' => ['nullable', 'string', 'max:150'],
            'source_name' => ['nullable', 'string', 'max:255'],
            'source_url' => ['nullable', 'url', 'max:500'],
            'excerpt' => ['nullable', 'string', 'max:500'],
            'meta_description' => ['nullable', 'string', 'max:500'],
            'body' => ['required', 'string'],
            'cover' => ['nullable', 'image', 'max:5120'],
            'cover_alt' => ['nullable', 'string', 'max:255'],
            'cover_caption' => ['nullable', 'string', 'max:500'],
            'cover_credit' => ['nullable', 'string', 'max:255'],
            'status' => ['required', 'in:draft,published,scheduled'],
            'published_at' => ['nullable', 'date'],
        ]);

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

        $coverPath = $post->cover;
        if ($request->hasFile('cover')) {
            if ($post->cover) {
                Storage::disk('public')->delete($post->cover);
            }
            $coverPath = $request->file('cover')->store('posts', 'public');
        }

        $publishedAt = match ($validated['status']) {
            'published' => ! empty($validated['published_at']) ? $validated['published_at'] : ($post->published_at ?? now()),
            'scheduled' => ! empty($validated['published_at']) ? $validated['published_at'] : now()->addDay(),
            default => null,
        };

        $wasPublished = $post->status === 'published';

        $post->update([
            'title' => $validated['title'],
            'seo_title' => filled($validated['seo_title'] ?? null) ? trim((string) $validated['seo_title']) : null,
            'slug' => $slug,
            'type' => $validated['type'],
            'content_language' => $validated['content_language'] ?? ($post->content_language ?: 'id'),
            'category_id' => $validated['category_id'] ?? null,
            'tags' => filled($validated['tags'] ?? null) ? trim((string) $validated['tags']) : null,
            'publisher_name' => filled($validated['publisher_name'] ?? null) ? trim((string) $validated['publisher_name']) : null,
            'source_name' => filled($validated['source_name'] ?? null) ? trim((string) $validated['source_name']) : null,
            'source_url' => filled($validated['source_url'] ?? null) ? trim((string) $validated['source_url']) : null,
            'excerpt' => $validated['excerpt'] ?? null,
            'meta_description' => filled($validated['meta_description'] ?? null) ? trim((string) $validated['meta_description']) : null,
            'body' => $validated['body'],
            'cover' => $coverPath,
            'cover_alt' => filled($validated['cover_alt'] ?? null) ? trim((string) $validated['cover_alt']) : null,
            'cover_caption' => filled($validated['cover_caption'] ?? null) ? trim((string) $validated['cover_caption']) : null,
            'cover_credit' => filled($validated['cover_credit'] ?? null) ? trim((string) $validated['cover_credit']) : null,
            'status' => $validated['status'],
            'published_at' => $publishedAt,
        ]);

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
        if ($post->cover) {
            Storage::disk('public')->delete($post->cover);
        }

        ActivityLog::log(
            action: 'delete_post',
            subject: "Menghapus pos: {$title}",
            meta: ['post_id' => $post->id],
            userId: $request->user()->id,
        );

        $post->delete();
        app(StatisticService::class)->clearCache();

        return redirect()->route('admin.posts.index')->with('success', "Pos {$title} berhasil dihapus.");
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
