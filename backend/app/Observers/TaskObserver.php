<?php

namespace App\Observers;

use App\Models\Activity;
use App\Models\Task;

class TaskObserver
{
    public function created(Task $task): void
    {
        Activity::log(
            $task->project->user_id,
            'task',
            'created',
            "Task \"{$task->title}\" was added to {$task->project->name}"
        );

        $task->project->syncProgress();
    }

    public function updated(Task $task): void
    {
        if ($task->wasChanged('status') && $task->status === 'done') {
            Activity::log($task->project->user_id, 'task', 'completed', "Task \"{$task->title}\" was completed");
        }

        if ($task->wasChanged('status')) {
            $task->project->syncProgress();
        }
    }

    public function deleted(Task $task): void
    {
        $task->project?->syncProgress();
    }
}
