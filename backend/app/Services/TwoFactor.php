<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/** Authenticator app codes (TOTP, RFC 6238: SHA-1, 6 digits, 30 seconds). */
class TwoFactor
{
    private const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

    public function newSecret(): string
    {
        $secret = '';
        for ($i = 0; $i < 32; $i++) {
            $secret .= self::ALPHABET[random_int(0, 31)];
        }

        return $secret;
    }

    public function url(User $user, string $secret): string
    {
        return 'otpauth://totp/'.rawurlencode('Klient:'.$user->email).'?'.http_build_query(['secret' => $secret, 'issuer' => 'Klient']);
    }

    public function codeAt(string $secret, int $step): string
    {
        $bits = '';
        foreach (str_split($secret) as $char) {
            $bits .= str_pad(decbin(strpos(self::ALPHABET, $char)), 5, '0', STR_PAD_LEFT);
        }
        $key = implode('', array_map(fn ($byte) => chr(bindec($byte)), array_filter(str_split($bits, 8), fn ($b) => strlen($b) === 8)));

        $hash = hash_hmac('sha1', pack('J', $step), $key, true);
        $offset = ord($hash[19]) & 0x0F;
        $number = unpack('N', substr($hash, $offset, 4))[1] & 0x7FFFFFFF;

        return str_pad((string) ($number % 1000000), 6, '0', STR_PAD_LEFT);
    }

    public function currentStep(): int
    {
        return intdiv(now()->getTimestamp(), 30);
    }

    /** Accepts an app code (each works once) or an unused recovery code. */
    public function accepts(User $user, string $code): bool
    {
        $code = strtolower(preg_replace('/\s+/', '', $code));

        return preg_match('/^\d{6}$/', $code)
            ? $this->acceptsAppCode($user, $code)
            : $this->useRecoveryCode($user, $code);
    }

    /** @return array<int, string> Shown once; only their hashes are kept. */
    public function enable(User $user): array
    {
        $codes = array_map(fn () => strtolower(Str::random(5).'-'.Str::random(5)), range(1, 8));

        $user->forceFill([
            'two_factor_confirmed_at' => now(),
            'two_factor_recovery_codes' => array_map(fn ($code) => hash('sha256', $code), $codes),
        ])->save();

        return $codes;
    }

    public function disable(User $user): void
    {
        $user->forceFill([
            'two_factor_secret' => null,
            'two_factor_recovery_codes' => null,
            'two_factor_confirmed_at' => null,
            'two_factor_last_step' => 0,
        ])->save();
    }

    public function acceptsAppCode(User $user, string $code): bool
    {
        if (! $user->two_factor_secret) {
            return false;
        }

        // One step either side, for clocks that are a little off.
        foreach ([0, -1, 1] as $drift) {
            $step = $this->currentStep() + $drift;

            if (hash_equals($this->codeAt($user->two_factor_secret, $step), $code)) {
                // Only a newer step counts, so a code seen by someone cannot be reused.
                return User::whereKey($user->id)
                    ->where('two_factor_last_step', '<', $step)
                    ->update(['two_factor_last_step' => $step]) === 1;
            }
        }

        return false;
    }

    private function useRecoveryCode(User $user, string $code): bool
    {
        return DB::transaction(function () use ($user, $code) {
            $fresh = User::whereKey($user->id)->lockForUpdate()->first();
            $left = $fresh?->two_factor_recovery_codes ?? [];
            $hash = hash('sha256', $code);

            if (! in_array($hash, $left, true)) {
                return false;
            }

            $fresh->forceFill(['two_factor_recovery_codes' => array_values(array_diff($left, [$hash]))])->save();

            return true;
        });
    }
}
