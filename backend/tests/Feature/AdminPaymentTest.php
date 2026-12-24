<?php

namespace Tests\Feature;

use App\Mail\PaymentSubmittedMail;
use App\Models\PaymentRequest;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AdminPaymentTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Mail::fake();
        config([
            'app.demo_enabled' => false,
            'billing.manual.admin_email' => 'Owner@Klient.test',
            'billing.manual.accounts' => [
                'nayapay' => ['title' => 'Owner Name', 'provider' => 'NayaPay', 'number' => '03001234567'],
            ],
        ]);
    }

    private function owner(): User
    {
        return User::factory()->create(['email' => 'owner@klient.test']);
    }

    private function payment(array $attributes = []): PaymentRequest
    {
        $payment = PaymentRequest::create($attributes + [
            'user_id' => User::factory()->create()->id,
            'plan' => 'pro',
            'amount' => 1499,
            'currency' => 'PKR',
            'method' => 'nayapay',
            'reference' => 'TX'.fake()->unique()->numerify('######'),
        ]);
        $payment->forceFill(['status' => $attributes['status'] ?? 'pending'])->save();

        return $payment->fresh();
    }

    public function test_only_the_owner_can_use_the_payments_page(): void
    {
        $payment = $this->payment();
        Sanctum::actingAs(User::factory()->create());

        $this->getJson('/api/admin/payments')->assertForbidden();
        $this->postJson("/api/admin/payments/{$payment->id}/approve")->assertForbidden();
        $this->postJson("/api/admin/payments/{$payment->id}/reject")->assertForbidden();
        $this->getJson("/api/admin/payments/{$payment->id}/proof-link")->assertForbidden();

        $this->assertSame('pending', $payment->fresh()->status);
        $this->assertSame('free', $payment->user->fresh()->plan);
    }

    public function test_guests_are_turned_away(): void
    {
        $this->getJson('/api/admin/payments')->assertUnauthorized();
    }

    public function test_the_owner_flag_comes_with_the_user(): void
    {
        Sanctum::actingAs($this->owner());
        $this->getJson('/api/me')->assertOk()->assertJsonPath('is_billing_owner', true);

        Sanctum::actingAs(User::factory()->create());
        $this->getJson('/api/me')->assertOk()->assertJsonPath('is_billing_owner', false);
    }

    public function test_the_list_filters_by_status(): void
    {
        $pending = $this->payment();
        $this->payment(['status' => 'approved']);
        $this->payment(['status' => 'rejected']);
        Sanctum::actingAs($this->owner());

        $this->getJson('/api/admin/payments')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $pending->id)
            ->assertJsonPath('data.0.user.email', $pending->user->email)
            ->assertJsonPath('data.0.reference', $pending->reference)
            ->assertJsonPath('counts', ['pending' => 1, 'approved' => 1, 'rejected' => 1])
            ->assertJsonPath('timezone', 'Asia/Karachi');

        $this->getJson('/api/admin/payments?status=rejected')->assertOk()->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.status', 'rejected');
        $this->getJson('/api/admin/payments?status=all')->assertOk()->assertJsonCount(3, 'data');
        $this->getJson('/api/admin/payments?status=nope')->assertStatus(422);
    }

    public function test_confirming_from_the_page_switches_the_plan_on(): void
    {
        $payment = $this->payment();
        // Paid after the trial: the month starts now.
        $payment->user->forceFill(['trial_ends_at' => now()->subDay()])->save();
        Sanctum::actingAs($this->owner());

        $this->postJson("/api/admin/payments/{$payment->id}/approve")
            ->assertOk()
            ->assertJsonPath('payment.status', 'approved');

        $user = $payment->user->fresh();
        $this->assertSame('pro', $user->plan);
        $this->assertSame('manual', $user->plan_status);
        $this->assertTrue($user->plan_renews_at->between(now()->addMonth()->subMinute(), now()->addMonth()->addMinute()));

        // A second click does nothing.
        $this->postJson("/api/admin/payments/{$payment->id}/approve")->assertStatus(409);
        $this->postJson("/api/admin/payments/{$payment->id}/reject")->assertStatus(409);
        $this->assertSame('approved', $payment->fresh()->status);
    }

    public function test_rejecting_from_the_page_keeps_the_plan_and_saves_the_note(): void
    {
        $payment = $this->payment();
        Sanctum::actingAs($this->owner());

        $this->postJson("/api/admin/payments/{$payment->id}/reject", ['note' => 'Not in the statement'])
            ->assertOk()
            ->assertJsonPath('payment.status', 'rejected')
            ->assertJsonPath('payment.note', 'Not in the statement');

        $this->assertSame('free', $payment->user->fresh()->plan);
        $this->postJson("/api/admin/payments/{$payment->id}/approve")->assertStatus(409);
        $this->assertSame('free', $payment->user->fresh()->plan);
    }

    public function test_the_owner_gets_a_short_lived_link_to_the_screenshot(): void
    {
        Storage::fake(config('filesystems.attachments_disk'));
        $path = UploadedFile::fake()->image('proof.png')->store('payment-proofs/1', config('filesystems.attachments_disk'));
        $payment = $this->payment(['proof_path' => $path]);
        Sanctum::actingAs($this->owner());

        $url = $this->getJson("/api/admin/payments/{$payment->id}/proof-link")->assertOk()->json('url');
        $this->get($url)->assertOk();

        $this->getJson('/api/admin/payments/'.$this->payment()->id.'/proof-link')->assertNotFound();
    }

    public function test_review_page_and_email_show_pakistan_time(): void
    {
        $this->travelTo(now()->setTimezone('UTC')->setDate(2026, 12, 19)->setTime(19, 30));
        $payment = $this->payment();

        $html = view('billing.review-payment', [
            'payment' => $payment->load('user'),
            'approveUrl' => null,
            'rejectUrl' => null,
            'proofUrl' => null,
            'done' => null,
        ])->render();
        $this->assertStringContainsString('Dec 20, 2026 12:30 AM PKT', $html);

        $mail = (new PaymentSubmittedMail($payment, 'https://example.test/review'))->render();
        $this->assertStringContainsString('Dec 20, 2026 12:30 AM PKT', $mail);
    }
}
