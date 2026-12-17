<?php

namespace App\Http\Resources;

use App\Models\Delivery;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Delivery */
class DeliveryResource extends JsonResource
{
    public static $wrap = null;

    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'reference_no' => $this->reference_no,
            'project' => $this->project,
            'resi_no' => $this->resi_no,
            'estimasi' => $this->estimasi?->format('Y-m-d'),
            'tujuan' => $this->tujuan,
            'pic' => $this->pic,
            'shipping_cost' => $this->shipping_cost !== null ? (float) $this->shipping_cost : null,
            'status' => $this->status,
            'is_late' => $this->is_late,
            'keterangan' => $this->keterangan,
            'delivered_at' => $this->delivered_at?->setTimezone('Asia/Jakarta')->toIso8601String(),
        ];
    }
}
