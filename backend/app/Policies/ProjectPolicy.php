<?php

namespace App\Policies;

use App\Models\Project;
use App\Models\User;

class ProjectPolicy
{
    public function view(User $user, Project $model): bool
    {
        return (int) $model->user_id === (int) $user->id;
    }

    public function update(User $user, Project $model): bool
    {
        return (int) $model->user_id === (int) $user->id;
    }

    public function delete(User $user, Project $model): bool
    {
        return (int) $model->user_id === (int) $user->id;
    }
}
