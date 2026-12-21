<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\TwoFactor;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

/** Two-step sign-in for the owner account, which can switch paid plans on. */
class TwoFactorController extends Controller
{
    public function __construct(private TwoFactor $twoFactor) {}

    /** A new secret for the authenticator app. Nothing is on until confirm. */
    public function setup(Request $request)
    {
        $user = $request->user();
        abort_unless($user->isBillingOwner(), 403, 'Two-step sign-in is for the owner account.');
        abort_if($user->hasTwoFactor(), 409, 'Two-step sign-in is already on.');
        $this->checkPassword($request, $user);

        $secret = $this->twoFactor->newSecret();
        $user->forceFill(['two_factor_secret' => $secret, 'two_factor_last_step' => 0])->save();

        return response()->json(['secret' => $secret, 'url' => $this->twoFactor->url($user, $secret)]);
    }

    public function confirm(Request $request)
    {
        $user = $request->user();
        abort_unless($user->isBillingOwner(), 403, 'Two-step sign-in is for the owner account.');
        abort_if($user->hasTwoFactor(), 409, 'Two-step sign-in is already on.');
        $data = $request->validate(['code' => 'required|string|max:20']);

        if (! $this->twoFactor->acceptsAppCode($user, preg_replace('/\s+/', '', $data['code']))) {
            throw ValidationException::withMessages(['code' => 'This code is not right. Use the newest one in your app.']);
        }

        $codes = $this->twoFactor->enable($user);

        // Sessions opened with only a password end here.
        $user->tokens()->where('id', '!=', $user->currentAccessToken()->id)->delete();

        return response()->json([
            'message' => 'Two-step sign-in is on.',
            'recovery_codes' => $codes,
            'user' => $user->fresh(),
        ]);
    }

    public function disable(Request $request)
    {
        $user = $request->user();
        abort_unless($user->hasTwoFactor(), 409, 'Two-step sign-in is not on.');
        $data = $request->validate(['code' => 'required|string|max:20']);
        $this->checkPassword($request, $user);

        if (! $this->twoFactor->accepts($user, $data['code'])) {
            throw ValidationException::withMessages(['code' => 'This code is not right or was already used.']);
        }

        $this->twoFactor->disable($user);

        return response()->json(['message' => 'Two-step sign-in is off.', 'user' => $user->fresh()]);
    }

    private function checkPassword(Request $request, User $user): void
    {
        $request->validate(['current_password' => 'required|string|max:255']);

        if (! Hash::check($request->input('current_password'), $user->password)) {
            throw ValidationException::withMessages(['current_password' => 'Current password is incorrect.']);
        }
    }
}
