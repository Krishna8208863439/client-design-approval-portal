<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('design_categories', function (Blueprint $table) {
            $table->id();
            $table->string('name', 120)->unique();
            $table->string('slug', 120)->unique();
            $table->string('description')->nullable();
            $table->unsignedInteger('sort_order')->default(0);
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->index(['is_active', 'sort_order']);
        });

        Schema::table('designs', function (Blueprint $table) {
            $table->string('design_code', 64)->nullable()->unique()->after('id');
            $table->foreignId('category_id')->nullable()->after('project_id')->constrained('design_categories')->nullOnDelete();
            $table->unsignedInteger('current_version_number')->default(1)->after('status');

            $table->index(['project_id', 'status']);
            $table->index('category_id');
        });

        Schema::create('design_versions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('design_id')->constrained('designs')->cascadeOnDelete();
            $table->unsignedInteger('version_number');
            $table->string('label', 64)->nullable();
            $table->text('changelog')->nullable();
            $table->foreignId('created_by')->constrained('users')->cascadeOnDelete();
            $table->boolean('is_locked')->default(true);
            $table->timestamp('created_at')->useCurrent();

            $table->unique(['design_id', 'version_number']);
            $table->index(['design_id', 'created_at']);
        });

        Schema::create('design_files', function (Blueprint $table) {
            $table->id();
            $table->foreignId('design_version_id')->constrained('design_versions')->cascadeOnDelete();
            $table->string('original_name');
            $table->string('storage_disk', 50)->default('cloudinary');
            $table->string('storage_path');
            $table->string('url');
            $table->string('mime_type', 120);
            $table->unsignedBigInteger('file_size');
            $table->string('checksum', 128)->nullable();
            $table->boolean('is_primary')->default(false);
            $table->timestamps();

            $table->index(['design_version_id', 'is_primary']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('design_files');
        Schema::dropIfExists('design_versions');

        Schema::table('designs', function (Blueprint $table) {
            $table->dropForeign(['category_id']);
            $table->dropIndex(['project_id', 'status']);
            $table->dropIndex(['category_id']);
            $table->dropUnique(['design_code']);
            $table->dropColumn(['design_code', 'category_id', 'current_version_number']);
        });

        Schema::dropIfExists('design_categories');
    }
};
