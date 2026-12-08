<?php

use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

it('exposes the versioned API and rejects unauthenticated dashboard access', function () {
    $this->getJson('/api/v1/dashboard')->assertUnauthorized();
});
