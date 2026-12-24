<?php

namespace Tests\Feature;

use App\Mail\PaymentSubmittedMail;
use App\Models\PaymentRequest;
use App\Models\User;
use App\Services\ManualPayments;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\URL;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ManualPaymentTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Mail::fake();
        config([
            'app.demo_enabled' => false,
            'billing.manual.admin_email' => 'owner@klient.test',
            'billing.manual.accounts' => [
                'jazzcash' => ['title' => 'Owner Name', 'provider' => 'JazzCash', 'number' => '03001234567'],
            ],
        ]);
    }

    private function send(array $data = [])
    {
        return $this->postJson('/api/billing/manual', $data + ['plan' => 'pro', 'method' => 'jazzcash', 'reference' => 'TX12345']);
    }

    private function signed(string $route, PaymentRequest $payment): string
    {
        return URL::temporarySignedRoute($route, now()->addDay(), ['payment' => $payment->id]);
    }

    public function test_billing_shows_the_accounts_to_pay_into(): void
    {
        Sanctum::actingAs(User::factory()->create());

        $this->getJson('/api/billing')
            ->assertOk()
            ->assertJsonPath('payments_enabled', true)
            ->assertJsonPath('payment_mode', 'manual')
            ->assertJsonPath('manual.accounts.0.method', 'jazzcash')
            ->assertJsonPath('manual.accounts.0.number', '03001234567');
    }

    public function test_manual_payments_win_over_sandbox_safepay_but_not_production(): void
    {
        config([
            'billing.safepay.env' => 'sandbox',
            'billing.safepay.secret' => 'sec_test',
            'billing.safepay.plans.pro' => 'plan_test_pro',
        ]);
        Sanctum::actingAs(User::factory()->create());

        $this->getJson('/api/billing')->assertOk()->assertJsonPath('payment_mode', 'manual');

        config(['billing.safepay.env' => 'production']);
        $this->getJson('/api/billing')->assertOk()->assertJsonPath('payment_mode', 'safepay');
    }

    public function test_manual_payments_are_off_without_an_owner_email(): void
    {
        config(['billing.manual.admin_email' => null]);
        Sanctum::actingAs(User::factory()->create());

        $this->getJson('/api/billing')->assertJsonPath('payment_mode', null)->assertJsonPath('manual', null);
        $this->send()->assertStatus(503);
    }

    public function test_sending_a_payment_records_it_and_emails_the_owner(): void
    {
        Storage::fake('local');
        Sanctum::actingAs($user = User::factory()->create());

        $this->send(['reference' => 'tx-9988', 'proof' => UploadedFile::fake()->image('receipt.png')])
            ->assertCreated()
            ->assertJsonPath('payment.status', 'pending')
            ->assertJsonPath('payment.amount', 1499)
            ->assertJsonPath('payment.reference', 'TX-9988');

        $payment = PaymentRequest::first();
        Storage::disk('local')->assertExists($payment->proof_path);
        Mail::assertSent(PaymentSubmittedMail::class, fn ($mail) => $mail->hasTo('owner@klient.test'));
        // Nothing changes until the owner confirms it.
        $this->assertSame('free', $user->fresh()->plan);
    }

    public function test_only_one_payment_can_wait_at_a_time_and_a_transaction_id_is_used_once(): void
    {
        Sanctum::actingAs(User::factory()->create());
        $this->send()->assertCreated();
        $this->send(['reference' => 'OTHER1'])->assertStatus(409);

        Sanctum::actingAs(User::factory()->create());
        $this->send(['reference' => 'tx12345'])->assertStatus(422)->assertJsonValidationErrors('reference');
    }

    public function test_a_rejected_payment_can_be_sent_again_by_the_same_user_only(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);
        $this->send()->assertCreated();
        $payment = PaymentRequest::sole();
        $this->post($this->signed('billing.manual.reject', $payment), ['note' => 'Not received yet'])->assertOk();

        Sanctum::actingAs(User::factory()->create());
        $this->send()->assertStatus(422)->assertJsonValidationErrors('reference');

        Sanctum::actingAs($user);
        $this->send(['plan' => 'business'])->assertCreated();

        $payment->refresh();
        $this->assertSame(1, PaymentRequest::count());
        $this->assertSame('pending', $payment->status);
        $this->assertSame('business', $payment->plan);
        $this->assertNull($payment->note);
    }

    public function test_a_payment_cannot_be_rejected_after_it_was_confirmed(): void
    {
        $user = User::factory()->create();
        $payment = PaymentRequest::create(['user_id' => $user->id, 'plan' => 'pro', 'amount' => 1499, 'method' => 'jazzcash', 'reference' => 'TX9']);
        $stale = PaymentRequest::find($payment->id);

        $this->post($this->signed('billing.manual.approve', $payment))->assertOk();
        $this->assertFalse(app(ManualPayments::class)->reject($stale, 'late click'));

        $this->assertSame('approved', $payment->fresh()->status);
        $this->assertSame('pro', $user->fresh()->plan);
    }

    public function test_paying_during_the_trial_starts_the_month_when_the_trial_ends(): void
    {
        $user = User::factory()->create(['trial_ends_at' => now()->addDays(10)]);
        $payment = PaymentRequest::create(['user_id' => $user->id, 'plan' => 'pro', 'amount' => 1499, 'method' => 'jazzcash', 'reference' => 'TX7']);

        $this->post($this->signed('billing.manual.approve', $payment))->assertOk();

        $user->refresh();
        $this->assertSame('pro', $user->plan);
        $this->assertTrue($user->plan_renews_at->between(now()->addDays(10)->addMonth()->subMinute(), now()->addDays(10)->addMonth()->addMinute()));
    }

    public function test_the_method_must_be_one_of_the_accounts(): void
    {
        Sanctum::actingAs(User::factory()->create());
        $this->send(['method' => 'easypaisa'])->assertStatus(422)->assertJsonValidationErrors('method');
    }

    public function test_review_links_need_a_valid_signature(): void
    {
        $payment = PaymentRequest::create(['user_id' => User::factory()->create()->id, 'plan' => 'pro', 'amount' => 1499, 'method' => 'jazzcash', 'reference' => 'TX1']);

        $this->post("/api/billing/manual/{$payment->id}/approve")->assertStatus(403);
        $this->get($this->signed('billing.manual.review', $payment))->assertOk()->assertSee('TX1');
        // Opening the page does not confirm anything.
        $this->assertSame('pending', $payment->fresh()->status);
    }

    public function test_confirming_switches_the_plan_on_for_a_month(): void
    {
        $user = User::factory()->trialEnded()->create();
        $payment = PaymentRequest::create(['user_id' => $user->id, 'plan' => 'business', 'amount' => 3999, 'method' => 'jazzcash', 'reference' => 'TX1']);

        $this->post($this->signed('billing.manual.approve', $payment))->assertOk()->assertSee('Payment confirmed');

        $user->refresh();
        $this->assertSame('business', $user->plan);
        $this->assertSame('manual', $user->plan_status);
        $this->assertTrue($user->plan_renews_at->between(now()->addMonth()->subMinute(), now()->addMonth()->addMinute()));
        $this->assertSame('approved', $payment->fresh()->status);

        // A second click does nothing more.
        $this->post($this->signed('billing.manual.approve', $payment))->assertOk()->assertSee('already approved');
        $this->assertTrue($user->fresh()->plan_renews_at->equalTo($user->plan_renews_at));
    }

    public function test_paying_again_adds_a_month_on_top(): void
    {
        $user = User::factory()->create();
        $user->forceFill(['plan' => 'pro', 'plan_status' => 'manual', 'plan_renews_at' => now()->addDays(5)])->save();
        $payment = PaymentRequest::create(['user_id' => $user->id, 'plan' => 'pro', 'amount' => 1499, 'method' => 'jazzcash', 'reference' => 'TX2']);

        $this->post($this->signed('billing.manual.approve', $payment))->assertOk();

        $this->assertTrue($user->fresh()->plan_renews_at->between(now()->addDays(5)->addMonth()->subMinute(), now()->addDays(5)->addMonth()->addMinute()));
    }

    public function test_rejecting_tells_the_user_and_keeps_the_plan(): void
    {
        $user = User::factory()->create();
        $payment = PaymentRequest::create(['user_id' => $user->id, 'plan' => 'pro', 'amount' => 1499, 'method' => 'jazzcash', 'reference' => 'TX3']);

        $this->post($this->signed('billing.manual.reject', $payment), ['note' => 'Not found in statement'])->assertOk();

        $this->assertSame('rejected', $payment->fresh()->status);
        $this->assertSame('free', $user->fresh()->plan);
        $this->assertDatabaseHas('activities', ['user_id' => $user->id, 'action' => 'payment_rejected']);
    }

    public function test_an_unpaid_manual_plan_moves_to_free_after_the_grace_days(): void
    {
        config(['billing.manual.grace_days' => 3]);
        $user = User::factory()->create();
        $user->forceFill(['plan' => 'pro', 'plan_status' => 'manual', 'plan_renews_at' => now()->addDays(2)])->save();
        $subscribed = User::factory()->pro()->create();
        $subscribed->forceFill(['safepay_subscription_id' => 'sub_1', 'plan_renews_at' => now()->subDays(10)])->save();

        $this->travel(4)->days();
        $this->artisan('billing:expire')->assertSuccessful();
        $this->assertSame('pro', $user->fresh()->plan);

        $this->travel(2)->days();
        $this->artisan('billing:expire')->assertSuccessful();
        $this->assertSame('free', $user->fresh()->plan);
        $this->assertSame('expired', $user->fresh()->plan_status);
        // Safepay subscriptions are left to Safepay.
        $this->assertSame('pro', $subscribed->fresh()->plan);
    }

    public function test_billing_still_works_before_the_migration_has_run(): void
    {
        Schema::drop('payment_requests');
        Sanctum::actingAs(User::factory()->create());

        $this->getJson('/api/billing')->assertOk()->assertJsonPath('payment_mode', null)->assertJsonPath('last_payment', null);
    }

    public function test_the_demo_account_cannot_send_payments(): void
    {
        config(['app.demo_enabled' => true, 'app.demo_email' => 'demo@klient.app']);
        Sanctum::actingAs(User::factory()->create(['email' => 'demo@klient.app']));

        $this->send()->assertStatus(403);
    }
}
