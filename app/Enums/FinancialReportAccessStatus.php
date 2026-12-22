<?php

namespace App\Enums;

enum FinancialReportAccessStatus: string
{
    case Pending = 'pending';
    case Approved = 'approved';
    case Rejected = 'rejected';

    public function label(?string $locale = null): string
    {
        $activeLocale = $locale ?? app()->getLocale();

        if ($activeLocale === 'en') {
            return match ($this) {
                self::Pending => 'Pending Review',
                self::Approved => 'Approved',
                self::Rejected => 'Rejected',
            };
        }

        return match ($this) {
            self::Pending => 'Menunggu Persetujuan',
            self::Approved => 'Disetujui',
            self::Rejected => 'Ditolak',
        };
    }
}
