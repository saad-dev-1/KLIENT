<?php

namespace Tests\Feature;

use App\Models\User;
use Database\Seeders\DemoSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class DemoResetFilesTest extends TestCase
{
    use RefreshDatabase;

    public function test_the_nightly_reset_removes_files_uploaded_to_the_demo(): void
    {
        config(['app.demo_enabled' => true, 'app.demo_email' => 'demo@klient.app']);
        $disk = Storage::fake(config('filesystems.attachments_disk'));

        $demo = DemoSeeder::createDemoUser();
        $project = $demo->projects()->first();
        $path = UploadedFile::fake()->create('visitor.pdf', 5)->store('attachments/'.$project->id, config('filesystems.attachments_disk'));
        $project->attachments()->create([
            'user_id' => $demo->id, 'original_name' => 'visitor.pdf', 'path' => $path,
            'mime_type' => 'application/pdf', 'size' => 5120,
        ]);

        $other = User::factory()->create();
        $kept = UploadedFile::fake()->create('keep.pdf', 5)->store('attachments/999', config('filesystems.attachments_disk'));

        $this->artisan('demo:reset')->assertSuccessful();

        $disk->assertMissing($path);
        $disk->assertExists($kept);
        $this->assertSame(1, User::where('email', 'demo@klient.app')->count());
        $this->assertTrue($other->fresh() !== null);
    }
}
