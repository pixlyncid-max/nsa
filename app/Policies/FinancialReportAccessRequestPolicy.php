<?php

namespace App\Policies;

use App\Models\FinancialReportAccessRequest;
use App\Models\User;

class FinancialReportAccessRequestPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->isStaff();
    }

    public function view(User $user, FinancialReportAccessRequest $accessRequest): bool
    {
        return $user->isStaff() || $accessRequest->user_id === $user->id;
    }

    public function create(User $user): bool
    {
        if (! $user->isApprovedMember()) {
            return false;
        }

        return ! FinancialReportAccessRequest::query()
            ->where('user_id', $user->id)
            ->active()
            ->exists();
    }

    public function review(User $user, FinancialReportAccessRequest $accessRequest): bool
    {
        return $user->isStaff();
    }

    public function delete(User $user, FinancialReportAccessRequest $accessRequest): bool
    {
        return $user->isSuperadmin();
    }
}
