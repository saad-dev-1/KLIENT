<?php

namespace Tests\Feature;

use App\Mail\VerifyEmailMail;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use RuntimeException;
use Tests\TestCase;

class OwnerSignInTest extends TestCase
{
    use RefreshDatabase;

    private array $login = ['email' => 'owner@klient.test', 'password' => 'password'];

    protected function setUp(): void
    {
        parent::setUp();
        config(['billing.manual.admin_email' => 'owner@klient.test']);
        User::factory()->create(['email' => 'owner@klient.test']);
    }

    public function test_the_owner_signs_in_with_a_code_from_the_inbox(): void
    {
        Mail::fake();
        $this->postJson('/api/login', $this->login)->assertOk()->assertExactJson(['code_required' => true]);
        $this->assertDatabaseCount('personal_access_tokens', 0);
        Mail::assertSent(VerifyEmailMail::class, fn ($mail) => $mail->hasTo('owner@klient.test') && $mail->signIn);

        $code = Mail::sent(VerifyEmailMail::class)->last()->code;
        $wrong = $code === '000000' ? '000001' : '000000';
        $this->postJson('/api/login', $this->login + ['code' => $wrong])->assertUnprocessable()->assertJsonValidationErrors('code');

        $token = $this->postJson('/api/login', $this->login + ['code' => $code])->assertOk()->json('token');
        $this->postJson('/api/login', $this->login + ['code' => $code])->assertUnprocessable();
        $this->withToken($token)->getJson('/api/admin/payments')->assertOk();
    }

    public function test_a_wrong_password_sends_no_code(): void
    {
        Mail::fake();
        $this->postJson('/api/login', ['password' => 'wrong'] + $this->login)->assertUnprocessable()->assertJsonValidationErrors('email');
        Mail::assertNothingSent();
    }

    public function test_a_mail_failure_is_reported(): void
    {
        Mail::shouldReceive('to')->andThrow(new RuntimeException('down'));
        $this->postJson('/api/login', $this->login)->assertStatus(502);
    }

    public function test_other_users_and_a_switched_off_setting_need_no_code(): void
    {
        $user = User::factory()->create();
        $this->postJson('/api/login', ['email' => $user->email, 'password' => 'password'])->assertOk()->assertJsonStructure(['token']);

        config(['app.email_verification' => false]);
        $this->postJson('/api/login', $this->login)->assertOk()->assertJsonStructure(['token']);
    }
}
