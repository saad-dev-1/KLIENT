<?php

namespace App\Support;

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Throwable;

/**
 * Emails the owner when something breaks on the live site, so an error is
 * not only a line in a log nobody reads. The same error is emailed at most
 * once an hour, and each kind has a daily cap so a flood cannot fill the inbox.
 */
class ErrorAlerts
{
    /** Most emails a day: server errors, and errors reported by browsers. */
    public const DAILY_CAP = ['server' => 20, 'browser' => 5];

    private static bool $sending = false;

    public static function exception(Throwable $e): void
    {
        $lines = [
            'Error: '.get_class($e),
            'Message: '.Str::limit($e->getMessage(), 500),
            'Where: '.self::path($e->getFile()).':'.$e->getLine(),
        ];

        if (app()->runningInConsole()) {
            $lines[] = 'Command: '.implode(' ', array_slice($_SERVER['argv'] ?? [], 1, 3));
        } else {
            $request = request();
            $lines[] = 'Request: '.$request->method().' /'.ltrim($request->path(), '/');
            try {
                $lines[] = 'User: '.($request->user()?->getAuthIdentifier() ?? 'guest');
            } catch (Throwable) {
                // The error may be in the sign-in itself.
            }
        }

        $trace = collect($e->getTrace())->take(12)->map(fn ($f) => '  '.self::path($f['file'] ?? '?').':'.($f['line'] ?? '?').' '.($f['class'] ?? '').($f['type'] ?? '').($f['function'] ?? ''))->implode("\n");

        self::send(
            class_basename($e).': '.Str::limit($e->getMessage(), 90),
            get_class($e).'|'.$e->getFile().'|'.$e->getLine(),
            implode("\n", $lines)."\n\nTrace:\n".$trace,
        );
    }

    /** A page crashed in someone's browser. */
    public static function browser(array $report): void
    {
        $body = collect([
            'Message' => $report['message'] ?? '',
            'Page' => $report['url'] ?? '',
            'Script' => isset($report['source']) ? $report['source'].':'.($report['line'] ?? '?') : null,
            'Browser' => Str::limit((string) request()->userAgent(), 200),
        ])->filter()->map(fn ($v, $k) => "{$k}: {$v}")->implode("\n");

        if (! empty($report['stack'])) {
            $body .= "\n\nStack:\n".$report['stack'];
        }

        self::send('Browser error: '.Str::limit($report['message'] ?? '', 90), 'browser|'.($report['message'] ?? '').'|'.($report['source'] ?? ''), $body, 'browser');
    }

    /** Something went wrong that is not an exception, such as a failed cron step. */
    public static function send(string $title, string $fingerprint, string $body, string $kind = 'server'): void
    {
        $to = config('app.alert_email');
        if (self::$sending || ! config('app.error_alerts') || ! $to) {
            return;
        }
        self::$sending = true;

        try {
            if (! self::allowed(sha1($fingerprint), $kind)) {
                return;
            }

            $app = config('app.name');
            $text = "Something went wrong on {$app} (".config('app.url').') at '.now()->toDateTimeString()." UTC.\n\n{$body}\n\nThe same error is emailed at most once an hour.";
            Mail::raw($text, fn ($m) => $m->to($to)->subject(Str::limit("[{$app}] {$title}", 150)));
        } catch (Throwable) {
            // An alert must never break the page or loop back into the handler.
        } finally {
            self::$sending = false;
        }
    }

    private static function allowed(string $hash, string $kind): bool
    {
        // The shared cache keeps every server in step; if it is down (often the
        // reason for the error), fall back to this server's own files.
        foreach ([null, 'file'] as $store) {
            try {
                $cache = Cache::store($store);
                if (! $cache->add("error-alert:{$hash}", 1, 3600)) {
                    return false;
                }
                $day = "error-alerts:{$kind}:".now()->format('Y-m-d');
                $cache->add($day, 0, 86400);

                return $cache->increment($day) <= (self::DAILY_CAP[$kind] ?? 5);
            } catch (Throwable) {
                continue;
            }
        }

        return false;
    }

    private static function path(string $file): string
    {
        return Str::after(str_replace('\\', '/', $file), str_replace('\\', '/', base_path()).'/');
    }
}
