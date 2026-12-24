<?php

namespace App\Services;

use App\Mail\PaymentReviewedMail;
use App\Models\Activity;
use App\Models\PaymentRequest;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Schema;
use Throwable;

/**
 * Bank transfer and wallet payments that the owner confirms by hand.
 *
 * A confirmed payment buys one month of a plan. Paying again for the same
 * plan before it runs out adds the month on top of the time already paid.
 */
class ManualPayments
{
    /**
     * Manual payments are on when there is someone to confirm them, somewhere
     * to pay, and the payment_requests table exists (php artisan migrate).
     */
    public function enabled(): bool
    {
        return filled(config('billing.manual.admin_email'))
            && count($this->accounts()) > 0
            && Schema::hasTable('payment_requests');
    }

    /** The accounts to pay into, as a list the app can show. */
    public function accounts(): array
    {
        return collect(config('billing.manual.accounts', []))
            ->map(fn ($account, $method) => [
                'method' => $method,
                'label' => config("billing.manual.labels.{$method}", $method),
                'title' => $account['title'] ?? null,
                'provider' => $account['provider'] ?? null,
                'number' => $account['number'],
            ])
            ->values()
            ->all();
    }

    public function methods(): array
    {
        return array_keys(config('billing.manual.accounts', []));
    }

    public function approve(PaymentRequest $payment): bool
    {
        $ok = DB::transaction(function () use ($payment) {
            $payment = PaymentRequest::whereKey($payment->id)->lockForUpdate()->first();
            if (! $payment || ! $payment->isPending()) {
                return false;
            }

            $user = User::whereKey($payment->user_id)->lockForUpdate()->first();

            // Same plan, still running: the new month starts when the paid one ends.
            $extends = $user->plan === $payment->plan
                && $user->plan_status === 'manual'
                && $user->plan_renews_at?->isFuture();
            // Paid during the free trial: the paid month starts when the trial ends.
            $from = $extends ? $user->plan_renews_at->copy() : ($user->onTrial() ? $user->trial_ends_at->copy() : now());

            $user->forceFill([
                'plan' => $payment->plan,
                'plan_status' => 'manual',
                'plan_renews_at' => $from->addMonth(),
                'pending_plan' => null,
            ])->save();

            $payment->forceFill(['status' => 'approved', 'reviewed_at' => now()])->save();

            $name = config("billing.plans.{$payment->plan}.name");
            Activity::log($user->id, 'billing', 'upgraded',
                "Payment confirmed. Klient {$name} is active until ".PaymentRequest::local($user->plan_renews_at)->format('M j, Y'));

            return true;
        });

        if ($ok) {
            $this->tellUser($payment);
        }

        return $ok;
    }

    public function reject(PaymentRequest $payment, ?string $note): bool
    {
        // Locked like approve(), so a confirm and a reject at the same moment
        // (email link and admin page) cannot both go through.
        $ok = DB::transaction(function () use ($payment, $note) {
            $locked = PaymentRequest::whereKey($payment->id)->lockForUpdate()->first();
            if (! $locked || ! $locked->isPending()) {
                return false;
            }

            $locked->forceFill(['status' => 'rejected', 'note' => $note, 'reviewed_at' => now()])->save();

            return true;
        });

        if (! $ok) {
            return false;
        }

        $name = config("billing.plans.{$payment->plan}.name");
        Activity::log($payment->user_id, 'billing', 'payment_rejected',
            "Your payment for Klient {$name} could not be confirmed".($note ? ": {$note}" : '. Please check the transaction ID and try again.'));

        $this->tellUser($payment);

        return true;
    }

    /** Emails the user the outcome. A mail failure never undoes the review. */
    private function tellUser(PaymentRequest $payment): void
    {
        $payment = $payment->fresh('user');
        if (! $payment?->user) {
            return;
        }

        try {
            Mail::to($payment->user->email)->send(new PaymentReviewedMail($payment));
        } catch (Throwable $e) {
            report($e);
        }
    }
}
