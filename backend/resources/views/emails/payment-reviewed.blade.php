@php($plan = config("billing.plans.{$payment->plan}.name"))
@php($approved = $payment->status === 'approved')
<div style="font-family:Arial,Helvetica,sans-serif;max-width:520px;margin:0 auto;color:#0f172a">
  <h2 style="margin:0 0 12px">{{ $approved ? "Klient {$plan} is active" : 'We could not confirm your payment' }}</h2>
  <p style="margin:0 0 12px;color:#334155">Hi {{ $payment->user->name }},</p>
  @if($approved)
    <p style="margin:0 0 12px;color:#334155">We found your payment of <strong>Rs {{ number_format($payment->amount) }}</strong> (transaction ID <span style="font-family:monospace">{{ $payment->reference }}</span>). Your <strong>{{ $plan }}</strong> plan is active until <strong>{{ \App\Models\PaymentRequest::local($payment->user->plan_renews_at)?->format('M j, Y') }}</strong>.</p>
    <p style="margin:0 0 12px;color:#334155">There are no automatic charges. We will remind you a few days before the month ends.</p>
  @else
    <p style="margin:0 0 12px;color:#334155">We could not find your payment of Rs {{ number_format($payment->amount) }} with transaction ID <span style="font-family:monospace">{{ $payment->reference }}</span>, so your plan has not changed.</p>
    @if($payment->note)
      <p style="margin:0 0 12px;padding:10px 12px;background:#f1f5f9;border-radius:8px;color:#334155">Note: {{ $payment->note }}</p>
    @endif
    <p style="margin:0 0 12px;color:#334155">Please check the transaction ID on your receipt and send it again from Settings. If you think this is a mistake, just reply to this email.</p>
  @endif
  <p style="margin:24px 0">
    <a href="{{ rtrim(config('app.frontend_url'), '/') }}/settings" style="background:#6d28d9;color:#fff;text-decoration:none;padding:12px 20px;border-radius:10px;font-weight:bold">Open Klient</a>
  </p>
</div>
