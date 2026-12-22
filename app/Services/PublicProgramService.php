<?php

namespace App\Services;

use App\Enums\ProgramCategory;
use App\Models\Program;
use App\Models\User;
use Illuminate\Support\Collection;

class PublicProgramService
{
    /**
     * Daftar program kerja publik yang telah terbit, opsional filter kategori.
     *
     * @return Collection<int, array<string, mixed>>
     */
    public function listPublic(?string $category, string $locale): Collection
    {
        $resolvedCategory = $category ? ProgramCategory::tryFrom($category) : null;

        return Program::query()
            ->publicOnly()
            ->published()
            ->when($resolvedCategory, fn ($q) => $q->where('category', $resolvedCategory->value))
            ->ordered()
            ->withLocale($locale)
            ->get()
            ->map(fn (Program $program) => $this->toListItem($program, $locale));
    }

    /**
     * Pratinjau program unggulan (3-4 item) untuk halaman Tentang Kami.
     *
     * @return Collection<int, array<string, mixed>>
     */
    public function featuredPreview(string $locale, int $limit = 4): Collection
    {
        return Program::query()
            ->publicOnly()
            ->published()
            ->ordered()
            ->withLocale($locale)
            ->take($limit)
            ->get()
            ->map(fn (Program $program) => $this->toListItem($program, $locale));
    }

    /**
     * Daftar opsi kategori program untuk filter UI.
     *
     * @return list<array{value: string, label: string}>
     */
    public function categories(string $locale): array
    {
        return array_map(
            fn (ProgramCategory $cat) => [
                'value' => $cat->value,
                'label' => $cat->label($locale),
            ],
            ProgramCategory::cases()
        );
    }

    /**
     * Format satu program untuk tampilan daftar/preview.
     *
     * @return array<string, mixed>
     */
    public function toListItem(Program $program, string $locale): array
    {
        return [
            'id' => $program->id,
            'title' => $program->tr('title', $locale),
            'slug' => $program->slug,
            'category' => $program->category->value,
            'category_label' => $program->category->label($locale),
            'summary' => $program->tr('summary', $locale),
            'cover_url' => $program->cover_url,
            'is_public' => $program->is_public,
            'schedule' => $this->formatSchedule($program, $locale),
            'order' => $program->order,
        ];
    }

    /**
     * Format rincian lengkap program untuk halaman detail.
     *
     * @return array{
     *   program: Program,
     *   payload: array<string, mixed>,
     *   isRegistered: bool,
     *   canRegister: bool
     * }
     */
    public function detail(Program $program, ?User $user, string $locale): array
    {
        $isRegistered = $user
            ? $program->registrations()->where('user_id', $user->id)->exists()
            : false;

        return [
            'program' => $program,
            'payload' => [
                'id' => $program->id,
                'title' => (string) ($program->tr('title', $locale) ?? $program->title),
                'slug' => $program->slug,
                'category' => $program->category->value,
                'category_label' => $program->category->label($locale),
                'summary' => (string) ($program->tr('summary', $locale) ?? ''),
                'body' => (string) ($program->tr('body', $locale) ?? ''),
                'cover_url' => $program->cover_url,
                'is_public' => $program->is_public,
                'status' => $program->status,
                'schedule' => $this->formatSchedule($program, $locale),
                'starts_at' => $program->starts_at?->translatedFormat('d M Y, H:i'),
                'ends_at' => $program->ends_at?->translatedFormat('d M Y, H:i'),
            ],
            'isRegistered' => $isRegistered,
            'canRegister' => (bool) ($user && $user->isApprovedMember()),
        ];
    }

    public function formatSchedule(Program $program, string $locale): ?string
    {
        if ($program->starts_at && $program->ends_at) {
            return $program->starts_at->translatedFormat('d M Y').' — '.$program->ends_at->translatedFormat('d M Y');
        }

        if ($program->starts_at) {
            $prefix = $locale === 'en' ? 'Starts ' : 'Mulai ';

            return $prefix.$program->starts_at->translatedFormat('d M Y');
        }

        return null;
    }
}
