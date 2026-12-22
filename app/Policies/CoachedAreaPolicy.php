<?php

namespace App\Policies;

use App\Models\CoachedArea;
use App\Models\User;

class CoachedAreaPolicy
{
    public function viewAny(?User $user): bool
    {
        return true;
    }

    public function view(?User $user, CoachedArea $coachedArea): bool
    {
        if ($coachedArea->is_published) {
            return true;
        }

        return $user?->isStaff() ?? false;
    }

    public function create(User $user): bool
    {
        return $user->isStaff();
    }

    public function update(User $user, CoachedArea $coachedArea): bool
    {
        return $user->isStaff();
    }

    public function delete(User $user, CoachedArea $coachedArea): bool
    {
        return $user->isStaff();
    }
}
