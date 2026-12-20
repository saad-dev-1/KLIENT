@php($plan = config("billing.plans.{$payment->plan}.name"))
@php($method = config("billing.manual.labels.{$payment->method}", $payment->method))
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Review payment · Klient</title>
<style>
  body{margin:0;background:#0b0b10;color:#e2e8f0;font-family:system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif}
  .card{max-width:520px;margin:40px auto;background:#121214;border:1px solid #27272a;border-radius:18px;padding:28px}
  h1{font-size:20px;margin:0 0 4px} p.sub{color:#94a3b8;margin:0 0 20px;font-size:14px}
  table{width:100%;border-collapse:collapse;font-size:14px} td{padding:8px 0;border-bottom:1px solid #1f1f23} td:first-child{color:#94a3b8;width:40%}
  .mono{font-family:ui-monospace,Menlo,monospace}
  .badge{display:inline-block;padding:2px 8px;border-radius:6px;font-size:12px;font-weight:700;text-transform:uppercase}
  .pending{background:#422006;color:#fbbf24}.approved{background:#052e16;color:#4ade80}.rejected{background:#450a0a;color:#f87171}
  .row{display:flex;gap:10px;margin-top:22px}
  button{flex:1;border:0;border-radius:12px;padding:13px;font-weight:700;font-size:14px;cursor:pointer}
  .ok{background:linear-gradient(90deg,#7c3aed,#4f46e5);color:#fff}.no{background:#1f1f23;color:#fca5a5;border:1px solid #3f1d1d}
  input{width:100%;box-sizing:border-box;margin-top:14px;padding:11px;border-radius:10px;border:1px solid #27272a;background:#18181b;color:#e2e8f0}
  .done{padding:12px 14px;border-radius:12px;background:#1e1b4b;color:#c7d2fe;margin-bottom:18px;font-weight:600}
  a{color:#a78bfa}
</style>
</head>
<body>
<div class="card">
  @if($done)<div class="done">{{ $done }}</div>@endif
  <h1>Payment for Klient {{ $plan }}</h1>
  <p class="sub">Confirm only after you see this transaction in your {{ $method }} statement.</p>
  <table>
    <tr><td>Status</td><td><span class="badge {{ $payment->status }}">{{ $payment->status }}</span></td></tr>
    <tr><td>User</td><td>{{ $payment->user->name }}<br><span style="color:#94a3b8">{{ $payment->user->email }}</span></td></tr>
    <tr><td>Current plan</td><td>{{ ucfirst($payment->user->plan) }}@if($payment->user->plan_renews_at) · until {{ \App\Models\PaymentRequest::local($payment->user->plan_renews_at)->format('M j, Y') }}@endif</td></tr>
    <tr><td>Amount</td><td><strong>Rs {{ number_format($payment->amount) }}</strong></td></tr>
    <tr><td>Paid with</td><td>{{ $method }}</td></tr>
    <tr><td>Transaction ID</td><td class="mono">{{ $payment->reference }}</td></tr>
    <tr><td>Sent</td><td>{{ \App\Models\PaymentRequest::local($payment->created_at)->format('M j, Y g:i A T') }}</td></tr>
    <tr><td>Screenshot</td><td>@if($proofUrl)<a href="{{ $proofUrl }}" target="_blank" rel="noopener">Open screenshot</a>@else None @endif</td></tr>
    @if($payment->note)<tr><td>Note</td><td>{{ $payment->note }}</td></tr>@endif
  </table>

  @if($payment->status === 'pending' && $approveUrl)
    <form method="POST" action="{{ $approveUrl }}">
      <div class="row"><button class="ok" type="submit">Confirm payment</button></div>
    </form>
    <form method="POST" action="{{ $rejectUrl }}">
      <input name="note" maxlength="200" placeholder="Reason for rejecting (optional, the user sees it)">
      <div class="row"><button class="no" type="submit">Reject</button></div>
    </form>
  @endif
</div>
</body>
</html>
