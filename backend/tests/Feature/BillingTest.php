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

    private function enableSafepay(): void
    {
        config([
            'billing.safepay.env' => 'sandbox',
            'billing.safepay.secret' => 'sfpy_secret_test',
            'billing.safepay.webhook_secret' => 'whsec_test',
            'billing.safepay.plans.pro' => 'plan_pro',
            'billing.safepay.plans.business' => 'plan_biz',
        ]);
    }

    private function postWebhook(array $event, string $secret = 'whsec_test')
    {
        $payload = json_encode($event);

        return $this->call('POST', '/api/safepay/webhook', [], [], [], [
            'CONTENT_TYPE' => 'application/json',
            'HTTP_X_SFPY_SIGNATURE' => hash_hmac('sha512', $payload, $secret),
        ], $payload);
    }

    private function subscriptionEvent(string $type, array $data): array
    {
        return ['token' => 'evt_1', 'version' => '2.0.0', 'type' => $type, 'data' => $data];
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

    public function test_checkout_returns_the_safepay_url_for_the_chosen_plan(): void
    {
        $this->enableSafepay();
        Http::fake(['sandbox.api.getsafepay.com/client/passport/v1/token' => Http::response(['data' => 'tok_abc'])]);
        Sanctum::actingAs($user = User::factory()->create());

        $url = $this->postJson('/api/billing/checkout', ['plan' => 'business'])->assertOk()->json('url');

        parse_str(parse_url($url, PHP_URL_QUERY), $query);
        $this->assertStringStartsWith('https://sandbox.api.getsafepay.com/checkout/subscribe?', $url);
        $this->assertSame('plan_biz', $query['plan_id']);
        $this->assertSame('tok_abc', $query['auth_token']);
        $this->assertSame('sandbox', $query['env']);

        $user->refresh();
        $this->assertSame($user->billing_reference, $query['reference']);
        $this->assertSame('business', $user->pending_plan);

        Http::assertSent(fn ($request) => $request->hasHeader('X-SFPY-MERCHANT-SECRET', 'sfpy_secret_test'));
    }

    public function test_checkout_refuses_the_same_or_a_lower_plan(): void
    {
        $this->enableSafepay();
        Sanctum::actingAs(User::factory()->business()->create());

        $this->postJson('/api/billing/checkout', ['plan' => 'pro'])->assertStatus(409);
        $this->postJson('/api/billing/checkout', ['plan' => 'business'])->assertStatus(409);
        $this->postJson('/api/billing/checkout', ['plan' => 'free'])->assertStatus(422);
    }

    public function test_webhook_rejects_a_bad_signature(): void
    {
        $this->enableSafepay();
        $user = User::factory()->create();
        $user->forceFill(['billing_reference' => 'ref_1', 'pending_plan' => 'pro'])->save();

        $this->postWebhook($this->subscriptionEvent('subscription.payment.succeeded', ['reference' => 'ref_1']), 'wrong')
            ->assertStatus(400);

        $this->assertSame('free', $user->fresh()->plan);
    }

    public function test_successful_payment_switches_the_plan_on(): void
    {
        $this->enableSafepay();
        $user = User::factory()->create();
        $user->forceFill(['billing_reference' => 'ref_1', 'pending_plan' => 'pro'])->save();
        $periodEnd = now()->addMonth()->startOfSecond();

        $this->postWebhook($this->subscriptionEvent('subscription.payment.succeeded', [
            'id' => 'sub_1', 'reference' => 'ref_1', 'plan_id' => 'plan_biz', 'status' => 'ACTIVE',
            'current_period_end_date' => ['seconds' => $periodEnd->timestamp, 'nanos' => 0],
        ]))->assertOk();

        $user->refresh();
        $this->assertSame('business', $user->plan);
        $this->assertSame('active', $user->plan_status);
        $this->assertSame('sub_1', $user->safepay_subscription_id);
        $this->assertTrue($user->plan_renews_at->equalTo($periodEnd));
        $this->assertNull($user->billing_reference);
        $this->assertArrayNotHasKey('safepay_subscription_id', $user->toArray());
    }

    public function test_webhook_finds_the_user_by_email_when_there_is_no_reference(): void
    {
        $this->enableSafepay();
        $user = User::factory()->create(['email' => 'ali@example.com']);
        $user->forceFill(['billing_reference' => 'ref_x', 'pending_plan' => 'pro'])->save();

        $this->postWebhook($this->subscriptionEvent('subscription.created', [
            'id' => 'sub_2', 'plan_id' => 'plan_pro', 'status' => 'ACTIVE', 'customer_email' => 'ALI@example.com',
        ]))->assertOk();

        $this->assertSame('pro', $user->fresh()->plan);
    }

    public function test_failed_payment_marks_the_plan_past_due(): void
    {
        $this->enableSafepay();
        $user = User::factory()->pro()->create();
        $user->forceFill(['safepay_subscription_id' => 'sub_1'])->save();

        $this->postWebhook($this->subscriptionEvent('subscription.payment.failed', ['id' => 'sub_1', 'status' => 'ACTIVE']))->assertOk();

        $user->refresh();
        $this->assertSame('pro', $user->plan);
        $this->assertSame('past_due', $user->plan_status);
    }

    public function test_unpaid_or_ended_subscription_moves_back_to_free(): void
    {
        $this->enableSafepay();
        $user = User::factory()->pro()->create();
        $user->forceFill(['safepay_subscription_id' => 'sub_1', 'plan_renews_at' => now()->addWeek()])->save();

        $this->postWebhook($this->subscriptionEvent('subscription.unpaid', ['id' => 'sub_1', 'status' => 'UNPAID']))->assertOk();

        $user->refresh();
        $this->assertSame('free', $user->plan);
        $this->assertNull($user->safepay_subscription_id);
    }

    public function test_events_for_an_old_subscription_are_ignored(): void
    {
        $this->enableSafepay();
        $user = User::factory()->business()->create();
        $user->forceFill(['safepay_subscription_id' => 'sub_new'])->save();

        $this->postWebhook($this->subscriptionEvent('subscription.ended', ['id' => 'sub_old', 'customer_email' => $user->email]))->assertOk();

        $this->assertSame('business', $user->fresh()->plan);
    }

    public function test_switching_plans_cancels_the_old_subscription(): void
    {
        $this->enableSafepay();
        Http::fake(['sandbox.api.getsafepay.com/client/subscriptions/v1/sub_old/cancel' => Http::response(['data' => []])]);
        $user = User::factory()->pro()->create();
        $user->forceFill(['safepay_subscription_id' => 'sub_old', 'billing_reference' => 'ref_up', 'pending_plan' => 'business'])->save();

        $this->postWebhook($this->subscriptionEvent('subscription.payment.succeeded', [
            'id' => 'sub_new', 'reference' => 'ref_up', 'plan_id' => 'plan_biz', 'status' => 'ACTIVE',
        ]))->assertOk();

        $this->assertSame('business', $user->fresh()->plan);
        Http::assertSent(fn ($request) => str_ends_with($request->url(), '/client/subscriptions/v1/sub_old/cancel'));
    }

    public function test_cancelling_keeps_the_plan_until_the_paid_period_ends(): void
    {
        $this->enableSafepay();
        Http::fake(['sandbox.api.getsafepay.com/client/subscriptions/v1/sub_1/cancel' => Http::response(['data' => []])]);
        $user = User::factory()->pro()->create();
        $user->forceFill(['safepay_subscription_id' => 'sub_1', 'plan_renews_at' => now()->addDays(10)])->save();
        Sanctum::actingAs($user);

        $this->postJson('/api/billing/cancel')->assertOk()->assertJsonPath('plan', 'pro');
        $this->assertSame('canceled', $user->fresh()->plan_status);

        // The cancel webhook that follows does not end it early either.
        $this->postWebhook($this->subscriptionEvent('subscription.canceled', ['id' => 'sub_1', 'status' => 'CANCELED']))->assertOk();
        $this->assertSame('pro', $user->fresh()->plan);

        $this->travel(11)->days();
        $this->artisan('billing:expire')->assertSuccessful();
        $this->assertSame('free', $user->fresh()->plan);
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
