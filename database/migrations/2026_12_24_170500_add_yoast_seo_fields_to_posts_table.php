<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('posts', function (Blueprint $table) {
            if (! Schema::hasColumn('posts', 'focus_keyphrase')) {
                $table->string('focus_keyphrase', 255)->nullable()->after('tags');
            }
            if (! Schema::hasColumn('posts', 'related_keyphrases')) {
                $table->json('related_keyphrases')->nullable()->after('focus_keyphrase');
            }
            if (! Schema::hasColumn('posts', 'canonical_url')) {
                $table->string('canonical_url', 500)->nullable()->after('slug');
            }
            if (! Schema::hasColumn('posts', 'seo_image')) {
                $table->string('seo_image', 500)->nullable()->after('cover_credit');
            }
            if (! Schema::hasColumn('posts', 'og_title')) {
                $table->string('og_title', 255)->nullable()->after('seo_image');
            }
            if (! Schema::hasColumn('posts', 'og_description')) {
                $table->string('og_description', 500)->nullable()->after('og_title');
            }
            if (! Schema::hasColumn('posts', 'og_image')) {
                $table->string('og_image', 500)->nullable()->after('og_description');
            }
            if (! Schema::hasColumn('posts', 'twitter_title')) {
                $table->string('twitter_title', 255)->nullable()->after('og_image');
            }
            if (! Schema::hasColumn('posts', 'twitter_description')) {
                $table->string('twitter_description', 500)->nullable()->after('twitter_title');
            }
            if (! Schema::hasColumn('posts', 'twitter_image')) {
                $table->string('twitter_image', 500)->nullable()->after('twitter_description');
            }
            if (! Schema::hasColumn('posts', 'robots_index')) {
                $table->boolean('robots_index')->default(true)->after('twitter_image');
            }
            if (! Schema::hasColumn('posts', 'robots_follow')) {
                $table->boolean('robots_follow')->default(true)->after('robots_index');
            }
            if (! Schema::hasColumn('posts', 'robots_advanced')) {
                $table->string('robots_advanced', 255)->nullable()->after('robots_follow');
            }
            if (! Schema::hasColumn('posts', 'schema_type')) {
                $table->string('schema_type', 50)->nullable()->after('robots_advanced');
            }
            if (! Schema::hasColumn('posts', 'breadcrumb_title')) {
                $table->string('breadcrumb_title', 255)->nullable()->after('schema_type');
            }
            if (! Schema::hasColumn('posts', 'seo_status')) {
                $table->string('seo_status', 20)->nullable()->index()->after('breadcrumb_title');
            }
            if (! Schema::hasColumn('posts', 'seo_score')) {
                $table->unsignedTinyInteger('seo_score')->nullable()->after('seo_status');
            }
            if (! Schema::hasColumn('posts', 'readability_status')) {
                $table->string('readability_status', 20)->nullable()->index()->after('seo_score');
            }
            if (! Schema::hasColumn('posts', 'readability_score')) {
                $table->unsignedTinyInteger('readability_score')->nullable()->after('readability_status');
            }
            if (! Schema::hasColumn('posts', 'seo_analyzed_at')) {
                $table->timestamp('seo_analyzed_at')->nullable()->after('readability_score');
            }
            if (! Schema::hasColumn('posts', 'seo_analyzer_version')) {
                $table->string('seo_analyzer_version', 32)->nullable()->after('seo_analyzed_at');
            }
        });
    }

    public function down(): void
    {
        Schema::table('posts', function (Blueprint $table) {
            $columns = array_filter([
                'focus_keyphrase',
                'related_keyphrases',
                'canonical_url',
                'seo_image',
                'og_title',
                'og_description',
                'og_image',
                'twitter_title',
                'twitter_description',
                'twitter_image',
                'robots_index',
                'robots_follow',
                'robots_advanced',
                'schema_type',
                'breadcrumb_title',
                'seo_status',
                'seo_score',
                'readability_status',
                'readability_score',
                'seo_analyzed_at',
                'seo_analyzer_version',
            ], fn (string $col) => Schema::hasColumn('posts', $col));

            if ($columns !== []) {
                $table->dropColumn($columns);
            }
        });
    }
};
