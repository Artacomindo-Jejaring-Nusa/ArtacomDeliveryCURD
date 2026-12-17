<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\DeliveryRequest;
use App\Http\Resources\DeliveryResource;
use App\Http\Resources\TvDeliveryResource;
use App\Models\Delivery;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

class DeliveryController extends Controller
{
    private const DAY_NAMES_ID = [
        0 => 'Min',
        1 => 'Sen',
        2 => 'Sel',
        3 => 'Rab',
        4 => 'Kam',
        5 => 'Jum',
        6 => 'Sab',
    ];

    public function index(Request $request): JsonResponse
    {
        $query = Delivery::query();

        if ($search = trim((string) $request->query('search', ''))) {
            $like = '%'.mb_strtolower($search).'%';
            $query->where(function ($sub) use ($like): void {
                $sub->whereRaw('LOWER(reference_no) LIKE ?', [$like])
                    ->orWhereRaw('LOWER(resi_no) LIKE ?', [$like])
                    ->orWhereRaw('LOWER(tujuan) LIKE ?', [$like])
                    ->orWhereRaw('LOWER(pic) LIKE ?', [$like]);
            });
        }

        if ($project = trim((string) $request->query('project', ''))) {
            $like = '%'.mb_strtolower($project).'%';
            $query->whereRaw('LOWER(project) LIKE ?', [$like]);
        }

        if ($status = mb_strtolower(trim((string) $request->query('status', '')))) {
            match ($status) {
                'deliver' => $query->where('status', Delivery::STATUS_DELIVER),
                'delivered' => $query->where('status', Delivery::STATUS_DELIVERED),
                'terlambat' => $query->late(),
                default => null,
            };
        }

        if ($estimasi = trim((string) $request->query('estimasi', ''))) {
            if (preg_match('/^\d{4}-\d{2}-\d{2}$/', $estimasi) === 1) {
                $query->whereDate('estimasi', $estimasi);
            }
        }

        $perPage = (int) $request->query('per_page', 8);
        $perPage = max(1, min(50, $perPage));

        $paginator = $query
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->paginate($perPage);

        return response()->json([
            'data' => DeliveryResource::collection($paginator->items())->resolve(),
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'last_page' => $paginator->lastPage(),
            ],
        ]);
    }

    public function store(DeliveryRequest $request): JsonResponse
    {
        $data = $request->validated();
        $status = $data['status'] ?? Delivery::STATUS_DELIVER;
        $data['status'] = $status;
        $data['delivered_at'] = $status === Delivery::STATUS_DELIVERED
            ? now('Asia/Jakarta')
            : null;

        $delivery = Delivery::create($data);

        return (new DeliveryResource($delivery))
            ->response()
            ->setStatusCode(201);
    }

    public function show(Delivery $delivery): DeliveryResource
    {
        return new DeliveryResource($delivery);
    }

    public function update(DeliveryRequest $request, Delivery $delivery): DeliveryResource
    {
        $data = $request->validated();
        $nextStatus = $data['status'] ?? $delivery->status;
        $data['status'] = $nextStatus;

        if ($nextStatus === Delivery::STATUS_DELIVERED) {
            $data['delivered_at'] = $delivery->status === Delivery::STATUS_DELIVERED && $delivery->delivered_at !== null
                ? $delivery->delivered_at
                : now('Asia/Jakarta');
        } else {
            $data['delivered_at'] = null;
        }

        $delivery->update($data);

        return new DeliveryResource($delivery->fresh());
    }

    public function markDelivered(Delivery $delivery): DeliveryResource
    {
        if ($delivery->status !== Delivery::STATUS_DELIVERED || $delivery->delivered_at === null) {
            $delivery->update([
                'status' => Delivery::STATUS_DELIVERED,
                'delivered_at' => $delivery->delivered_at ?? now('Asia/Jakarta'),
            ]);
        }

        return new DeliveryResource($delivery->fresh());
    }

    public function destroy(int $delivery): Response
    {
        $record = Delivery::withTrashed()->find($delivery);
        if (! $record) {
            abort(404, 'Data pengiriman tidak ditemukan.');
        }

        if (! $record->trashed()) {
            $record->delete();
        }

        return response()->noContent();
    }

    public function summary(): JsonResponse
    {
        $now = now('Asia/Jakarta');
        $today = $now->format('Y-m-d');

        $total = Delivery::query()->count();
        $deliver = Delivery::query()->where('status', Delivery::STATUS_DELIVER)->count();
        $delivered = Delivery::query()->where('status', Delivery::STATUS_DELIVERED)->count();
        $terlambat = Delivery::query()->late($now)->count();

        $startDate = $now->copy()->subDays(6)->startOfDay();
        $recentRows = Delivery::query()
            ->where('created_at', '>=', $startDate)
            ->get(['project', 'created_at']);

        $projectTotals = [];
        $projectLabels = [];
        $dailyByProject = [];

        foreach ($recentRows as $row) {
            $rawProject = trim((string) $row->project);
            $key = mb_strtolower($rawProject);
            if ($key === '') {
                continue;
            }

            $projectLabels[$key] ??= $rawProject;
            $projectTotals[$key] = ($projectTotals[$key] ?? 0) + 1;

            $day = Carbon::parse($row->created_at)->setTimezone('Asia/Jakarta')->format('Y-m-d');
            $dailyByProject[$day][$key] = ($dailyByProject[$day][$key] ?? 0) + 1;
        }

        arsort($projectTotals);
        $topKeys = array_slice(array_keys($projectTotals), 0, 5);
        $hasOthers = count($projectTotals) > 5;

        $series = array_map(fn (string $key): string => $projectLabels[$key], $topKeys);
        if ($hasOthers) {
            $series[] = 'Lainnya';
        }

        $chart = [];
        for ($i = 6; $i >= 0; $i--) {
            $dayCarbon = $now->copy()->subDays($i);
            $dayKey = $dayCarbon->format('Y-m-d');
            $dayName = self::DAY_NAMES_ID[$dayCarbon->dayOfWeek];
            $entry = [
                'date' => $dayKey,
                'label' => "{$dayName}, {$dayCarbon->day}",
            ];

            $othersCount = 0;
            foreach ($dailyByProject[$dayKey] ?? [] as $projKey => $count) {
                if (in_array($projKey, $topKeys, true)) {
                    $entry[$projectLabels[$projKey]] = $count;
                } else {
                    $othersCount += $count;
                }
            }

            foreach ($series as $label) {
                if ($label === 'Lainnya') {
                    $entry['Lainnya'] = $othersCount;
                } else {
                    $entry[$label] ??= 0;
                }
            }

            $chart[] = $entry;
        }

        $lateItems = Delivery::query()
            ->late($now)
            ->orderBy('estimasi')
            ->orderBy('id')
            ->limit(5)
            ->get();

        $recentItems = Delivery::query()
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->limit(5)
            ->get();

        return response()->json([
            'date' => $today,
            'counts' => [
                'total' => $total,
                'deliver' => $deliver,
                'delivered' => $delivered,
                'terlambat' => $terlambat,
            ],
            'series' => $series,
            'chart' => $chart,
            'late_items' => DeliveryResource::collection($lateItems)->resolve(),
            'recent_items' => DeliveryResource::collection($recentItems)->resolve(),
        ]);
    }

    public function tv(): JsonResponse
    {
        $now = now('Asia/Jakarta');
        $today = $now->format('Y-m-d');

        $deliverItems = Delivery::query()
            ->where('status', Delivery::STATUS_DELIVER)
            ->orderByRaw('CASE WHEN DATE(estimasi) < ? THEN 0 ELSE 1 END', [$today])
            ->orderBy('estimasi')
            ->orderBy('id')
            ->get();

        $lateCount = $deliverItems->filter(fn (Delivery $item): bool => $item->isLate($now))->count();

        $deliveredItems = Delivery::query()
            ->deliveredWithinDays(3, $now)
            ->orderByDesc('delivered_at')
            ->orderByDesc('id')
            ->get();

        return response()->json([
            'generated_at' => $now->toIso8601String(),
            'interval_seconds' => 15,
            'deliver' => [
                'count' => $deliverItems->count(),
                'late_count' => $lateCount,
                'items' => TvDeliveryResource::collection($deliverItems)->resolve(),
            ],
            'delivered' => [
                'count' => $deliveredItems->count(),
                'window_days' => 3,
                'items' => TvDeliveryResource::collection($deliveredItems)->resolve(),
            ],
        ]);
    }
}
