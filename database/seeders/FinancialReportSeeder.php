<?php

namespace Database\Seeders;

use App\Enums\FinancialReportType;
use App\Models\FinancialReport;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Storage;

class FinancialReportSeeder extends Seeder
{
    /**
     * Seed contoh laporan keuangan ringkas & detail pada disk privat.
     */
    public function run(): void
    {
        $reports = [
            [
                'slug' => 'laporan-keuangan-ringkas-2025',
                'title' => 'Laporan Keuangan Ringkas Tahunan 2025',
                'type' => FinancialReportType::Ringkas,
                'period' => '2025',
                'summary' => 'Ikhtisar posisi keuangan, penerimaan iuran anggota, dan realisasi program kerja NSA sepanjang tahun 2025.',
                'file_path' => 'financial-reports/ringkas-2025.pdf',
                'is_published' => true,
                'published_at' => now()->subMonths(2),
            ],
            [
                'slug' => 'laporan-keuangan-ringkas-q1-2026',
                'title' => 'Laporan Keuangan Ringkas Triwulan I 2026',
                'type' => FinancialReportType::Ringkas,
                'period' => '2026-Q1',
                'summary' => 'Ringkasan arus kas operasional dan alokasi dana pendampingan wilayah binaan periode Januari–Maret 2026.',
                'file_path' => 'financial-reports/ringkas-q1-2026.pdf',
                'is_published' => true,
                'published_at' => now()->subWeeks(3),
            ],
            [
                'slug' => 'laporan-keuangan-detail-audit-2025',
                'title' => 'Laporan Keuangan Detail & Catatan Audit 2025',
                'type' => FinancialReportType::Detail,
                'period' => '2025',
                'summary' => 'Rincian buku besar, lampiran transaksi program, dan catatan auditor independen tahun buku 2025.',
                'file_path' => 'financial-reports/detail-audit-2025.pdf',
                'is_published' => true,
                'published_at' => now()->subMonths(2),
            ],
            [
                'slug' => 'laporan-keuangan-detail-q1-2026',
                'title' => 'Laporan Keuangan Detail Triwulan I 2026',
                'type' => FinancialReportType::Detail,
                'period' => '2026-Q1',
                'summary' => 'Rincian pos pengeluaran program kerja, kemitraan, dan pengadaan sarana budidaya Triwulan I 2026.',
                'file_path' => 'financial-reports/detail-q1-2026.pdf',
                'is_published' => true,
                'published_at' => now()->subWeeks(3),
            ],
        ];

        $disk = Storage::disk('private');

        foreach ($reports as $data) {
            if (! $disk->exists($data['file_path'])) {
                $disk->put($data['file_path'], "%PDF-1.4\n% Contoh dokumen {$data['title']}\n");
            }

            FinancialReport::updateOrCreate(
                ['slug' => $data['slug']],
                $data
            );
        }
    }
}
