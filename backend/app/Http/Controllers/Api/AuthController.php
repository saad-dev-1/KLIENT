<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\EmailVerification;
use Database\Seeders\DemoSeeder;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public const CURRENCIES = 'USD,PKR,EUR,GBP,AED,INR';

    public function register(Request $request, EmailVerification $verification)
    {
        $this->lowercaseEmail($request);

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|string|email|max:255|unique:users',
            'password' => ['required', 'string', 'confirmed', 'max:255', Password::min(8)],
            'currency' => 'nullable|string|in:'.self::CURRENCIES,
        ]);

        $user = User::create([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'password' => $validated['password'],
            'currency' => $validated['currency'] ?? 'USD',
        ]);
        $user->forceFill(['trial_ends_at' => now()->addDays(config('billing.trial_days'))])->save();

        // The account exists either way; the app has a button to send it again.
        $verification->send($user);

        return response()->json($this->issueToken($user), 201);
    }

    public function login(Request $request, EmailVerification $verification)
    {
        $request->validate([
            'email' => 'required|email',
            'password' => 'required|string|max:255',
            'code' => 'nullable|string|max:20',
        ]);

        $user = User::where('email', strtolower($request->email))->first();

        if (! $user || ! Hash::check($request->password, $user->password)) {
            throw ValidationException::withMessages([
                'email' => ['These credentials do not match our records.'],
            ]);
        }

        if ($user->needsSignInCode()) {
            if (blank($request->input('code'))) {
                return $verification->sendSignInCode($user)
                    ? response()->json(['code_required' => true])
                    : response()->json(['message' => 'We could not email your sign-in code. Please try again later.'], 502);
            }

            if (! $verification->check($user, $request->input('code'))) {
                throw ValidationException::withMessages([
                    'code' => ['This code is wrong or has expired.'],
                ]);
            }
        }

        return response()->json($this->issueToken($user));
    }

    /**
     * Sign in to the shared demo account, creating it with sample data the
     * first time. Only available when DEMO_ENABLED is true.
     */
    public function demo()
    {
        abort_unless(config('app.demo_enabled'), 404);

        $user = User::where('email', config('app.demo_email'))->first()
            ?? DemoSeeder::createDemoUser();

        return response()->json($this->issueToken($user));
    }

    public function me(Request $request)
    {
        return response()->json($request->user());
    }

    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json(['message' => 'Logged out successfully.']);
    }

    private function issueToken(User $user): array
    {
        return [
            'user' => $user,
            'token' => $user->createToken('auth_token')->plainTextToken,
        ];
    }
}
