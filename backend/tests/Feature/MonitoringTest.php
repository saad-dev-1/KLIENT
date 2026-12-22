<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Route;
use RuntimeException;
use Tests\TestCase;

class MonitoringTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        config(['app.error_alerts' => true, 'app.alert_email' => 'owner@example.com']);
        Route::get('/boom-test', fn () => throw new RuntimeException('Something broke'));
    }

    /** @return array<int, string> subjects of the emails sent so far */
    private function sent(): array
    {
        return collect(app('mailer')->getSymfonyTransport()->messages())
            ->map(fn ($m) => $m->getOriginalMessage()->getSubject())
            ->values()
            ->all();
    }

    public function test_a_server_error_emails_the_owner_once_an_hour(): void
    {
        $this->get('/boom-test')->assertStatus(500);
        $this->get('/boom-test')->assertStatus(500);

        $this->assertCount(1, $this->sent());
        $this->assertStringContainsString('RuntimeException: Something broke', $this->sent()[0]);

        $this->travel(61)->minutes();
        $this->get('/boom-test');
        $this->assertCount(2, $this->sent());
    }

    public function test_nothing_is_sent_when_alerts_are_off(): void
    {
        config(['app.error_alerts' => false]);

        $this->get('/boom-test')->assertStatus(500);

        $this->assertSame([], $this->sent());
    }

    public function test_ordinary_errors_like_not_found_send_nothing(): void
    {
        $this->get('/no-such-page-here')->assertNotFound();

        $this->assertSame([], $this->sent());
    }

    public function test_a_browser_crash_is_emailed_with_a_daily_cap(): void
    {
        $url = '/api/client-errors';

        $this->postJson($url, ['message' => 'x is undefined', 'url' => '/dashboard'])->assertNoContent();
        $this->assertStringContainsString('Browser error: x is undefined', $this->sent()[0]);

        $this->postJson($url, [])->assertUnprocessable();

        foreach (range(1, 8) as $i) {
            $this->postJson($url, ['message' => "error number {$i}"]);
        }
        $this->assertCount(5, $this->sent());
    }
}
