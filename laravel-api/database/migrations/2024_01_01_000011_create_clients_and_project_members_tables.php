<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('clients', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('slug')->unique();
            $table->string('company_email')->nullable();
            $table->string('phone', 50)->nullable();
            $table->string('website')->nullable();
            $table->enum('status', ['ACTIVE', 'INACTIVE', 'ARCHIVED'])->default('ACTIVE');
            $table->json('metadata')->nullable();
            $table->timestamps();

            $table->index(['status', 'name']);
        });

        Schema::create('client_users', function (Blueprint $table) {
            $table->id();
            $table->foreignId('client_id')->constrained('clients')->cascadeOnDelete();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->enum('role', ['OWNER', 'REVIEWER', 'VIEWER'])->default('REVIEWER');
            $table->boolean('is_primary')->default(false);
            $table->timestamps();

            $table->unique(['client_id', 'user_id']);
            $table->index(['user_id', 'role']);
        });

        Schema::table('projects', function (Blueprint $table) {
            $table->foreignId('client_id')->nullable()->after('designer_id')->constrained('clients')->nullOnDelete();
            $table->index(['client_id', 'status']);
        });

        Schema::create('project_members', function (Blueprint $table) {
            $table->id();
            $table->foreignId('project_id')->constrained('projects')->cascadeOnDelete();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->enum('role', ['LEAD', 'DESIGNER', 'REVIEWER', 'CLIENT'])->default('REVIEWER');
            $table->timestamp('joined_at')->useCurrent();
            $table->timestamps();

            $table->unique(['project_id', 'user_id']);
            $table->index(['user_id', 'role']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('project_members');

        Schema::table('projects', function (Blueprint $table) {
            $table->dropForeign(['client_id']);
            $table->dropIndex(['client_id', 'status']);
            $table->dropColumn('client_id');
        });

        Schema::dropIfExists('client_users');
        Schema::dropIfExists('clients');
    }
};
