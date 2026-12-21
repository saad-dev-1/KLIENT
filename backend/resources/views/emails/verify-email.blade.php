<div style="font-family:Arial,Helvetica,sans-serif;max-width:520px;margin:0 auto;color:#0f172a">
  <h2 style="margin:0 0 12px">{{ $signIn ? 'Your sign-in code' : 'Confirm your email' }}</h2>
  <p style="margin:0 0 12px;color:#334155">Hi {{ $name }}, enter this code in Klient:</p>
  <p style="margin:20px 0;font-size:32px;font-weight:bold;letter-spacing:8px;font-family:monospace">{{ $code }}</p>
  <p style="margin:0 0 12px;color:#334155">It works for {{ $minutes }} minutes. Never share it with anyone.</p>
  <p style="margin:0;color:#64748b;font-size:13px">{{ $signIn ? 'If you are not signing in right now, somebody knows your password: change it.' : 'If you did not sign up for Klient, ignore this email.' }}</p>
</div>
