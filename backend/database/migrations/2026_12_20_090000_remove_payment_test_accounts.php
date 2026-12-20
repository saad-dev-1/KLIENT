<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * One-off cleanup on production: the two accounts used to test manual
 * payments end to end on 19 Dec 2026. Their projects, invoices, activity and
 * (rejected) payment requests go with them through cascading foreign keys.
 * Matches these exact emails only, so it does nothing anywhere else.
 */
return new class extends Migration
{
    private array $emails = [
        'klient.paytest.1220@example.com',
        'sa1717595+klientpaytest@gmail.com',
    ];

    public function up(): void
    {
        $ids = DB::table('users')->whereIn('email', $this->emails)->pluck('id');
        if ($ids->isEmpty()) {
            return;
        }

        DB::table('personal_access_tokens')
            ->where('tokenable_type', 'App\\Models\\User')
            ->whereIn('tokenable_id', $ids)
            ->delete();
        DB::table('users')->whereIn('id', $ids)->delete();
    }

    public function down(): void
    {
        // Test accounts are not restored.
    }
};
