<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Throwable;

/**
 * Writes, reads and deletes one small object on a disk and prints the exact
 * error if any step fails. Usage: php artisan storage:check r2
 */
class CheckStorage extends Command
{
    protected $signature = 'storage:check {disk? : Disk name (default: ATTACHMENTS_DISK)}';

    protected $description = 'Write, read and delete a test file on a storage disk';

    public function handle(): int
    {
        $name = $this->argument('disk') ?: config('filesystems.attachments_disk');
        $path = 'storage-check/'.Str::random(16).'.txt';
        $body = 'klient storage check '.now()->toIso8601String();
        $this->line("Disk: {$name}");

        try {
            $disk = Storage::disk($name);

            $this->step('write', fn () => $disk->put($path, $body));
            $this->step('read', fn () => $disk->get($path) === $body);
            $this->step('delete', fn () => $disk->delete($path));
        } catch (Throwable $e) {
            $this->error($this->explain($e));

            return self::FAILURE;
        }

        $this->info('Storage works.');

        return self::SUCCESS;
    }

    private function step(string $label, callable $run): void
    {
        if (! $run()) {
            throw new \RuntimeException("{$label} returned false");
        }
        $this->line("  {$label}: ok");
    }

    /** The message plus the underlying S3/R2 error, which is usually the useful part. */
    private function explain(Throwable $e): string
    {
        $lines = [];
        for ($error = $e; $error; $error = $error->getPrevious()) {
            $lines[] = class_basename($error).': '.$error->getMessage();
        }

        return 'Failed. '.implode(' <- ', array_unique($lines));
    }
}
