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
        'email_code',
        'email_code_expires_at',
        'email_code_attempts',
    ];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'plan_renews_at' => 'datetime',
            'trial_ends_at' => 'datetime',
            'email_code_expires_at' => 'datetime',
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

    /** Sent with the user so the app knows which pages to show. */
    protected $appends = ['is_billing_owner', 'must_verify_email', 'on_trial', 'is_locked'];

    public function mustVerifyEmail(): bool
    {
        return config('app.email_verification') && $this->email_verified_at === null;
    }

    /** The owner can switch paid plans on, so a password alone is not enough. */
    public function needsSignInCode(): bool
    {
        return config('app.email_verification') && $this->isBillingOwner();
    }

    protected function getMustVerifyEmailAttribute(): bool
    {
        return $this->mustVerifyEmail();
    }

    /** One spelling per address: the unique index is case-sensitive on Postgres. */
    protected function setEmailAttribute(?string $value): void
    {
        $this->attributes['email'] = $value === null ? null : strtolower(trim($value));
    }

    /** The owner who confirms manual payments (BILLING_ADMIN_EMAIL). */
    public function isBillingOwner(): bool
    {
        $owner = config('billing.manual.admin_email');

        // Emails are stored in lowercase and are unique, so an exact match is one
        // account only. It must be verified: anyone can type an address.
        return filled($owner)
            && $this->email === strtolower(trim((string) $owner))
            && $this->email_verified_at !== null;
    }

    protected function getIsBillingOwnerAttribute(): bool
    {
        return $this->isBillingOwner();
    }

    /** In the free trial: no plan paid for yet, and the trial has not ended. */
    public function onTrial(): bool
    {
        return ! $this->isPaid() && $this->trial_ends_at?->isFuture() === true;
    }

    /**
     * No plan and no trial left: the account is read-only until a plan is
     * paid for. The owner's own account is never locked.
     */
    public function isLocked(): bool
    {
        return ! $this->isPaid() && ! $this->onTrial() && ! $this->isBillingOwner();
    }

    protected function getOnTrialAttribute(): bool
    {
        return $this->onTrial();
    }

    protected function getIsLockedAttribute(): bool
    {
        return $this->isLocked();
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
        // The trial includes everything, so people can try every feature.
        if ($this->onTrial()) {
            return config('billing.plans.business');
        }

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
