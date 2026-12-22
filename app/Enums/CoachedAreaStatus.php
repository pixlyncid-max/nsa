<?php

namespace App\Enums;

enum CoachedAreaStatus: string
{
    case Planned = 'planned';
    case Active = 'active';
    case Completed = 'completed';
    case Paused = 'paused';

    public function label(): string
    {
        return match ($this) {
            self::Planned => 'Direncanakan',
            self::Active => 'Sedang Berjalan',
            self::Completed => 'Selesai',
            self::Paused => 'Ditunda',
        };
    }
}
