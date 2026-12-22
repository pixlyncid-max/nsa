<?php

namespace App\Policies;

use App\Models\CoachedAreaUpdate;
use App\Models\User;

class CoachedAreaUpdatePolicy
{
    public function viewAny(?User $user): bool
    {
        return true;
    }

    public function view(?User $user, CoachedAreaUpdate $update): bool
    {
        if ($update->coachedArea?->is_published) {
            return true;
        }

        return $user?->isStaff() ?? false;
    }

    public function create(User $user): bool
    {
        return $user->isStaff();
    }

    public function update(User $user, CoachedAreaUpdate $update): bool
    {
        return $user->isStaff();
    }

    public function delete(User $user, CoachedAreaUpdate $update): bool
    {
        return $user->isStaff();
    }
}
