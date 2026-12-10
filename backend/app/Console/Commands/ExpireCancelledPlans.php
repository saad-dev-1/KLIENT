<?php

namespace App\Console\Commands;

use App\Models\Activity;
use App\Models\User;
use Illuminate\Console\Command;

/**
 * A cancelled subscription keeps its plan until the end of the period that
 * was paid for. This moves those accounts back to Free once it is over.
 */
class ExpireCancelledPlans extends Command
{
    protected $signature = 'billing:expire';

    protected $description = 'Move cancelled subscriptions back to Free when their paid period ends';

    public function handle(): int
    {
        $expired = 0;

        User::where('plan', '!=', 'free')
            ->where('plan_status', 'canceled')
            ->where('plan_renews_at', '<=', now())
            ->each(function (User $user) use (&$expired) {
                $name = $user->planConfig()['name'];
                $user->forceFill([
                    'plan' => 'free',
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
