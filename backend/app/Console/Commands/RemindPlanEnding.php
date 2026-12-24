<?php

namespace App\Console\Commands;

use App\Mail\PlanEndingMail;
use App\Models\Activity;
use App\Models\User;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Mail;
use Throwable;

/**
 * Manually paid plans do not renew by themselves. Once a day, users whose
 * month ends in 2 to 3 days get one email and an in-app notice to pay again.
 * The one-day window means each month is reminded once.
 */
class RemindPlanEnding extends Command
{
    protected $signature = 'billing:remind-ending';

    protected $description = 'Remind users a few days before a manually paid month or the free trial ends';

    public function handle(): int
    {
        $sent = 0;

        User::where('plan', '!=', 'free')
            ->where('plan_status', 'manual')
            ->where('plan_renews_at', '>', now()->addDays(2))
            ->where('plan_renews_at', '<=', now()->addDays(3))
            ->each(function (User $user) use (&$sent) {
                Activity::log($user->id, 'billing', 'plan_ending',
                    "Your {$user->planConfig()['name']} plan ends on ".$user->plan_renews_at->copy()->timezone(config('app.display_timezone'))->format('M j').'. Pay for next month in Settings to keep it.');
                try {
                    Mail::to($user->email)->send(new PlanEndingMail($user));
                } catch (Throwable $e) {
                    report($e);
                }
                $sent++;
            });

        // Free trials ending in about three days: a note in the app.
        User::where('plan', 'free')
            ->where('trial_ends_at', '>', now()->addDays(2))
            ->where('trial_ends_at', '<=', now()->addDays(3))
            ->each(function (User $user) use (&$sent) {
                Activity::log($user->id, 'billing', 'trial_ending',
                    'Your free trial ends on '.$user->trial_ends_at->copy()->timezone(config('app.display_timezone'))->format('M j').'. Choose a plan in Settings to keep working.');
                $sent++;
            });

        $this->info("Reminded {$sent} account(s).");

        return self::SUCCESS;
    }
}
