<?php

namespace App\Enums;

enum ProgramCategory: string
{
    case Pelatihan = 'pelatihan';
    case Pendampingan = 'pendampingan';
    case InformasiPasar = 'informasi_pasar';
    case AksesKemitraan = 'akses_kemitraan';
    case TeknologiBudidaya = 'teknologi_budidaya';
    case PengembanganUsaha = 'pengembangan_usaha';

    /**
     * Label kategori program sesuai bahasa aktif.
     */
    public function label(?string $locale = null): string
    {
        $activeLocale = $locale ?? app()->getLocale();

        if ($activeLocale === 'en') {
            return match ($this) {
                self::Pelatihan => 'Training',
                self::Pendampingan => 'Mentoring',
                self::InformasiPasar => 'Market Intelligence',
                self::AksesKemitraan => 'Partnership Access',
                self::TeknologiBudidaya => 'Aquaculture Tech',
                self::PengembanganUsaha => 'Business Development',
            };
        }

        return match ($this) {
            self::Pelatihan => 'Pelatihan',
            self::Pendampingan => 'Pendampingan',
            self::InformasiPasar => 'Informasi Pasar',
            self::AksesKemitraan => 'Akses Kemitraan',
            self::TeknologiBudidaya => 'Teknologi Budidaya',
            self::PengembanganUsaha => 'Pengembangan Usaha',
        };
    }
}
