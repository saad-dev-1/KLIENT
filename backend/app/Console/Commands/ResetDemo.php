<?php

namespace App\Console\Commands;

use App\Models\User;
use Database\Seeders\DemoSeeder;
use Illuminate\Console\Command;

class ResetDemo extends Command
{
    protected $signature = 'demo:reset';

    protected $description = 'Delete the demo account and recreate it with fresh sample data';

    public function handle(): int
    {
        $user = User::where('email', config('app.demo_email'))->first();
        $user?->tokens()->delete();
        $user?->delete();

        DemoSeeder::createDemoUser();

        $this->info('Demo account reset.');

        return self::SUCCESS;
    }
}
