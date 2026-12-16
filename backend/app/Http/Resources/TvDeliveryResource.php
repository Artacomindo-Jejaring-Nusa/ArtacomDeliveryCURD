<?php

namespace App\Http\Resources;

use App\Models\Delivery;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Delivery */
class TvDeliveryResource extends JsonResource
{
    public static $wrap = null;

    public function toArray(Request $request): array
    {
        return [
            'reference_no' => $this->reference_no,
            'project' => $this->project,
            'tujuan' => $this->tujuan,
            'resi_no' => $this->resi_no,
            'estimasi' => $this->estimasi?->format('Y-m-d'),
            'is_late' => $this->is_late,
            'keterangan' => $this->keterangan,
        ];
    }
}
