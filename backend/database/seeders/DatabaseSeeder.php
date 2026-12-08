<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\User;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        User::firstOrCreate(
            ['phone' => '+22670000000'],
            ['name' => 'Administrateur plateforme', 'email' => 'admin@example.test', 'password' => 'ChangeMeImmediately123!', 'is_platform_admin' => true]
        );
    }
}
