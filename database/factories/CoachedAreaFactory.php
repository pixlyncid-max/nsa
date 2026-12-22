<?php

namespace Database\Factories;

use App\Enums\CoachedAreaStatus;
use App\Models\CoachedArea;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<CoachedArea>
 */
class CoachedAreaFactory extends Factory
{
    protected $model = CoachedArea::class;

    public function definition(): array
    {
        $title = 'Wilayah Binaan '.fake()->unique()->city();

        return [
            'title' => $title,
            'slug' => Str::slug($title).'-'.fake()->unique()->numerify('###'),
            'summary' => fake()->sentence(14),
            'description' => '<p>'.fake()->paragraphs(2, true).'</p>',
            'province_id' => null,
            'regency_id' => null,
            'district_id' => null,
            'village_id' => null,
            'progress_percent' => fake()->numberBetween(10, 100),
            'status' => fake()->randomElement(CoachedAreaStatus::cases()),
            'cover' => null,
            'is_published' => true,
        ];
    }

    public function unpublished(): static
    {
        return $this->state(fn (): array => [
            'is_published' => false,
        ]);
    }
}
