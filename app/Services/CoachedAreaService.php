<?php

namespace App\Services;

use App\Enums\CoachedAreaStatus;
use App\Models\CoachedArea;
use App\Models\CoachedAreaUpdate;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class CoachedAreaService
{
    /**
     * Daftar wilayah binaan terbit dengan filter wilayah bertingkat (beserta turunannya).
     *
     * @return Collection<int, array<string, mixed>>
     */
    public function listPublic(
        ?int $provinceId,
        ?int $regencyId,
        ?int $districtId,
        ?int $villageId,
        string $locale,
    ): Collection {
        return CoachedArea::query()
            ->published()
            ->inRegion($provinceId, $regencyId, $districtId, $villageId)
            ->with([
                'province',
                'regency.province',
                'district.regency.province',
                'village.district.regency.province',
            ])
            ->withLocale($locale)
            ->latest('id')
            ->get()
            ->map(fn (CoachedArea $area) => $this->toListItem($area, $locale));
    }

    /**
     * Format satu wilayah binaan untuk kartu daftar publik.
     *
     * @return array<string, mixed>
     */
    public function toListItem(CoachedArea $area, string $locale): array
    {
        return [
            'id' => $area->id,
            'title' => (string) ($area->tr('title', $locale) ?? $area->title),
            'slug' => $area->slug,
            'summary' => (string) ($area->tr('summary', $locale) ?? ''),
            'region_label' => $area->regionLabel(),
            'progress_percent' => $area->progress_percent,
            'status' => $area->status->value,
            'status_label' => $area->status->label($locale),
            'cover_url' => $area->cover_url,
        ];
    }

    /**
     * Format rincian lengkap wilayah binaan beserta linimasa pembaruan & galeri.
     *
     * @return array<string, mixed>
     */
    public function detail(CoachedArea $area, string $locale): array
    {
        $area->loadMissing([
            'province',
            'regency.province',
            'district.regency.province',
            'village.district.regency.province',
            'updates' => fn ($q) => $q->withLocale($locale),
        ]);

        $galleryUrls = $area->gallery_urls;
        if ($area->cover_url && ! in_array($area->cover_url, $galleryUrls, true)) {
            array_unshift($galleryUrls, $area->cover_url);
        }

        return [
            'id' => $area->id,
            'title' => (string) ($area->tr('title', $locale) ?? $area->title),
            'slug' => $area->slug,
            'summary' => (string) ($area->tr('summary', $locale) ?? ''),
            'description' => (string) ($area->tr('description', $locale) ?? ''),
            'region_label' => $area->regionLabel(),
            'progress_percent' => $area->progress_percent,
            'status' => $area->status->value,
            'status_label' => $area->status->label($locale),
            'cover_url' => $area->cover_url,
            'gallery_urls' => $galleryUrls,
            'updates' => $area->updates->map(fn (CoachedAreaUpdate $u) => [
                'id' => $u->id,
                'date' => $u->date?->translatedFormat('d M Y'),
                'raw_date' => $u->date?->format('Y-m-d'),
                'title' => (string) ($u->tr('title', $locale) ?? $u->title),
                'note' => (string) ($u->tr('note', $locale) ?? ''),
                'percent' => $u->percent,
            ])->values()->all(),
        ];
    }

    /**
     * @param  array<string, mixed>  $data
     * @param  list<UploadedFile>  $galleryFiles
     */
    public function create(array $data, ?UploadedFile $cover = null, array $galleryFiles = []): CoachedArea
    {
        $slug = ! empty($data['slug'])
            ? Str::slug((string) $data['slug'])
            : $this->uniqueSlug((string) $data['title']);

        $coverPath = $cover ? $cover->store('coached-areas/covers', 'public') : null;
        $galleryPaths = $this->storeGalleryFiles($galleryFiles);

        return CoachedArea::create([
            'title' => $data['title'],
            'slug' => $slug,
            'summary' => $data['summary'] ?? null,
            'description' => $data['description'] ?? null,
            'province_id' => $data['province_id'] ?? null,
            'regency_id' => $data['regency_id'] ?? null,
            'district_id' => $data['district_id'] ?? null,
            'village_id' => $data['village_id'] ?? null,
            'progress_percent' => (int) ($data['progress_percent'] ?? 0),
            'status' => $data['status'] ?? CoachedAreaStatus::Planned->value,
            'cover' => $coverPath,
            'gallery' => $galleryPaths,
            'is_published' => (bool) ($data['is_published'] ?? false),
        ]);
    }

    /**
     * @param  array<string, mixed>  $data
     * @param  list<UploadedFile>  $galleryFiles
     * @param  list<string>  $removedGallery
     */
    public function update(
        CoachedArea $area,
        array $data,
        ?UploadedFile $cover = null,
        array $galleryFiles = [],
        array $removedGallery = [],
    ): CoachedArea {
        $disk = Storage::disk('public');

        $coverPath = $area->cover;
        if (! empty($data['remove_cover']) && $coverPath) {
            $disk->delete($coverPath);
            $coverPath = null;
        }
        if ($cover) {
            if ($coverPath) {
                $disk->delete($coverPath);
            }
            $coverPath = $cover->store('coached-areas/covers', 'public');
        }

        $existingGallery = is_array($area->gallery) ? $area->gallery : [];
        if ($removedGallery !== []) {
            foreach ($removedGallery as $removePath) {
                if (in_array($removePath, $existingGallery, true)) {
                    $disk->delete($removePath);
                }
            }
            $existingGallery = array_values(array_diff($existingGallery, $removedGallery));
        }

        $newGalleryPaths = $this->storeGalleryFiles($galleryFiles);
        $mergedGallery = array_values(array_merge($existingGallery, $newGalleryPaths));

        $slug = ! empty($data['slug'])
            ? Str::slug((string) $data['slug'])
            : $area->slug;

        $area->update([
            'title' => $data['title'],
            'slug' => $slug,
            'summary' => $data['summary'] ?? null,
            'description' => $data['description'] ?? null,
            'province_id' => $data['province_id'] ?? null,
            'regency_id' => $data['regency_id'] ?? null,
            'district_id' => $data['district_id'] ?? null,
            'village_id' => $data['village_id'] ?? null,
            'progress_percent' => (int) ($data['progress_percent'] ?? 0),
            'status' => $data['status'] ?? $area->status->value,
            'cover' => $coverPath,
            'gallery' => $mergedGallery,
            'is_published' => (bool) ($data['is_published'] ?? false),
        ]);

        return $area->fresh();
    }

    public function delete(CoachedArea $area): void
    {
        $disk = Storage::disk('public');

        if ($area->cover) {
            $disk->delete($area->cover);
        }

        if (is_array($area->gallery)) {
            foreach ($area->gallery as $path) {
                if (is_string($path) && $path !== '') {
                    $disk->delete($path);
                }
            }
        }

        $area->delete();
    }

    /**
     * @param  array{date: string, title: string, note?: ?string, percent: int|string}  $data
     */
    public function addUpdate(CoachedArea $area, array $data): CoachedAreaUpdate
    {
        $percent = max(0, min(100, (int) $data['percent']));

        $update = $area->updates()->create([
            'date' => $data['date'],
            'title' => $data['title'],
            'note' => $data['note'] ?? null,
            'percent' => $percent,
        ]);

        $area->update(['progress_percent' => $percent]);

        return $update;
    }

    public function deleteUpdate(CoachedAreaUpdate $update): void
    {
        $update->delete();
    }

    /**
     * @param  list<UploadedFile>  $files
     * @return list<string>
     */
    private function storeGalleryFiles(array $files): array
    {
        $paths = [];
        foreach ($files as $file) {
            if ($file instanceof UploadedFile) {
                $paths[] = $file->store('coached-areas/gallery', 'public');
            }
        }

        return $paths;
    }

    private function uniqueSlug(string $title): string
    {
        $base = Str::slug($title) ?: 'wilayah-binaan';
        $slug = $base;
        $counter = 2;

        while (CoachedArea::where('slug', $slug)->exists()) {
            $slug = "{$base}-{$counter}";
            $counter++;
        }

        return $slug;
    }
}
