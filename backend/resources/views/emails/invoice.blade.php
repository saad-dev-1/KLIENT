@php
    $symbols = ['USD' => '$', 'PKR' => 'Rs', 'EUR' => '€', 'GBP' => '£', 'AED' => 'AED', 'INR' => '₹'];
    $symbol = $symbols[$invoice->user->currency ?? 'USD'] ?? '$';
@endphp
<!DOCTYPE html>
<html>
<body style="margin:0;padding:32px 16px;background:#F4F4F5;font-family:Arial,Helvetica,sans-serif;color:#18181B;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;margin:0 auto;background:#FFFFFF;border-radius:12px;overflow:hidden;">
        <tr><td style="height:5px;background:#6D28D9;"></td></tr>
        <tr>
            <td style="padding:32px;">
                <p style="margin:0 0 4px;font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#6D28D9;font-weight:bold;">Invoice {{ $invoice->number }}</p>
                <h1 style="margin:0 0 24px;font-size:22px;">Hi {{ $invoice->client->name }},</h1>

                @if($isReminder)
                    <p style="margin:0 0 20px;font-size:14px;line-height:1.6;">
                        A friendly reminder that this invoice from {{ $invoice->user->name }} was due on {{ $invoice->due_date->format('M d, Y') }}. The PDF is attached again for convenience. If you have already paid, thank you, and please ignore this email.
                    </p>
                @elseif($personalMessage)
                    <p style="margin:0 0 20px;font-size:14px;line-height:1.6;white-space:pre-line;">{{ $personalMessage }}</p>
                @else
                    <p style="margin:0 0 20px;font-size:14px;line-height:1.6;">
                        {{ $invoice->user->name }} has sent you an invoice. The PDF is attached to this email.
                    </p>
                @endif

                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#FAFAFA;border:1px solid #E4E4E7;border-radius:8px;">
                    <tr>
                        <td style="padding:16px 20px;font-size:13px;color:#71717A;">Amount due</td>
                        <td style="padding:16px 20px;font-size:20px;font-weight:bold;text-align:right;">{{ $symbol }} {{ number_format($invoice->total, 2) }}</td>
                    </tr>
                    <tr>
                        <td style="padding:0 20px 16px;font-size:13px;color:#71717A;">Due date</td>
                        <td style="padding:0 20px 16px;font-size:14px;font-weight:bold;text-align:right;">{{ $invoice->due_date->format('M d, Y') }}</td>
                    </tr>
                </table>

                <p style="margin:24px 0 0;font-size:13px;color:#71717A;line-height:1.6;">
                    Questions about this invoice? Reply to this email to reach {{ $invoice->user->name }} directly.
                </p>
            </td>
        </tr>
    </table>
    <p style="text-align:center;font-size:11px;color:#A1A1AA;margin-top:16px;">Sent with Klient</p>
</body>
</html>
