<?php

use App\Http\Controllers\Api\DeliveryController;
use App\Http\Controllers\Api\HealthController;
use Illuminate\Support\Facades\Route;

Route::get('/health', HealthController::class);
Route::get('/summary', [DeliveryController::class, 'summary']);
Route::get('/tv/deliveries', [DeliveryController::class, 'tv']);

Route::get('/deliveries', [DeliveryController::class, 'index']);
Route::get('/deliveries/{delivery}', [DeliveryController::class, 'show']);

Route::middleware('throttle:deliveries-write')->group(function (): void {
    Route::post('/deliveries', [DeliveryController::class, 'store']);
    Route::put('/deliveries/{delivery}', [DeliveryController::class, 'update']);
    Route::patch('/deliveries/{delivery}/delivered', [DeliveryController::class, 'markDelivered']);
    Route::delete('/deliveries/{delivery}', [DeliveryController::class, 'destroy']);
});
