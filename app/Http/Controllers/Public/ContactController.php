<?php

namespace App\Http\Controllers\Public;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreContactRequest;
use App\Mail\ContactMessageReceived;
use App\Models\ContactMessage;
use App\Models\Page;
use App\Models\Setting;
use App\Services\NotificationService;
use App\Support\Brand;
use App\Support\LocaleUrl;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Inertia\Inertia;
use Inertia\Response;

class ContactController extends Controller
{
    /**
     * Daftar 5 pertanyaan umum baku apabila halaman CMS kontak belum memiliki entri FAQ.
     *
     * @return array<int, array{question: string, answer: string}>
     */
    public static function defaultFaqs(string $locale = 'id'): array
    {
        $short = Brand::shortName();

        if ($locale === 'en') {
            return [
                [
                    'question' => "How do I register as an official {$short} member?",
                    'answer' => 'Click the Join Membership button at the top right, create an account, and complete the 9-step form in your account portal. Your progress is saved automatically as a draft until your digital KTA is issued.',
                ],
                [
                    'question' => 'How long does document verification take and how do membership dues work?',
                    'answer' => 'Our verification team reviews your business legality and profile within 1 to 3 business days. Fee details and payment instructions are shown during the administration step and in your account billing history.',
                ],
                [
                    'question' => 'Do active members automatically receive special member pricing in the product catalog?',
                    'answer' => 'Yes. Once your membership status is approved, the catalog and shopping cart automatically apply Member Pricing without needing any coupon code.',
                ],
                [
                    'question' => 'How can we propose establishing a DPW or DPC in an inactive region?',
                    'answer' => 'Local fish farmers or aquaculture groups can contact the National Secretariat via the Contact form or request an audience through the Partnership page under regional chapter formation.',
                ],
                [
                    'question' => 'How do we initiate a supply, research, or harvest distribution partnership?',
                    'answer' => 'Submit a brief proposal and contact person through the Partnership form or send a message with the Partnership topic on this page. Our secretariat will schedule a technical meeting within 1 to 2 business days.',
                ],
            ];
        }

        return [
            [
                'question' => "Bagaimana cara mendaftar sebagai anggota resmi {$short}?",
                'answer' => 'Klik tombol Daftar Anggota di pojok kanan atas, buat akun, lalu lengkapi formulir 9 langkah di portal akun. Progres tersimpan otomatis sebagai draf sehingga dapat dilanjutkan kapan saja hingga KTA digital terbit.',
            ],
            [
                'question' => 'Berapa lama proses verifikasi berkas dan bagaimana mekanisme iuran keanggotaan?',
                'answer' => 'Tim verifikator memeriksa kelengkapan data dan legalitas usaha dalam 1 sampai 3 hari kerja. Rincian nominal serta petunjuk pembayaran iuran tercantum pada tahap administrasi dan halaman riwayat tagihan akun Anda.',
            ],
            [
                'question' => 'Apakah anggota aktif otomatis mendapat harga khusus pada katalog produk?',
                'answer' => 'Ya. Setelah status keanggotaan Anda disetujui (approved), sistem katalog dan keranjang belanja langsung menerapkan Harga Anggota secara otomatis tanpa perlu memasukkan kode kupon tambahan.',
            ],
            [
                'question' => 'Bagaimana mengajukan pembentukan DPW atau DPC di daerah yang belum aktif?',
                'answer' => 'Pembudidaya atau kelompok usaha perikanan setempat dapat menghubungi Sekretariat Nasional melalui formulir Kontak atau mengajukan audiensi di halaman Kemitraan dengan topik pembentukan kepengurusan wilayah.',
            ],
            [
                'question' => 'Bagaimana prosedur menjalin kerja sama pasokan, riset, atau distribusi hasil panen?',
                'answer' => 'Ajukan ringkasan proposal dan kontak penanggung jawab lembaga melalui formulir Kemitraan atau kirim pesan dengan topik Kemitraan pada halaman ini. Sekretariat akan menjadwalkan audiensi teknis dalam 1 sampai 2 hari kerja.',
            ],
        ];
    }

    /**
     * Tampilkan halaman kontak NSA.
     */
    public function index(): Response
    {
        $short = Brand::shortName();
        $locale = app()->getLocale();

        $contactInfo = [
            'address' => Brand::address(),
            'phone' => Brand::supportPhone(),
            'whatsapp' => Brand::supportPhone(),
            'email' => Brand::supportEmail(),
            'hours' => $locale === 'en'
                ? 'Monday - Friday: 08:30 - 17:00 WIB'
                : 'Senin - Jumat: 08.30 - 17.00 WIB',
            'coordinates' => [
                'lat' => (float) Setting::get('contact_map_lat', '-6.175392'),
                'lng' => (float) Setting::get('contact_map_lng', '106.827153'),
            ],
            'social_media' => [
                ['platform' => 'Instagram', 'handle' => '@nsa.indonesia', 'url' => Setting::get('social_instagram', config('brand.social.instagram'))],
                ['platform' => 'YouTube', 'handle' => "{$short} Official", 'url' => Setting::get('social_youtube', config('brand.social.youtube'))],
                ['platform' => 'Facebook', 'handle' => Brand::name(), 'url' => Setting::get('social_facebook', config('brand.social.facebook'))],
                ['platform' => 'LinkedIn', 'handle' => "{$short} Indonesia Association", 'url' => 'https://linkedin.com/company/nsa-indonesia'],
            ],
        ];

        $page = Page::where('slug', 'kontak')->first();
        $savedFaqs = is_array($page?->body['faqs'] ?? null) ? $page->body['faqs'] : [];
        $validFaqs = array_values(array_filter(
            $savedFaqs,
            fn ($item) => is_array($item) && ! empty($item['question']) && ! empty($item['answer'])
        ));

        $faqs = count($validFaqs) > 0 ? $validFaqs : self::defaultFaqs($locale);

        $seoTitle = ($locale === 'en' ? 'Contact Secretariat' : 'Kontak Sekretariat').' | '.Brand::shortName();
        $seoDescription = $locale === 'en'
            ? 'Contact the '.Brand::name().' secretariat, view office address, and read frequently asked questions.'
            : 'Hubungi sekretariat '.Brand::name().', lihat alamat kantor, dan baca pertanyaan umum keanggotaan serta kemitraan.';

        $faqSchema = [
            '@context' => 'https://schema.org',
            '@type' => 'FAQPage',
            'mainEntity' => collect($faqs)->map(fn (array $faq) => [
                '@type' => 'Question',
                'name' => $faq['question'],
                'acceptedAnswer' => [
                    '@type' => 'Answer',
                    'text' => $faq['answer'],
                ],
            ])->values()->all(),
        ];

        return Inertia::render('Public/Contact', [
            'contactInfo' => $contactInfo,
            'faqs' => $faqs,
        ])->withViewData('seo', [
            'title' => $seoTitle,
            'description' => $seoDescription,
            'schema' => $faqSchema,
            'ssr' => [
                'h1' => $locale === 'en' ? 'Contact Secretariat' : 'Kontak Sekretariat '.$short,
                'description' => $seoDescription,
                'links' => [
                    ['href' => LocaleUrl::route('about', [], false, $locale), 'label' => $locale === 'en' ? 'About Us' : 'Tentang Kami'],
                ],
            ],
        ]);
    }

    /**
     * Simpan pesan kontak dari formulir publik.
     */
    public function store(StoreContactRequest $request): RedirectResponse
    {
        $validated = $request->validated();
        $short = Brand::shortName();

        $contactMessage = ContactMessage::create([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'topic' => $validated['topic'],
            'message' => $validated['message'],
        ]);

        // Kirim email notifikasi ke sekretariat
        $adminEmail = Setting::get('contact_email', Brand::supportEmail());
        try {
            Mail::to($adminEmail)->send(new ContactMessageReceived($contactMessage));
        } catch (\Throwable $e) {
            Log::warning('Failed to send contact message email: '.$e->getMessage());
        }

        app(NotificationService::class)->notifyAdmins(
            type: 'contact_message',
            title: 'Pesan Kontak Baru',
            message: "{$contactMessage->name} mengirim pesan ({$contactMessage->topic}).",
            actionUrl: '/admin/pesan',
        );

        return back()->with('success', "Terima kasih, pesan Anda berhasil dikirim ke sekretariat {$short}. Kami akan merespons pertanyaan Anda sesegera mungkin.");
    }
}
