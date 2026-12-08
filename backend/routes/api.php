<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\TontineController;
use App\Http\Controllers\Api\V1\MemberController;
use App\Http\Controllers\Api\V1\ContributionController;
use App\Http\Controllers\Api\V1\PayoutController;
use App\Http\Controllers\Api\V1\DashboardController;

Route::prefix('v1')->group(function () {
    Route::prefix('auth')->group(function () {
        Route::post('/register', [AuthController::class, 'register'])->middleware('throttle:10,1');
        Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:10,1');
    });

    Route::middleware('auth:sanctum')->group(function () {
        Route::post('/auth/logout', [AuthController::class, 'logout']);
        Route::get('/me', [AuthController::class, 'me']);
        Route::patch('/me', [AuthController::class, 'updateProfile']);

        Route::apiResource('tontines', TontineController::class);
        Route::post('/tontines/{tontine}/schedule/initialize', [TontineController::class, 'initializeSchedule']);
        Route::get('/tontines/{tontine}/members', [MemberController::class, 'index']);
        Route::post('/tontines/{tontine}/members', [MemberController::class, 'store']);
        Route::patch('/tontines/{tontine}/members/{member}', [MemberController::class, 'update']);
        Route::delete('/tontines/{tontine}/members/{member}', [MemberController::class, 'destroy']);

        Route::get('/tontines/{tontine}/contributions', [ContributionController::class, 'index']);
        Route::get('/tontines/{tontine}/periods', [ContributionController::class, 'periods']);
        Route::post('/tontines/{tontine}/periods', [ContributionController::class, 'storePeriod']);
        Route::post('/contributions', [ContributionController::class, 'store']);
        Route::post('/contributions/{contribution}/reverse', [ContributionController::class, 'reverse']);

        Route::get('/tontines/{tontine}/payout-turns', [PayoutController::class, 'index']);
        Route::post('/tontines/{tontine}/payout-turns', [PayoutController::class, 'storeTurn']);
        Route::patch('/payout-turns/{payoutTurn}/beneficiary', [PayoutController::class, 'selectBeneficiary']);
        Route::post('/payout-turns/{payoutTurn}/confirm', [PayoutController::class, 'confirm']);

        Route::get('/dashboard', DashboardController::class);
    });
});
