<?php

namespace App\Models;

use App\Support\PublicMediaUrl;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ActivityPhoto extends Model
{
    protected $fillable = [
        'title',
        'caption',
        'image_path',
        'activity_date',
        'location',
        'sort_order',
        'is_active',
        'created_by',
    ];

    protected $casts = [
        'activity_date' => 'date',
        'sort_order' => 'integer',
        'is_active' => 'boolean',
    ];

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function scopeActive(Builder $query): Builder
    {
        return $query->where('is_active', true);
    }

    public function scopeOrdered(Builder $query): Builder
    {
        return $query
            ->orderBy('sort_order')
            ->orderByDesc('activity_date')
            ->orderByDesc('id');
    }

    public function imageUrl(): ?string
    {
        return PublicMediaUrl::resolve($this->image_path);
    }
}
