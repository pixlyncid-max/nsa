<?php

namespace App\Enums;

enum CoachedAreaStatus: string
{
    case Planned = 'planned';
    case Active = 'active';
    case Completed = 'completed';
    case Paused = 'paused';

    public function label(?string $locale = null): string
    {
        $activeLocale = $locale ?? app()->getLocale();

        if ($activeLocale === 'en') {
            return match ($this) {
                self::Planned => 'Planned',
                self::Active => 'In Progress',
                self::Completed => 'Completed',
                self::Paused => 'Paused',
            };
        }

        return match ($this) {
            self::Planned => 'Direncanakan',
            self::Active => 'Sedang Berjalan',
            self::Completed => 'Selesai',
            self::Paused => 'Ditunda',
        };
    }
}
