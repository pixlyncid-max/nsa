import Container from '@/Components/layout/Container';
import PageHeader from '@/Components/layout/PageHeader';
import PublicLayout from '@/Layouts/PublicLayout';
import { useLocale } from '@/lib/lroute';
import type { PageProps } from '@/types';
import { Head, Link, usePage } from '@inertiajs/react';

interface PrivacyProps {
    customContent?: string | null;
}

export default function Privacy({ customContent }: PrivacyProps) {
    const { props } = usePage<PageProps>();
    const { isEn, lp } = useLocale();
    const brandName = props.brand?.name || 'NSA (Nusantara Sustainable Aquatic)';
    const brandShort = props.brand?.short_name || 'NSA';
    const supportEmail = props.brand?.support_email || 'info@nsa.or.id';

    const sections = isEn
        ? [
              {
                  title: '1. Data We Collect',
                  body: `We collect personal and business information that you voluntarily provide when registering an account, applying for ${brandShort} membership, placing catalog orders, or contacting our secretariat—including your name, email address, phone number, business profile, and verification documents.`,
              },
              {
                  title: '2. Sign-In with Google',
                  body: `When you sign in or register using Google, ${brandShort} obtains only your name and email address from your Google account (scopes: openid, email, profile) to authenticate and identify your account. We do not store your Google access/refresh tokens or import your Google profile photo.`,
              },
              {
                  title: '3. How We Use Information',
                  body: 'Your information is used strictly for account authentication, membership application verification, issuing digital Member Cards (KTA), processing catalog orders, delivering official notices, and compiling aggregate aquaculture statistics without exposing personal data publicly.',
              },
              {
                  title: '4. Data Protection & Retention',
                  body: 'Sensitive identity numbers and verification documents are encrypted and accessible only to authorized verification officers. We do not sell or share your personal data with third parties without your explicit consent or legal obligation.',
              },
              {
                  title: '5. Your Rights & Contact',
                  body: `You may update your profile, manage connected Google accounts, or request data correction and account deletion by contacting our secretariat at ${supportEmail}.`,
              },
          ]
        : [
              {
                  title: '1. Data yang Kami Kumpulkan',
                  body: `Kami mengumpulkan informasi pribadi dan data usaha yang Anda berikan secara sukarela saat mendaftar akun, mengajukan keanggotaan ${brandShort}, melakukan pemesanan di katalog, atau menghubungi sekretariat—termasuk nama lengkap, alamat email, nomor telepon, profil usaha, dan dokumen verifikasi.`,
              },
              {
                  title: '2. Masuk & Daftar dengan Google',
                  body: `Jika Anda masuk atau mendaftar menggunakan akun Google, ${brandShort} hanya mengambil nama dan alamat email dari akun Google Anda (scope: openid, email, profile) untuk keperluan autentikasi dan identifikasi akun. Kami tidak menyimpan token akses/refresh Google maupun mengimpor foto profil Google Anda.`,
              },
              {
                  title: '3. Penggunaan Informasi',
                  body: 'Informasi Anda digunakan untuk autentikasi akun, proses verifikasi keanggotaan, penerbitan Kartu Tanda Anggota (KTA) digital, pemrosesan pesanan katalog, pengiriman pemberitahuan resmi, serta pemetaan statistik pembudidaya secara agregat tanpa mempublikasikan data pribadi.',
              },
              {
                  title: '4. Perlindungan & Penyimpanan Data',
                  body: 'Nomor identitas dan dokumen legalitas dilindungi dengan enkripsi dan hanya dapat diakses oleh petugas verifikasi resmi. NSA tidak menjual atau menyebarluaskan data pribadi Anda kepada pihak ketiga tanpa izin resmi atau ketentuan hukum yang berlaku.',
              },
              {
                  title: '5. Hak Pengguna & Kontak',
                  body: `Anda dapat memperbarui profil, mengelola koneksi akun Google pada menu Pengaturan, atau mengajukan koreksi maupun penghapusan data melalui sekretariat kami di ${supportEmail}.`,
              },
          ];

    const pageTitle = isEn ? 'Privacy Policy' : 'Kebijakan Privasi';

    return (
        <PublicLayout>
            <Head title={`${pageTitle} · ${brandShort}`}>
                <meta
                    name="description"
                    content={
                        isEn
                            ? `Privacy Policy and personal data protection notice of ${brandName}.`
                            : `Kebijakan Privasi dan perlindungan data pribadi ${brandName}.`
                    }
                />
            </Head>

            <PageHeader
                breadcrumbs={[
                    { label: isEn ? 'Home' : 'Beranda', href: lp('/') },
                    { label: pageTitle },
                ]}
                eyebrow={isEn ? 'Legal & Privacy' : 'Legalitas & Privasi'}
                title={pageTitle}
                description={
                    isEn
                        ? `How ${brandName} collects, uses, and safeguards your personal and membership data.`
                        : `Bagaimana ${brandName} mengumpulkan, menggunakan, dan melindungi data pribadi serta keanggotaan Anda.`
                }
            />

            <Container className="py-12 lg:py-16">
                <div className="mx-auto max-w-3xl space-y-8">
                    {sections.map((sec) => (
                        <section
                            key={sec.title}
                            className="border-b border-line pb-6 last:border-b-0"
                        >
                            <h2 className="font-display text-lg font-bold text-navy sm:text-xl">
                                {sec.title}
                            </h2>
                            <p className="mt-2.5 text-sm leading-relaxed text-ink sm:text-base">
                                {sec.body}
                            </p>
                        </section>
                    ))}

                    {customContent ? (
                        <section className="rounded-card border border-line bg-mist/40 p-6">
                            <h2 className="font-display text-base font-bold text-navy">
                                {isEn
                                    ? 'Membership Data Policy'
                                    : 'Ketentuan Khusus Data Anggota'}
                            </h2>
                            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate">
                                {customContent}
                            </p>
                        </section>
                    ) : null}

                    <div className="flex flex-wrap items-center justify-between gap-4 rounded-card border border-line bg-mist/30 p-5 text-sm">
                        <span className="text-slate">
                            {isEn
                                ? 'Also review our Terms & Conditions.'
                                : 'Lihat juga Syarat & Ketentuan layanan kami.'}
                        </span>
                        <div className="flex items-center gap-4">
                            <Link
                                href={lp('/syarat-ketentuan')}
                                className="font-semibold text-ocean hover:text-navy hover:underline"
                            >
                                {isEn ? 'Terms & Conditions' : 'Syarat & Ketentuan'}
                            </Link>
                            <Link
                                href={lp('/kontak')}
                                className="font-semibold text-ocean hover:text-navy hover:underline"
                            >
                                {isEn ? 'Contact Secretariat' : 'Hubungi Sekretariat'}
                            </Link>
                        </div>
                    </div>
                </div>
            </Container>
        </PublicLayout>
    );
}
