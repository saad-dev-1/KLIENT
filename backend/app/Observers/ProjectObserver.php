<?php

namespace App\Observers;

use App\Models\Activity;
use App\Models\Project;
use Illuminate\Support\Facades\Storage;

class ProjectObserver
{
    public function created(Project $project): void
    {
        Activity::log($project->user_id, 'project', 'created', "Project \"{$project->name}\" was created");
    }

    public function updated(Project $project): void
    {
        if ($project->wasChanged('status') && $project->status === 'completed') {
            Activity::log($project->user_id, 'project', 'completed', "Project \"{$project->name}\" was marked completed");
        }
    }

    /**
     * Attachments are polymorphic, so the database does not cascade them.
     * Remove their rows and files before the project goes.
     */
    public function deleting(Project $project): void
    {
        $disk = Storage::disk(config('filesystems.attachments_disk'));

        foreach ($project->attachments as $attachment) {
            $disk->delete($attachment->path);
            $attachment->delete();
        }
    }
}
