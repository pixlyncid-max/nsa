# Dokumentasi Integrasi YoastSEO.js & Laravel SEO (NSA)

Dokumentasi teknis dan panduan operasional integrasi **YoastSEO.js (`yoastseo` v3.7.0)** dan **Laravel SEO (`ralphjsmit/laravel-seo` v1.8+)** pada CMS Admin & Superadmin website **Nusantara Sustainable Aquatic (https://nsa.or.id)**.

---

## 1. Ringkasan Arsitektur

- **Scope CMS**: Fitur analisis SEO & Keterbacaan hanya dimuat pada dashboard **Admin** dan **Superadmin** (`/admin/pos`, `/admin/artikel`) dan di-code-split menggunakan `React.lazy` + dynamic import `yoastseo` agar tidak membebani bundle halaman publik.
- **Single Source of Metadata**:
  - Model `App\Models\Post` menggunakan trait `RalphJSmit\Laravel\SEO\Support\HasSEO`, method `getDynamicSEOData(): SEOData`, serta sinkronisasi ke tabel morph `seo` melalui `syncLaravelSeo()`.
  - Controller publik (`App\Http\Controllers\Public\PostController`) meneruskan seluruh metadata (Title, Meta Description, Canonical, Robots, Open Graph, Twitter Card, `NewsArticle`/`Article`/`BlogPosting`, `BreadcrumbList`, `Organization`, `hreflang`) ke `resources/views/app.blade.php` sehingga tersedia pada **HTML response awal** tanpa duplikasi tag.
- **Timezone & Bahasa**:
  - Default timezone: `Asia/Makassar` (`+08:00` WITA).
  - Bahasa utama: `id-ID` (menggunakan `IndonesianResearcher` dari `yoastseo`).
  - Bahasa sekunder: `en` (menggunakan `EnglishResearcher` dari `yoastseo`).

---

## 2. Database & Migration

Migration yang ditambahkan bersifat *backward-compatible* (semua kolom baru `nullable` atau memiliki default aman):

1. `database/migrations/2026_12_24_170214_create_seo_table.php` (tabel morph `seo` milik `ralphjsmit/laravel-seo`).
2. `database/migrations/2026_12_24_170500_add_yoast_seo_fields_to_posts_table.php`:
   - `focus_keyphrase`, `related_keyphrases` (JSON)
   - `canonical_url`, `seo_image`
   - `og_title`, `og_description`, `og_image`
   - `twitter_title`, `twitter_description`, `twitter_image`
   - `robots_index` (default `true`), `robots_follow` (default `true`), `robots_advanced`
   - `schema_type`, `breadcrumb_title`
   - `seo_status`, `seo_score`, `readability_status`, `readability_score`, `seo_analyzed_at`, `seo_analyzer_version`

---

## 3. Dukungan YoastSEO.js v3.7.0 & Penyesuaian Bahasa Indonesia

### Assessment Asli YoastSEO.js (`SeoAssessor` & `ContentAssessor`)
- **SEO**: `keyphraseInSEOTitle`, `introductionKeyword`, `slugKeyword`, `metaDescriptionKeyword`, `subheadingsKeyword`, `keyphraseDensity`, `keyphraseLength`, `titleWidth`, `metaDescriptionLength`, `textLength`, `internalLinks`, `externalLinks`, `images`, `altTextLength`, `duplicateAltText`, `redundantPhraseInAltText`, `nonDescriptiveAltText`, `keyphraseStuffingInAltText`, `textCompetingLinks`, `functionWordsInKeyphrase`, `singleH1`.
- **Keterbacaan (`IndonesianResearcher`)**: `textSentenceLength`, `textParagraphTooLong`, `subheadingsTooLong`, `passiveVoice` (berbasis `isPassiveSentence.js` Indonesia), `textTransitionWords` (berbasis `transitionWords.js` Indonesia), `sentenceBeginnings`, `textPresence`.

### Pemeriksaan Custom & Database
- **Custom SEO Check**: `customKeyphraseDistribution` (memeriksa sebaran frasa kunci pada sepertiga awal, tengah, dan akhir tulisan).
- **Database Check**: `previouslyUsedKeyphrase` melalui endpoint `POST /admin/pos/cek-keyphrase` (mengecualikan ID pos yang sedang diedit).

### Tidak Didukung Bahasa Indonesia (`Unsupported`)
- **Flesch Reading Ease**: `IndonesianResearcher` menonaktifkan `getFleschReadingScore` karena rumus Flesch dirancang untuk suku kata Bahasa Inggris. Panel menampilkannya sebagai **Tidak tersedia (`gray`)** tanpa memberi penalti pada skor keseluruhan.

---

## 4. Panduan Penggunaan untuk Admin & Superadmin

1. Buka menu **Berita & Artikel** (`/admin/pos`) -> klik **Tulis Pos Baru** atau **Edit** pada pos yang sudah ada.
2. Tulis **Judul Publikasi**, **Ringkasan**, dan **Isi Berita / Artikel** pada editor.
3. Buka panel **Analisis SEO & Keterbacaan** di bawah editor:
   - **Tab SEO**: Isi **Focus Keyphrase** (contoh: `budidaya ikan air tawar`), atur **SEO Title**, **Slug**, **Meta Description**, lihat **Pratinjau Google Search** (Desktop & Mobile), isi **Alt Text Foto Sampul**, dan periksa accordion hasil analisis (Merah, Oranye, Hijau, Abu-abu).
   - **Tab Keterbacaan**: Pantau jumlah kata, estimasi waktu baca, panjang kalimat/paragraf, kalimat pasif, kata transisi, dan distribusi subjudul.
   - **Tab Media Sosial**: Atur judul, deskripsi, dan gambar khusus untuk WhatsApp, Facebook, LinkedIn, serta X / Twitter (fallback otomatis ke foto sampul jika dikosongkan).
   - **Tab Schema**: Pilih `NewsArticle` (berita), `Article` (artikel), atau `BlogPosting`, lalu salin atau uji JSON-LD di Google Rich Results Test.
   - **Tab Google News**: Periksa kelayakan teknis berita dan status masuk `/news-sitemap.xml` (berita publik berusia <= 48 jam).
   - **Tab Lanjutan**: Atur `index`/`follow`, `Canonical URL Override`, `robots_advanced`, dan `Judul Breadcrumb`.
4. Simpan atau terbitkan konten. Skor SEO dan Keterbacaan tersimpan otomatis untuk ditampilkan pada tabel daftar pos (`/admin/pos`).

---

## 5. Panduan Deployment ke Hostinger

1. Build aset frontend di lokal atau CI:
   ```bash
   npm run build
   ```
2. Upload perubahan kode beserta folder `public/build/` ke server Hostinger.
3. Jalankan perintah berikut di server (SSH Hostinger):
   ```bash
   php artisan migrate --force
   php artisan config:cache
   php artisan route:cache
   php artisan view:cache
   ```
4. Verifikasi `/news-sitemap.xml`, `/sitemap_index.xml`, dan satu halaman berita publik (View Source) untuk memastikan metadata server-side dan JSON-LD tampil normal.

---

## 6. Panduan Rollback

Jika perlu membatalkan perubahan database tanpa menghapus data pos existing:

```bash
php artisan migrate:rollback --step=2
```

Perintah tersebut hanya menghapus kolom SEO baru pada tabel `posts` dan tabel `seo`, tanpa menghapus data berita/artikel yang sudah ada.
