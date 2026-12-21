<?php

namespace Tests\Feature;

use App\Models\User;
use App\Services\TwoFactor;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class TwoFactorTest extends TestCase
{
    use RefreshDatabase;

    private const SECRET = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ';

    protected function setUp(): void
    {
        parent::setUp();
        config(['billing.manual.admin_email' => 'owner@klient.test']);
        $this->travelTo('2026-12-21 12:00:00');
    }

    private function code(string $secret = self::SECRET): string
    {
        $twoFactor = app(TwoFactor::class);

        return $twoFactor->codeAt($secret, $twoFactor->currentStep());
    }

    public function test_codes_match_the_rfc_6238_examples(): void
    {
        // Last six digits of the published SHA-1 vectors.
        foreach ([59 => '287082', 1111111109 => '081804', 1234567890 => '005924', 20000000000 => '353130'] as $time => $code) {
            $this->assertSame($code, app(TwoFactor::class)->codeAt(self::SECRET, intdiv($time, 30)));
        }
    }

    public function test_the_owner_sets_it_up_and_only_then_reaches_payments(): void
    {
        $owner = User::factory()->create(['email' => 'owner@klient.test']);
        $old = $owner->createToken('old')->accessToken->id;
        $this->withToken($owner->createToken('t')->plainTextToken);

        $this->getJson('/api/admin/payments')->assertForbidden()->assertJsonPath('code', 'two_factor_required');
        $this->postJson('/api/two-factor/setup', ['current_password' => 'wrong'])->assertUnprocessable();

        $secret = $this->postJson('/api/two-factor/setup', ['current_password' => 'password'])->assertOk()->json('secret');
        $this->assertNotSame($secret, DB::table('users')->value('two_factor_secret'));
        $this->assertFalse($owner->fresh()->hasTwoFactor());

        $this->app['auth']->forgetGuards();
        $this->postJson('/api/two-factor/confirm', ['code' => 'abcdef'])->assertUnprocessable();
        $response = $this->postJson('/api/two-factor/confirm', ['code' => $this->code($secret)])
            ->assertOk()->assertJsonCount(8, 'recovery_codes')->assertJsonPath('user.two_factor_enabled', true);
        $this->assertStringNotContainsString($secret, $response->getContent());
        $this->assertDatabaseMissing('personal_access_tokens', ['id' => $old]);

        $this->app['auth']->forgetGuards();
        $this->getJson('/api/admin/payments')->assertOk();

        // A recovery code signs in once.
        $login = ['email' => $owner->email, 'password' => 'password', 'code' => $response->json('recovery_codes.0')];
        $this->postJson('/api/login', $login)->assertOk()->assertJsonStructure(['token']);
        $this->postJson('/api/login', $login)->assertUnprocessable();
    }

    public function test_sign_in_needs_a_fresh_code(): void
    {
        $owner = User::factory()->withTwoFactor()->create(['email' => 'owner@klient.test']);
        $login = ['email' => $owner->email, 'password' => 'password'];

        $this->postJson('/api/login', $login)->assertOk()->assertExactJson(['two_factor_required' => true]);
        $this->postJson('/api/login', $login + ['code' => 'nope'])->assertUnprocessable()->assertJsonValidationErrors('code');
        $this->assertDatabaseCount('personal_access_tokens', 0);

        $this->postJson('/api/login', $login + ['code' => $this->code()])->assertOk()->assertJsonStructure(['token']);
        $this->postJson('/api/login', $login + ['code' => $this->code()])->assertUnprocessable();

        // A wrong password never reveals that a code is needed.
        $this->postJson('/api/login', ['password' => 'wrong'] + $login)->assertUnprocessable()->assertJsonValidationErrors('email');
    }

    public function test_turning_it_off_needs_the_password_and_a_code(): void
    {
        $owner = User::factory()->withTwoFactor()->create(['email' => 'owner@klient.test']);
        $this->withToken($owner->createToken('t')->plainTextToken);

        $this->postJson('/api/two-factor/disable', ['current_password' => 'password', 'code' => 'nope'])->assertUnprocessable();
        $this->postJson('/api/two-factor/disable', ['current_password' => 'wrong', 'code' => $this->code()])->assertUnprocessable();
        $this->assertTrue($owner->fresh()->hasTwoFactor());

        $this->postJson('/api/two-factor/disable', ['current_password' => 'password', 'code' => $this->code()])->assertOk();
        $this->assertFalse($owner->fresh()->hasTwoFactor());
    }

    public function test_other_accounts_cannot_set_it_up(): void
    {
        $this->withToken(User::factory()->create()->createToken('t')->plainTextToken)
            ->postJson('/api/two-factor/setup', ['current_password' => 'password'])->assertForbidden();
    }
}
