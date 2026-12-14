<?php

namespace App\Services;

use App\Models\ActivityLog;
use App\Models\Setting;
use App\Models\User;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Str;

class AboutLegalityService
{
    public const SETTING_KEY = 'about.legalities';

    public const CACHE_KEY = 'about:legalities:all';

    public function __construct(
        private readonly CopyService $copyService,
    ) {}

    /**
     * Daftar lengkap dokumen legalitas (aktif & nonaktif) untuk CMS dan frontend.
     *
     * @return list<array{
     *   id: string,
     *   label_id: string,
     *   value_id: string,
     *   label_en: string,
     *   value_en: string,
     *   is_active: bool
     * }>
     */
    public function all(): array
    {
        return Cache::rememberForever(self::CACHE_KEY, function (): array {
            $raw = Setting::get(self::SETTING_KEY);
            if (is_string($raw) && trim($raw) !== '') {
                $decoded = json_decode($raw, true);
                if (is_array($decoded)) {
                    return $this->normalizeList($decoded);
                }
            }

            return $this->defaults();
        });
    }

    /**
     * Daftar dokumen legalitas yang aktif sesuai bahasa untuk halaman publik /tentang-kami.
     *
     * @return list<array{
     *   id: string,
     *   label: string,
     *   value: string
     * }>
     */
    public function forLocale(string $locale = 'id'): array
    {
        $isEn = $locale === 'en';

        $activeItems = array_filter(
            $this->all(),
            fn (array $item): bool => $item['is_active'] === true
        );

        $mapped = array_map(function (array $item) use ($isEn): array {
            $label = $isEn && trim($item['label_en']) !== ''
                ? $item['label_en']
                : $item['label_id'];
            $value = $isEn && trim($item['value_en']) !== ''
                ? $item['value_en']
                : $item['value_id'];

            return [
                'id' => $item['id'],
                'label' => $label,
                'value' => $value,
            ];
        }, $activeItems);

        return array_values(array_filter(
            $mapped,
            fn (array $item): bool => trim($item['label']) !== '' || trim($item['value']) !== ''
        ));
    }

    /**
     * Simpan daftar dokumen legalitas dari Superadmin CMS.
     *
     * @param  list<array<string, mixed>>  $items
     * @return list<array{
     *   id: string,
     *   label_id: string,
     *   value_id: string,
     *   label_en: string,
     *   value_en: string,
     *   is_active: bool
     * }>
     */
    public function save(array $items, ?User $actor = null): array
    {
        $normalized = $this->normalizeList($items);

        Setting::set(
            self::SETTING_KEY,
            json_encode($normalized, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES)
        );
        Cache::forget(self::CACHE_KEY);

        $activeCount = count(array_filter($normalized, fn (array $item): bool => $item['is_active']));
        ActivityLog::log(
            'update_about_legalities',
            'Memperbarui dokumen legalitas Tentang Kami ('.count($normalized).' dokumen, '.$activeCount.' aktif).',
            ['total' => count($normalized), 'active' => $activeCount]
        );

        return $normalized;
    }

    /**
     * Bangun daftar awal dari teks situs existing (about.legal.1..4).
     *
     * @return list<array{
     *   id: string,
     *   label_id: string,
     *   value_id: string,
     *   label_en: string,
     *   value_en: string,
     *   is_active: bool
     * }>
     */
    private function defaults(): array
    {
        $idCopy = $this->copyService->forGroups(['about'], 'id');
        $enCopy = $this->copyService->forGroups(['about'], 'en');

        $items = [];
        for ($i = 1; $i <= 4; $i++) {
            $labelId = trim((string) ($idCopy["about.legal.{$i}.label"] ?? ''));
            $valueId = trim((string) ($idCopy["about.legal.{$i}.value"] ?? ''));
            if ($labelId === '' && $valueId === '') {
                continue;
            }

            $items[] = [
                'id' => "leg-{$i}",
                'label_id' => $labelId,
                'value_id' => $valueId,
                'label_en' => trim((string) ($enCopy["about.legal.{$i}.label"] ?? '')),
                'value_en' => trim((string) ($enCopy["about.legal.{$i}.value"] ?? '')),
                'is_active' => true,
            ];
        }

        return $items;
    }

    /**
     * @param  array<int|string, mixed>  $items
     * @return list<array{
     *   id: string,
     *   label_id: string,
     *   value_id: string,
     *   label_en: string,
     *   value_en: string,
     *   is_active: bool
     * }>
     */
    private function normalizeList(array $items): array
    {
        $result = [];

        foreach (array_values($items) as $index => $raw) {
            if (! is_array($raw)) {
                continue;
            }

            $id = trim((string) ($raw['id'] ?? ''));
            if ($id === '') {
                $id = 'leg-'.($index + 1).'-'.Str::lower(Str::random(4));
            }

            $result[] = [
                'id' => $id,
                'label_id' => trim((string) ($raw['label_id'] ?? '')),
                'value_id' => trim((string) ($raw['value_id'] ?? '')),
                'label_en' => trim((string) ($raw['label_en'] ?? '')),
                'value_en' => trim((string) ($raw['value_en'] ?? '')),
                'is_active' => filter_var($raw['is_active'] ?? true, FILTER_VALIDATE_BOOLEAN),
            ];
        }

        return $result;
    }
}
