<?php

namespace Tests\Feature;

use App\Models\Project;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class SecurityTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        config(['billing.manual.admin_email' => 'Owner@Klient.test']);
    }

    public function test_nobody_becomes_the_owner_by_copying_the_owner_email_in_capitals(): void
    {
        User::factory()->create(['email' => 'owner@klient.test']);
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $this->putJson('/api/settings/profile', [
            'name' => 'X', 'email' => 'OWNER@klient.test', 'current_password' => 'password',
        ])->assertUnprocessable()->assertJsonValidationErrors('email');

        // A row saved that way before the fix has no access either.
        DB::table('users')->where('id', $user->id)->update(['email' => 'OWNER@klient.test']);
        Sanctum::actingAs($user->fresh());
        $this->getJson('/api/admin/payments')->assertForbidden();
    }

    public function test_the_owner_email_must_be_verified(): void
    {
        $token = $this->postJson('/api/register', [
            'name' => 'X', 'email' => 'owner@klient.test',
            'password' => 'secret-pass', 'password_confirmation' => 'secret-pass',
        ])->assertCreated()->assertJsonPath('user.is_billing_owner', false)->json('token');

        $this->withToken($token)->getJson('/api/admin/payments')->assertForbidden();
    }

    public function test_changing_to_the_owner_email_gives_no_access(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $this->putJson('/api/settings/profile', [
            'name' => 'X', 'email' => 'owner@klient.test', 'current_password' => 'password',
        ])->assertOk()->assertJsonPath('user.is_billing_owner', false);

        $this->getJson('/api/admin/payments')->assertForbidden();
    }

    public function test_a_password_reset_proves_the_owner_email(): void
    {
        $owner = User::factory()->unverified()->create(['email' => 'owner@klient.test']);
        $this->assertFalse($owner->isBillingOwner());

        DB::table('password_reset_tokens')->insert([
            'email' => $owner->email, 'token' => Hash::make('reset-token'), 'created_at' => now(),
        ]);
        $this->postJson('/api/reset-password', [
            'email' => $owner->email, 'token' => 'reset-token',
            'password' => 'new-password', 'password_confirmation' => 'new-password',
        ])->assertOk();

        $this->assertTrue($owner->fresh()->isBillingOwner());
    }

    public function test_the_migration_keeps_the_real_owner_and_fixes_capitals(): void
    {
        $owner = User::factory()->unverified()->create(['email' => 'owner@klient.test']);
        $copy = User::factory()->unverified()->create();
        $user = User::factory()->create();
        DB::table('users')->where('id', $copy->id)->update(['email' => 'OWNER@klient.test']);
        DB::table('users')->where('id', $user->id)->update(['email' => 'Ayesha@Example.com']);

        (require database_path('migrations/2026_12_21_100000_verify_owner_email.php'))->up();

        $this->assertTrue($owner->fresh()->isBillingOwner());
        $this->assertFalse($copy->fresh()->isBillingOwner());
        $this->assertSame('ayesha@example.com', $user->fresh()->email);
    }

    public function test_changing_the_email_needs_the_current_password(): void
    {
        $user = User::factory()->create(['email' => 'a@example.com']);
        Sanctum::actingAs($user);

        $this->putJson('/api/settings/profile', ['name' => 'New', 'email' => 'a@example.com'])->assertOk();

        foreach ([[], ['current_password' => 'wrong']] as $extra) {
            $this->putJson('/api/settings/profile', ['name' => 'New', 'email' => 'b@example.com'] + $extra)
                ->assertUnprocessable()->assertJsonValidationErrors('current_password');
        }
        $this->assertSame('a@example.com', $user->fresh()->email);
    }

    public function test_repeated_sign_in_attempts_are_blocked(): void
    {
        $user = User::factory()->create();

        foreach (range(1, 5) as $_) {
            $this->postJson('/api/login', ['email' => $user->email, 'password' => 'wrong'])->assertUnprocessable();
        }
        $this->postJson('/api/login', ['email' => $user->email, 'password' => 'password'])->assertTooManyRequests();
    }

    public function test_responses_carry_security_headers(): void
    {
        foreach (['/api/me', '/api/nope'] as $path) {
            $this->getJson($path)
                ->assertHeader('X-Content-Type-Options', 'nosniff')
                ->assertHeader('X-Frame-Options', 'DENY')
                ->assertHeader('Referrer-Policy', 'no-referrer')
                ->assertHeader('Content-Security-Policy');
        }
    }

    public function test_unknown_origins_get_no_cors_headers(): void
    {
        $this->getJson('/api/me', ['Origin' => 'https://evil.example'])->assertHeaderMissing('Access-Control-Allow-Origin');
    }

    public function test_a_page_disguised_as_text_is_not_stored(): void
    {
        Storage::fake('local');
        $user = User::factory()->create();
        $project = Project::factory()->for($user)->create();
        Sanctum::actingAs($user);

        $this->postJson("/api/projects/{$project->id}/attachments", [
            'file' => UploadedFile::fake()->createWithContent('page.html', 'just text'),
        ])->assertUnprocessable();
    }
}
