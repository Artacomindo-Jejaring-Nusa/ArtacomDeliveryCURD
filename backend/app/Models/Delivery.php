<?php

namespace App\Models;

use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Delivery extends Model
{
    use HasFactory;
    use SoftDeletes;

    public const STATUS_DELIVER = 'DELIVER';

    public const STATUS_DELIVERED = 'DELIVERED';

    protected $fillable = [
        'reference_no',
        'project',
        'resi_no',
        'estimasi',
        'tujuan',
        'pic',
        'shipping_cost',
        'status',
        'keterangan',
        'delivered_at',
    ];

    protected function casts(): array
    {
        return [
            'estimasi' => 'date:Y-m-d',
            'shipping_cost' => 'decimal:2',
            'delivered_at' => 'datetime',
        ];
    }

    /**
     * Determine whether the delivery is past its estimated arrival date while still in DELIVER status.
     */
    public function isLate(?CarbonInterface $referenceDate = null): bool
    {
        if ($this->status !== self::STATUS_DELIVER || $this->estimasi === null) {
            return false;
        }

        $today = ($referenceDate ?? now('Asia/Jakarta'))->format('Y-m-d');

        return $this->estimasi->format('Y-m-d') < $today;
    }

    public function getIsLateAttribute(): bool
    {
        return $this->isLate();
    }

    public function scopeLate(Builder $query, ?CarbonInterface $referenceDate = null): Builder
    {
        $today = ($referenceDate ?? now('Asia/Jakarta'))->format('Y-m-d');

        return $query->where('status', self::STATUS_DELIVER)
            ->whereDate('estimasi', '<', $today);
    }

    public function scopeDeliveredWithinDays(Builder $query, int $days = 3, ?CarbonInterface $referenceDate = null): Builder
    {
        $cutoff = ($referenceDate ?? now('Asia/Jakarta'))->copy()->subDays($days);

        return $query->where('status', self::STATUS_DELIVERED)
            ->where('delivered_at', '>=', $cutoff);
    }
}
