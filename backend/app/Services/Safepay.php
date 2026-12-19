<?php

namespace App\Services;

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use RuntimeException;

/**
 * The few Safepay calls Klient needs, over plain HTTP.
 *
 * Based on Safepay's PHP SDK (github.com/getsafepay/sfpy-php) and the
 * subscriptions guide: the secret key goes in X-SFPY-MERCHANT-SECRET, a
 * short-lived auth token from /client/passport/v1/token opens the hosted
 * subscription checkout, and webhooks carry an HMAC-SHA512 signature in
 * X-SFPY-SIGNATURE.
 */
class Safepay
{
    public function configured(): bool
    {
        return (bool) config('billing.safepay.secret');
    }

    /** The Safepay plan ID for a Klient plan, or null if it cannot be bought yet. */
    public function planId(string $plan): ?string
    {
        $id = config("billing.safepay.plans.{$plan}");

        return $this->checkoutOpen() && $id ? $id : null;
    }

    /**
     * Whether users may be sent to Safepay checkout. Sandbox keys are for
     * testing: once manual payments are set up, they take over until Safepay
     * runs in production, so nobody can buy a real plan with a test card.
     */
    public function checkoutOpen(): bool
    {
        if (! $this->configured()) {
            return false;
        }

        return config('billing.safepay.env') === 'production'
            || ! app(ManualPayments::class)->enabled();
    }

    /** The Klient plan for a Safepay plan ID. */
    public function planFor(?string $planId): ?string
    {
        if (! $planId) {
            return null;
        }

        $plan = array_search($planId, array_filter(config('billing.safepay.plans')), true);

        return $plan === false ? null : $plan;
    }

    public function checkoutUrl(string $plan, string $reference, string $redirectUrl, string $cancelUrl): string
    {
        $query = http_build_query([
            'env' => $this->isLive() ? 'production' : 'sandbox',
            'plan_id' => $this->planId($plan),
            'auth_token' => $this->authToken(),
            'redirect_url' => $redirectUrl,
            'cancel_url' => $cancelUrl,
            'reference' => $reference,
        ]);

        return $this->checkoutHost().config('billing.safepay.checkout_path').'?'.$query;
    }

    /** Stops future charges. Safepay ends the subscription straight away. */
    public function cancel(string $subscriptionId): bool
    {
        $response = $this->client()->post("/client/subscriptions/v1/{$subscriptionId}/cancel");

        if ($response->failed()) {
            Log::warning('Safepay cancel failed', [
                'subscription' => $subscriptionId,
                'status' => $response->status(),
                'errors' => $response->json('status.errors'),
            ]);
        }

        return $response->successful();
    }

    /**
     * Safepay signs the request body with the endpoint's shared secret.
     * Its docs disagree on whether the raw body or re-encoded JSON is
     * signed, so both forms are accepted; each still needs the secret.
     */
    public function signatureIsValid(string $payload, string $signature): bool
    {
        $secret = (string) config('billing.safepay.webhook_secret');

        if ($secret === '' || $signature === '') {
            return false;
        }

        $candidates = [$payload];
        $decoded = json_decode($payload, true);
        if (is_array($decoded)) {
            $candidates[] = json_encode($decoded, JSON_UNESCAPED_SLASHES);
            $candidates[] = json_encode($decoded, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
        }

        foreach (array_unique($candidates) as $candidate) {
            if (hash_equals(hash_hmac('sha512', $candidate, $secret), strtolower(trim($signature)))) {
                return true;
            }
        }

        return false;
    }

    /** Lasts about an hour; cached with a few minutes to spare. */
    private function authToken(): string
    {
        return Cache::remember('safepay:auth-token:'.config('billing.safepay.env'), now()->addMinutes(50), function () {
            $response = $this->client()->post('/client/passport/v1/token', (object) []);
            $token = $response->json('data');

            if ($response->failed() || ! is_string($token) || $token === '') {
                Log::error('Safepay token request failed', [
                    'status' => $response->status(),
                    'errors' => $response->json('status.errors'),
                ]);

                throw new RuntimeException('Could not get a Safepay auth token.');
            }

            return $token;
        });
    }

    private function client()
    {
        return Http::baseUrl($this->apiBase())
            ->withHeaders(['X-SFPY-MERCHANT-SECRET' => (string) config('billing.safepay.secret')])
            ->acceptJson()
            ->asJson()
            ->timeout(15);
    }

    private function isLive(): bool
    {
        return config('billing.safepay.env') === 'production';
    }

    private function apiBase(): string
    {
        return $this->isLive() ? 'https://api.getsafepay.com' : 'https://sandbox.api.getsafepay.com';
    }

    private function checkoutHost(): string
    {
        return $this->isLive() ? 'https://getsafepay.com' : 'https://sandbox.api.getsafepay.com';
    }
}
