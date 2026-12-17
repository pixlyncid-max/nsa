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
}
