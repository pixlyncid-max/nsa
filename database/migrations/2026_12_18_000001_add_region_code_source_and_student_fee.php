<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('member_applications', function (Blueprint $table) {
            if (! Schema::hasColumn('member_applications', 'region_code_source')) {
                $table->string('region_code_source', 20)->default('domicile')->after('membership_tier');
            }
        });

        Schema::table('membership_fee_items', function (Blueprint $table) {
            if (! Schema::hasColumn('membership_fee_items', 'student_amount')) {
                $table->decimal('student_amount', 12, 2)->nullable()->after('amount');
            }
        });
    }

    public function down(): void
    {
        Schema::table('member_applications', function (Blueprint $table) {
            if (Schema::hasColumn('member_applications', 'region_code_source')) {
                $table->dropColumn('region_code_source');
            }
        });

        Schema::table('membership_fee_items', function (Blueprint $table) {
            if (Schema::hasColumn('membership_fee_items', 'student_amount')) {
                $table->dropColumn('student_amount');
            }
        });
    }
};
