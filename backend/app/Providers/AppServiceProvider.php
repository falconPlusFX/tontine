<?php

namespace App\Providers;

use Illuminate\Support\ServiceProvider;
use Illuminate\Support\Facades\Gate;
use App\Models\Tontine;
use App\Models\Contribution;
use App\Policies\TontinePolicy;
use App\Policies\ContributionPolicy;
use Illuminate\Support\Facades\Schema;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void {}
    public function boot(): void
    {
        Gate::policy(Tontine::class, TontinePolicy::class);
        Gate::policy(Contribution::class, ContributionPolicy::class);
        Schema::defaultStringLength(191);
    }
}
