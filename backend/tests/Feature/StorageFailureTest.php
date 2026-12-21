<?php

namespace Tests\Feature;

use App\Models\Project;
use App\Models\User;
use Illuminate\Contracts\Filesystem\Filesystem;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Mockery;
use RuntimeException;
use Tests\TestCase;

class StorageFailureTest extends TestCase
{
    use RefreshDatabase;

    private function brokenStorage(): void
    {
        $disk = Mockery::mock(Filesystem::class);
        $disk->shouldReceive('putFileAs')->andThrow(new RuntimeException('Access Denied'));
        $disk->shouldReceive('put')->andThrow(new RuntimeException('Access Denied'));
        Storage::shouldReceive('disk')->andReturn($disk);
    }

    public function test_a_failed_upload_saves_no_attachment(): void
    {
        $user = User::factory()->create();
        $project = Project::factory()->create(['user_id' => $user->id]);
        Sanctum::actingAs($user);
        $this->brokenStorage();

        $this->post("/api/projects/{$project->id}/attachments", ['file' => UploadedFile::fake()->create('brief.pdf', 10, 'application/pdf')], ['Accept' => 'application/json'])
            ->assertStatus(503);

        $this->assertDatabaseCount('attachments', 0);
    }

    public function test_a_payment_whose_screenshot_failed_is_not_recorded(): void
    {
        Mail::fake();
        config([
            'app.demo_enabled' => false,
            'billing.manual.admin_email' => 'owner@klient.test',
            'billing.manual.accounts' => ['nayapay' => ['title' => 'Owner', 'provider' => 'NayaPay', 'number' => '03001234567']],
        ]);
        Sanctum::actingAs(User::factory()->create());
        $this->brokenStorage();

        $this->post('/api/billing/manual', [
            'plan' => 'pro', 'method' => 'nayapay', 'reference' => 'TX99999',
            'proof' => UploadedFile::fake()->image('proof.png'),
        ], ['Accept' => 'application/json'])->assertStatus(503);

        $this->assertDatabaseCount('payment_requests', 0);
    }

    public function test_the_owner_can_run_the_storage_check(): void
    {
        config(['billing.manual.admin_email' => 'owner@klient.test']);
        Storage::fake(config('filesystems.attachments_disk'));

        Sanctum::actingAs(User::factory()->create());
        $this->getJson('/api/admin/storage-check')->assertForbidden();

        Sanctum::actingAs(User::factory()->withTwoFactor()->create(['email' => 'owner@klient.test']));
        $this->getJson('/api/admin/storage-check')->assertOk()->assertJsonPath('ok', true);

        $this->artisan('storage:check')->assertSuccessful();
    }

    public function test_the_storage_check_prints_the_real_error(): void
    {
        $this->brokenStorage();

        $this->artisan('storage:check')
            ->expectsOutputToContain('Access Denied')
            ->assertFailed();
    }
}
