<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Project;
use App\Models\Task;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class TaskController extends Controller
{
    public function indexAll(Request $request)
    {
        $tasks = Task::whereHas('project', fn ($q) => $q->where('user_id', $request->user()->id))
            ->with('project:id,name')
            ->orderBy('order')
            ->latest()->latest('id')
            ->get();

        return response()->json($tasks);
    }

    public function index(Project $project)
    {
        $this->authorize('view', $project);

        return response()->json(
            $project->tasks()->orderBy('order')->orderBy('created_at')->get()
        );
    }

    public function store(Request $request, Project $project)
    {
        $this->authorize('update', $project);

        $validated = $request->validate([
            'title' => 'required|string|max:255',
            'description' => 'nullable|string|max:5000',
            'status' => 'sometimes|in:todo,doing,done',
            'due_date' => 'nullable|date',
        ]);

        $validated['order'] = (int) $project->tasks()->max('order') + 1;

        $task = $project->tasks()->create($validated);

        return response()->json($task, 201);
    }

    public function update(Request $request, Task $task)
    {
        $this->authorize('update', $task);

        $validated = $request->validate([
            'title' => 'sometimes|required|string|max:255',
            'description' => 'nullable|string|max:5000',
            'status' => 'sometimes|in:todo,doing,done',
            'due_date' => 'nullable|date',
            'order' => 'sometimes|integer|min:0',
        ]);

        $task->update($validated);

        return response()->json($task->load('project:id,name'));
    }

    /**
     * Save the board order after a drag and drop: each task gets its new
     * status and position in one request.
     */
    public function reorder(Request $request)
    {
        $validated = $request->validate([
            'tasks' => 'required|array|max:500',
            'tasks.*.id' => 'required|integer',
            'tasks.*.status' => 'required|in:todo,doing,done',
            'tasks.*.order' => 'required|integer|min:0',
        ]);

        $ids = collect($validated['tasks'])->pluck('id');

        $tasks = Task::whereIn('id', $ids)
            ->whereHas('project', fn ($q) => $q->where('user_id', $request->user()->id))
            ->get()
            ->keyBy('id');

        if ($tasks->count() !== $ids->unique()->count()) {
            abort(403, 'Unauthorized.');
        }

        DB::transaction(function () use ($validated, $tasks) {
            foreach ($validated['tasks'] as $row) {
                $task = $tasks[$row['id']];
                $task->order = $row['order'];
                $task->status = $row['status'];
                // Fires the observer only when the status really changed.
                $task->save();
            }
        });

        return response()->json(['message' => 'Order saved.']);
    }

    public function destroy(Task $task)
    {
        $this->authorize('delete', $task);

        $task->delete();

        return response()->json(['message' => 'Task deleted.']);
    }
}
