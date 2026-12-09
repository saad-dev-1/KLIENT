<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Activity;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

/**
 * Subscriptions through Stripe Checkout and the Stripe customer portal.
 *
 * Talks to the Stripe REST API with Laravel's HTTP client, so there is no
 * SDK to keep up to date. Stripe's webhook is the only thing that changes a
 * user's plan: the browser coming back from Checkout proves nothing.
 */
class BillingController extends Controller
{
    private const STRIPE_API = 'https://api.stripe.com/v1';

    /** Subscription states that keep Pro switched on. */
    private const ACTIVE_STATES = ['active', 'trialing', 'past_due'];

    public function show(Request $request)
    {
        $user = $request->user();

        return response()->json([
            'plan' => $user->plan,
            'status' => $user->plan_status,
            'renews_at' => $user->plan_renews_at,
            'usage' => [
                'clients' => ['used' => $user->clients()->count(), 'limit' => $user->limitFor('clients')],
                'projects' => ['used' => $user->projects()->count(), 'limit' => $user->limitFor('projects')],
            ],
            'features' => $user->planConfig()['features'],
            'plans' => collect(config('billing.plans'))
                ->map(fn ($plan, $key) => ['id' => $key] + $plan)
                ->values(),
            'payments_enabled' => $this->paymentsEnabled(),
            'can_manage' => $this->paymentsEnabled() && (bool) $user->stripe_customer_id,
            'is_demo' => $this->isDemo($user),
        ]);
    }

    public function checkout(Request $request)
    {
        $user = $request->user();

        if ($this->isDemo($user)) {
            return response()->json(['message' => 'The demo account already has Pro. Create your own account to subscribe.'], 403);
        }

        if (! $this->paymentsEnabled()) {
            return response()->json(['message' => 'Payments are not switched on yet. Please check back soon.'], 503);
        }

        if ($user->isPro()) {
            return response()->json(['message' => 'You are already on Pro.'], 409);
        }

        $frontend = rtrim(config('app.frontend_url'), '/');

        $params = [
            'mode' => 'subscription',
            'line_items' => [['price' => config('billing.stripe.price_pro'), 'quantity' => 1]],
            'success_url' => $frontend.'/settings?billing=success',
            'cancel_url' => $frontend.'/settings?billing=cancelled',
            'client_reference_id' => (string) $user->id,
            'allow_promotion_codes' => 'true',
            'subscription_data' => ['metadata' => ['user_id' => (string) $user->id]],
        ];

        if ($user->stripe_customer_id) {
            $params['customer'] = $user->stripe_customer_id;
        } else {
            $params['customer_email'] = $user->email;
        }

        return $this->redirectFrom('checkout/sessions', $params);
    }

    public function portal(Request $request)
    {
        $user = $request->user();

        if (! $this->paymentsEnabled() || ! $user->stripe_customer_id) {
            return response()->json(['message' => 'There is no subscription to manage yet.'], 404);
        }

        return $this->redirectFrom('billing_portal/sessions', [
            'customer' => $user->stripe_customer_id,
            'return_url' => rtrim(config('app.frontend_url'), '/').'/settings',
        ]);
    }

    /**
     * Stripe calls this after a payment or any change to a subscription.
     */
    public function webhook(Request $request)
    {
        $secret = config('billing.stripe.webhook_secret');
        $payload = $request->getContent();

        if (! $secret || ! $this->signatureIsValid($payload, (string) $request->header('Stripe-Signature'), $secret)) {
            return response()->json(['message' => 'Invalid signature.'], 400);
        }

        $event = json_decode($payload, true);
        $object = $event['data']['object'] ?? [];

        match ($event['type'] ?? null) {
            'checkout.session.completed' => $this->checkoutCompleted($object),
            'customer.subscription.created',
            'customer.subscription.updated',
            'customer.subscription.deleted' => $this->subscriptionChanged($object),
            default => null,
        };

        return response()->json(['received' => true]);
    }

    private function checkoutCompleted(array $session): void
    {
        $user = User::find($session['client_reference_id'] ?? null);

        if (! $user || ($session['mode'] ?? null) !== 'subscription') {
            return;
        }

        $user->forceFill([
            'plan' => 'pro',
            'plan_status' => 'active',
            'stripe_customer_id' => $session['customer'] ?? $user->stripe_customer_id,
            'stripe_subscription_id' => $session['subscription'] ?? $user->stripe_subscription_id,
        ])->save();

        Activity::log($user->id, 'billing', 'upgraded', 'Upgraded to Klient Pro');
    }

    private function subscriptionChanged(array $subscription): void
    {
        $user = User::where('stripe_customer_id', $subscription['customer'] ?? '')->first()
            ?? User::find($subscription['metadata']['user_id'] ?? null);

        if (! $user) {
            return;
        }

        $status = $subscription['status'] ?? 'canceled';
        $active = in_array($status, self::ACTIVE_STATES, true);

        // Newer API versions keep the period end on the subscription item.
        $periodEnd = $subscription['current_period_end']
            ?? $subscription['items']['data'][0]['current_period_end']
            ?? null;

        $wasPro = $user->isPro();

        $user->forceFill([
            'plan' => $active ? 'pro' : 'free',
            'plan_status' => $status,
            'plan_renews_at' => $active && $periodEnd ? Carbon::createFromTimestamp($periodEnd) : null,
            'stripe_customer_id' => $subscription['customer'] ?? $user->stripe_customer_id,
            'stripe_subscription_id' => $active ? ($subscription['id'] ?? null) : null,
        ])->save();

        if ($wasPro && ! $active) {
            Activity::log($user->id, 'billing', 'downgraded', 'Your Pro subscription ended');
        }
    }

    /**
     * Stripe-Signature looks like "t=1700000000,v1=abc...,v1=def...".
     */
    private function signatureIsValid(string $payload, string $header, string $secret): bool
    {
        $timestamp = null;
        $signatures = [];

        foreach (explode(',', $header) as $part) {
            [$key, $value] = array_pad(explode('=', trim($part), 2), 2, null);
            if ($key === 't') {
                $timestamp = (int) $value;
            } elseif ($key === 'v1' && $value) {
                $signatures[] = $value;
            }
        }

        if (! $timestamp || ! $signatures || abs(time() - $timestamp) > config('billing.stripe.tolerance')) {
            return false;
        }

        $expected = hash_hmac('sha256', $timestamp.'.'.$payload, $secret);

        foreach ($signatures as $signature) {
            if (hash_equals($expected, $signature)) {
                return true;
            }
        }

        return false;
    }

    private function redirectFrom(string $endpoint, array $params)
    {
        $response = Http::withToken(config('billing.stripe.secret'))
            ->asForm()
            ->timeout(15)
            ->post(self::STRIPE_API.'/'.$endpoint, $params);

        if ($response->failed() || ! $response->json('url')) {
            Log::error('Stripe request failed', [
                'endpoint' => $endpoint,
                'status' => $response->status(),
                'error' => $response->json('error.message'),
            ]);

            return response()->json(['message' => 'Could not reach the payment provider. Please try again.'], 502);
        }

        return response()->json(['url' => $response->json('url')]);
    }

    private function paymentsEnabled(): bool
    {
        return (bool) (config('billing.stripe.secret') && config('billing.stripe.price_pro'));
    }

    private function isDemo(User $user): bool
    {
        return config('app.demo_enabled') && $user->email === config('app.demo_email');
    }
}
