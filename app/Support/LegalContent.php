<?php

namespace App\Support;

class LegalContent
{
    public static function defaultPrivacyHtml(string $brandShort = 'NSA'): string
    {
        return <<<HTML
<ol>
<li><strong>Data yang Kami Kumpulkan</strong><br>Kami mengumpulkan informasi pribadi dan data usaha yang Anda berikan secara sukarela saat mendaftar akun, mengajukan keanggotaan {$brandShort}, melakukan pemesanan di katalog, atau menghubungi sekretariat—termasuk nama lengkap, alamat email, nomor telepon, profil usaha, dan dokumen verifikasi.</li>
<li><strong>Masuk &amp; Daftar dengan Google</strong><br>Jika Anda masuk atau mendaftar menggunakan akun Google, {$brandShort} hanya mengambil nama dan alamat email dari akun Google Anda (scope: openid, email, profile) untuk keperluan autentikasi dan identifikasi akun. Kami tidak menyimpan token akses/refresh Google maupun mengimpor foto profil Google Anda.</li>
<li><strong>Penggunaan Informasi</strong><br>Informasi Anda digunakan untuk autentikasi akun, proses verifikasi keanggotaan, penerbitan Kartu Tanda Anggota (KTA) digital, pemrosesan pesanan katalog, pengiriman pemberitahuan resmi, serta pemetaan statistik pembudidaya secara agregat tanpa mempublikasikan data pribadi.</li>
<li><strong>Perlindungan &amp; Penyimpanan Data</strong><br>Nomor identitas dan dokumen legalitas dilindungi dengan enkripsi dan hanya dapat diakses oleh petugas verifikasi resmi. {$brandShort} tidak menjual atau menyebarluaskan data pribadi Anda kepada pihak ketiga tanpa izin resmi atau ketentuan hukum yang berlaku.</li>
<li><strong>Hak Pengguna &amp; Kontak</strong><br>Anda dapat memperbarui profil, mengelola koneksi akun Google pada menu Pengaturan, atau mengajukan koreksi maupun penghapusan data melalui sekretariat resmi kami.</li>
</ol>
HTML;
    }

    public static function defaultTermsHtml(string $brandName = 'NSA (Nusantara Sustainable Aquatic)', string $brandShort = 'NSA'): string
    {
        return <<<HTML
<ol>
<li><strong>Penerimaan Ketentuan</strong><br>Dengan mengakses dan menggunakan situs web, portal anggota, serta katalog produk {$brandName}, Anda menyetujui untuk terikat oleh Syarat &amp; Ketentuan ini serta peraturan perundang-undangan yang berlaku di Indonesia.</li>
<li><strong>Akun &amp; Keamanan</strong><br>Anda bertanggung jawab menjaga kerahasiaan akses akun Anda—baik saat masuk menggunakan email/kata sandi maupun akun Google—serta seluruh aktivitas yang dilakukan melalui akun tersebut.</li>
<li><strong>Pendaftaran &amp; Verifikasi Keanggotaan</strong><br>Calon anggota {$brandShort} wajib mengisi data identitas, profil usaha, dan dokumen legalitas secara benar dan sah. {$brandShort} berhak meminta perbaikan, menyetujui, atau menolak pengajuan sesuai standar organisasi dan AD/ART.</li>
<li><strong>Pemesanan Katalog &amp; Pembayaran</strong><br>Harga produk, hak harga khusus anggota, dan ketersediaan barang mengikuti ketentuan pada sistem katalog. Pesanan diproses setelah pembayaran terverifikasi sesuai prosedur sekretariat.</li>
<li><strong>Kekayaan Intelektual &amp; Penggunaan Wajar</strong><br>Seluruh merek dagang, logo resmi, desain Kartu Tanda Anggota (KTA) digital, dan materi editorial pada situs ini adalah milik {$brandShort}. Pengguna dilarang menyalahgunakan atau menggandakan konten tanpa izin tertulis.</li>
</ol>
HTML;
    }

    public static function defaultPrivacyEnHtml(string $brandShort = 'NSA'): string
    {
        return <<<HTML
<ol>
<li><strong>Data We Collect</strong><br>We collect personal and business information that you voluntarily provide when registering an account, applying for {$brandShort} membership, placing catalog orders, or contacting our secretariat—including your name, email address, phone number, business profile, and verification documents.</li>
<li><strong>Sign-In with Google</strong><br>When you sign in or register using Google, {$brandShort} obtains only your name and email address from your Google account (scopes: openid, email, profile) to authenticate and identify your account. We do not store your Google access/refresh tokens or import your Google profile photo.</li>
<li><strong>How We Use Information</strong><br>Your information is used strictly for account authentication, membership application verification, issuing digital Member Cards (KTA), processing catalog orders, delivering official notices, and compiling aggregate aquaculture statistics without exposing personal data publicly.</li>
<li><strong>Data Protection &amp; Retention</strong><br>Sensitive identity numbers and verification documents are encrypted and accessible only to authorized verification officers. {$brandShort} does not sell or share your personal data with third parties without your explicit consent or legal obligation.</li>
<li><strong>Your Rights &amp; Contact</strong><br>You may update your profile, manage connected Google accounts in Settings, or request data correction and account deletion by contacting our secretariat.</li>
</ol>
HTML;
    }

    public static function defaultTermsEnHtml(string $brandName = 'NSA (Nusantara Sustainable Aquatic)', string $brandShort = 'NSA'): string
    {
        return <<<HTML
<ol>
<li><strong>Acceptance of Terms</strong><br>By accessing or using the {$brandName} website, member portal, or product catalog, you agree to comply with these Terms &amp; Conditions and all applicable laws in Indonesia.</li>
<li><strong>Accounts &amp; Security</strong><br>You are responsible for maintaining the confidentiality of your account credentials—whether signing in with email/password or Google—and for all activities conducted under your account.</li>
<li><strong>Membership Application &amp; Verification</strong><br>Applicants for {$brandShort} membership must provide accurate personal, business, and legal documents. {$brandShort} reserves the right to request revisions, approve, or reject applications based on organizational standards and AD/ART.</li>
<li><strong>Catalog Orders &amp; Payments</strong><br>Product prices, member pricing eligibility, and order availability are subject to confirmation. Orders are processed after payment verification in accordance with our secretariat procedures.</li>
<li><strong>Intellectual Property &amp; Acceptable Use</strong><br>All trademarks, logos, digital Member Card designs, and editorial content on this site belong to {$brandShort}. Users may not misuse, scrape, or reproduce content without written permission.</li>
</ol>
HTML;
    }
}
