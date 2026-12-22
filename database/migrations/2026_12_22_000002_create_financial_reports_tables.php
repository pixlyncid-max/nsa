<?php

use App\Enums\FinancialReportAccessStatus;
use App\Enums\FinancialReportType;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('financial_reports', function (Blueprint $table) {
            $table->id();
            $table->string('title');
            $table->string('slug')->unique();
            $table->string('type')->default(FinancialReportType::Ringkas->value)->index();
            $table->string('period')->index();
            $table->text('summary')->nullable();
            $table->string('file_path');
            $table->boolean('is_published')->default(false)->index();
            $table->timestamp('published_at')->nullable()->index();
            $table->timestamps();
        });

        Schema::create('financial_report_access_requests', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->string('status')->default(FinancialReportAccessStatus::Pending->value)->index();
            $table->text('reason');
            $table->foreignId('reviewed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('reviewed_at')->nullable();
            $table->timestamp('expires_at')->nullable()->index();
            $table->text('admin_note')->nullable();
            // Menjamin maksimal satu permintaan aktif (pending / approved belum kedaluwarsa) per user.
            $table->unsignedBigInteger('active_lock_user_id')->nullable()->unique();
            $table->timestamps();

            $table->index(['user_id', 'status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('financial_report_access_requests');
        Schema::dropIfExists('financial_reports');
    }
};
