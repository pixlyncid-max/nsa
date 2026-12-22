<?php

namespace Database\Seeders;

use App\Enums\CoachedAreaStatus;
use App\Models\CoachedArea;
use App\Models\District;
use App\Models\Province;
use App\Models\Regency;
use App\Models\Village;
use Illuminate\Database\Seeder;

class CoachedAreaSeeder extends Seeder
{
    /**
     * Seed contoh wilayah binaan NSA beserta catatan progresnya.
     */
    public function run(): void
    {
        $village = Village::query()->first();
        $district = District::query()->skip(1)->first() ?? District::query()->first();
        $regency = Regency::query()->skip(2)->first() ?? Regency::query()->first();
        $province = Province::query()->first();

        $areas = [
            [
                'slug' => 'tambak-udang-vaname-pesisir-utara',
                'title' => 'Tambak Udang Vaname Berkelanjutan Pesisir Utara',
                'summary' => 'Pendampingan intensif penerapan biosekuriti, probiotik lokal, dan pengelolaan limbah IPAL tambak rakyat.',
                'description' => '<p>Program pendampingan teknis budidaya udang vaname ramah lingkungan bersama kelompok pembudidaya pesisir, mencakup audit kualitas air harian, instalasi IPAL komunal, dan sertifikasi CBIB.</p>',
                'village_id' => $village?->id,
                'district_id' => $village ? null : $district?->id,
                'regency_id' => ($village || $district) ? null : $regency?->id,
                'province_id' => ($village || $district || $regency) ? null : $province?->id,
                'progress_percent' => 75,
                'status' => CoachedAreaStatus::Active,
                'is_published' => true,
                'updates' => [
                    [
                        'date' => now()->subMonths(2)->toDateString(),
                        'title' => 'Pemetaan tambak dan uji kualitas air awal',
                        'note' => 'Sebanyak 24 petak tambak anggota telah dipetakan dan diukur salinitas, pH, serta DO.',
                        'percent' => 30,
                    ],
                    [
                        'date' => now()->subWeeks(3)->toDateString(),
                        'title' => 'Instalasi unit IPAL komunal dan pelatihan probiotik',
                        'note' => 'Unit filtrasi biologis beroperasi dan kelompok mulai memproduksi probiotik mandiri.',
                        'percent' => 75,
                    ],
                ],
            ],
            [
                'slug' => 'sentra-nila-bioflok-nusantara',
                'title' => 'Sentra Nila Bioflok Mandiri',
                'summary' => 'Pengembangan klaster budidaya nila sistem bioflok hemat lahan dengan efisiensi pakan FCR < 1,2.',
                'description' => '<p>Klaster percontohan budidaya nila merah berbasis bioflok dengan pendampingan manajemen aerasi dan konektivitas offtaker restoran serta pasar modern.</p>',
                'district_id' => $district?->id,
                'regency_id' => $district ? null : $regency?->id,
                'province_id' => ($district || $regency) ? null : $province?->id,
                'progress_percent' => 100,
                'status' => CoachedAreaStatus::Completed,
                'is_published' => true,
                'updates' => [
                    [
                        'date' => now()->subMonths(4)->toDateString(),
                        'title' => 'Pembangunan 12 kolam bundar dan penebaran benih unggul',
                        'note' => 'Penebaran 60.000 ekor benih nila bersertifikat CPIB berjalan sesuai jadwal.',
                        'percent' => 50,
                    ],
                    [
                        'date' => now()->subMonth()->toDateString(),
                        'title' => 'Panen perdana dan evaluasi FCR 1,15',
                        'note' => 'Hasil panen terserap penuh oleh mitra offtaker regional dengan kualitas ekspor.',
                        'percent' => 100,
                    ],
                ],
            ],
            [
                'slug' => 'kampung-bandeng-terpadu',
                'title' => 'Kampung Bandeng Terpadu & Pengolahan Pesisir',
                'summary' => 'Integrasi budidaya bandeng tradisional plus dengan unit pengolahan bandeng cabut duri higienis.',
                'description' => '<p>Pendampingan rantai nilai hulu-hilir bagi pembudidaya bandeng pesisir untuk meningkatkan nilai tambah produk olahan rumah tangga.</p>',
                'regency_id' => $regency?->id,
                'province_id' => $regency ? null : $province?->id,
                'progress_percent' => 40,
                'status' => CoachedAreaStatus::Active,
                'is_published' => true,
                'updates' => [
                    [
                        'date' => now()->subWeeks(2)->toDateString(),
                        'title' => 'Pelatihan manajemen pakan alami klekap dan tata kelola air',
                        'note' => 'Diikuti oleh 35 pembudidaya dari tiga kelompok tani ikan.',
                        'percent' => 40,
                    ],
                ],
            ],
        ];

        foreach ($areas as $data) {
            $updates = $data['updates'];
            unset($data['updates']);

            $area = CoachedArea::updateOrCreate(
                ['slug' => $data['slug']],
                $data
            );

            if ($area->updates()->count() === 0) {
                foreach ($updates as $update) {
                    $area->updates()->create($update);
                }
            }
        }
    }
}
