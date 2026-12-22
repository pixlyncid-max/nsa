<?php

namespace Database\Factories;

use App\Enums\FinancialReportType;
use App\Models\FinancialReport;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<FinancialReport>
 */
class FinancialReportFactory extends Factory
{
    protected $model = FinancialReport::class;

    public function definition(): array
    {
        $title = 'Laporan Keuangan '.fake()->unique()->words(3, true);

        return [
            'title' => $title,
            'slug' => Str::slug($title).'-'.fake()->unique()->numerify('###'),
            'type' => fake()->randomElement(FinancialReportType::cases()),
            'period' => fake()->randomElement(['2025', '2026-Q1', '2026-Q2', '2026-Q3']),
            'summary' => fake()->sentence(15),
            'file_path' => 'financial-reports/sample-'.fake()->unique()->numerify('####').'.pdf',
            'is_published' => true,
            'published_at' => now()->subDays(fake()->numberBetween(1, 60)),
        ];
    }

    public function ringkas(): static
    {
        return $this->state(fn (): array => [
            'type' => FinancialReportType::Ringkas,
        ]);
    }

    public function detail(): static
    {
        return $this->state(fn (): array => [
            'type' => FinancialReportType::Detail,
        ]);
    }

    public function unpublished(): static
    {
        return $this->state(fn (): array => [
            'is_published' => false,
            'published_at' => null,
        ]);
    }
}
