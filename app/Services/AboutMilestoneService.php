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
        $media = $this->siteMediaService->allUrls();

        $presets = [
            [
                'id' => 'm-1',
                'year' => '2018',
                'title_id' => 'Inisiasi dari Pematang Kolam Bogor',
                'desc_id' => 'Didirikan pada tahun 2018 di Bogor dari keresahan bersama para pelaku budidaya air tawar dan petambak pesisir terhadap biaya pakan dan fluktuasi harga panen.',
                'title_en' => 'Initiation from the Pond Banks of Bogor',
                'desc_en' => 'Founded in 2018 in Bogor from the shared concerns of freshwater fish farmers and coastal pond operators over feed costs and harvest price volatility.',
                'image' => $media['about_history_1'] ?? '/images/hero/tambak_udang.jpg',
            ],
            [
                'id' => 'm-2',
                'year' => '2019',
                'title_id' => 'Pengesahan Akta & Badan Hukum Nasional',
                'desc_id' => 'Resmi berbadan hukum perkumpulan melalui Akta Notaris dan pengesahan SK Kementerian Hukum dan HAM RI sebagai wadah profesi perikanan.',
                'title_en' => 'Notarial Deed & National Legal Entity Approval',
                'desc_en' => 'Officially incorporated as an association through a Notarial Deed and Decree of the Ministry of Law and Human Rights of the Republic of Indonesia.',
                'image' => $media['about_history_2'] ?? '/images/hero/kolam_terpal.jpg',
            ],
            [
                'id' => 'm-3',
                'year' => '2021',
                'title_id' => 'Jejaring Pakan Mandiri & Standardisasi Benih',
                'desc_id' => 'Membentuk simpul pengadaan pakan kolektif dan kemitraan balai pembenihan bersertifikat di sentra Jawa, Sumatera, dan Sulawesi.',
                'title_en' => 'Independent Feed Network & Seed Standardization',
                'desc_en' => 'Established collective feed procurement hubs and certified hatchery partnerships across Java, Sumatra, and Sulawesi.',
                'image' => $media['about_history_3'] ?? '/images/hero/panen_ikan.jpg',
            ],
            [
                'id' => 'm-4',
                'year' => '2023',
                'title_id' => 'Perluasan 38 Provinsi & KTA Digital',
                'desc_id' => 'Transformasi pendataan pembudidaya berbasis komoditas dan penerbitan Kartu Tanda Anggota (KTA) digital terverifikasi QR.',
                'title_en' => 'Expansion to 38 Provinces & Digital Member Card',
                'desc_en' => 'Transformed commodity-based farmer registration and launched QR-verified Digital Membership Cards (KTA).',
                'image' => $media['explore_freshwater'] ?? '/images/hero/kolam_ikan.jpg',
            ],
            [
                'id' => 'm-5',
                'year' => '2025',
                'title_id' => 'Inkubasi Ekspor & Pasar Horeka Terpadu',
                'desc_id' => 'Pendampingan sertifikasi CPIB mandiri dan pembukaan jalur distribusi langsung ke jaringan hotel, restoran, katering, serta pasar ekspor.',
                'title_en' => 'Export Incubation & Integrated Horeca Market',
                'desc_en' => 'Guided independent CBIB certification and opened direct distribution channels to hotel, restaurant, catering, and export markets.',
                'image' => $media['explore_saltwater'] ?? '/images/hero/tambak_garam.jpg',
            ],
        ];

        return array_map(fn (array $item): array => [
            ...$item,
            'image_url' => PublicMediaUrl::resolve($item['image']),
        ], $presets);
    }
}
