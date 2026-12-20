@php($plan = $user->planConfig())
<div style="font-family:Arial,Helvetica,sans-serif;max-width:520px;margin:0 auto;color:#0f172a">
  <h2 style="margin:0 0 12px">Your {{ $plan['name'] }} plan ends soon</h2>
  <p style="margin:0 0 12px;color:#334155">Hi {{ $user->name }},</p>
  <p style="margin:0 0 12px;color:#334155">Your Klient {{ $plan['name'] }} month ends on <strong>{{ \App\Models\PaymentRequest::local($user->plan_renews_at)->format('M j, Y') }}</strong>. There are no automatic charges, so to keep it, pay <strong>Rs {{ number_format($plan['price']) }}</strong> for the next month from Settings.</p>
  <p style="margin:0 0 12px;color:#334155">If you do not, your account moves to the Free plan {{ config('billing.manual.grace_days') }} days after that date. Nothing is deleted.</p>
  <p style="margin:24px 0">
    <a href="{{ rtrim(config('app.frontend_url'), '/') }}/settings" style="background:#6d28d9;color:#fff;text-decoration:none;padding:12px 20px;border-radius:10px;font-weight:bold">Pay for next month</a>
  </p>
</div>
