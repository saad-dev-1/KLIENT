<?php

namespace Tests\Feature;

use App\Models\Invoice;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class DashboardTest extends TestCase
{
    use RefreshDatabase;

    public function test_revenue_counts_only_paid_invoices(): void
    {
        $user = User::factory()->create();
        Invoice::factory()->for($user)->create(['status' => 'paid', 'total' => 300, 'paid_at' => now()]);
        Invoice::factory()->for($user)->create(['status' => 'paid', 'total' => 200, 'paid_at' => now()->subMonth()]);
        Invoice::factory()->for($user)->create(['status' => 'sent', 'total' => 1000]);
        Invoice::factory()->for($user)->create(['status' => 'overdue', 'total' => 50]);
        Invoice::factory()->create(['status' => 'paid', 'total' => 9999, 'paid_at' => now()]);

        Sanctum::actingAs($user);
        $stats = $this->getJson('/api/dashboard')->assertOk()->json('stats');

        $this->assertEquals(500, $stats['revenue']);
        $this->assertEquals(1050, $stats['outstanding']);
        $this->assertEquals(50, $stats['overdue']);
        $this->assertCount(6, $stats['revenue_chart']);
        $this->assertEquals(300, $stats['revenue_this_month']);
        $this->assertEquals(50, $stats['revenue_change']);
    }
}
