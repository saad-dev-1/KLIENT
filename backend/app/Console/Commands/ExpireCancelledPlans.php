<?php

namespace App\Console\Commands;

use App\Models\Activity;
use App\Models\User;
use Illuminate\Console\Command;

/**
 * A cancelled subscription keeps its plan until the end of the period that
 * was paid for, and a manually paid month lasts until its end date plus a few
 * days' grace. This moves those accounts back to Free once it is over.
 */
class ExpireCancelledPlans extends Command
{
    protected $signature = 'billing:expire';

    protected $description = 'Move cancelled or unpaid plans back to Free when their paid period ends';

    public function handle(): int
    {
        $expired = 0;

        $grace = (int) config('billing.manual.grace_days');

        User::where('plan', '!=', 'free')
            ->where(fn ($q) => $q
                ->where(fn ($q) => $q->where('plan_status', 'canceled')->where('plan_renews_at', '<=', now()))
                // A manually paid month that was not paid again, after a few days' grace.
                ->orWhere(fn ($q) => $q->where('plan_status', 'manual')->where('plan_renews_at', '<=', now()->subDays($grace))))
            ->each(function (User $user) use (&$expired) {
                $name = $user->planConfig()['name'];
                $user->forceFill([
                    'plan' => 'free',
                    'plan_status' => $user->plan_status === 'manual' ? 'expired' : $user->plan_status,
                    'plan_renews_at' => null,
                    'safepay_subscription_id' => null,
                ])->save();
                Activity::log($user->id, 'billing', 'downgraded', "Your {$name} subscription ended");
                $expired++;
            });

        $this->info("Moved {$expired} account(s) back to Free.");

        return self::SUCCESS;
    }
}
