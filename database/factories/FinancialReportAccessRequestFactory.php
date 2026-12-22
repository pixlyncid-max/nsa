<?php

namespace Database\Factories;

use App\Enums\FinancialReportAccessStatus;
use App\Models\FinancialReportAccessRequest;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<FinancialReportAccessRequest>
 */
class FinancialReportAccessRequestFactory extends Factory
{
    protected $model = FinancialReportAccessRequest::class;

    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'status' => FinancialReportAccessStatus::Pending,
            'reason' => fake()->sentence(12),
            'reviewed_by' => null,
            'reviewed_at' => null,
            'expires_at' => null,
            'admin_note' => null,
        ];
    }

    public function approved(?User $reviewer = null): static
    {
        return $this->state(fn (): array => [
            'status' => FinancialReportAccessStatus::Approved,
            'reviewed_by' => $reviewer?->id,
            'reviewed_at' => now(),
            'expires_at' => now()->addMonths(3),
            'admin_note' => 'Disetujui untuk tinjauan anggota.',
        ]);
    }

    public function rejected(?User $reviewer = null): static
    {
        return $this->state(fn (): array => [
            'status' => FinancialReportAccessStatus::Rejected,
            'reviewed_by' => $reviewer?->id,
            'reviewed_at' => now(),
            'expires_at' => null,
            'admin_note' => 'Mohon lengkapi alasan permohonan akses.',
        ]);
    }
}
