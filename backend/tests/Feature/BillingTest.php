<?php

namespace Tests\Feature;

use App\Models\Client;
use App\Models\Invoice;
use App\Models\Project;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Mail;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class BillingTest extends TestCase
{
    use RefreshDatabase;

    private function enableStripe(): void
    {
        config([
            'billing.stripe.secret' => 'sk_test_123',
            'billing.stripe.prices.pro' => 'price_123',
            'billing.stripe.prices.business' => 'price_biz',
            'billing.stripe.webhook_secret' => 'whsec_123',
        ]);
    }

    private function postWebhook(array $event, ?string $secret = 'whsec_123', ?int $time = null)
    {
        $payload = json_encode($event);
        $time ??= time();
        $signature = hash_hmac('sha256', $time.'.'.$payload, $secret);

        return $this->call('POST', '/api/stripe/webhook', [], [], [], [
            'CONTENT_TYPE' => 'application/json',
            'HTTP_STRIPE_SIGNATURE' => "t={$time},v1={$signature}",
        ], $payload);
    }

    public function test_new_users_start_on_the_free_plan(): void
    {
        Sanctum::actingAs($user = User::factory()->create());
        Client::factory()->for($user)->create();

        $this->getJson('/api/billing')
            ->assertOk()
            ->assertJsonPath('plan', 'free')
            ->assertJsonPath('usage.clients.used', 1)
            ->assertJsonPath('usage.clients.limit', 3)
            ->assertJsonPath('payments_enabled', false);
    }

    public function test_free_plan_stops_at_the_client_limit(): void
    {
        Sanctum::actingAs($user = User::factory()->create());
        Client::factory()->count(3)->for($user)->create();

        $this->postJson('/api/clients', ['name' => 'One too many'])
            ->assertStatus(402)
            ->assertJsonPath('code', 'plan_limit')
            ->assertJsonPath('feature', 'clients');

        $this->assertSame(3, $user->clients()->count());
    }

    public function test_free_plan_stops_at_the_project_limit(): void
    {
        Sanctum::actingAs($user = User::factory()->create());
        $client = Client::factory()->for($user)->create();
        Project::factory()->count(3)->for($user)->for($client)->create();

        $this->postJson('/api/projects', ['name' => 'Fourth', 'client_id' => $client->id, 'status' => 'active'])
            ->assertStatus(402)
            ->assertJsonPath('feature', 'projects');
    }

    public function test_pro_plan_has_no_client_limit(): void
    {
        Sanctum::actingAs($user = User::factory()->pro()->create());
        Client::factory()->count(3)->for($user)->create();

        $this->postJson('/api/clients', ['name' => 'Number four'])->assertCreated();
    }

    public function test_emailing_an_invoice_needs_pro(): void
    {
        Mail::fake();
        Sanctum::actingAs($user = User::factory()->create());
        $invoice = Invoice::factory()->for($user)->create();

        $this->postJson("/api/invoices/{$invoice->id}/send")
            ->assertStatus(402)
            ->assertJsonPath('feature', 'send_invoices');

        Mail::assertNothingSent();
    }

    public function test_checkout_explains_when_payments_are_off(): void
    {
        Sanctum::actingAs(User::factory()->create());

        $this->postJson('/api/billing/checkout')->assertStatus(503);
    }

    public function test_checkout_returns_the_stripe_url(): void
    {
        $this->enableStripe();
        Http::fake(['api.stripe.com/v1/checkout/sessions' => Http::response(['url' => 'https://checkout.stripe.com/c/pay/cs_test'])]);
        Sanctum::actingAs($user = User::factory()->create());

        $this->postJson('/api/billing/checkout')
            ->assertOk()
            ->assertJsonPath('url', 'https://checkout.stripe.com/c/pay/cs_test');

        Http::assertSent(fn ($request) => $request['mode'] === 'subscription'
            && $request['client_reference_id'] === (string) $user->id
            && $request['line_items'][0]['price'] === 'price_123'
            && $request->hasHeader('Authorization', 'Bearer sk_test_123'));
    }

    public function test_webhook_rejects_a_bad_signature(): void
    {
        $this->enableStripe();
        $user = User::factory()->create();

        $this->postWebhook(['type' => 'checkout.session.completed', 'data' => ['object' => [
            'client_reference_id' => (string) $user->id, 'mode' => 'subscription',
        ]]], 'whsec_wrong')->assertStatus(400);

        $this->postWebhook(['type' => 'checkout.session.completed', 'data' => ['object' => []]], 'whsec_123', time() - 3600)
            ->assertStatus(400);

        $this->assertSame('free', $user->fresh()->plan);
    }

    public function test_completed_checkout_upgrades_the_user(): void
    {
        $this->enableStripe();
        $user = User::factory()->create();

        $this->postWebhook(['type' => 'checkout.session.completed', 'data' => ['object' => [
            'client_reference_id' => (string) $user->id,
            'mode' => 'subscription',
            'customer' => 'cus_123',
            'subscription' => 'sub_123',
        ]]])->assertOk();

        $user->refresh();
        $this->assertSame('pro', $user->plan);
        $this->assertSame('cus_123', $user->stripe_customer_id);
        $this->assertArrayNotHasKey('stripe_customer_id', $user->toArray());
    }

    public function test_cancelled_subscription_moves_the_user_back_to_free(): void
    {
        $this->enableStripe();
        $user = User::factory()->pro()->create();
        $user->forceFill(['stripe_customer_id' => 'cus_123', 'stripe_subscription_id' => 'sub_123'])->save();

        $this->postWebhook(['type' => 'customer.subscription.deleted', 'data' => ['object' => [
            'id' => 'sub_123', 'customer' => 'cus_123', 'status' => 'canceled',
        ]]])->assertOk();

        $user->refresh();
        $this->assertSame('free', $user->plan);
        $this->assertNull($user->stripe_subscription_id);
    }

    public function test_subscription_update_records_the_renewal_date(): void
    {
        $this->enableStripe();
        $user = User::factory()->create();
        $user->forceFill(['stripe_customer_id' => 'cus_123'])->save();
        $renews = now()->addMonth()->startOfSecond();

        $this->postWebhook(['type' => 'customer.subscription.updated', 'data' => ['object' => [
            'id' => 'sub_123', 'customer' => 'cus_123', 'status' => 'active',
            'items' => ['data' => [['current_period_end' => $renews->timestamp]]],
        ]]])->assertOk();

        $user->refresh();
        $this->assertTrue($user->isPro());
        $this->assertTrue($user->plan_renews_at->equalTo($renews));
    }

    public function test_reminders_go_to_overdue_invoices_of_pro_users_once_a_week(): void
    {
        Mail::fake();
        config(['app.demo_enabled' => false]);

        $pro = User::factory()->pro()->create();
        $free = User::factory()->create();
        $proInvoice = Invoice::factory()->for($pro)
            ->for(Client::factory()->for($pro)->state(['email' => 'pay@client.test']))
            ->create(['status' => 'overdue']);
        Invoice::factory()->for($free)
            ->for(Client::factory()->for($free)->state(['email' => 'free@client.test']))
            ->create(['status' => 'overdue']);

        $this->artisan('invoices:send-reminders')->assertSuccessful();
        $this->artisan('invoices:send-reminders')->assertSuccessful();

        Mail::assertSentCount(1);
        $this->assertNotNull($proInvoice->fresh()->reminded_at);
    }

    public function test_checkout_for_business_uses_its_price(): void
    {
        $this->enableStripe();
        Http::fake(['api.stripe.com/v1/checkout/sessions' => Http::response(['url' => 'https://checkout.stripe.com/c/pay/cs_biz'])]);
        Sanctum::actingAs(User::factory()->create());

        $this->postJson('/api/billing/checkout', ['plan' => 'business'])->assertOk();

        Http::assertSent(fn ($request) => $request['line_items'][0]['price'] === 'price_biz'
            && $request['metadata']['plan'] === 'business');
    }

    public function test_checkout_refuses_the_same_or_a_lower_plan(): void
    {
        $this->enableStripe();
        Sanctum::actingAs(User::factory()->business()->create());

        $this->postJson('/api/billing/checkout', ['plan' => 'pro'])->assertStatus(409);
        $this->postJson('/api/billing/checkout', ['plan' => 'business'])->assertStatus(409);
        $this->postJson('/api/billing/checkout', ['plan' => 'free'])->assertStatus(422);
    }

    public function test_paid_users_switch_plans_in_the_portal(): void
    {
        $this->enableStripe();
        $user = User::factory()->pro()->create();
        $user->forceFill(['stripe_customer_id' => 'cus_1', 'stripe_subscription_id' => 'sub_1'])->save();
        Sanctum::actingAs($user);

        $this->postJson('/api/billing/checkout', ['plan' => 'business'])
            ->assertStatus(409)
            ->assertJsonPath('code', 'use_portal');
    }

    public function test_subscription_price_decides_the_plan(): void
    {
        $this->enableStripe();
        $user = User::factory()->pro()->create();
        $user->forceFill(['stripe_customer_id' => 'cus_9'])->save();

        $this->postWebhook(['type' => 'customer.subscription.updated', 'data' => ['object' => [
            'id' => 'sub_9', 'customer' => 'cus_9', 'status' => 'active',
            'items' => ['data' => [['price' => ['id' => 'price_biz'], 'current_period_end' => now()->addMonth()->timestamp]]],
        ]]])->assertOk();

        $this->assertSame('business', $user->fresh()->plan);
    }

    public function test_completed_business_checkout_sets_business(): void
    {
        $this->enableStripe();
        $user = User::factory()->create();

        $this->postWebhook(['type' => 'checkout.session.completed', 'data' => ['object' => [
            'client_reference_id' => (string) $user->id, 'mode' => 'subscription',
            'customer' => 'cus_b', 'subscription' => 'sub_b', 'metadata' => ['plan' => 'business'],
        ]]])->assertOk();

        $this->assertSame('business', $user->fresh()->plan);
    }

    public function test_branding_needs_the_business_plan(): void
    {
        Sanctum::actingAs(User::factory()->pro()->create());

        $this->putJson('/api/settings/branding', ['business_name' => 'Acme'])
            ->assertStatus(402)
            ->assertJsonPath('feature', 'custom_branding');
    }

    public function test_business_users_save_their_branding(): void
    {
        Sanctum::actingAs($user = User::factory()->business()->create());

        $this->putJson('/api/settings/branding', ['brand_color' => 'red'])->assertStatus(422);

        $this->putJson('/api/settings/branding', [
            'business_name' => 'Acme Studio',
            'brand_color' => '#0EA5E9',
            'payment_details' => 'JazzCash 0300 0000000',
        ])->assertOk()->assertJsonPath('user.business_name', 'Acme Studio');

        $this->assertSame('#0EA5E9', $user->fresh()->brand()['color']);
    }

    public function test_share_page_and_invoice_pdf_carry_the_brand(): void
    {
        $user = User::factory()->business()->create();
        $user->update(['business_name' => 'Acme Studio', 'brand_color' => '#0EA5E9', 'payment_details' => 'JazzCash 0300 1234567']);
        $client = Client::factory()->for($user)->create();
        $project = Project::factory()->for($user)->for($client)->create(['is_public' => true, 'share_token' => str_repeat('a', 40)]);

        $this->getJson('/api/public/projects/'.str_repeat('a', 40))
            ->assertOk()
            ->assertJsonPath('brand.name', 'Acme Studio')
            ->assertJsonPath('brand.color', '#0EA5E9')
            ->assertJsonMissingPath('brand.payment_details');

        $html = view('invoice-klient', ['invoice' => Invoice::factory()->for($user)->for($client)->create()->load('user', 'client', 'items')])->render();
        $this->assertStringContainsString('Acme Studio', $html);
        $this->assertStringContainsString('#0EA5E9', $html);
        $this->assertStringContainsString('JazzCash 0300 1234567', $html);
        $this->assertStringNotContainsString('Generated by', $html);
    }
}
