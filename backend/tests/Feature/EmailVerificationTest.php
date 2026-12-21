<?php

namespace Tests\Feature;

use App\Mail\VerifyEmailMail;
use App\Models\User;
use Database\Seeders\DemoSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class EmailVerificationTest extends TestCase
{
    use RefreshDatabase;

    private function sentCode(): string
    {
        return Mail::sent(VerifyEmailMail::class)->last()->code;
    }

    public function test_a_new_account_must_enter_the_emailed_code(): void
    {
        Mail::fake();
        $response = $this->postJson('/api/register', [
            'name' => 'Ayesha', 'email' => 'ayesha@example.com',
            'password' => 'secret-pass', 'password_confirmation' => 'secret-pass',
        ])->assertCreated()->assertJsonPath('user.must_verify_email', true);
        $this->assertStringNotContainsString('email_code', $response->getContent());
        Mail::assertSent(VerifyEmailMail::class, fn ($mail) => $mail->hasTo('ayesha@example.com'));

        $this->withToken($response->json('token'));
        $this->getJson('/api/me')->assertOk();
        $this->getJson('/api/clients')->assertForbidden()->assertJsonPath('code', 'email_unverified');

        $code = $this->sentCode();
        $wrong = $code === '000000' ? '000001' : '000000';
        $this->postJson('/api/email/verify', ['code' => $wrong])->assertUnprocessable();
        $this->postJson('/api/email/verify', ['code' => $code])
            ->assertOk()->assertJsonPath('user.must_verify_email', false);

        $this->app['auth']->forgetGuards();
        $this->getJson('/api/clients')->assertOk();
    }

    public function test_a_code_dies_after_five_wrong_tries_and_with_time(): void
    {
        Mail::fake();
        $user = User::factory()->unverified()->create();
        Sanctum::actingAs($user);

        $this->postJson('/api/email/resend')->assertOk();
        $code = $this->sentCode();
        $wrong = $code === '000000' ? '000001' : '000000';
        foreach (range(1, 5) as $_) {
            $this->postJson('/api/email/verify', ['code' => $wrong])->assertUnprocessable();
        }
        $this->postJson('/api/email/verify', ['code' => $code])->assertUnprocessable();

        $this->travel(2)->minutes();
        $this->postJson('/api/email/resend')->assertOk();
        $this->travel(31)->minutes();
        $this->postJson('/api/email/verify', ['code' => $this->sentCode()])->assertUnprocessable();
        $this->assertNull($user->fresh()->email_verified_at);
    }

    public function test_changing_the_email_asks_for_a_new_code(): void
    {
        Mail::fake();
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $this->putJson('/api/settings/profile', ['name' => 'New', 'email' => 'new@example.com', 'current_password' => 'password'])
            ->assertOk()->assertJsonPath('user.must_verify_email', true);
        Mail::assertSent(VerifyEmailMail::class, fn ($mail) => $mail->hasTo('new@example.com'));
        $this->getJson('/api/clients')->assertForbidden();
    }

    public function test_the_demo_account_needs_no_code(): void
    {
        $this->assertFalse(DemoSeeder::createDemoUser()->mustVerifyEmail());
    }

    public function test_it_can_be_switched_off(): void
    {
        config(['app.email_verification' => false]);
        Sanctum::actingAs(User::factory()->unverified()->create());
        $this->getJson('/api/clients')->assertOk();
    }
}
