<?php

namespace App\Models;

use App\Enums\FinancialReportType;
use App\Models\Concerns\HasAutoTranslations;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class FinancialReport extends Model
{
    use HasAutoTranslations, HasFactory;

    /** @var list<string> */
    protected array $translatable = ['title', 'summary'];

    protected $fillable = [
        'title',
        'slug',
        'type',
        'period',
        'summary',
        'file_path',
        'is_published',
        'published_at',
    ];

    protected function casts(): array
    {
        return [
            'type' => FinancialReportType::class,
            'is_published' => 'boolean',
            'published_at' => 'datetime',
        ];
    }

    public function scopePublished(Builder $query): Builder
    {
        return $query->where('is_published', true);
    }

    public function scopeOfType(Builder $query, FinancialReportType $type): Builder
    {
        return $query->where('type', $type->value);
    }
}
