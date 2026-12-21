<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\EmailVerification;
use App\Services\TwoFactor;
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

        // The account exists either way; the app has a button to send it again.
        $verification->send($user);

        return response()->json($this->issueToken($user), 201);
    }

    public function login(Request $request, TwoFactor $twoFactor)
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

        if ($user->hasTwoFactor()) {
            if (blank($request->input('code'))) {
                return response()->json(['two_factor_required' => true]);
            }

            if (! $twoFactor->accepts($user, $request->input('code'))) {
                throw ValidationException::withMessages([
                    'code' => ['This code is not right or was already used.'],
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
