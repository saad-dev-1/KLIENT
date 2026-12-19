<?php

namespace App\Support;

use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Throwable;

/**
 * Runs pending migrations on the first request a fresh deploy serves.
 * Vercel has no release step where `php artisan migrate` could run.
 *
 * Cost per request: one file check in /tmp. Only a new instance, or a deploy
 * with new migration files, reaches the database. On Postgres an advisory
 * lock keeps two instances from migrating at the same time.
 */
class MigrateOnDeploy
{
    public static function run(): void
    {
        $files = glob(database_path('migrations/*.php')) ?: [];
        $flag = sys_get_temp_dir().'/klient-migrated-'.md5(implode('|', array_map('basename', $files)));

        if (is_file($flag)) {
            return;
        }

        $postgres = DB::connection()->getDriverName() === 'pgsql';

        try {
            if ($postgres) {
                DB::select('select pg_advisory_lock(472019)');
            }
            Artisan::call('migrate', ['--force' => true]);
            @touch($flag);
        } catch (Throwable $e) {
            // The request still runs; the next one tries again.
            Log::error('Migrate on deploy failed: '.$e->getMessage());
        } finally {
            if ($postgres) {
                try {
                    DB::select('select pg_advisory_unlock(472019)');
                } catch (Throwable) {
                    // The lock ends with the connection anyway.
                }
            }
        }
    }
}
