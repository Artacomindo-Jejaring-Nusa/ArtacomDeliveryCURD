<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Throwable;

class HealthController extends Controller
{
    public function __invoke(): JsonResponse
    {
        try {
            DB::select('SELECT 1');

            return response()->json([
                'status' => 'ok',
                'database' => 'ok',
                'timestamp' => now('Asia/Jakarta')->toIso8601String(),
            ]);
        } catch (Throwable) {
            return response()->json([
                'status' => 'error',
                'database' => 'unreachable',
                'timestamp' => now('Asia/Jakarta')->toIso8601String(),
            ], 503);
        }
    }
}
