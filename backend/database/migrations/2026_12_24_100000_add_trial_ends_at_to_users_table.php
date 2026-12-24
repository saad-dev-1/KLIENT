<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/*
 * The forever-free plan is replaced by a 30-day free trial. Accounts already
 * on Free get the full trial from today, so nobody is locked out by the change.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->timestamp('trial_ends_at')->nullable()->after('plan_renews_at');
        });

        DB::table('users')
            ->where(fn ($q) => $q->where('plan', 'free')->orWhereNull('plan'))
            ->update(['trial_ends_at' => now()->addDays((int) config('billing.trial_days', 30))]);
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn('trial_ends_at');
        });
    }
};
