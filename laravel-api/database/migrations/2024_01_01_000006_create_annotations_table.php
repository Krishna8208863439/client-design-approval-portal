<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('annotations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('design_id')->constrained()->cascadeOnDelete();
            $table->foreignId('author_id')->constrained('users')->cascadeOnDelete();
            // Normalised coordinates 0.0–1.0 relative to rendered canvas
            $table->decimal('x', 6, 4);
            $table->decimal('y', 6, 4);
            $table->decimal('width', 6, 4)->default(0);
            $table->decimal('height', 6, 4)->default(0);
            $table->text('content');
            $table->boolean('resolved')->default(false);
            $table->timestamps();

            $table->index(['design_id', 'resolved']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('annotations');
    }
};
