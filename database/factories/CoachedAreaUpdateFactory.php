<?php

namespace Database\Factories;

use App\Models\CoachedArea;
use App\Models\CoachedAreaUpdate;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<CoachedAreaUpdate>
 */
class CoachedAreaUpdateFactory extends Factory
{
    protected $model = CoachedAreaUpdate::class;

    public function definition(): array
    {
        return [
            'coached_area_id' => CoachedArea::factory(),
            'date' => fake()->dateTimeBetween('-3 months', 'now')->format('Y-m-d'),
            'title' => fake()->sentence(5),
            'note' => fake()->paragraph(),
            'percent' => fake()->numberBetween(10, 100),
        ];
    }
}
