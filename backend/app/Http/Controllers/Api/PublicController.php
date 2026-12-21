<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Activity;
use App\Models\Project;
use Illuminate\Http\Request;

class PublicController extends Controller
{
    public function showProject(string $token)
    {
        $project = $this->findShared($token)
            ->load(['client:id,name,company', 'tasks' => fn ($q) => $q->orderBy('order'), 'user:id,name,plan,business_name,brand_color', 'attachments']);

        return response()->json([
            'project' => [
                'name' => $project->name,
                'description' => $project->description,
                'status' => $project->status,
                'progress' => $project->progress,
                'deadline' => $project->deadline,
                'client' => $project->client,
            ],
            'tasks' => $project->tasks->map(fn ($task) => [
                'id' => $task->id,
                'title' => $task->title,
                'status' => $task->status,
                'due_date' => $task->due_date,
            ]),
            'files' => $project->attachments->map(fn ($file) => [
                'id' => $file->id,
                'name' => $file->original_name,
                'size' => $file->size,
                'mime_type' => $file->mime_type,
                'created_at' => $file->created_at,
                'url' => url("/api/attachments/{$file->id}/download").'?share='.$project->share_token,
            ]),
            'owner' => ['name' => $project->user->name],
            'show_branding' => ! $project->user->hasFeature('remove_branding'),
            // Business plan: the freelancer's own name and colour on the page.
            'brand' => ($brand = $project->user->brand())
                ? ['name' => $brand['name'], 'color' => $brand['color']]
                : null,
            'feedback' => $this->feedback($project),
        ]);
    }

    public function submitFeedback(Request $request, string $token)
    {
        $project = $this->findShared($token);

        $validated = $request->validate([
            'approved' => 'required|boolean',
            'feedback' => 'nullable|string|max:2000',
        ]);

        $project->update([
            'client_approved' => $validated['approved'],
            'client_feedback' => $validated['feedback'] ?? null,
            'client_feedback_at' => now(),
        ]);

        $who = $project->client?->name ?? 'Your client';
        Activity::log(
            $project->user_id,
            'feedback',
            $validated['approved'] ? 'approved' : 'changes_requested',
            $validated['approved']
                ? "{$who} approved \"{$project->name}\""
                : "{$who} requested changes on \"{$project->name}\""
        );

        return response()->json([
            'message' => 'Thank you for your feedback!',
            'feedback' => $this->feedback($project),
        ]);
    }

    private function findShared(string $token): Project
    {
        return Project::where('share_token', $token)->where('is_public', true)->firstOrFail();
    }

    private function feedback(Project $project): array
    {
        return [
            'approved' => $project->client_approved,
            'comment' => $project->client_feedback,
            'submitted_at' => $project->client_feedback_at,
        ];
    }
}
