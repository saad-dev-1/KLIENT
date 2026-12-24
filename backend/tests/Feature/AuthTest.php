<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AuthTest extends TestCase
{
    use RefreshDatabase;

    public function test_a_user_can_register_and_receives_a_token(): void
    {
        $this->postJson('/api/register', [
            'name' => 'Ayesha Khan',
            'email' => 'Ayesha@Example.com',
            'password' => 'secret-pass',
            'password_confirmation' => 'secret-pass',
            'currency' => 'PKR',
        ])->assertCreated()->assertJsonStructure(['user' => ['id', 'email'], 'token']);

        $this->assertDatabaseHas('users', ['email' => 'ayesha@example.com', 'currency' => 'PKR']);

        $user = \App\Models\User::where('email', 'ayesha@example.com')->first();
        $this->assertTrue($user->onTrial());
        $this->assertEqualsWithDelta(30, now()->diffInDays($user->trial_ends_at), 1);
    }

    public function test_login_rejects_a_wrong_password(): void
    {
        $user = User::factory()->create();

        $this->postJson('/api/login', ['email' => $user->email, 'password' => 'wrong-password'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('email');
    }

    public function test_login_returns_a_token_that_works(): void
    {
        $user = User::factory()->create();

        $token = $this->postJson('/api/login', ['email' => $user->email, 'password' => 'password'])
            ->assertOk()
            ->json('token');

        $this->withToken($token)->getJson('/api/me')->assertOk()->assertJsonPath('id', $user->id);
    }

    public function test_protected_routes_need_a_token(): void
    {
        $this->getJson('/api/clients')->assertUnauthorized();
    }

    public function test_demo_login_is_off_unless_enabled(): void
    {
        config(['app.demo_enabled' => false]);
        $this->postJson('/api/demo')->assertNotFound();
    }

    public function test_demo_login_creates_the_demo_account_with_sample_data(): void
    {
        config(['app.demo_enabled' => true]);

        $token = $this->postJson('/api/demo')->assertOk()->json('token');

        $stats = $this->withToken($token)->getJson('/api/dashboard')->assertOk()->json('stats');
        $this->assertGreaterThan(0, $stats['revenue']);
        $this->assertSame(5, $stats['clients']);

        // A second click reuses the same account.
        $this->postJson('/api/demo')->assertOk();
        $this->assertSame(1, User::where('email', config('app.demo_email'))->count());
    }
}
