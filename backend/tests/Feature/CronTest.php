<?php

namespace Tests\Feature;

use App\Models\Invoice;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CronTest extends TestCase
{
    use RefreshDatabase;

    public function test_cron_route_is_hidden_without_the_secret(): void
    {
        config(['app.cron_secret' => 'top-secret']);

        $this->getJson('/api/cron/daily')->assertNotFound();
        $this->getJson('/api/cron/daily', ['Authorization' => 'Bearer wrong'])->assertNotFound();
    }

    public function test_cron_route_is_off_when_no_secret_is_configured(): void
    {
        config(['app.cron_secret' => null]);

        $this->getJson('/api/cron/daily', ['Authorization' => 'Bearer '])->assertNotFound();
    }

    public function test_cron_route_marks_overdue_invoices(): void
    {
        config(['app.cron_secret' => 'top-secret', 'app.demo_enabled' => false]);

        $invoice = Invoice::factory()->create([
            'status' => 'sent',
            'due_date' => now()->subDays(3)->toDateString(),
        ]);

        $this->getJson('/api/cron/daily', ['Authorization' => 'Bearer top-secret'])
            ->assertOk()
            ->assertJsonPath('ran.0', 'invoices:mark-overdue');

        $this->assertSame('overdue', $invoice->fresh()->status);
    }
}
