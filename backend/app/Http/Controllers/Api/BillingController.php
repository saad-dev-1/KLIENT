<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Activity;
use App\Models\PaymentRequest;
use App\Models\User;
use App\Services\ManualPayments;
use App\Services\Safepay;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;
use Throwable;

/**
 * Subscriptions through Safepay's hosted checkout.
 *
 * The browser coming back from checkout proves nothing: only Safepay's
 * signed webhook switches a plan on or off.
 */
class BillingController extends Controller
{
    public function __construct(private Safepay $safepay, private ManualPayments $manual) {}

    public function show(Request $request)
    {
        $user = $request->user();
        $manualOn = $this->manual->enabled();
        // Until the payment_requests migration has run, behave as before.
        $lastPayment = Schema::hasTable('payment_requests')
            ? PaymentRequest::where('user_id', $user->id)->latest('id')->first()
            : null;

        return response()->json([
            'plan' => $user->plan,
            'status' => $user->plan_status,
            'renews_at' => $user->plan_renews_at,
            'on_trial' => $user->onTrial(),
            'trial_ends_at' => $user->trial_ends_at,
            'trial_days' => config('billing.trial_days'),
            'is_locked' => $user->isLocked(),
            'usage' => [
                'clients' => ['used' => $user->clients()->count(), 'limit' => $user->limitFor('clients')],
                'projects' => ['used' => $user->projects()->count(), 'limit' => $user->limitFor('projects')],
            ],
            'features' => $user->planConfig()['features'],
            'plans' => collect(config('billing.plans'))
                ->map(fn ($plan, $key) => ['id' => $key] + $plan + ['purchasable' => $key !== 'free' && ($this->safepay->planId($key) !== null || $manualOn)])
                ->values(),
            'currency' => config('billing.currency'),
            'payments_enabled' => $this->paymentsEnabled() || $manualOn,
            // "safepay" sends the upgrade button to Safepay checkout; "manual" shows the accounts to pay into.
            'payment_mode' => $this->paymentsEnabled() ? 'safepay' : ($manualOn ? 'manual' : null),
            'manual' => $manualOn ? ['accounts' => $this->manual->accounts()] : null,
            // A manual plan does not renew by itself; the app offers "Pay for next month".
            'renews_automatically' => $user->isPaid() && $user->plan_status !== 'manual',
            'grace_days' => config('billing.manual.grace_days'),
            'last_payment' => $lastPayment && ($lastPayment->isPending() || $lastPayment->updated_at->gt(now()->subDays(7)))
                ? $lastPayment->summary()
                : null,
            'can_cancel' => $user->isPaid() && $user->safepay_subscription_id && $user->plan_status !== 'canceled',
            'is_demo' => $this->isDemo($user),
        ]);
    }

    public function checkout(Request $request)
    {
        $user = $request->user();
        $plan = $request->validate([
            'plan' => 'sometimes|string|in:'.implode(',', array_keys(config('billing.safepay.plans'))),
        ])['plan'] ?? 'pro';

        if ($this->isDemo($user)) {
            return response()->json(['message' => 'The demo account already has every feature. Create your own account to subscribe.'], 403);
        }

        if (! $this->safepay->planId($plan)) {
            return response()->json(['message' => 'Payments are not switched on yet. Please check back soon.'], 503);
        }

        if (User::planRank($user->plan) >= User::planRank($plan) && $user->plan_status !== 'canceled') {
            return response()->json(['message' => "You are already on {$user->planConfig()['name']}."], 409);
        }

        // Our id for this checkout: the webhook uses it to find the user.
        $reference = 'klient_'.$user->id.'_'.Str::lower(Str::random(20));
        $user->forceFill(['billing_reference' => $reference, 'pending_plan' => $plan])->save();

        $frontend = rtrim(config('app.frontend_url'), '/');

        try {
            $url = $this->safepay->checkoutUrl(
                $plan,
                $reference,
                $frontend.'/settings?billing=success',
                $frontend.'/settings?billing=cancelled',
            );
        } catch (Throwable $e) {
            report($e);

            return response()->json(['message' => 'Could not reach the payment provider. Please try again.'], 502);
        }

        return response()->json(['url' => $url]);
    }

    /**
     * Stops future payments. The plan stays on until the end of the period
     * already paid for; billing:expire switches it off after that.
     */
    public function cancel(Request $request)
    {
        $user = $request->user();

        if (! $user->isPaid() || ! $user->safepay_subscription_id) {
            return response()->json(['message' => 'There is no subscription to cancel.'], 404);
        }

        if (! $this->safepay->cancel($user->safepay_subscription_id)) {
            return response()->json(['message' => 'Could not cancel right now. Please try again or contact us.'], 502);
        }

        $this->endSubscription($user, 'canceled', keepPaidPeriod: true);

        return response()->json([
            'message' => $user->isPaid()
                ? 'Subscription cancelled. You keep your plan until '.$user->plan_renews_at->format('M j, Y').'.'
                : 'Subscription cancelled.',
            'plan' => $user->plan,
            'renews_at' => $user->plan_renews_at,
        ]);
    }

    /**
     * Safepay calls this for every subscription event (webhook version 2.0.0).
     */
    public function webhook(Request $request)
    {
        $payload = $request->getContent();

        if (! $this->safepay->signatureIsValid($payload, (string) $request->header('X-SFPY-SIGNATURE'))) {
            return response()->json(['message' => 'Invalid signature.'], 400);
        }

        $event = json_decode($payload, true) ?: [];
        $type = $event['type'] ?? '';
        $data = $event['data'] ?? [];

        $user = $this->findUser($data);

        if (! $user) {
            Log::info('Safepay webhook for an unknown user', ['type' => $type, 'subscription' => $data['id'] ?? null]);

            return response()->json(['received' => true]);
        }

        $subscriptionId = $data['id'] ?? $data['subscription_id'] ?? null;
        $status = strtoupper((string) ($data['status'] ?? ''));

        match (true) {
            $type === 'subscription.payment.succeeded',
            in_array($type, ['subscription.created', 'subscription.updated', 'subscription.resumed'], true) && $status === 'ACTIVE' => $this->activate($user, $data, $subscriptionId),
            $type === 'subscription.created' => $user->safepay_subscription_id ? null : $user->forceFill(['plan_status' => 'incomplete'])->save(),
            $type === 'subscription.payment.failed' => $this->isCurrent($user, $subscriptionId) && $user->forceFill(['plan_status' => 'past_due'])->save(),
            $type === 'subscription.canceled' => $this->isCurrent($user, $subscriptionId) && $this->endSubscription($user, 'canceled', keepPaidPeriod: true),
            in_array($type, ['subscription.ended', 'subscription.unpaid', 'subscription.paused'], true) => $this->isCurrent($user, $subscriptionId) && $this->endSubscription($user, strtolower(substr($type, 13))),
            default => null,
        };

        return response()->json(['received' => true]);
    }

    private function activate(User $user, array $data, ?string $subscriptionId): void
    {
        $plan = $this->safepay->planFor($data['plan_id'] ?? null) ?? $user->pending_plan ?? 'pro';
        $previous = $user->safepay_subscription_id;
        $wasPaid = $user->isPaid();

        $user->forceFill([
            'plan' => $plan,
            'plan_status' => 'active',
            'plan_renews_at' => $this->timestamp($data['current_period_end_date'] ?? null) ?? now()->addMonth(),
            'safepay_subscription_id' => $subscriptionId ?? $previous,
            'billing_reference' => null,
            'pending_plan' => null,
        ])->save();

        // Moving between paid plans: stop charging for the old subscription.
        if ($previous && $subscriptionId && $previous !== $subscriptionId) {
            $this->safepay->cancel($previous);
        }

        if (! $wasPaid || $previous !== $subscriptionId) {
            Activity::log($user->id, 'billing', 'upgraded', 'Upgraded to Klient '.config("billing.plans.{$plan}.name"));
        }
    }

    private function endSubscription(User $user, string $status, bool $keepPaidPeriod = false): bool
    {
        $name = $user->planConfig()['name'];
        $paidUntil = $user->plan_renews_at;

        if ($keepPaidPeriod && $paidUntil && $paidUntil->isFuture()) {
            $user->forceFill(['plan_status' => 'canceled'])->save();

            return true;
        }

        $wasPaid = $user->isPaid();

        $user->forceFill([
            'plan' => 'free',
            'plan_status' => $status,
            'plan_renews_at' => null,
            'safepay_subscription_id' => null,
        ])->save();

        if ($wasPaid) {
            Activity::log($user->id, 'billing', 'downgraded', "Your {$name} subscription ended");
        }

        return true;
    }

    /** Events for an old subscription (after a plan switch) must not touch the new one. */
    private function isCurrent(User $user, ?string $subscriptionId): bool
    {
        return ! $subscriptionId || ! $user->safepay_subscription_id || $subscriptionId === $user->safepay_subscription_id;
    }

    /**
     * Our checkout reference first, then the subscription id, then the email
     * of someone with a checkout in progress.
     */
    private function findUser(array $data): ?User
    {
        $reference = $data['reference'] ?? $data['metadata']['reference'] ?? $data['order_id'] ?? null;
        if ($reference && $user = User::where('billing_reference', $reference)->first()) {
            return $user;
        }

        $subscriptionId = $data['id'] ?? $data['subscription_id'] ?? null;
        if ($subscriptionId && $user = User::where('safepay_subscription_id', $subscriptionId)->first()) {
            return $user;
        }

        $email = $data['customer_email'] ?? null;

        return $email
            ? User::whereRaw('lower(email) = ?', [strtolower($email)])->whereNotNull('billing_reference')->first()
            : null;
    }

    /** Safepay sends times as {seconds, nanos}; plain numbers are accepted too. */
    private function timestamp(mixed $value): ?Carbon
    {
        $seconds = is_array($value) ? ($value['seconds'] ?? null) : $value;

        return is_numeric($seconds) && $seconds > 0 ? Carbon::createFromTimestamp((int) $seconds) : null;
    }

    private function paymentsEnabled(): bool
    {
        return collect(array_keys(config('billing.safepay.plans')))
            ->contains(fn ($plan) => $this->safepay->planId($plan) !== null);
    }

    private function isDemo(User $user): bool
    {
        return config('app.demo_enabled') && $user->email === config('app.demo_email');
    }
}
