<?php

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

it('creates a tontine, adds its participants, and enrolls its creator as manager', function () {
    $user = User::factory()->create(['phone' => '+22670000000']);
    $response = $this->actingAs($user)->postJson('/api/v1/tontines', [
        'name' => 'Tontine du quartier',
        'description' => 'Cotisation mensuelle',
        'type' => 'rotative',
        'contribution_amount' => 5000,
        'currency' => 'XOF',
        'frequency' => 'monthly',
        'additional_members_limit' => 1,
        'duration_months' => 1,
        'start_date' => now()->addMonth()->toDateString(),
        'members' => [
            ['full_name' => 'Participant', 'phone' => '+22670000001'],
        ],
    ]);

    $response->assertCreated()->assertJsonPath('currency', 'XOF');
    $this->assertDatabaseHas('tontine_members', [
        'tontine_id' => $response->json('id'),
        'user_id' => $user->id,
        'role' => 'manager',
    ]);
    $this->assertDatabaseHas('tontine_members', [
        'tontine_id' => $response->json('id'),
        'full_name' => 'Participant',
        'role' => 'member',
    ]);
});
