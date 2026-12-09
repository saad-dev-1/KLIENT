<?php

namespace Tests\Feature;

use App\Models\Project;
use App\Models\Task;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ProjectShareTest extends TestCase
{
    use RefreshDatabase;

    public function test_progress_follows_the_tasks(): void
    {
        $user = User::factory()->create();
        $project = Project::factory()->for($user)->create();
        $tasks = Task::factory()->count(4)->for($project)->create();
        Sanctum::actingAs($user);

        $this->putJson("/api/tasks/{$tasks[0]->id}", ['status' => 'done'])->assertOk();
        $this->assertSame(25, $project->fresh()->progress);

        $this->deleteJson("/api/tasks/{$tasks[1]->id}")->assertOk();
        $this->assertSame(33, $project->fresh()->progress);
    }

    public function test_shared_projects_are_visible_and_accept_feedback(): void
    {
        $user = User::factory()->create();
        $project = Project::factory()->for($user)->create();
        Sanctum::actingAs($user);

        $token = $this->postJson("/api/projects/{$project->id}/share")->assertOk()->json('share_token');

        $this->getJson("/api/public/projects/{$token}")->assertOk()->assertJsonPath('project.name', $project->name);

        $this->postJson("/api/public/projects/{$token}/feedback", ['approved' => true, 'feedback' => 'Looks great'])
            ->assertOk();
        $this->assertTrue($project->fresh()->client_approved);
        $this->assertDatabaseHas('activities', ['user_id' => $user->id, 'type' => 'feedback']);

        $this->deleteJson("/api/projects/{$project->id}/unshare")->assertOk();
        $this->getJson("/api/public/projects/{$token}")->assertNotFound();
    }
}
