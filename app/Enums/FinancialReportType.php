<?php

namespace App\Enums;

enum FinancialReportType: string
{
    case Ringkas = 'ringkas';
    case Detail = 'detail';

    public function label(?string $locale = null): string
    {
        $activeLocale = $locale ?? app()->getLocale();

        if ($activeLocale === 'en') {
            return match ($this) {
                self::Ringkas => 'Summary',
                self::Detail => 'Detailed',
            };
        }

        return match ($this) {
            self::Ringkas => 'Ringkas',
            self::Detail => 'Detail',
        };
    }
}
