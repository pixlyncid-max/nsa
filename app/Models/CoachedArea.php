<?php

namespace App\Models;

use App\Enums\CoachedAreaStatus;
use App\Models\Concerns\HasAutoTranslations;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class CoachedArea extends Model
{
    use HasAutoTranslations, HasFactory;

    /** @var list<string> */
    protected array $translatable = ['title', 'summary', 'description'];

    /** @var list<string> */
    protected array $translatableHtml = ['description'];

    protected $fillable = [
        'title',
        'slug',
        'summary',
        'description',
        'province_id',
        'regency_id',
        'district_id',
        'village_id',
        'progress_percent',
        'status',
        'cover',
        'is_published',
    ];

    protected $appends = [
        'cover_url',
    ];

    protected function casts(): array
    {
        return [
            'province_id' => 'integer',
            'regency_id' => 'integer',
            'district_id' => 'integer',
            'village_id' => 'integer',
            'progress_percent' => 'integer',
            'status' => CoachedAreaStatus::class,
            'is_published' => 'boolean',
        ];
    }

    protected static function booted(): void
    {
        static::saving(function (self $area): void {
            $area->normalizeDeepestRegion();
        });
    }

    /**
     * Pastikan hanya tingkat wilayah terdalam yang tersimpan; tingkat atas diturunkan dari hierarki.
     */
    public function normalizeDeepestRegion(): void
    {
        if ($this->village_id !== null) {
            $this->district_id = null;
            $this->regency_id = null;
            $this->province_id = null;
        } elseif ($this->district_id !== null) {
            $this->regency_id = null;
            $this->province_id = null;
        } elseif ($this->regency_id !== null) {
            $this->province_id = null;
        }
    }

    /**
     * Turunkan hierarki wilayah lengkap (provinsi, kab/kota, kecamatan, kelurahan/desa) dari tingkat terdalam.
     *
     * @return array{province: ?Province, regency: ?Regency, district: ?District, village: ?Village}
     */
    public function resolvedHierarchy(): array
    {
        if ($this->village_id !== null) {
            $village = $this->village;
            $district = $village?->district;
            $regency = $district?->regency;
            $province = $regency?->province;

            return compact('province', 'regency', 'district', 'village');
        }

        if ($this->district_id !== null) {
            $district = $this->district;
            $regency = $district?->regency;
            $province = $regency?->province;

            return ['province' => $province, 'regency' => $regency, 'district' => $district, 'village' => null];
        }

        if ($this->regency_id !== null) {
            $regency = $this->regency;
            $province = $regency?->province;

            return ['province' => $province, 'regency' => $regency, 'district' => null, 'village' => null];
        }

        return ['province' => $this->province, 'regency' => null, 'district' => null, 'village' => null];
    }

    public function regionLabel(): string
    {
        $h = $this->resolvedHierarchy();
        $parts = array_filter([
            $h['village']?->name,
            $h['district']?->name,
            $h['regency']?->name,
            $h['province']?->name,
        ]);

        return implode(', ', $parts);
    }

    protected function coverUrl(): Attribute
    {
        return Attribute::make(
            get: function (): ?string {
                if (empty($this->cover)) {
                    return null;
                }

                if (Str::startsWith($this->cover, ['http://', 'https://', '/storage/'])) {
                    return $this->cover;
                }

                return Storage::disk('public')->url($this->cover);
            }
        );
    }

    public function scopePublished(Builder $query): Builder
    {
        return $query->where('is_published', true);
    }

    public function province(): BelongsTo
    {
        return $this->belongsTo(Province::class);
    }

    public function regency(): BelongsTo
    {
        return $this->belongsTo(Regency::class);
    }

    public function district(): BelongsTo
    {
        return $this->belongsTo(District::class);
    }

    public function village(): BelongsTo
    {
        return $this->belongsTo(Village::class);
    }

    public function updates(): HasMany
    {
        return $this->hasMany(CoachedAreaUpdate::class)->orderByDesc('date')->orderByDesc('id');
    }
}
