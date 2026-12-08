<?php

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

it('registers a user and returns a token', function () {
    $this->postJson('/api/v1/auth/register', [
        'name' => 'Aminata Ouédraogo',
        'phone' => '+22670000000',
        'password' => 'MotDePasseSolide123',
        'password_confirmation' => 'MotDePasseSolide123',
    ])->assertCreated()->assertJsonStructure(['user' => ['id','name','phone'], 'token','token_type']);
});

it('authenticates an existing user', function () {
    User::factory()->create(['phone' => '+22671111111','password' => 'MotDePasseSolide123']);
    $this->postJson('/api/v1/auth/login', [
        'phone' => '+22671111111','password' => 'MotDePasseSolide123',
    ])->assertOk()->assertJsonStructure(['token','user']);
});

it('rejects incorrect credentials', function () {
    $this->postJson('/api/v1/auth/login', ['phone' => '+22679999999','password' => 'bad'])
        ->assertUnprocessable();
});
