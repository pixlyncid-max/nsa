<?php

namespace App\Policies;

use App\Enums\FinancialReportAccessStatus;
use App\Enums\FinancialReportType;
use App\Models\FinancialReport;
use App\Models\FinancialReportAccessRequest;
use App\Models\User;

class FinancialReportPolicy
{
    public function viewAny(?User $user): bool
    {
        return true;
    }

    public function view(?User $user, FinancialReport $report): bool
    {
        if (! $report->is_published) {
            return $user?->isStaff() ?? false;
        }

        if ($report->type === FinancialReportType::Ringkas) {
            return true;
        }

        if (! $user) {
            return false;
        }

        if ($user->isStaff()) {
            return true;
        }

        return FinancialReportAccessRequest::query()
            ->where('user_id', $user->id)
            ->where('status', FinancialReportAccessStatus::Approved->value)
            ->where(function ($q): void {
                $q->whereNull('expires_at')->orWhere('expires_at', '>', now());
            })
            ->exists();
    }

    public function download(?User $user, FinancialReport $report): bool
    {
        return $this->view($user, $report);
    }

    public function create(User $user): bool
    {
        return $user->isStaff();
    }

    public function update(User $user, FinancialReport $report): bool
    {
        return $user->isStaff();
    }

    public function delete(User $user, FinancialReport $report): bool
    {
        return $user->isStaff();
    }
}
