@php($plan = config("billing.plans.{$payment->plan}.name"))
@php($method = config("billing.manual.labels.{$payment->method}", $payment->method))
<div style="font-family:Arial,Helvetica,sans-serif;max-width:520px;margin:0 auto;color:#0f172a">
  <h2 style="margin:0 0 12px">New payment to check</h2>
  <p style="margin:0 0 16px;color:#475569">Look for this transaction in your {{ $method }} statement before you confirm it.</p>
  <table style="width:100%;border-collapse:collapse;font-size:14px">
    <tr><td style="padding:6px 0;color:#64748b">User</td><td style="padding:6px 0"><strong>{{ $payment->user->name }}</strong> ({{ $payment->user->email }})</td></tr>
    <tr><td style="padding:6px 0;color:#64748b">Plan</td><td style="padding:6px 0">Klient {{ $plan }}</td></tr>
    <tr><td style="padding:6px 0;color:#64748b">Amount</td><td style="padding:6px 0"><strong>Rs {{ number_format($payment->amount) }}</strong></td></tr>
    <tr><td style="padding:6px 0;color:#64748b">Paid with</td><td style="padding:6px 0">{{ $method }}</td></tr>
    <tr><td style="padding:6px 0;color:#64748b">Transaction ID</td><td style="padding:6px 0;font-family:monospace">{{ $payment->reference }}</td></tr>
    <tr><td style="padding:6px 0;color:#64748b">Sent</td><td style="padding:6px 0">{{ \App\Models\PaymentRequest::local($payment->created_at ?? now())->format('M j, Y g:i A T') }}</td></tr>
    <tr><td style="padding:6px 0;color:#64748b">Screenshot</td><td style="padding:6px 0">{{ $payment->proof_path ? 'Attached on the review page' : 'None' }}</td></tr>
  </table>
  <p style="margin:24px 0">
    <a href="{{ $reviewUrl }}" style="background:#6d28d9;color:#fff;text-decoration:none;padding:12px 20px;border-radius:10px;font-weight:bold">Review payment</a>
  </p>
  <p style="font-size:12px;color:#94a3b8">The link works for {{ config('billing.manual.review_link_days') }} days. Anyone with it can confirm the payment, so do not forward this email.</p>
</div>
