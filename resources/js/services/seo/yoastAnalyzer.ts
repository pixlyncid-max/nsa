import {
    buildHtmlForAnalysis,
    extractContentMetrics,
    stripHtmlToText,
} from './contentExtractor';
import { estimateTitlePixels } from './seoMetadata';
import type {
    AssessmentStatus,
    KeyphraseUsageResult,
    SeoAnalysisReport,
    SeoAssessmentItem,
} from './types';

export const ANALYZER_VERSION = 'yoastseo-3.7.0';

export interface AnalyzerInput {
    title: string;
    seoTitle: string;
    slug: string;
    metaDescription: string;
    excerpt: string;
    body: string;
    focusKeyphrase: string;
    relatedKeyphrases: string[];
    contentLanguage: 'id' | 'en';
    coverPreview: string | null;
    coverAlt: string;
    canonicalUrl: string;
    keyphraseUsage: KeyphraseUsageResult;
}

function ratingToStatus(rating: string): AssessmentStatus {
    switch (rating) {
        case 'good':
            return 'green';
        case 'ok':
            return 'orange';
        case 'bad':
            return 'red';
        default:
            return 'gray';
    }
}

function overallScoreToStatus(score: number | null, hasContent: boolean): AssessmentStatus {
    if (!hasContent || score === null || Number.isNaN(score) || score <= 0) {
        return 'gray';
    }
    if (score >= 70) return 'green';
    if (score >= 40) return 'orange';
    return 'red';
}

function mapSeoAssessmentToIndonesian(
    identifier: string,
    status: AssessmentStatus,
    input: AnalyzerInput,
    metrics: ReturnType<typeof extractContentMetrics>,
    rawText: string
): SeoAssessmentItem | null {
    const cleanText = stripHtmlToText(rawText);

    switch (identifier) {
        case 'keyphraseInSEOTitle':
            return {
                id: identifier,
                title: 'Frasa kunci pada SEO Title',
                status,
                source: 'YoastSEO.js',
                description:
                    status === 'green'
                        ? 'Frasa kunci utama sudah muncul di dalam SEO Title.'
                        : 'Frasa kunci utama belum ditemukan secara utuh di dalam SEO Title.',
                actualValue: input.seoTitle || input.title || 'Kosong',
                recommendation:
                    status === 'green'
                        ? 'Pertahankan penempatan frasa kunci di awal judul agar mudah dikenali pembaca.'
                        : 'Masukkan frasa kunci utama ke kolom SEO Title, idealnya di bagian awal judul.',
                targetFieldId: 'seo-title-input',
                targetTab: 'seo',
            };
        case 'introductionKeyword':
            return {
                id: identifier,
                title: 'Frasa kunci di paragraf pembuka',
                status,
                source: 'YoastSEO.js',
                description:
                    status === 'green'
                        ? 'Frasa kunci muncul di paragraf pertama tulisan.'
                        : 'Frasa kunci belum muncul pada paragraf pembuka.',
                recommendation:
                    status === 'green'
                        ? 'Pembaca dan mesin pencari langsung memahami topik utama sejak paragraf pertama.'
                        : 'Sebutkan frasa kunci utama secara alami pada 100 kata pertama atau paragraf pembuka.',
                targetFieldId: 'post-body-editor',
                targetTab: 'seo',
            };
        case 'slugKeyword':
            return {
                id: identifier,
                title: 'Frasa kunci pada slug URL',
                status,
                source: 'YoastSEO.js',
                description:
                    status === 'green'
                        ? 'Sebagian besar atau seluruh frasa kunci sudah ada di slug URL.'
                        : 'Frasa kunci belum tercermin pada slug URL.',
                actualValue: input.slug || '(otomatis dari judul)',
                recommendation:
                    status === 'green'
                        ? 'URL sudah ringkas dan relevan dengan topik.'
                        : 'Sesuaikan slug URL agar mengandung kata kunci utama (gunakan huruf kecil dan tanda hubung).',
                targetFieldId: 'seo-slug-input',
                targetTab: 'seo',
            };
        case 'metaDescriptionKeyword':
            return {
                id: identifier,
                title: 'Frasa kunci di meta description',
                status,
                source: 'YoastSEO.js',
                description:
                    status === 'green'
                        ? 'Frasa kunci utama sudah tercantum dalam meta description.'
                        : 'Meta description belum mengandung frasa kunci utama.',
                recommendation:
                    status === 'green'
                        ? 'Deskripsi penelusuran sudah relevan dengan kata kunci target.'
                        : 'Tambahkan frasa kunci utama ke dalam meta description secara alami.',
                targetFieldId: 'seo-meta-desc',
                targetTab: 'seo',
            };
        case 'subheadingsKeyword':
            return {
                id: identifier,
                title: 'Frasa kunci pada subjudul (H2/H3)',
                status,
                source: 'YoastSEO.js',
                description:
                    status === 'green'
                        ? 'Proporsi subjudul yang memuat frasa kunci sudah sesuai.'
                        : 'Subjudul belum memuat frasa kunci atau belum ada subjudul yang relevan.',
                actualValue: `${metrics.h2Count + metrics.h3Count} subjudul`,
                recommendation:
                    status === 'green'
                        ? 'Struktur subjudul membantu pembaca memindai isi tulisan dengan cepat.'
                        : 'Gunakan frasa kunci atau variasinya pada minimal satu subjudul (H2 atau H3).',
                targetFieldId: 'post-body-editor',
                targetTab: 'seo',
            };
        case 'keyphraseDensity':
            return {
                id: identifier,
                title: 'Kepadatan frasa kunci',
                status,
                source: 'YoastSEO.js',
                description:
                    status === 'green'
                        ? 'Frekuensi kemunculan frasa kunci seimbang dan alami.'
                        : status === 'orange'
                          ? 'Kemunculan frasa kunci sedikit kurang atau sedikit berlebih.'
                          : 'Kepadatan frasa kunci terlalu rendah atau terlalu sering diulang.',
                actualValue: cleanText || undefined,
                recommendation:
                    status === 'green'
                        ? 'Tidak perlu menambah atau mengurangi pengulangan kata kunci.'
                        : 'Jaga kemunculan frasa kunci secara wajar (sekitar 0,5% hingga 2,5% dari total kata).',
                targetFieldId: 'post-body-editor',
                targetTab: 'seo',
            };
        case 'keyphraseLength':
            return {
                id: identifier,
                title: 'Panjang frasa kunci utama',
                status,
                source: 'YoastSEO.js',
                description:
                    status === 'green'
                        ? 'Panjang frasa kunci sudah ideal (1 hingga 4 kata konten).'
                        : 'Frasa kunci terlalu panjang atau kosong.',
                actualValue: input.focusKeyphrase
                    ? `${input.focusKeyphrase.trim().split(/\s+/).length} kata`
                    : 'Kosong',
                recommendation:
                    status === 'green'
                        ? 'Panjang frasa kunci sudah fokus dan mudah ditargetkan.'
                        : 'Gunakan frasa kunci utama sekitar 2 sampai 4 kata yang spesifik, misalnya "budidaya ikan air tawar".',
                targetFieldId: 'seo-focus-keyphrase',
                targetTab: 'seo',
            };
        case 'titleWidth':
            return {
                id: identifier,
                title: 'Lebar SEO Title (pixel)',
                status,
                source: 'YoastSEO.js',
                description:
                    status === 'green'
                        ? 'Lebar SEO Title sesuai untuk ditampilkan utuh di Google Search.'
                        : 'SEO Title terlalu pendek atau terlalu lebar sehingga berisiko terpotong di Google.',
                actualValue: `${estimateTitlePixels(input.seoTitle || input.title)} px (${(input.seoTitle || input.title).length} karakter)`,
                recommendation:
                    status === 'green'
                        ? 'Panjang judul sudah optimal untuk desktop dan mobile.'
                        : 'Sesuaikan panjang SEO Title di kisaran 45 hingga 60 karakter (maksimal sekitar 580 px).',
                targetFieldId: 'seo-title-input',
                targetTab: 'seo',
            };
        case 'metaDescriptionLength':
            return {
                id: identifier,
                title: 'Panjang meta description',
                status,
                source: 'YoastSEO.js',
                description:
                    status === 'green'
                        ? 'Panjang meta description sudah ideal untuk cuplikan pencarian.'
                        : 'Meta description terlalu pendek, kosong, atau melebihi batas tampilan.',
                actualValue: `${(input.metaDescription || '').trim().length} karakter`,
                recommendation:
                    status === 'green'
                        ? 'Panjang deskripsi sudah pas untuk tampil rapi di Google Search.'
                        : 'Tulis meta description antara 120 hingga 155 karakter yang merangkum inti berita.',
                targetFieldId: 'seo-meta-desc',
                targetTab: 'seo',
            };
        case 'textLength':
            return {
                id: identifier,
                title: 'Panjang teks konten',
                status,
                source: 'YoastSEO.js',
                description:
                    status === 'green'
                        ? 'Jumlah kata mencukupi untuk memberikan informasi yang mendalam.'
                        : 'Jumlah kata masih terlalu sedikit.',
                actualValue: `${metrics.wordCount} kata`,
                recommendation:
                    status === 'green'
                        ? 'Panjang konten sudah memadai.'
                        : 'Tambahkan pembahasan yang informatif hingga minimal 300 kata.',
                targetFieldId: 'post-body-editor',
                targetTab: 'seo',
            };
        case 'internalLinks':
            return {
                id: identifier,
                title: 'Tautan internal (ke halaman NSA)',
                status,
                source: 'YoastSEO.js',
                description:
                    status === 'green'
                        ? 'Artikel sudah memiliki tautan ke halaman lain di website NSA.'
                        : 'Belum ada tautan internal ke halaman lain di nsa.or.id.',
                actualValue: `${metrics.internalLinksCount} tautan internal`,
                recommendation:
                    status === 'green'
                        ? 'Tautan internal membantu pembaca dan Google menelusuri konten terkait.'
                        : 'Tambahkan minimal 1 tautan ke berita, artikel, atau program kerja NSA lainnya.',
                targetFieldId: 'post-body-editor',
                targetTab: 'seo',
            };
        case 'externalLinks':
            return {
                id: identifier,
                title: 'Tautan keluar (referensi eksternal)',
                status,
                source: 'YoastSEO.js',
                description:
                    status === 'green'
                        ? 'Konten sudah menyertakan tautan referensi eksternal.'
                        : 'Belum ada tautan keluar ke sumber rujukan terpercaya.',
                actualValue: `${metrics.externalLinksCount} tautan keluar`,
                recommendation:
                    status === 'green'
                        ? 'Referensi eksternal meningkatkan kredibilitas tulisan.'
                        : 'Jika relevan, tambahkan tautan ke sumber resmi seperti KKP, riset, atau regulasi terkait.',
                targetFieldId: 'post-body-editor',
                targetTab: 'seo',
            };
        case 'images':
            return {
                id: identifier,
                title: 'Keberadaan gambar & atribut alt',
                status,
                source: 'YoastSEO.js',
                description:
                    status === 'green'
                        ? 'Gambar dan atribut alt text sudah tersedia.'
                        : 'Belum ada gambar atau sebagian gambar belum memiliki alt text.',
                actualValue: `${metrics.imageCount} gambar (${metrics.imagesWithAltCount} memiliki alt text)`,
                recommendation:
                    status === 'green'
                        ? 'Visual dan deskripsi alt sudah siap untuk pencarian gambar.'
                        : 'Pastikan foto sampul terpasang dan kolom Alt Text diisi dengan deskripsi singkat yang relevan.',
                targetFieldId: 'seo-cover-alt',
                targetTab: 'seo',
            };
        case 'altTextLength':
        case 'duplicateAltText':
        case 'redundantPhraseInAltText':
        case 'nonDescriptiveAltText':
        case 'keyphraseStuffingInAltText':
        case 'imageAltTags':
            return {
                id: identifier,
                title: 'Kualitas alt text gambar',
                status,
                source: 'YoastSEO.js',
                description:
                    status === 'green'
                        ? 'Alt text gambar sudah deskriptif dan proporsional.'
                        : 'Alt text gambar perlu diperbaiki agar lebih deskriptif dan tidak berlebihan.',
                actualValue: input.coverAlt || 'Belum diisi',
                recommendation:
                    status === 'green'
                        ? 'Alt text sudah baik.'
                        : 'Tulis alt text yang menggambarkan isi foto secara natural (hindari kata "gambar" atau pengulangan kata kunci).',
                targetFieldId: 'seo-cover-alt',
                targetTab: 'seo',
            };
        case 'textCompetingLinks':
            return {
                id: identifier,
                title: 'Tautan bersaing pada frasa kunci',
                status,
                source: 'YoastSEO.js',
                description:
                    status === 'green'
                        ? 'Tidak ada tautan keluar yang memakai teks jangkar sama persis dengan frasa kunci utama.'
                        : 'Ada tautan di dalam isi yang memakai frasa kunci utama sebagai teks tautan.',
                recommendation:
                    status === 'green'
                        ? 'Otoritas frasa kunci tetap fokus pada halaman ini.'
                        : 'Ubah teks tautan tersebut agar tidak menggunakan frasa kunci utama yang sama persis.',
                targetFieldId: 'post-body-editor',
                targetTab: 'seo',
            };
        case 'functionWordsInKeyphrase':
            return {
                id: identifier,
                title: 'Kualitas kata pada frasa kunci',
                status,
                source: 'YoastSEO.js',
                description:
                    status === 'green'
                        ? 'Frasa kunci mengandung kata bermakna yang kuat.'
                        : 'Frasa kunci hanya terdiri dari kata sambung/umum tanpa kata utama yang spesifik.',
                recommendation:
                    status === 'green'
                        ? 'Komposisi frasa kunci sudah baik.'
                        : 'Gunakan kata benda atau topik spesifik pada frasa kunci utama.',
                targetFieldId: 'seo-focus-keyphrase',
                targetTab: 'seo',
            };
        case 'singleH1':
            return {
                id: identifier,
                title: 'Struktur heading H1 tunggal',
                status,
                source: 'YoastSEO.js',
                description:
                    status === 'green'
                        ? 'Tidak ada duplikasi H1 di dalam isi konten (judul utama halaman sudah menjadi H1).'
                        : 'Ditemukan tag H1 di dalam isi artikel; sebaiknya gunakan H2 atau H3 untuk subjudul.',
                actualValue: `${metrics.h1Count} tag H1 di isi`,
                recommendation:
                    status === 'green'
                        ? 'Hierarki heading sudah bersih.'
                        : 'Ubah subjudul H1 di dalam editor menjadi Subjudul (H2) atau Sub-bagian (H3).',
                targetFieldId: 'post-body-editor',
                targetTab: 'seo',
            };
        default:
            return {
                id: identifier,
                title: identifier,
                status,
                source: 'YoastSEO.js',
                description: cleanText || 'Hasil analisis YoastSEO.js.',
            };
    }
}

function mapReadabilityAssessmentToIndonesian(
    identifier: string,
    status: AssessmentStatus,
    metrics: ReturnType<typeof extractContentMetrics>,
    rawText: string
): SeoAssessmentItem {
    const cleanText = stripHtmlToText(rawText);

    switch (identifier) {
        case 'textSentenceLength':
            return {
                id: identifier,
                title: 'Panjang kalimat',
                status,
                source: 'YoastSEO.js',
                description:
                    status === 'green'
                        ? 'Sebagian besar kalimat ringkas dan mudah dibaca.'
                        : 'Banyak kalimat terlalu panjang (lebih dari 20 kata).',
                actualValue: `${metrics.sentenceCount} kalimat`,
                recommendation:
                    status === 'green'
                        ? 'Ritme kalimat sudah nyaman dibaca.'
                        : 'Pecah kalimat panjang menjadi dua kalimat pendek agar pembaca tidak cepat lelah.',
                targetFieldId: 'post-body-editor',
                targetTab: 'readability',
            };
        case 'textParagraphTooLong':
            return {
                id: identifier,
                title: 'Panjang paragraf',
                status,
                source: 'YoastSEO.js',
                description:
                    status === 'green'
                        ? 'Paragraf memiliki panjang yang nyaman dibaca di layar.'
                        : 'Ada paragraf yang terlalu panjang (lebih dari 150 kata).',
                actualValue: `${metrics.paragraphCount} paragraf`,
                recommendation:
                    status === 'green'
                        ? 'Pemisahan paragraf sudah baik.'
                        : 'Bagi paragraf panjang menjadi beberapa paragraf pendek (3 sampai 4 baris per paragraf).',
                targetFieldId: 'post-body-editor',
                targetTab: 'readability',
            };
        case 'subheadingsTooLong':
            return {
                id: identifier,
                title: 'Distribusi subjudul',
                status,
                source: 'YoastSEO.js',
                description:
                    status === 'green'
                        ? 'Bagian teks terbagi rapi dengan subjudul.'
                        : 'Ada bagian teks panjang (> 300 kata) tanpa pemisah subjudul.',
                actualValue: `${metrics.h2Count + metrics.h3Count} subjudul`,
                recommendation:
                    status === 'green'
                        ? 'Pembagian subjudul sudah membantu keterbacaan.'
                        : 'Tambahkan subjudul (H2/H3) setiap 250 sampai 300 kata untuk memandu pembaca.',
                targetFieldId: 'post-body-editor',
                targetTab: 'readability',
            };
        case 'passiveVoice':
            return {
                id: identifier,
                title: 'Penggunaan kalimat pasif',
                status,
                source: 'YoastSEO.js',
                description:
                    status === 'green'
                        ? 'Penggunaan kalimat aktif mendominasi tulisan.'
                        : 'Terlalu banyak kalimat pasif sehingga tulisan terasa kaku.',
                recommendation:
                    status === 'green'
                        ? 'Gaya kalimat sudah langsung dan jelas.'
                        : 'Ubah sebagian kalimat pasif (berawalan di-/ter-) menjadi kalimat aktif agar lebih hidup.',
                targetFieldId: 'post-body-editor',
                targetTab: 'readability',
            };
        case 'textTransitionWords':
            return {
                id: identifier,
                title: 'Penggunaan kata transisi',
                status,
                source: 'YoastSEO.js',
                description:
                    status === 'green'
                        ? 'Tulisan menggunakan kata penghubung yang cukup untuk menjaga alur.'
                        : 'Masih sedikit kata transisi antar kalimat atau paragraf.',
                recommendation:
                    status === 'green'
                        ? 'Alur antar kalimat terasa mengalir.'
                        : 'Tambahkan kata transisi seperti "selain itu", "oleh karena itu", "namun", atau "sementara itu".',
                targetFieldId: 'post-body-editor',
                targetTab: 'readability',
            };
        case 'sentenceBeginnings':
            return {
                id: identifier,
                title: 'Kalimat berurutan dengan awalan sama',
                status,
                source: 'YoastSEO.js',
                description:
                    status === 'green'
                        ? 'Tidak ada tiga atau lebih kalimat berturut-turut dengan awalan kata yang sama.'
                        : 'Ditemukan beberapa kalimat berurutan yang dimulai dengan kata yang sama.',
                recommendation:
                    status === 'green'
                        ? 'Variasi pembuka kalimat sudah baik.'
                        : 'Variasikan kata pembuka kalimat agar tulisan tidak terasa monoton.',
                targetFieldId: 'post-body-editor',
                targetTab: 'readability',
            };
        case 'textPresence':
            return {
                id: identifier,
                title: 'Ketersediaan isi teks',
                status: 'red',
                source: 'YoastSEO.js',
                description: 'Isi berita atau artikel masih kosong.',
                actualValue: '0 kata',
                recommendation: 'Mulai tulis isi konten di editor agar analisis keterbacaan dapat berjalan.',
                targetFieldId: 'post-body-editor',
                targetTab: 'readability',
            };
        default:
            return {
                id: identifier,
                title: identifier,
                status,
                source: 'YoastSEO.js',
                description: cleanText || 'Hasil analisis keterbacaan YoastSEO.js.',
            };
    }
}

function buildKeyphraseDistributionCheck(
    bodyHtml: string,
    focusKeyphrase: string
): SeoAssessmentItem {
    const cleanKeyphrase = focusKeyphrase.trim().toLowerCase();
    if (!cleanKeyphrase) {
        return {
            id: 'customKeyphraseDistribution',
            title: 'Sebaran frasa kunci di seluruh artikel',
            status: 'gray',
            source: 'Custom SEO Check',
            description: 'Isi frasa kunci utama terlebih dahulu untuk memeriksa sebarannya.',
            targetFieldId: 'seo-focus-keyphrase',
            targetTab: 'seo',
        };
    }

    const plain = stripHtmlToText(bodyHtml).toLowerCase();
    const words = plain ? plain.split(/\s+/) : [];
    if (words.length < 60) {
        return {
            id: 'customKeyphraseDistribution',
            title: 'Sebaran frasa kunci di seluruh artikel',
            status: 'gray',
            source: 'Custom SEO Check',
            description: 'Konten masih terlalu pendek (< 60 kata) untuk mengukur sebaran per bagian.',
            actualValue: `${words.length} kata`,
            targetFieldId: 'post-body-editor',
            targetTab: 'seo',
        };
    }

    const third = Math.floor(words.length / 3);
    const segments = [
        words.slice(0, third).join(' '),
        words.slice(third, third * 2).join(' '),
        words.slice(third * 2).join(' '),
    ];
    const hitCount = segments.filter((seg) => seg.includes(cleanKeyphrase)).length;

    const status: AssessmentStatus = hitCount >= 3 ? 'green' : hitCount === 2 ? 'orange' : 'red';
    return {
        id: 'customKeyphraseDistribution',
        title: 'Sebaran frasa kunci di seluruh artikel',
        status,
        source: 'Custom SEO Check',
        description:
            status === 'green'
                ? 'Frasa kunci tersebar merata di bagian awal, tengah, dan akhir tulisan.'
                : 'Frasa kunci baru muncul di sebagian kecil bagian artikel.',
        actualValue: `Muncul di ${hitCount} dari 3 bagian tulisan`,
        recommendation:
            status === 'green'
                ? 'Sebaran kata kunci sudah merata.'
                : 'Sebutkan frasa kunci secara alami di bagian awal, tengah, dan penutup artikel.',
        targetFieldId: 'post-body-editor',
        targetTab: 'seo',
    };
}

function buildPreviouslyUsedKeyphraseCheck(
    focusKeyphrase: string,
    usage: KeyphraseUsageResult
): SeoAssessmentItem {
    if (!focusKeyphrase.trim()) {
        return {
            id: 'previouslyUsedKeyphrase',
            title: 'Riwayat pemakaian frasa kunci',
            status: 'gray',
            source: 'Database Check',
            description: 'Isi frasa kunci utama untuk memeriksa apakah sudah pernah dipakai pada konten lain.',
            targetFieldId: 'seo-focus-keyphrase',
            targetTab: 'seo',
        };
    }

    if (usage.loading) {
        return {
            id: 'previouslyUsedKeyphrase',
            title: 'Riwayat pemakaian frasa kunci',
            status: 'gray',
            source: 'Database Check',
            description: 'Sedang memeriksa database berita dan artikel NSA...',
            targetFieldId: 'seo-focus-keyphrase',
            targetTab: 'seo',
        };
    }

    if (usage.error) {
        return {
            id: 'previouslyUsedKeyphrase',
            title: 'Riwayat pemakaian frasa kunci',
            status: 'gray',
            source: 'Database Check',
            description: usage.error,
            targetFieldId: 'seo-focus-keyphrase',
            targetTab: 'seo',
        };
    }

    if (!usage.checked) {
        return {
            id: 'previouslyUsedKeyphrase',
            title: 'Riwayat pemakaian frasa kunci',
            status: 'gray',
            source: 'Database Check',
            description: 'Menunggu pemeriksaan database.',
            targetFieldId: 'seo-focus-keyphrase',
            targetTab: 'seo',
        };
    }

    if (usage.used) {
        const titles = usage.posts.map((p) => `"${p.title}"`).join(', ');
        return {
            id: 'previouslyUsedKeyphrase',
            title: 'Riwayat pemakaian frasa kunci',
            status: 'orange',
            source: 'Database Check',
            description: `Frasa kunci ini sudah pernah digunakan pada ${usage.count} konten lain (${titles}).`,
            actualValue: `${usage.count} konten serupa`,
            recommendation:
                'Gunakan frasa kunci yang lebih spesifik agar dua halaman NSA tidak saling bersaing di Google.',
            targetFieldId: 'seo-focus-keyphrase',
            targetTab: 'seo',
        };
    }

    return {
        id: 'previouslyUsedKeyphrase',
        title: 'Riwayat pemakaian frasa kunci',
        status: 'green',
        source: 'Database Check',
        description: 'Frasa kunci belum pernah digunakan pada berita atau artikel NSA lainnya.',
        actualValue: 'Unik (0 duplikat)',
        targetFieldId: 'seo-focus-keyphrase',
        targetTab: 'seo',
    };
}

export async function analyzeWithYoast(input: AnalyzerInput): Promise<SeoAnalysisReport> {
    const metrics = extractContentMetrics(
        input.body,
        Boolean(input.coverPreview),
        input.coverAlt
    );

    const nowFormatted = new Date().toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
    });

    const plainBody = stripHtmlToText(input.body);
    const hasContent = plainBody.length > 0;
    const hasKeyphrase = input.focusKeyphrase.trim().length > 0;

    try {
        const [yoast, IdResearcherMod, EnResearcherMod] = await Promise.all([
            import('yoastseo'),
            import('yoastseo/build/languageProcessing/languages/id/Researcher.js'),
            import('yoastseo/build/languageProcessing/languages/en/Researcher.js'),
        ]);

        const effectiveTitle = (input.seoTitle || input.title || '').trim();
        const effectiveDescription = (input.metaDescription || input.excerpt || '').trim();
        const htmlForAnalysis = buildHtmlForAnalysis(
            input.body,
            input.coverPreview,
            input.coverAlt
        );

        const paper = new yoast.Paper(htmlForAnalysis, {
            keyword: input.focusKeyphrase.trim(),
            synonyms: input.relatedKeyphrases.join(', '),
            title: effectiveTitle,
            titleWidth: yoast.helpers.measureTextWidth(effectiveTitle),
            description: effectiveDescription,
            slug: input.slug.trim(),
            permalink: input.canonicalUrl,
            locale: input.contentLanguage === 'en' ? 'en_US' : 'id_ID',
            textTitle: input.title.trim(),
        });

        const ResearcherClass =
            input.contentLanguage === 'en'
                ? EnResearcherMod.default
                : IdResearcherMod.default;
        const researcher = new ResearcherClass(paper);

        const seoAssessor = new yoast.SeoAssessor(researcher);
        seoAssessor.assess(paper);
        const seoRawResults = seoAssessor.getValidResults();
        const seoOverallScore = hasKeyphrase && hasContent ? seoAssessor.calculateOverallScore() : null;

        const seoItems: SeoAssessmentItem[] = [];
        for (const res of seoRawResults) {
            const rating = yoast.interpreters.scoreToRating(res.getScore());
            const status = ratingToStatus(rating);
            const mapped = mapSeoAssessmentToIndonesian(
                res.getIdentifier(),
                status,
                input,
                metrics,
                res.getText()
            );
            if (mapped) {
                seoItems.push(mapped);
            }
        }

        seoItems.push(buildKeyphraseDistributionCheck(input.body, input.focusKeyphrase));
        seoItems.push(buildPreviouslyUsedKeyphraseCheck(input.focusKeyphrase, input.keyphraseUsage));

        const contentAssessor = new yoast.ContentAssessor(researcher);
        contentAssessor.assess(paper);
        const readRawResults = contentAssessor.getValidResults();
        const readOverallScore = hasContent ? contentAssessor.calculateOverallScore() : null;

        const readabilityItems: SeoAssessmentItem[] = readRawResults.map((res) => {
            const rating = yoast.interpreters.scoreToRating(res.getScore());
            return mapReadabilityAssessmentToIndonesian(
                res.getIdentifier(),
                ratingToStatus(rating),
                metrics,
                res.getText()
            );
        });

        if (input.contentLanguage === 'id') {
            readabilityItems.push({
                id: 'fleschReadingEaseUnsupported',
                title: 'Skor Flesch Reading Ease',
                status: 'gray',
                source: 'Unsupported',
                description:
                    'Formula Flesch Reading Ease dirancang untuk Bahasa Inggris dan tidak diterapkan pada konten Bahasa Indonesia agar tidak memberi nilai keliru.',
                actualValue: 'Tidak tersedia untuk id-ID',
            });
        }

        return {
            seoStatus: hasKeyphrase
                ? overallScoreToStatus(seoOverallScore, hasContent)
                : 'gray',
            seoScore: seoOverallScore,
            readabilityStatus: overallScoreToStatus(readOverallScore, hasContent),
            readabilityScore: readOverallScore,
            seoItems,
            readabilityItems,
            metrics,
            analyzerVersion: ANALYZER_VERSION,
            analyzedAt: nowFormatted,
            language: input.contentLanguage,
            engineReady: true,
        };
    } catch (error) {
        return {
            seoStatus: 'gray',
            seoScore: null,
            readabilityStatus: 'gray',
            readabilityScore: null,
            seoItems: [
                {
                    id: 'engineError',
                    title: 'Mesin analisis YoastSEO.js gagal dimuat',
                    status: 'gray',
                    source: 'Unsupported',
                    description:
                        error instanceof Error
                            ? error.message
                            : 'Terjadi gangguan saat memuat modul analisis.',
                },
            ],
            readabilityItems: [],
            metrics,
            analyzerVersion: ANALYZER_VERSION,
            analyzedAt: nowFormatted,
            language: input.contentLanguage,
            engineReady: false,
            engineError:
                error instanceof Error ? error.message : 'Gagal memuat YoastSEO.js',
        };
    }
}
