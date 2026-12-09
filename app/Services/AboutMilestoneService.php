<?php

namespace App\Services;

use App\Models\ActivityLog;
use App\Models\Setting;
use App\Models\User;
use App\Support\PublicMediaUrl;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class AboutMilestoneService
{
    public const SETTING_KEY = 'about.milestones';

    public const CACHE_KEY = 'about:milestones:all';

    public function __construct(
        private readonly CopyService $copyService,
        private readonly SiteMediaService $siteMediaService,
    ) {}

    /**
     * Daftar kartu sejarah dalam format lengkap (ID & EN) untuk CMS dan frontend.
     *
     * @return list<array{
     *   id: string,
     *   year: string,
     *   title_id: string,
     *   desc_id: string,
     *   title_en: string,
     *   desc_en: string,
     *   image: ?string,
     *   image_url: ?string
     * }>
     */
    public function all(): array
    {
        return Cache::rememberForever(self::CACHE_KEY, function (): array {
            $raw = Setting::get(self::SETTING_KEY);
            if (is_string($raw) && trim($raw) !== '') {
                $decoded = json_decode($raw, true);
                if (is_array($decoded) && $decoded !== []) {
                    return $this->normalizeList($decoded);
                }
            }

            return $this->defaults();
        });
    }

    /**
     * Daftar kartu sejarah sesuai bahasa aktif untuk halaman publik /tentang-kami.
     *
     * @return list<array{
     *   id: string,
     *   year: string,
     *   title: string,
     *   desc: string,
     *   image: string
     * }>
     */
    public function forLocale(string $locale = 'id'): array
    {
        $isEn = $locale === 'en';
        $fallbackImg = '/images/hero/tambak_udang.jpg';

        return array_values(array_map(function (array $item) use ($isEn, $fallbackImg): array {
            $title = $isEn && trim($item['title_en']) !== ''
                ? $item['title_en']
                : $item['title_id'];
            $desc = $isEn && trim($item['desc_en']) !== ''
                ? $item['desc_en']
                : $item['desc_id'];

            return [
                'id' => $item['id'],
                'year' => $item['year'],
                'title' => $title,
                'desc' => $desc,
                'image' => $item['image_url'] ?? $fallbackImg,
            ];
        }, $this->all()));
    }

    /**
     * Simpan daftar kartu sejarah baru dari Superadmin CMS.
     *
     * @param  list<array<string, mixed>>  $items
     * @param  array<int|string, UploadedFile>  $uploadedImages
     * @return list<array{
     *   id: string,
     *   year: string,
     *   title_id: string,
     *   desc_id: string,
     *   title_en: string,
     *   desc_en: string,
     *   image: ?string,
     *   image_url: ?string
     * }>
     */
    public function save(array $items, array $uploadedImages = [], ?User $actor = null): array
    {
        $previous = $this->all();
        $previousUploadedPaths = [];
        foreach ($previous as $prevItem) {
            if (is_string($prevItem['image']) && str_starts_with($prevItem['image'], 'site-media/about-milestones/')) {
                $previousUploadedPaths[] = $prevItem['image'];
            }
        }

        $stored = [];
        foreach (array_values($items) as $index => $row) {
            $id = is_string($row['id'] ?? null) && trim((string) $row['id']) !== ''
                ? trim((string) $row['id'])
                : 'm-'.Str::lower(Str::random(8));

            $image = isset($row['image']) && is_string($row['image']) && trim($row['image']) !== ''
                ? trim($row['image'])
                : null;

            $uploadedFile = $uploadedImages[$index] ?? $uploadedImages[$id] ?? null;
            if ($uploadedFile instanceof UploadedFile) {
                $image = $uploadedFile->store('site-media/about-milestones', 'public');
            }

            $stored[] = [
                'id' => $id,
                'year' => trim((string) ($row['year'] ?? '')),
                'title_id' => trim((string) ($row['title_id'] ?? '')),
                'desc_id' => trim((string) ($row['desc_id'] ?? '')),
                'title_en' => trim((string) ($row['title_en'] ?? '')),
                'desc_en' => trim((string) ($row['desc_en'] ?? '')),
                'image' => $image,
            ];
        }

        $keptPaths = array_filter(array_column($stored, 'image'), fn ($p) => is_string($p) && str_starts_with($p, 'site-media/about-milestones/'));
        foreach ($previousUploadedPaths as $oldPath) {
            if (! in_array($oldPath, $keptPaths, true)) {
                Storage::disk('public')->delete($oldPath);
            }
        }

        Setting::set(self::SETTING_KEY, json_encode($stored, JSON_UNESCAPED_UNICODE));
        Cache::forget(self::CACHE_KEY);

        ActivityLog::log(
            'about_milestones.updated',
            self::SETTING_KEY,
            ['count' => count($stored)],
            $actor?->id,
        );

        return $this->all();
    }

    /**
     * @param  list<array<string, mixed>>  $rows
     * @return list<array{
     *   id: string,
     *   year: string,
     *   title_id: string,
     *   desc_id: string,
     *   title_en: string,
     *   desc_en: string,
     *   image: ?string,
     *   image_url: ?string
     * }>
     */
    private function normalizeList(array $rows): array
    {
        $normalized = [];
        foreach (array_values($rows) as $index => $row) {
            if (! is_array($row)) {
                continue;
            }

            $image = isset($row['image']) && is_string($row['image']) && trim($row['image']) !== ''
                ? trim($row['image'])
                : null;

            $normalized[] = [
                'id' => is_string($row['id'] ?? null) && trim((string) $row['id']) !== ''
                    ? trim((string) $row['id'])
                    : 'm-'.($index + 1),
                'year' => trim((string) ($row['year'] ?? '')),
                'title_id' => trim((string) ($row['title_id'] ?? '')),
                'desc_id' => trim((string) ($row['desc_id'] ?? '')),
                'title_en' => trim((string) ($row['title_en'] ?? '')),
                'desc_en' => trim((string) ($row['desc_en'] ?? '')),
                'image' => $image,
                'image_url' => PublicMediaUrl::resolve($image),
            ];
        }

        return $normalized;
    }

    /**
     * @return list<array{
     *   id: string,
     *   year: string,
     *   title_id: string,
     *   desc_id: string,
     *   title_en: string,
     *   desc_en: string,
     *   image: ?string,
     *   image_url: ?string
     * }>
     */
    private function defaults(): array
    {
        $idCopy = $this->copyService->forGroups(['about'], 'id');
        $enCopy = $this->copyService->forGroups(['about'], 'en');
        $media = $this->siteMediaService->allUrls();

        $slots = [
            1 => $media['about_history_1'] ?? '/images/hero/tambak_udang.jpg',
            2 => $media['about_history_2'] ?? '/images/hero/kolam_terpal.jpg',
            3 => $media['about_history_3'] ?? '/images/hero/panen_ikan.jpg',
            4 => $media['explore_freshwater'] ?? '/images/hero/kolam_ikan.jpg',
            5 => $media['explore_saltwater'] ?? '/images/hero/tambak_garam.jpg',
        ];

        $result = [];
        for ($i = 1; $i <= 5; $i++) {
            $img = $slots[$i];
            $result[] = [
                'id' => "m-{$i}",
                'year' => (string) ($idCopy["about.milestone.{$i}.year"] ?? ''),
                'title_id' => (string) ($idCopy["about.milestone.{$i}.title"] ?? ''),
                'desc_id' => (string) ($idCopy["about.milestone.{$i}.desc"] ?? ''),
                'title_en' => (string) ($enCopy["about.milestone.{$i}.title"] ?? ''),
                'desc_en' => (string) ($enCopy["about.milestone.{$i}.desc"] ?? ''),
                'image' => $img,
                'image_url' => PublicMediaUrl::resolve($img),
            ];
        }

        return $result;
    }
}
