<?php

namespace App\Policies;

use App\Models\Client;
use App\Models\User;

class ClientPolicy
{
    public function view(User $user, Client $model): bool
    {
        return (int) $model->user_id === (int) $user->id;
    }

    public function update(User $user, Client $model): bool
    {
        return (int) $model->user_id === (int) $user->id;
    }

    public function delete(User $user, Client $model): bool
    {
        return (int) $model->user_id === (int) $user->id;
    }
}
