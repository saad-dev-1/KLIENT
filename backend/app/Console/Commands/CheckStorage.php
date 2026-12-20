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
        $this->describeKeys($name);

        try {
            $disk = Storage::disk($name);

            $this->step('write', fn () => $disk->put($path, $body));
            $this->step('read', fn () => $disk->get($path) === $body);
            $this->step('delete', fn () => $disk->delete($path));
        } catch (Throwable $e) {
            $this->error($this->explain($e));

            return self::FAILURE;
        }

        // How many stored files there are, e.g. to see the demo reset clear them.
        try {
            foreach (['attachments', 'payment-proofs'] as $folder) {
                $this->line('  files in '.$folder.'/: '.count($disk->allFiles($folder)));
            }
        } catch (Throwable $e) {
            $this->line('  could not count files: '.class_basename($e));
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

    /**
     * For S3-style disks: the shape of the key and secret, never their values.
     * R2 access key IDs are 32 hex characters and secrets 64; a token value
     * (cfat_...) pasted as the secret is the usual mistake.
     */
    private function describeKeys(string $name): void
    {
        $config = config("filesystems.disks.{$name}");
        if (($config['driver'] ?? null) !== 's3') {
            return;
        }

        foreach (['key' => 'Access key ID', 'secret' => 'Secret access key'] as $field => $label) {
            $value = (string) ($config[$field] ?? '');
            $shape = $value === '' ? 'missing' : strlen($value).' characters, '.(ctype_xdigit($value) ? 'hex only' : 'NOT plain hex (check for a token value, quotes or hidden characters)');
            $this->line("  {$label}: {$shape}");
        }
        $this->line('  Endpoint: '.($config['endpoint'] ?? 'default').' · bucket: '.($config['bucket'] ?? 'missing'));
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
