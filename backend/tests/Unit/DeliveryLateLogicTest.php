<?php

namespace Tests\Unit;

use App\Models\Delivery;
use Carbon\Carbon;
use Tests\TestCase;

class DeliveryLateLogicTest extends TestCase
{
    public function test_deliver_before_today_jakarta_is_late(): void
    {
        $now = Carbon::create(2026, 12, 16, 9, 0, 0, 'Asia/Jakarta');

        $delivery = new Delivery([
            'status' => Delivery::STATUS_DELIVER,
            'estimasi' => '2026-12-15',
        ]);

        $this->assertTrue($delivery->isLate($now));
    }

    public function test_deliver_on_today_jakarta_is_not_late(): void
    {
        $now = Carbon::create(2026, 12, 16, 23, 59, 0, 'Asia/Jakarta');

        $delivery = new Delivery([
            'status' => Delivery::STATUS_DELIVER,
            'estimasi' => '2026-12-16',
        ]);

        $this->assertFalse($delivery->isLate($now));
    }

    public function test_delivered_before_today_is_never_late(): void
    {
        $now = Carbon::create(2026, 12, 16, 9, 0, 0, 'Asia/Jakarta');

        $delivery = new Delivery([
            'status' => Delivery::STATUS_DELIVERED,
            'estimasi' => '2026-12-10',
        ]);

        $this->assertFalse($delivery->isLate($now));
    }
}
