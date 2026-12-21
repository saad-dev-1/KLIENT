<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\EmailVerification;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class EmailVerificationController extends Controller
{
    public function __construct(private EmailVerification $verification) {}

    public function verify(Request $request)
    {
        $data = $request->validate(['code' => 'required|string|max:20']);
        $user = $request->user();

        if ($user->mustVerifyEmail() && ! $this->verification->verify($user, preg_replace('/\s+/', '', $data['code']))) {
            throw ValidationException::withMessages(['code' => 'This code is wrong or has expired. You can ask for a new one.']);
        }

        return response()->json(['message' => 'Email confirmed.', 'user' => $user->fresh()]);
    }

    public function resend(Request $request)
    {
        if (! $this->verification->send($request->user())) {
            return response()->json(['message' => 'We could not send the email. Please try again later.'], 502);
        }

        return response()->json(['message' => 'A new code is on its way.']);
    }
}
