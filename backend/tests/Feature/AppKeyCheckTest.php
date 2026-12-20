<?php

namespace Tests\Feature;

use App\Providers\AppServiceProvider;
use PHPUnit\Framework\TestCase;
use RuntimeException;

class AppKeyCheckTest extends TestCase
{
    private function good(): string
    {
        return 'base64:'.base64_encode(random_bytes(32));
    }

    public function test_a_clean_key_passes(): void
    {
        AppServiceProvider::assertValidAppKey($this->good());
        $this->addToAssertionCount(1);
    }

    public function test_a_key_pasted_with_a_colour_code_fails_clearly(): void
    {
        $this->expectException(RuntimeException::class);
        $this->expectExceptionMessage('control characters');
        AppServiceProvider::assertValidAppKey("\e[33m".$this->good());
    }

    public function test_a_key_without_the_base64_prefix_or_wrong_length_fails(): void
    {
        foreach ([base64_encode(random_bytes(32)), 'base64:'.base64_encode(random_bytes(16)), '"'.$this->good().'"'] as $bad) {
            try {
                AppServiceProvider::assertValidAppKey($bad);
                $this->fail('Accepted a bad key');
            } catch (RuntimeException $e) {
                $this->assertStringContainsString('APP_KEY must look like base64:', $e->getMessage());
            }
        }
    }

    public function test_the_console_is_never_blocked(): void
    {
        AppServiceProvider::assertValidAppKey("\e[33mbroken", console: true);
        $this->addToAssertionCount(1);
    }
}
