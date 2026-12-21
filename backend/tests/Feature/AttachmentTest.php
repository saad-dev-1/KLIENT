<?php

namespace Tests\Feature;

use App\Models\Project;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class AttachmentTest extends TestCase
{
    use RefreshDatabase;

    public function test_only_the_owner_can_download_a_private_file(): void
    {
        Storage::fake('local');
        $owner = User::factory()->create();
        $project = Project::factory()->for($owner)->create();
        $ownerToken = $owner->createToken('t')->plainTextToken;
        $otherToken = User::factory()->create()->createToken('t')->plainTextToken;

        $id = $this->withToken($ownerToken)
            ->postJson("/api/projects/{$project->id}/attachments", [
                'file' => UploadedFile::fake()->create('brief.pdf', 20, 'application/pdf'),
            ])->assertCreated()->json('id');

        $this->withToken($ownerToken)->get("/api/attachments/{$id}/download")->assertOk();

        $this->app['auth']->forgetGuards();
        $this->withToken($otherToken)->getJson("/api/attachments/{$id}/download")->assertForbidden();

        $this->app['auth']->forgetGuards();
        $this->withHeaders(['Authorization' => ''])->getJson("/api/attachments/{$id}/download")->assertForbidden();

        // Shared: the id alone is not enough, it needs this project's share token.
        $project->update(['is_public' => true, 'share_token' => str_repeat('a', 40)]);
        $this->getJson("/api/attachments/{$id}/download")->assertForbidden();
        $this->getJson("/api/attachments/{$id}/download?share=wrong")->assertForbidden();

        $url = $this->getJson('/api/public/projects/'.$project->share_token)->assertOk()->json('files.0.url');
        $this->get($url)->assertOk();

        $project->update(['is_public' => false]);
        $this->getJson("/api/attachments/{$id}/download?share={$project->share_token}")->assertForbidden();
    }

    public function test_deleting_a_project_removes_its_files(): void
    {
        Storage::fake('local');
        $owner = User::factory()->create();
        $project = Project::factory()->for($owner)->create();
        $token = $owner->createToken('t')->plainTextToken;

        $this->withToken($token)->postJson("/api/projects/{$project->id}/attachments", [
            'file' => UploadedFile::fake()->image('mockup.png'),
        ])->assertCreated();

        $path = $project->attachments()->first()->path;
        Storage::disk('local')->assertExists($path);

        $this->withToken($token)->deleteJson("/api/projects/{$project->id}")->assertOk();
        Storage::disk('local')->assertMissing($path);
        $this->assertDatabaseCount('attachments', 0);
    }
}
