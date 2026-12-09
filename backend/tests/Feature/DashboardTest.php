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

    public function test_revenue_change_compares_the_same_days_of_last_month(): void
    {
        $this->travelTo('2026-12-09 12:00:00');
        $user = User::factory()->create();
        Invoice::factory()->for($user)->create(['status' => 'paid', 'total' => 100, 'paid_at' => '2026-11-05']);
        // Paid later in November, after the 9th: not part of the comparison.
        Invoice::factory()->for($user)->create(['status' => 'paid', 'total' => 1000, 'paid_at' => '2026-11-20']);
        Invoice::factory()->for($user)->create(['status' => 'paid', 'total' => 150, 'paid_at' => '2026-12-03']);

        Sanctum::actingAs($user);
        $stats = $this->getJson('/api/dashboard')->assertOk()->json('stats');

        $this->assertEquals(150, $stats['revenue_this_month']);
        $this->assertEquals(50, $stats['revenue_change']);
    }
}
