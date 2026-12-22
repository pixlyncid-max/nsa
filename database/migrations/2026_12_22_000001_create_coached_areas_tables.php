<?php

use App\Enums\CoachedAreaStatus;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('coached_areas', function (Blueprint $table) {
            $table->id();
            $table->string('title');
            $table->string('slug')->unique();
            $table->text('summary')->nullable();
            $table->longText('description')->nullable();
            $table->unsignedBigInteger('province_id')->nullable()->index();
            $table->unsignedBigInteger('regency_id')->nullable()->index();
            $table->unsignedBigInteger('district_id')->nullable()->index();
            $table->unsignedBigInteger('village_id')->nullable()->index();
            $table->unsignedTinyInteger('progress_percent')->default(0);
            $table->string('status')->default(CoachedAreaStatus::Planned->value)->index();
            $table->string('cover')->nullable();
            $table->boolean('is_published')->default(false)->index();
            $table->timestamps();

            $table->foreign('province_id')->references('id')->on('provinces')->nullOnDelete();
            $table->foreign('regency_id')->references('id')->on('regencies')->nullOnDelete();
            $table->foreign('district_id')->references('id')->on('districts')->nullOnDelete();
            $table->foreign('village_id')->references('id')->on('villages')->nullOnDelete();
        });

        Schema::create('coached_area_updates', function (Blueprint $table) {
            $table->id();
            $table->foreignId('coached_area_id')->constrained('coached_areas')->cascadeOnDelete();
            $table->date('date')->index();
            $table->string('title');
            $table->text('note')->nullable();
            $table->unsignedTinyInteger('percent')->default(0);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('coached_area_updates');
        Schema::dropIfExists('coached_areas');
    }
};
