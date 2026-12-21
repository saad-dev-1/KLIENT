<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * The Payments page now needs a verified email as well as the right address.
 * Keep the existing owner account working: only the exact lowercase address
 * counts, so an account that copied it in capitals is not let in.
 */
return new class extends Migration
{
    public function up(): void
    {
        $owner = strtolower(trim((string) config('billing.manual.admin_email')));

        if ($owner !== '') {
            DB::table('users')->where('email', $owner)->whereNull('email_verified_at')->update(['email_verified_at' => now()]);
        }

        // Profile edits used to keep capitals, and sign-in looks for lowercase.
        // Leave an address alone when the lowercase one belongs to someone else.
        foreach (DB::table('users')->whereRaw('email <> lower(email)')->get(['id', 'email']) as $user) {
            $email = strtolower($user->email);
            if (! DB::table('users')->where('email', $email)->exists()) {
                DB::table('users')->where('id', $user->id)->update(['email' => $email]);
            }
        }
    }

    public function down(): void
    {
        // Nothing to undo.
    }
};
