<?php

namespace Tests\Feature;

use App\Mail\TestMail;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Laravel\Sanctum\Sanctum;
use RuntimeException;
use Tests\TestCase;

class MailTestTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        config(['billing.manual.admin_email' => 'owner@klient.test']);
    }

    public function test_only_the_owner_can_send_a_test_email(): void
    {
        Mail::fake();
        Sanctum::actingAs(User::factory()->create());

        $this->postJson('/api/admin/mail-test')->assertForbidden();
        Mail::assertNothingSent();
    }

    public function test_the_test_email_goes_to_the_owner_address_only(): void
    {
        Mail::fake();
        Sanctum::actingAs(User::factory()->withTwoFactor()->create(['email' => 'owner@klient.test']));

        $this->postJson('/api/admin/mail-test')
            ->assertOk()
            ->assertJsonPath('ok', true)
            ->assertJsonPath('to', 'owner@klient.test');

        Mail::assertSent(TestMail::class, fn ($mail) => $mail->hasTo('owner@klient.test') && count($mail->to) === 1);
    }

    public function test_a_failure_shows_the_error_without_the_password(): void
    {
        config(['mail.mailers.smtp.password' => 'abcd efgh ijkl mnop', 'mail.mailers.smtp.username' => 'me@example.com']);
        Mail::shouldReceive('to')->andThrow(new RuntimeException('535 Username and Password not accepted for abcdefghijklmnop and abcd efgh ijkl mnop'));
        Sanctum::actingAs(User::factory()->withTwoFactor()->create(['email' => 'owner@klient.test']));

        $response = $this->postJson('/api/admin/mail-test')->assertStatus(500)->assertJsonPath('ok', false);

        $this->assertStringContainsString('535 Username and Password not accepted', $response->json('error'));
        $this->assertStringNotContainsString('abcdefghijklmnop', $response->getContent());
        $this->assertStringNotContainsString('abcd efgh', $response->getContent());
    }
}
