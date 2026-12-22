<?php

namespace App\Models;

use App\Enums\FinancialReportAccessStatus;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class FinancialReportAccessRequest extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'status',
        'reason',
        'reviewed_by',
        'reviewed_at',
        'expires_at',
        'admin_note',
    ];

    protected function casts(): array
    {
        return [
            'status' => FinancialReportAccessStatus::class,
            'reviewed_at' => 'datetime',
            'expires_at' => 'datetime',
        ];
    }

    protected static function booted(): void
    {
        static::saving(function (self $request): void {
            $request->active_lock_user_id = $request->isActive() ? $request->user_id : null;
        });
    }

    public function isActive(): bool
    {
        if ($this->status === FinancialReportAccessStatus::Pending) {
            return true;
        }

        if ($this->status === FinancialReportAccessStatus::Approved) {
            return $this->expires_at === null || $this->expires_at->isFuture();
        }

        return false;
    }

    public function scopeActive(Builder $query): Builder
    {
        return $query->where(function (Builder $q): void {
            $q->where('status', FinancialReportAccessStatus::Pending->value)
                ->orWhere(function (Builder $approved): void {
                    $approved->where('status', FinancialReportAccessStatus::Approved->value)
                        ->where(function (Builder $expiry): void {
                            $expiry->whereNull('expires_at')
                                ->orWhere('expires_at', '>', now());
                        });
                });
        });
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function reviewer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reviewed_by');
    }
}
