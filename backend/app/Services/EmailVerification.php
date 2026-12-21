<?php

namespace App\Services;

use App\Mail\VerifyEmailMail;
use App\Models\User;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Throwable;

/**
 * Proves an address with a 6-digit code typed into the signed-in app. A code
 * and not a link: clicking a link in an unexpected email would verify an
 * account that somebody else opened with that address. The owner gets the same
 * kind of code at every sign-in.
 */
class EmailVerification
{
    public const EXPIRES_MINUTES = 30;

    private const MAX_ATTEMPTS = 5;

    /** Emails a code to an unconfirmed address. False when the mail failed. */
    public function send(User $user): bool
    {
        return ! $user->mustVerifyEmail() || $this->sendCode($user, signIn: false);
    }

    public function sendSignInCode(User $user): bool
    {
        return $this->sendCode($user, signIn: true);
    }

    /** Replaces any code sent before. */
    private function sendCode(User $user, bool $signIn): bool
    {
        $code = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);

        $user->forceFill([
            'email_code' => Hash::make($code),
            'email_code_expires_at' => now()->addMinutes(self::EXPIRES_MINUTES),
            'email_code_attempts' => 0,
        ])->save();

        try {
            Mail::to($user->email)->send(new VerifyEmailMail($user->name, $code, $signIn));
        } catch (Throwable $e) {
            report($e);

            return false;
        }

        return true;
    }

    public function verify(User $user, string $code): bool
    {
        if (! $this->check($user, $code)) {
            return false;
        }

        return $user->forceFill(['email_verified_at' => now()])->save();
    }

    /** True once for the right code, before it expires. */
    public function check(User $user, string $code): bool
    {
        $code = preg_replace('/\s+/', '', $code);

        if (! $user->email_code || ! $user->email_code_expires_at?->isFuture()) {
            return false;
        }

        // Count the try first, in one query, so parallel guesses cannot pass the limit.
        $counted = User::whereKey($user->id)
            ->where('email_code_attempts', '<', self::MAX_ATTEMPTS)
            ->increment('email_code_attempts');

        if (! $counted || ! Hash::check($code, $user->email_code)) {
            return false;
        }

        $user->forceFill([
            'email_code' => null,
            'email_code_expires_at' => null,
            'email_code_attempts' => 0,
        ])->save();

        return true;
    }
}
