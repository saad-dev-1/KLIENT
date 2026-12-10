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
        'business_name',
        'brand_color',
        'payment_details',
    ];

    protected $attributes = [
        'plan' => 'free',
    ];

    protected $hidden = [
        'password',
        'remember_token',
        'stripe_customer_id',
        'stripe_subscription_id',
        'safepay_subscription_id',
        'billing_reference',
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
    | The plan is never mass assignable: only the payment webhook (and the demo
    | seeder) change it, with forceFill.
    */

    /** True on any paid plan (Pro or Business). */
    public function isPro(): bool
    {
        return $this->isPaid();
    }

    public function isPaid(): bool
    {
        return ($this->plan ?: 'free') !== 'free';
    }

    /** Where a plan sits in config('billing.order'); unknown plans rank as Free. */
    public static function planRank(?string $plan): int
    {
        $rank = array_search($plan ?: 'free', config('billing.order'), true);

        return $rank === false ? 0 : $rank;
    }

    /**
     * The brand shown on this user's invoices and share pages, or null when
     * the plan does not include custom branding.
     */
    public function brand(): ?array
    {
        if (! $this->hasFeature('custom_branding')) {
            return null;
        }

        return [
            'name' => $this->business_name ?: $this->name,
            'color' => $this->brand_color ?: '#6D28D9',
            'payment_details' => $this->payment_details,
        ];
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
