<?php

namespace App\Enums;

enum FinancialReportType: string
{
    case Ringkas = 'ringkas';
    case Detail = 'detail';

    public function label(): string
    {
        return match ($this) {
            self::Ringkas => 'Ringkas',
            self::Detail => 'Detail',
        };
    }
}
