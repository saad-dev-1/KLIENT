<?php

namespace Tests\Feature;

use App\Mail\PaymentReviewedMail;
use App\Mail\PlanEndingMail;
use App\Models\PaymentRequest;
use App\Models\User;
use App\Services\ManualPayments;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

class PaymentEmailsTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Mail::fake();
    }

    private function payment(): PaymentRequest
    {
        $payment = PaymentRequest::create([
            'user_id' => User::factory()->create()->id, 'plan' => 'pro', 'amount' => 1499,
            'currency' => 'PKR', 'method' => 'nayapay', 'reference' => 'TX123456',
        ]);
        $payment->forceFill(['status' => 'pending'])->save();

        return $payment->fresh();
    }

    public function test_the_user_is_emailed_when_a_payment_is_confirmed(): void
    {
        $payment = $this->payment();

        $this->assertTrue(app(ManualPayments::class)->approve($payment));

        Mail::assertSent(PaymentReviewedMail::class, fn ($mail) => $mail->hasTo($payment->user->email)
            && $mail->payment->status === 'approved'
            && str_contains($mail->render(), 'is active until'));
    }

    public function test_the_user_is_emailed_with_the_note_when_a_payment_is_rejected(): void
    {
        $payment = $this->payment();

        $this->assertTrue(app(ManualPayments::class)->reject($payment, 'Not in the statement'));

        Mail::assertSent(PaymentReviewedMail::class, fn ($mail) => $mail->hasTo($payment->user->email)
            && $mail->payment->status === 'rejected'
            && str_contains($mail->render(), 'Not in the statement'));
    }

    public function test_a_second_review_sends_nothing(): void
    {
        $payment = $this->payment();
        app(ManualPayments::class)->approve($payment);

        $this->assertFalse(app(ManualPayments::class)->reject($payment->fresh(), null));
        Mail::assertSent(PaymentReviewedMail::class, 1);
    }

    public function test_users_are_reminded_once_a_few_days_before_their_month_ends(): void
    {
        $ending = User::factory()->create(['plan' => 'pro']);
        $ending->forceFill(['plan_status' => 'manual', 'plan_renews_at' => now()->addDays(2)->addHours(12)])->save();
        $later = User::factory()->create(['plan' => 'pro']);
        $later->forceFill(['plan_status' => 'manual', 'plan_renews_at' => now()->addDays(10)])->save();
        $safepay = User::factory()->create(['plan' => 'pro']);
        $safepay->forceFill(['plan_status' => 'active', 'plan_renews_at' => now()->addDays(2)->addHours(12)])->save();

        $this->artisan('billing:remind-ending')->assertSuccessful();

        Mail::assertSent(PlanEndingMail::class, 1);
        Mail::assertSent(PlanEndingMail::class, fn ($mail) => $mail->hasTo($ending->email) && str_contains($mail->render(), 'Rs 1,499'));
        $this->assertDatabaseHas('activities', ['user_id' => $ending->id, 'action' => 'plan_ending']);

        // The next day the same month is outside the window.
        $this->travel(1)->days();
        $this->artisan('billing:remind-ending')->assertSuccessful();
        Mail::assertSent(PlanEndingMail::class, 1);
    }
}
