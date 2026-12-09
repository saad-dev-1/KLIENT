<?php

namespace Tests\Feature;

use App\Models\Client;
use App\Models\Invoice;
use App\Models\Project;
use App\Models\Task;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class OwnershipTest extends TestCase
{
    use RefreshDatabase;

    private User $owner;

    private User $intruder;

    protected function setUp(): void
    {
        parent::setUp();
        $this->owner = User::factory()->create();
        $this->intruder = User::factory()->create();
        Sanctum::actingAs($this->intruder);
    }

    public function test_users_cannot_read_or_change_another_users_client(): void
    {
        $client = Client::factory()->for($this->owner)->create();

        $this->getJson("/api/clients/{$client->id}")->assertForbidden();
        $this->putJson("/api/clients/{$client->id}", ['name' => 'Hacked'])->assertForbidden();
        $this->deleteJson("/api/clients/{$client->id}")->assertForbidden();
        $this->getJson('/api/clients')->assertOk()->assertJsonCount(0);
    }

    public function test_users_cannot_touch_another_users_project_tasks_or_invoice(): void
    {
        $project = Project::factory()->for($this->owner)->create();
        $task = Task::factory()->for($project)->create();
        $invoice = Invoice::factory()->for($this->owner)->create();

        $this->getJson("/api/projects/{$project->id}")->assertForbidden();
        $this->postJson("/api/projects/{$project->id}/tasks", ['title' => 'x'])->assertForbidden();
        $this->putJson("/api/tasks/{$task->id}", ['status' => 'done'])->assertForbidden();
        $this->postJson("/api/projects/{$project->id}/share")->assertForbidden();
        $this->getJson("/api/invoices/{$invoice->id}")->assertForbidden();
        $this->postJson("/api/invoices/{$invoice->id}/mark-paid")->assertForbidden();
        $this->getJson("/api/invoices/{$invoice->id}/pdf")->assertForbidden();
    }

    public function test_another_users_client_cannot_be_linked_to_an_invoice_or_project(): void
    {
        $theirClient = Client::factory()->for($this->owner)->create();

        $this->postJson('/api/invoices', [
            'client_id' => $theirClient->id,
            'issue_date' => '2026-01-01',
            'due_date' => '2026-01-15',
            'items' => [['description' => 'Work', 'quantity' => 1, 'rate' => 100]],
        ])->assertUnprocessable()->assertJsonValidationErrors('client_id');

        $this->postJson('/api/projects', ['name' => 'P', 'client_id' => $theirClient->id])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('client_id');
    }

    public function test_reorder_refuses_tasks_from_another_users_project(): void
    {
        $task = Task::factory()->for(Project::factory()->for($this->owner))->create();

        $this->putJson('/api/tasks/reorder', [
            'tasks' => [['id' => $task->id, 'status' => 'done', 'order' => 0]],
        ])->assertForbidden();

        $this->assertSame('todo', $task->fresh()->status);
    }
}
