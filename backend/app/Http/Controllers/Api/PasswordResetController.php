<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password;

class PasswordResetController extends Controller
{
    private const EXPIRES_MINUTES = 60;

    public function sendResetLink(Request $request)
    {
        $request->validate(['email' => 'required|email']);

        $email = strtolower($request->email);
        $user = User::where('email', $email)->first();

        // Same answer whether or not the account exists, so the form
        // cannot be used to find out who has an account.
        $response = response()->json([
            'message' => 'If an account exists with this email, a reset link has been sent.',
        ]);

        if (! $user) {
            return $response;
        }

        $token = Str::random(64);

        DB::table('password_reset_tokens')->updateOrInsert(
            ['email' => $email],
            ['token' => Hash::make($token), 'created_at' => now()]
        );

        $resetUrl = rtrim(config('app.frontend_url'), '/')
            .'/reset-password?token='.$token
            .'&email='.urlencode($email);

        try {
            Mail::raw(
                "Hello {$user->name},\n\n".
                "You asked to reset your Klient password. Open this link to choose a new one:\n\n".
                "{$resetUrl}\n\n".
                'The link expires in '.self::EXPIRES_MINUTES." minutes.\n\n".
                "If you did not ask for this, you can ignore this email.\n\n".
                '- Klient',
                fn ($message) => $message->to($user->email)->subject('Reset your Klient password')
            );
        } catch (\Throwable $e) {
            // Never log the reset link: it works as a password.
            Log::error('Password reset email failed', ['user_id' => $user->id, 'error' => $e->getMessage()]);

            return response()->json([
                'message' => 'We could not send the email. Please try again later.',
            ], 502);
        }

        return $response;
    }

    public function resetPassword(Request $request)
    {
        $validated = $request->validate([
            'email' => 'required|email',
            'token' => 'required|string',
            'password' => ['required', 'string', 'confirmed', 'max:255', Password::min(8)],
        ]);

        $email = strtolower($validated['email']);
        $record = DB::table('password_reset_tokens')->where('email', $email)->first();

        $invalid = ! $record
            || ! Hash::check($validated['token'], $record->token)
            || Carbon::parse($record->created_at)->addMinutes(self::EXPIRES_MINUTES)->isPast();

        $user = $invalid ? null : User::where('email', $email)->first();

        if (! $user) {
            return response()->json([
                'message' => 'This reset link is invalid or has expired. Please request a new one.',
                'errors' => ['token' => ['This reset link is invalid or has expired. Please request a new one.']],
            ], 422);
        }

        // The link came from their inbox, so the address is theirs.
        $user->forceFill([
            'password' => $validated['password'],
            'email_verified_at' => $user->email_verified_at ?? now(),
        ])->save();

        DB::table('password_reset_tokens')->where('email', $email)->delete();

        // Sign out everywhere.
        $user->tokens()->delete();

        return response()->json([
            'message' => 'Password reset successfully. Please log in with your new password.',
        ]);
    }
}
