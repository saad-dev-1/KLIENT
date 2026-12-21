<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\EmailVerification;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;

class SettingsController extends Controller
{
    public function updateProfile(Request $request, EmailVerification $verification)
    {
        $user = $request->user();
        $this->guardDemo($user);
        $this->lowercaseEmail($request);

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => ['required', 'email', 'max:255', Rule::unique('users', 'email')->ignore($user->id)],
            'currency' => 'nullable|string|in:'.AuthController::CURRENCIES,
        ]);

        $user->fill(array_filter($validated, fn ($v) => $v !== null));

        // Whoever controls the email can reset the password, so a stolen
        // session alone must not be able to change it.
        if ($user->isDirty('email')) {
            $request->validate(['current_password' => 'required|string|max:255'], [
                'current_password.required' => 'Enter your current password to change your email.',
            ]);

            if (! Hash::check($request->input('current_password'), $user->password)) {
                throw ValidationException::withMessages(['current_password' => 'Current password is incorrect.']);
            }

            $user->email_verified_at = null;
        }

        $user->save();

        if ($user->wasChanged('email')) {
            $verification->send($user);
        }

        return response()->json([
            'message' => 'Profile updated successfully.',
            'user' => $user->fresh(),
        ]);
    }

    public function updatePassword(Request $request)
    {
        $user = $request->user();
        $this->guardDemo($user);

        $validated = $request->validate([
            'current_password' => 'required|string',
            'password' => ['required', 'string', 'confirmed', 'max:255', Password::min(8)],
        ]);

        if (! Hash::check($validated['current_password'], $user->password)) {
            return response()->json([
                'message' => 'Current password is incorrect.',
                'errors' => ['current_password' => ['Current password is incorrect.']],
            ], 422);
        }

        $user->update(['password' => $validated['password']]);

        // Sign out every other device.
        $user->tokens()->where('id', '!=', $user->currentAccessToken()->id)->delete();

        return response()->json(['message' => 'Password updated successfully.']);
    }

    public function updateCurrency(Request $request)
    {
        $user = $request->user();

        $validated = $request->validate([
            'currency' => 'required|string|in:'.AuthController::CURRENCIES,
        ]);

        $user->update(['currency' => $validated['currency']]);

        return response()->json([
            'message' => 'Currency updated successfully.',
            'user' => $user->fresh(),
        ]);
    }

    /**
     * Business name, brand colour and payment details for invoices and
     * share pages. Saved only on a plan with custom branding.
     */
    public function updateBranding(Request $request)
    {
        $user = $request->user();

        if (! $user->hasFeature('custom_branding')) {
            return $this->planLimitResponse('Your own brand on invoices and share pages is part of the Business plan.', 'custom_branding');
        }

        $this->guardDemo($user);

        $validated = $request->validate([
            'business_name' => 'nullable|string|max:120',
            'brand_color' => ['nullable', 'string', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'payment_details' => 'nullable|string|max:1000',
        ]);

        $user->update($validated);

        return response()->json([
            'message' => 'Branding updated.',
            'user' => $user->fresh(),
        ]);
    }

    /** The demo account is shared, so its login details stay fixed. */
    private function guardDemo($user): void
    {
        if (config('app.demo_enabled') && $user->email === config('app.demo_email')) {
            abort(response()->json([
                'message' => 'The demo account\'s profile and password cannot be changed.',
            ], 403));
        }
    }
}
