<?php

namespace App\Console\Commands;

use App\Models\Attachment;
use App\Models\PaymentRequest;
use App\Models\User;
use Database\Seeders\DemoSeeder;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Storage;
use Throwable;

class ResetDemo extends Command
{
    protected $signature = 'demo:reset';

    protected $description = 'Delete the demo account and recreate it with fresh sample data';

    public function handle(): int
    {
        $user = User::where('email', config('app.demo_email'))->first();
        $user?->tokens()->delete();
        if ($user) {
            $this->deleteFiles($user);
        }
        $user?->delete();

        DemoSeeder::createDemoUser();

        $this->info('Demo account reset.');

        return self::SUCCESS;
    }

    /**
     * Rows go with the user (cascading keys), but the files in storage do not,
     * so remove what visitors uploaded to the demo before the account goes.
     */
    private function deleteFiles(User $user): void
    {
        $disk = Storage::disk(config('filesystems.attachments_disk'));
        $paths = Attachment::where('user_id', $user->id)->pluck('path')
            ->merge(PaymentRequest::where('user_id', $user->id)->whereNotNull('proof_path')->pluck('proof_path'))
            ->filter()->values()->all();

        if ($paths === []) {
            return;
        }

        try {
            $disk->delete($paths);
        } catch (Throwable $e) {
            // A storage hiccup must not stop the demo from resetting.
            report($e);
        }
    }
}
