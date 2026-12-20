<?php

namespace Tests\Feature;

use App\Models\PaymentRequest;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class RemovePaymentTestAccountsTest extends TestCase
{
    use RefreshDatabase;

    public function test_it_removes_only_the_two_payment_test_accounts(): void
    {
        $tests = collect(['klient.paytest.1220@example.com', 'sa1717595+klientpaytest@gmail.com'])
            ->map(fn ($email) => User::factory()->create(['email' => $email]));
        $realUser = User::factory()->create(['email' => 'client@example.com']);

        foreach ($tests->push($realUser) as $i => $user) {
            $user->createToken('t');
            PaymentRequest::create([
                'user_id' => $user->id, 'plan' => 'pro', 'amount' => 1499, 'currency' => 'PKR',
                'method' => 'nayapay', 'reference' => 'TEST-'.$i,
            ]);
        }

        (require database_path('migrations/2026_12_20_090000_remove_payment_test_accounts.php'))->up();

        $this->assertSame(['client@example.com'], User::pluck('email')->all());
        $this->assertSame([$realUser->id], PaymentRequest::pluck('user_id')->all());
        $this->assertSame(1, $realUser->tokens()->count());
        $this->assertDatabaseCount('personal_access_tokens', 1);
    }
}
