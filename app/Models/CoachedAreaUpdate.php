<?php

namespace App\Models;

use App\Models\Concerns\HasAutoTranslations;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CoachedAreaUpdate extends Model
{
    use HasAutoTranslations, HasFactory;

    /** @var list<string> */
    protected array $translatable = ['title', 'note'];

    protected $fillable = [
        'coached_area_id',
        'date',
        'title',
        'note',
        'percent',
    ];

    protected function casts(): array
    {
        return [
            'date' => 'date',
            'percent' => 'integer',
        ];
    }

    public function coachedArea(): BelongsTo
    {
        return $this->belongsTo(CoachedArea::class);
    }
}
