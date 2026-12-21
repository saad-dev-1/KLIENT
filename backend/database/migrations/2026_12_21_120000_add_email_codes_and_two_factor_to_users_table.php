<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('email_code')->nullable();
            $table->timestamp('email_code_expires_at')->nullable();
            $table->unsignedSmallInteger('email_code_attempts')->default(0);
            $table->text('two_factor_secret')->nullable();
            $table->text('two_factor_recovery_codes')->nullable();
            $table->timestamp('two_factor_confirmed_at')->nullable();
            $table->unsignedBigInteger('two_factor_last_step')->default(0);
        });

        // Accounts made before codes existed keep working without one. An
        // address matching the owner's is left out: it must be proven.
        $owner = strtolower(trim((string) config('billing.manual.admin_email')));
        DB::table('users')
            ->whereNull('email_verified_at')
            ->whereRaw('lower(email) <> ?', [$owner])
            ->update(['email_verified_at' => now()]);
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn([
                'email_code', 'email_code_expires_at', 'email_code_attempts',
                'two_factor_secret', 'two_factor_recovery_codes', 'two_factor_confirmed_at', 'two_factor_last_step',
            ]);
        });
    }
};
