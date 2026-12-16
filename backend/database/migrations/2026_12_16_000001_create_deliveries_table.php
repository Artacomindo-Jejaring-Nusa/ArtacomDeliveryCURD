<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('deliveries', function (Blueprint $table) {
            $table->id();
            $table->string('reference_no', 50);
            $table->string('project', 100);
            $table->string('resi_no', 100);
            $table->date('estimasi');
            $table->string('tujuan', 150);
            $table->enum('status', ['DELIVER', 'DELIVERED'])->default('DELIVER');
            $table->text('keterangan')->nullable();
            $table->dateTime('delivered_at')->nullable();
            $table->timestamps();
            $table->softDeletes();

            $table->string('active_reference_no', 50)
                ->virtualAs('CASE WHEN deleted_at IS NULL THEN reference_no ELSE NULL END');

            $table->unique('active_reference_no', 'deliveries_active_reference_no_unique');
            $table->index('status', 'deliveries_status_index');
            $table->index('estimasi', 'deliveries_estimasi_index');
            $table->index('resi_no', 'deliveries_resi_no_index');
            $table->index('project', 'deliveries_project_index');
            $table->index(['status', 'estimasi'], 'deliveries_status_estimasi_index');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('deliveries');
    }
};
