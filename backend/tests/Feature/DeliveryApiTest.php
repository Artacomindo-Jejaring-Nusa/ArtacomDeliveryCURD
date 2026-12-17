<?php

namespace Tests\Feature;

use App\Models\Delivery;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DeliveryApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Carbon::setTestNow(Carbon::create(2026, 12, 16, 14, 30, 0, 'Asia/Jakarta'));
    }

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }

    public function test_health_endpoint_returns_ok(): void
    {
        $this->getJson('/api/health')
            ->assertOk()
            ->assertJson([
                'status' => 'ok',
                'database' => 'ok',
            ]);
    }

    public function test_create_delivery_trims_fields_and_defaults_to_deliver(): void
    {
        $response = $this->postJson('/api/deliveries', [
            'reference_no' => '  SPK-261216-001  ',
            'project' => '  Alfa  ',
            'resi_no' => '  JNE001  ',
            'estimasi' => '2026-12-18',
            'tujuan' => '  Bekasi  ',
            'pic' => '  Budi Santoso  ',
            'shipping_cost' => 150000,
            'keterangan' => '  Catatan tes  ',
        ]);

        $response->assertCreated()
            ->assertJson([
                'reference_no' => 'SPK-261216-001',
                'project' => 'Alfa',
                'resi_no' => 'JNE001',
                'estimasi' => '2026-12-18',
                'tujuan' => 'Bekasi',
                'pic' => 'Budi Santoso',
                'shipping_cost' => 150000,
                'status' => 'DELIVER',
                'is_late' => false,
                'keterangan' => 'Catatan tes',
                'delivered_at' => null,
            ]);
    }

    public function test_reference_no_is_optional_and_multiple_empty_references_are_allowed(): void
    {
        $this->postJson('/api/deliveries', [
            'reference_no' => '',
            'project' => 'Alfa',
            'resi_no' => 'JNE-OPT-1',
            'estimasi' => '2026-12-18',
            'tujuan' => 'Bekasi',
        ])->assertCreated()
            ->assertJsonPath('reference_no', null)
            ->assertJsonPath('shipping_cost', null);

        $this->postJson('/api/deliveries', [
            'project' => 'FTTH',
            'resi_no' => 'JNE-OPT-2',
            'estimasi' => '2026-12-19',
            'tujuan' => 'Bandung',
            'shipping_cost' => 275000,
        ])->assertCreated()
            ->assertJsonPath('reference_no', null)
            ->assertJsonPath('shipping_cost', 275000);
    }

    public function test_validation_returns_422_with_standard_error_shape(): void
    {
        Delivery::create([
            'reference_no' => 'SPK-DUP-001',
            'project' => 'Alfa',
            'resi_no' => 'JNE111',
            'estimasi' => '2026-12-17',
            'tujuan' => 'Bandung',
            'status' => 'DELIVER',
        ]);

        $this->postJson('/api/deliveries', [
            'reference_no' => 'SPK-DUP-001',
            'project' => '',
            'resi_no' => '',
            'estimasi' => 'invalid-date',
            'tujuan' => '',
        ])->assertStatus(422)
            ->assertJsonPath('message', 'Data tidak valid.')
            ->assertJsonStructure([
                'message',
                'errors' => ['reference_no', 'project', 'resi_no', 'estimasi', 'tujuan'],
            ]);
    }

    public function test_list_deliveries_supports_search_filters_and_pagination(): void
    {
        for ($i = 1; $i <= 10; $i++) {
            Delivery::create([
                'reference_no' => sprintf('SPK-261216-%03d', $i),
                'project' => $i % 2 === 0 ? 'Alfa' : 'FTTH',
                'resi_no' => sprintf('RESI-%03d', $i),
                'estimasi' => $i === 1 ? '2026-12-14' : '2026-12-20',
                'tujuan' => $i === 2 ? 'Surabaya' : 'Jakarta',
                'status' => $i === 3 ? 'DELIVERED' : 'DELIVER',
                'delivered_at' => $i === 3 ? now('Asia/Jakarta') : null,
            ]);
        }

        $this->getJson('/api/deliveries')
            ->assertOk()
            ->assertJsonCount(8, 'data')
            ->assertJsonPath('meta.total', 10)
            ->assertJsonPath('meta.per_page', 8)
            ->assertJsonPath('meta.last_page', 2);

        $this->getJson('/api/deliveries?search=Surabaya')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.reference_no', 'SPK-261216-002');

        $this->getJson('/api/deliveries?project=alfa')
            ->assertOk()
            ->assertJsonPath('meta.total', 5);

        $this->getJson('/api/deliveries?status=terlambat')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.reference_no', 'SPK-261216-001')
            ->assertJsonPath('data.0.is_late', true);
    }

    public function test_show_update_mark_delivered_and_not_found(): void
    {
        $delivery = Delivery::create([
            'reference_no' => 'SPK-261216-100',
            'project' => 'Alfa',
            'resi_no' => 'JNE100',
            'estimasi' => '2026-12-20',
            'tujuan' => 'Semarang',
            'status' => 'DELIVER',
        ]);

        $this->getJson("/api/deliveries/{$delivery->id}")
            ->assertOk()
            ->assertJsonPath('reference_no', 'SPK-261216-100');

        $this->getJson('/api/deliveries/999999')->assertNotFound();

        $this->patchJson("/api/deliveries/{$delivery->id}/delivered")
            ->assertOk()
            ->assertJsonPath('status', 'DELIVERED');

        $this->assertNotNull($delivery->fresh()->delivered_at);

        $this->putJson("/api/deliveries/{$delivery->id}", [
            'reference_no' => 'SPK-261216-100',
            'project' => 'FTTH',
            'resi_no' => 'JNE100-REV',
            'estimasi' => '2026-12-22',
            'tujuan' => 'Semarang',
            'status' => 'DELIVER',
            'keterangan' => 'Dikembalikan ke deliver',
        ])->assertOk()
            ->assertJsonPath('status', 'DELIVER')
            ->assertJsonPath('delivered_at', null);
    }

    public function test_soft_delete_hides_record_and_allows_reference_no_reuse(): void
    {
        $delivery = Delivery::create([
            'reference_no' => 'SPK-REUSE-001',
            'project' => 'Alfa',
            'resi_no' => 'JNE500',
            'estimasi' => '2026-12-20',
            'tujuan' => 'Depok',
            'status' => 'DELIVER',
        ]);

        $this->deleteJson("/api/deliveries/{$delivery->id}")
            ->assertNoContent();

        $this->deleteJson("/api/deliveries/{$delivery->id}")
            ->assertNoContent();

        $this->getJson("/api/deliveries/{$delivery->id}")->assertNotFound();
        $this->getJson('/api/deliveries')->assertOk()->assertJsonCount(0, 'data');

        $this->postJson('/api/deliveries', [
            'reference_no' => 'SPK-REUSE-001',
            'project' => 'Alfa',
            'resi_no' => 'JNE501',
            'estimasi' => '2026-12-21',
            'tujuan' => 'Depok',
        ])->assertCreated()
            ->assertJsonPath('reference_no', 'SPK-REUSE-001');
    }

    public function test_tv_endpoint_orders_late_first_and_filters_delivered_to_3_days(): void
    {
        Delivery::create([
            'reference_no' => 'SPK-ONTIME',
            'project' => 'Alfa',
            'resi_no' => 'R1',
            'estimasi' => '2026-12-18',
            'tujuan' => 'Bekasi',
            'status' => 'DELIVER',
        ]);

        Delivery::create([
            'reference_no' => 'SPK-LATE',
            'project' => 'FTTH',
            'resi_no' => 'R2',
            'estimasi' => '2026-12-14',
            'tujuan' => 'Bandung',
            'status' => 'DELIVER',
        ]);

        Delivery::create([
            'reference_no' => 'SPK-DELIVERED-RECENT',
            'project' => 'Alfa',
            'resi_no' => 'R3',
            'estimasi' => '2026-12-15',
            'tujuan' => 'Surabaya',
            'status' => 'DELIVERED',
            'delivered_at' => now('Asia/Jakarta')->subDay(),
        ]);

        Delivery::create([
            'reference_no' => 'SPK-DELIVERED-OLD',
            'project' => 'Alfa',
            'resi_no' => 'R4',
            'estimasi' => '2026-12-10',
            'tujuan' => 'Medan',
            'status' => 'DELIVERED',
            'delivered_at' => now('Asia/Jakarta')->subDays(5),
        ]);

        $response = $this->getJson('/api/tv/deliveries')
            ->assertOk()
            ->assertJsonPath('interval_seconds', 15)
            ->assertJsonPath('deliver.count', 2)
            ->assertJsonPath('deliver.late_count', 1)
            ->assertJsonPath('deliver.items.0.reference_no', 'SPK-LATE')
            ->assertJsonPath('deliver.items.1.reference_no', 'SPK-ONTIME')
            ->assertJsonPath('delivered.count', 1)
            ->assertJsonPath('delivered.window_days', 3)
            ->assertJsonPath('delivered.items.0.reference_no', 'SPK-DELIVERED-RECENT');

        $firstDeliver = $response->json('deliver.items.0');
        $this->assertArrayNotHasKey('id', $firstDeliver);
        $this->assertArrayNotHasKey('shipping_cost', $firstDeliver);
        $this->assertArrayHasKey('keterangan', $firstDeliver);
    }

    public function test_summary_endpoint_returns_counts_chart_and_tables(): void
    {
        $projects = ['Alfa', 'FTTH', 'Beta', 'Gamma', 'Delta', 'Epsilon', 'Zeta'];
        foreach ($projects as $idx => $project) {
            Delivery::create([
                'reference_no' => "SPK-SUM-{$idx}",
                'project' => $project,
                'resi_no' => "RESI-{$idx}",
                'estimasi' => $idx === 0 ? '2026-12-14' : '2026-12-20',
                'tujuan' => 'Jakarta',
                'status' => $idx === 1 ? 'DELIVERED' : 'DELIVER',
                'delivered_at' => $idx === 1 ? now('Asia/Jakarta') : null,
            ]);
        }

        $response = $this->getJson('/api/summary')
            ->assertOk()
            ->assertJsonPath('counts.total', 7)
            ->assertJsonPath('counts.deliver', 6)
            ->assertJsonPath('counts.delivered', 1)
            ->assertJsonPath('counts.terlambat', 1)
            ->assertJsonCount(7, 'chart')
            ->assertJsonCount(1, 'late_items')
            ->assertJsonCount(5, 'recent_items');

        $series = $response->json('series');
        $this->assertCount(6, $series);
        $this->assertSame('Lainnya', $series[5]);
    }
}
