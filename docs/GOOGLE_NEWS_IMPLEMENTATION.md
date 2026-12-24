# Laporan Audit & Implementasi Technical SEO + Google News — Nusantara Sustainable Aquatic (NSA)

Tanggal: 24 Desember 2026  
Domain Utama: `https://nsa.or.id`  
Zona Waktu Referensi: `Asia/Makassar` (WITA / UTC+8)

---

## 1. Ringkasan Kondisi Website Sebelum Implementasi

- **Backend & Frontend:** Laravel 12 (PHP 8.2+) dengan Inertia.js v2, React 19, TypeScript, dan Tailwind CSS.
- **Database Berita & Artikel:** Tabel `posts` (`type`: `news` | `article`, `status`: `draft` | `published` | `scheduled`, `published_at`, `cover`, `publisher_name`) dan `post_categories`.
- **Rendering:** Client-side hydration (Inertia React) yang dilengkapi metadata `<head>` server-side (`resources/views/app.blade.php`), JSON-LD awal dari controller, dan fallback `<noscript>` berisi `<h1>`, ringkasan, isi berita, serta tautan internal.
- **SEO Existing:** Sudah tersedia `sitemap_index.xml`, `sitemap.xml`, `sitemap-pages.xml`, `sitemap-posts.xml`, `sitemap-products.xml`, `OpenGraphImageService` (konversi 1200×630 JPEG di `/storage/og-cache/`), normalisasi canonical HTTPS non-www (`LocaleUrl`), serta pemblokiran `/en/...` yang belum diterjemahkan (`noindex, follow`).

---

## 2. Permasalahan yang Ditemukan (Hasil Audit Tahap 1)

| Komponen | Status Awal | Temuan Teknis |
|---|---|---|
| Google News Sitemap (`/news-sitemap.xml`) | **NOT IMPLEMENTED** | Belum ada route, controller, maupun referensi di `robots.txt`. |
| Structured Data `NewsArticle` | **WARNING** | Terjadi duplikasi JSON-LD: `app.blade.php` sudah merender schema server-side, tetapi `Show.tsx` juga merender `<ArticleSchema>` client-side dengan data hardcoded (`NSA Indonesia`, `/images/logo.png`, tanggal non-ISO). Properti `articleSection`, `keywords`, `inLanguage`, `isAccessibleForFree`, `@id`, dan `BreadcrumbList` belum ada. |
| Meta Robots & Google Discover | **WARNING** | Tag `robots` hanya `index, follow` tanpa `max-image-preview:large, max-snippet:-1, max-video-preview:-1`. |
| Open Graph Artikel | **WARNING** | Belum ada `article:published_time`, `article:modified_time`, `article:author`, `article:section`, `article:tag`. `Show.tsx` juga menimpa tag OG client-side dengan URL gambar mentah. |
| `robots.txt` | **WARNING** | Belum mencantumkan `Sitemap: https://nsa.or.id/news-sitemap.xml`. |
| Optimasi Gambar Berita (LCP/CLS) | **WARNING** | Gambar sampul di `Show.tsx` belum memiliki `width`, `height`, dan `fetchPriority="high"`. |
| Dashboard Admin SEO | **NOT IMPLEMENTED** | Belum ada panel SEO & Google News (`seo_title`, `meta_description`, `tags`, `content_language`, `cover_alt`, `cover_caption`, `cover_credit`, `source_name`, `source_url`), preview, dan indikator kesiapan. |
| Core Web Vitals (LCP, INP, CLS) | **NOT VERIFIED** | Pengukuran lapangan / PageSpeed Insights membutuhkan akses domain publik production. |

---

## 3. Daftar Perbaikan yang Dilakukan

1. **Google News Sitemap (`/news-sitemap.xml` & `/news-sitemap-{page}.xml`):**
   - Dihasilkan dinamis dari database hanya untuk `type = news`, status publik (`published` atau `scheduled` yang sudah lewat waktu terbit), dan usia maksimal **48 jam** terakhir.
   - Format tanggal ISO 8601 zona waktu `Asia/Makassar` (`+08:00`), nama publikasi `Nusantara Sustainable Aquatic`, `news:language` berdasarkan bahasa konten (`id` / `en` hanya jika terjemahan lengkap tersedia).
   - Mendukung pemecahan otomatis `<sitemapindex>` bila melebihi 1.000 entri, escaping XML (`ENT_XML1`), `Content-Type: application/xml; charset=UTF-8`, dan `Cache-Control: no-cache, must-revalidate`.
2. **Structured Data `NewsArticle` & `BreadcrumbList`:**
   - Menghapus duplikasi `<ArticleSchema>` dan tag OG ganda di `Show.tsx`.
   - Menambahkan `@id`, `articleSection`, `keywords`, `inLanguage`, `isAccessibleForFree`, atribusi `author` (`Organization` untuk tim redaksi, `Person` untuk penulis individu), `publisher.logo` berdimensi, serta `BreadcrumbList` di `app.blade.php` HTML awal.
3. **Metadata, Open Graph & Robots:**
   - Menambahkan `max-image-preview:large, max-snippet:-1, max-video-preview:-1` pada halaman indexable.
   - Menambahkan `article:published_time`, `article:modified_time`, `article:author`, `article:section`, dan `article:tag`.
   - Menambahkan `Sitemap: https://nsa.or.id/news-sitemap.xml` ke `public/robots.txt`.
4. **Halaman Detail Berita (`Show.tsx`):**
   - Menambahkan `width={1200}`, `height={675}`, `fetchPriority="high"`, `decoding="async"`, `alt`, `<figure>`/`<figcaption>` (caption & kredit foto), `<time dateTime>`, tanggal pembaruan, sumber berita, dan daftar tag.
5. **Integrasi SEO & Google News di Dashboard Admin:**
   - Menambahkan panel lipat **"SEO & Google News"** di `Admin/Posts/Form.tsx` (`PostSeoPanel.tsx`) lengkap dengan generator otomatis, preview Google Search / WhatsApp / Google News, deteksi resolusi gambar (`< 1200px` non-blocking warning), dan checklist kesiapan Hijau/Kuning/Merah.

---

## 4. Daftar File yang Dibuat

- `database/migrations/2026_12_24_000001_add_seo_and_news_fields_to_posts_table.php`
- `resources/js/Components/admin/PostSeoPanel.tsx`
- `tests/Feature/GoogleNewsSeoTest.php`
- `docs/GOOGLE_NEWS_IMPLEMENTATION.md`

---

## 5. Daftar File yang Dimodifikasi

- `app/Models/Post.php`
- `app/Http/Controllers/Public/SitemapController.php`
- `app/Http/Controllers/Public/PostController.php`
- `app/Http/Controllers/Admin/PostController.php`
- `resources/views/app.blade.php`
- `resources/js/Pages/Public/Post/Show.tsx`
- `resources/js/Pages/Admin/Posts/Form.tsx`
- `routes/web.php`
- `public/robots.txt`
- `tests/Feature/TechnicalSeoTest.php`

---

## 6. Perubahan Database

Migration `2026_12_24_000001_add_seo_and_news_fields_to_posts_table.php` menambahkan kolom opsional (backward-compatible) pada tabel `posts`:
- `seo_title` (`VARCHAR(255)`, nullable)
- `meta_description` (`VARCHAR(500)`, nullable)
- `tags` (`VARCHAR(500)`, nullable)
- `content_language` (`VARCHAR(10)`, default `'id'`)
- `cover_alt` (`VARCHAR(255)`, nullable)
- `cover_caption` (`VARCHAR(500)`, nullable)
- `cover_credit` (`VARCHAR(255)`, nullable)
- `source_name` (`VARCHAR(255)`, nullable)
- `source_url` (`VARCHAR(500)`, nullable)

---

## 7. Dependency Tambahan

Tidak ada dependency eksternal tambahan (`composer.json` dan `package.json` tidak berubah).

---

## 8. Hasil Pengujian

- `npx tsc --noEmit`: **PASS** (0 error)
- `npm run build`: **PASS** (Vite build selesai tanpa error)
- `php artisan test tests/Feature/GoogleNewsSeoTest.php tests/Feature/TechnicalSeoTest.php tests/Feature/OpenGraphMetaTest.php`: **PASS** (17 tests, 1177 assertions)
  - Mencakup: empty news sitemap, filter 48 jam, exclusion draft/scheduled/artikel edukasi, penarikan berita ke draft, XML escaping, bilingual `news:language`, `NewsArticle` + `BreadcrumbList` JSON-LD, `article:*` OG tags, `max-image-preview:large`, HTTP 404 untuk slug tidak ada, `robots.txt`, dan penyimpanan field SEO di Admin.

---

## 9. Daftar URL yang Perlu Diperiksa Setelah Deploy

- `https://nsa.or.id/news-sitemap.xml`
- `https://nsa.or.id/sitemap_index.xml`
- `https://nsa.or.id/sitemap.xml`
- `https://nsa.or.id/robots.txt`
- `https://nsa.or.id/berita`
- Salah satu URL detail berita terbaru: `https://nsa.or.id/berita/{slug}`

---

## 10. Permasalahan yang Belum Terselesaikan / Butuh Verifikasi Eksternal

- **Core Web Vitals (LCP, INP, CLS)** dan **Google Rich Results Test / Schema.org Validator / PageSpeed Insights** berstatus **NOT VERIFIED** karena membutuhkan pengujian langsung terhadap server production publik (`https://nsa.or.id`).
- **Kebijakan Editorial & Koreksi Khusus:** Informasi tentang kami, organisasi, kontak, dan privasi sudah tersedia, namun halaman khusus kebijakan editorial & pedoman koreksi berita belum dibuat terpisah (dapat ditambahkan oleh redaksi bila diperlukan).

---

## 11. Panduan Deployment

1. Pull perubahan terbaru ke server production.
2. Jalankan migrasi database: `php artisan migrate --force`.
3. Pastikan symlink storage aktif: `php artisan storage:link`.
4. Jalankan build frontend (`npm run build`) jika tidak menyertakan hasil `public/build`.
5. Bersihkan cache config/route/view: `php artisan optimize:clear && php artisan config:cache && php artisan route:cache && php artisan view:cache`.

---

## 12. Panduan Rollback

1. Kembalikan kode ke commit sebelum implementasi.
2. Jika perlu menurunkan kolom migrasi (opsional, karena kolom baru bersifat nullable dan aman dibiarkan): `php artisan migrate:rollback --step=1`.
3. Jalankan ulang `npm run build` dan `php artisan optimize:clear`.

---

## 13. Panduan Submit Sitemap ke Google Search Console

1. Buka **Google Search Console** untuk properti `https://nsa.or.id`.
2. Masuk ke menu **Sitemaps**.
3. Masukkan `news-sitemap.xml` lalu klik **Submit** (pastikan `sitemap_index.xml` atau `sitemap.xml` juga sudah terdaftar).
4. Periksa status setelah beberapa saat hingga terbaca **Success** dan jumlah URL terdeteksi sesuai berita 48 jam terakhir.
5. Gunakan **URL Inspection** pada satu URL berita baru untuk memverifikasi *Rich Results* (`NewsArticle` & `BreadcrumbList`) dan *Crawlability*.

---

## 14. Panduan Monitoring Google News Setelah Deployment

- Pantau laporan **Sitemaps** di Google Search Console setiap minggu untuk memastikan `news-sitemap.xml` bebas error XML/HTTP.
- Pantau tab **Enhancements / Shopping / NewsArticle** (atau Rich Results) untuk memastikan tidak ada warning pada `author`, `image`, `datePublished`.
- Pastikan setiap berita baru memiliki foto sampul minimal lebar **1200 px** agar berpeluang tampil di **Google Discover**.

---

## Tabel Perbandingan Sebelum dan Sesudah Implementasi

| Fitur | Sebelum | Sesudah |
|---|---|---|
| Google News Sitemap | Tidak ada | `/news-sitemap.xml` dinamis (48 jam, +08:00, max 1000/file, XML valid) |
| Schema `NewsArticle` | Terduplikasi & kurang lengkap | Tunggal di HTML awal + `@id`, `articleSection`, `keywords`, `inLanguage`, `isAccessibleForFree` |
| Schema `BreadcrumbList` | Tidak ada | Tersedia otomatis di setiap halaman detail berita & artikel |
| Meta Robots | `index, follow` | `index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1` |
| Open Graph Artikel | Dasar saja + duplikasi client | Lengkap (`article:published_time`, `modified_time`, `author`, `section`, `tag`) tanpa duplikasi |
| `robots.txt` | Tanpa `news-sitemap.xml` | Mencantumkan `Sitemap: https://nsa.or.id/news-sitemap.xml` |
| Admin Form Berita | Tanpa kontrol SEO & preview | Panel lipat **SEO & Google News** + preview + checklist kesiapan |

---

## Checklist Akhir

| Item | Status | Keterangan |
|---|---|---|
| Google News Sitemap | **PASS** | Teruji di `GoogleNewsSeoTest` |
| Sitemap utama | **PASS** | Teruji di `TechnicalSeoTest` & `OpenGraphMetaTest` |
| NewsArticle Schema | **PASS** | Teruji di `GoogleNewsSeoTest` |
| Organization Schema | **PASS** | Terpasang di `app.blade.php` |
| Breadcrumb Schema | **PASS** | Teruji di `GoogleNewsSeoTest` |
| Robots.txt | **PASS** | Teruji di `GoogleNewsSeoTest` & `TechnicalSeoTest` |
| Canonical URL | **PASS** | Teruji di `TechnicalSeoTest` |
| Dynamic Metadata | **PASS** | Teruji di `GoogleNewsSeoTest` |
| Open Graph | **PASS** | Teruji di `GoogleNewsSeoTest` & `OpenGraphMetaTest` |
| Twitter Cards | **PASS** | Terpasang di `app.blade.php` |
| Google Discover Image Readiness | **PASS** | `max-image-preview:large`, `1200x630` OG, `fetchPriority="high"`, cek resolusi di Admin |
| Author Transparency | **PASS** | Atribusi `Organization` / `Person` sesuai data asli |
| Publisher Transparency | **WARNING** | Halaman Tentang Kami, Organisasi, Kontak & Privasi tersedia; halaman Pedoman Editorial khusus belum dipisah |
| Multilingual SEO | **PASS** | `inLanguage`, `news:language`, `hreflang` kondisional teruji |
| Crawlability | **PASS** | HTML awal + `<noscript>` + `<a href>` pagination |
| Indexability | **PASS** | `200` publik, `404` non-existent, `noindex` halaman privat/untranslated EN |
| Mobile Compatibility | **NOT VERIFIED** | Perlu uji Mobile-Friendly / Lighthouse pada domain live |
| Performance (Core Web Vitals) | **NOT VERIFIED** | Perlu pengukuran PageSpeed Insights pada domain live |
| Dashboard SEO Automation | **PASS** | Panel `PostSeoPanel` terintegrasi & teruji di `GoogleNewsSeoTest` |
