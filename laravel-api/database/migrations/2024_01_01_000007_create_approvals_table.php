<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Per-version approval record — one row per (design_id, version, user_id)
        Schema::create('approvals', function (Blueprint $table) {
            $table->id();
            $table->foreignId('design_id')->constrained()->cascadeOnDelete();
            $table->unsignedInteger('version');
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->enum('decision', ['APPROVED', 'REJECTED', 'REVISION_REQUESTED']);
            $table->text('note')->nullable();
            $table->timestamps();

            $table->unique(['design_id', 'version', 'user_id']);
            $table->index(['design_id', 'version']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('approvals');
    }
};
