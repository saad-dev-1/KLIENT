<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    use HasApiTokens, HasFactory, Notifiable;

    protected $fillable = [
        'name',
        'email',
        'password',
        'currency',
    ];

    protected $attributes = [
        'plan' => 'free',
    ];

    protected $hidden = [
        'password',
        'remember_token',
        'stripe_customer_id',
        'stripe_subscription_id',
    ];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'plan_renews_at' => 'datetime',
        ];
    }

    /*
    |--------------------------------------------------------------------------
    | Plan helpers
    |--------------------------------------------------------------------------
    | The plan is never mass assignable: only the Stripe webhook (and the demo
    | seeder) change it, with forceFill.
    */

    public function isPro(): bool
    {
        return $this->plan === 'pro';
    }

    public function planConfig(): array
    {
        return config('billing.plans.'.($this->plan ?: 'free')) ?? config('billing.plans.free');
    }

    /** The most records of a kind this plan allows, or null for no limit. */
    public function limitFor(string $resource): ?int
    {
        return $this->planConfig()['limits'][$resource] ?? null;
    }

    public function hasFeature(string $feature): bool
    {
        return (bool) ($this->planConfig()['features'][$feature] ?? false);
    }

    public function hasReachedLimit(string $resource): bool
    {
        $limit = $this->limitFor($resource);

        return $limit !== null && $limit <= $this->{$resource}()->count();
    }

    public function clients()
    {
        return $this->hasMany(Client::class);
    }

    public function projects()
    {
        return $this->hasMany(Project::class);
    }

    public function invoices()
    {
        return $this->hasMany(Invoice::class);
    }

    public function attachments()
    {
        return $this->hasMany(Attachment::class);
    }
}
