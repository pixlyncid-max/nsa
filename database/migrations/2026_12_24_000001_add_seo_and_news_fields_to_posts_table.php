<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('posts', function (Blueprint $table) {
            if (! Schema::hasColumn('posts', 'seo_title')) {
                $table->string('seo_title', 255)->nullable()->after('title');
            }
            if (! Schema::hasColumn('posts', 'meta_description')) {
                $table->string('meta_description', 500)->nullable()->after('excerpt');
            }
            if (! Schema::hasColumn('posts', 'tags')) {
                $table->string('tags', 500)->nullable()->after('category_id');
            }
            if (! Schema::hasColumn('posts', 'content_language')) {
                $table->string('content_language', 10)->default('id')->after('type');
            }
            if (! Schema::hasColumn('posts', 'cover_alt')) {
                $table->string('cover_alt', 255)->nullable()->after('cover');
            }
            if (! Schema::hasColumn('posts', 'cover_caption')) {
                $table->string('cover_caption', 500)->nullable()->after('cover_alt');
            }
            if (! Schema::hasColumn('posts', 'cover_credit')) {
                $table->string('cover_credit', 255)->nullable()->after('cover_caption');
            }
            if (! Schema::hasColumn('posts', 'source_name')) {
                $table->string('source_name', 255)->nullable()->after('publisher_name');
            }
            if (! Schema::hasColumn('posts', 'source_url')) {
                $table->string('source_url', 500)->nullable()->after('source_name');
            }
        });
    }

    public function down(): void
    {
        Schema::table('posts', function (Blueprint $table) {
            $columns = array_filter([
                'seo_title',
                'meta_description',
                'tags',
                'content_language',
                'cover_alt',
                'cover_caption',
                'cover_credit',
                'source_name',
                'source_url',
            ], fn (string $col) => Schema::hasColumn('posts', $col));

            if ($columns !== []) {
                $table->dropColumn($columns);
            }
        });
    }
};
