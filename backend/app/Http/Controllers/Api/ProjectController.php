<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Project;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class ProjectController extends Controller
{
    public function index(Request $request)
    {
        $projects = $request->user()
            ->projects()
            ->with('client:id,name')
            ->withCount([
                'tasks',
                'tasks as done_tasks_count' => fn ($q) => $q->where('status', 'done'),
            ])
            ->latest()->latest('id')
            ->get();

        return response()->json($projects);
    }

    public function store(Request $request)
    {
        if ($request->user()->hasReachedLimit('projects')) {
            return $this->planLimitResponse(
                'The Free plan includes '.$request->user()->limitFor('projects').' projects. Upgrade to Pro for unlimited projects.',
                'projects'
            );
        }

        $project = $request->user()->projects()->create($this->validated($request));

        return response()->json($project->load('client:id,name'), 201);
    }

    public function show(Project $project)
    {
        $this->authorize('view', $project);

        return response()->json(
            $project->load('client:id,name', 'tasks', 'attachments')
        );
    }

    public function update(Request $request, Project $project)
    {
        $this->authorize('update', $project);

        $project->update($this->validated($request));
        $project->syncProgress();

        return response()->json($project->fresh()->load('client:id,name'));
    }

    public function destroy(Project $project)
    {
        $this->authorize('delete', $project);

        $project->delete();

        return response()->json(['message' => 'Project deleted.']);
    }

    public function share(Project $project)
    {
        $this->authorize('update', $project);

        if (! $project->share_token) {
            $project->share_token = Str::random(40);
        }
        $project->is_public = true;
        $project->save();

        return response()->json([
            'share_token' => $project->share_token,
            'is_public' => $project->is_public,
        ]);
    }

    public function unshare(Project $project)
    {
        $this->authorize('update', $project);

        $project->update(['is_public' => false]);

        return response()->json([
            'share_token' => $project->share_token,
            'is_public' => $project->is_public,
        ]);
    }

    public function clearFeedback(Project $project)
    {
        $this->authorize('update', $project);

        $project->update([
            'client_feedback' => null,
            'client_approved' => null,
            'client_feedback_at' => null,
        ]);

        return response()->json([
            'message' => 'Feedback cleared.',
            'project' => $project->fresh(),
        ]);
    }

    private function validated(Request $request): array
    {
        return $request->validate([
            'name' => 'required|string|max:255',
            // Only the user's own clients can be linked.
            'client_id' => [
                'nullable',
                Rule::exists('clients', 'id')->where('user_id', $request->user()->id),
            ],
            'description' => 'nullable|string|max:10000',
            'status' => ['sometimes', Rule::in(Project::STATUSES)],
            'progress' => 'sometimes|integer|min:0|max:100',
            'deadline' => 'nullable|date',
        ]);
    }
}
