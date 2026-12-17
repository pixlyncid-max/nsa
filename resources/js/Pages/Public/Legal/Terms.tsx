import Container from '@/Components/layout/Container';
import PageHeader from '@/Components/layout/PageHeader';
import PublicLayout from '@/Layouts/PublicLayout';
import { useLocale } from '@/lib/lroute';
import type { PageProps } from '@/types';
import { Head, Link, usePage } from '@inertiajs/react';

interface TermsProps {
    customContent?: string | null;
}

export default function Terms({ customContent }: TermsProps) {
    const { props } = usePage<PageProps>();
    const { isEn, lp } = useLocale();
    const brandName = props.brand?.name || 'NSA (Nusantara Sustainable Aquatic)';
    const brandShort = props.brand?.short_name || 'NSA';

    const sections = isEn
        ? [
              {
                  title: '1. Acceptance of Terms',
                  body: `By accessing or using the ${brandName} website, member portal, or product catalog, you agree to comply with these Terms & Conditions and all applicable laws in Indonesia.`,
              },
              {
                  title: '2. Accounts & Security',
                  body: 'You are responsible for maintaining the confidentiality of your account credentials—whether signing in with email/password or Google—and for all activities conducted under your account.',
              },
              {
                  title: '3. Membership Application & Verification',
                  body: `Applicants for ${brandShort} membership must provide accurate personal, business, and legal documents. ${brandShort} reserves the right to request revisions, approve, or reject applications based on organizational standards and AD/ART.`,
              },
              {
                  title: '4. Catalog Orders & Payments',
                  body: 'Product prices, member pricing eligibility, and order availability are subject to confirmation. Orders are processed after payment verification in accordance with our secretariat procedures.',
              },
              {
                  title: '5. Intellectual Property & Acceptable Use',
                  body: `All trademarks, logos, digital Member Card designs, and editorial content on this site belong to ${brandShort}. Users may not misuse, scrape, or reproduce content without written permission.`,
              },
          ]
        : [
              {
                  title: '1. Penerimaan Ketentuan',
                  body: `Dengan mengakses dan menggunakan situs web, portal anggota, serta katalog produk ${brandName}, Anda menyetujui untuk terikat oleh Syarat & Ketentuan ini serta peraturan perundang-undangan yang berlaku di Indonesia.`,
              },
              {
                  title: '2. Akun & Keamanan',
                  body: 'Anda bertanggung jawab menjaga kerahasiaan akses akun Anda—baik saat masuk menggunakan email/kata sandi maupun akun Google—serta seluruh aktivitas yang dilakukan melalui akun tersebut.',
              },
              {
                  title: '3. Pendaftaran & Verifikasi Keanggotaan',
                  body: `Calon anggota ${brandShort} wajib mengisi data identitas, profil usaha, dan dokumen legalitas secara benar dan sah. ${brandShort} berhak meminta perbaikan, menyetujui, atau menolak pengajuan sesuai standar organisasi dan AD/ART.`,
              },
              {
                  title: '4. Pemesanan Katalog & Pembayaran',
                  body: 'Harga produk, hak harga khusus anggota, dan ketersediaan barang mengikuti ketentuan pada sistem katalog. Pesanan diproses setelah pembayaran terverifikasi sesuai prosedur sekretariat.',
              },
              {
                  title: '5. Kekayaan Intelektual & Penggunaan Wajar',
                  body: `Seluruh merek dagang, logo resmi, desain Kartu Tanda Anggota (KTA) digital, dan materi editorial pada situs ini adalah milik ${brandShort}. Pengguna dilarang menyalahgunakan atau menggandakan konten tanpa izin tertulis.`,
              },
          ];

    const pageTitle = isEn ? 'Terms & Conditions' : 'Syarat & Ketentuan';

    return (
        <PublicLayout>
            <Head title={`${pageTitle} · ${brandShort}`}>
                <meta
                    name="description"
                    content={
                        isEn
                            ? `Terms and conditions for using ${brandName} services.`
                            : `Syarat dan ketentuan penggunaan layanan ${brandName}.`
                    }
                />
            </Head>

            <PageHeader
                breadcrumbs={[
                    { label: isEn ? 'Home' : 'Beranda', href: lp('/') },
                    { label: pageTitle },
                ]}
                eyebrow={isEn ? 'Legal & Terms' : 'Legalitas & Ketentuan'}
                title={pageTitle}
                description={
                    isEn
                        ? `Rules and guidelines for using ${brandName} digital services and membership portal.`
                        : `Aturan dan pedoman penggunaan layanan digital serta portal keanggotaan ${brandName}.`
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
                                    ? 'Organizational Articles & Bylaws Summary'
                                    : 'Ringkasan Ketentuan & AD/ART'}
                            </h2>
                            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate">
                                {customContent}
                            </p>
                        </section>
                    ) : null}

                    <div className="flex flex-wrap items-center justify-between gap-4 rounded-card border border-line bg-mist/30 p-5 text-sm">
                        <span className="text-slate">
                            {isEn
                                ? 'Also review our Privacy Policy.'
                                : 'Lihat juga Kebijakan Privasi kami.'}
                        </span>
                        <div className="flex items-center gap-4">
                            <Link
                                href={lp('/kebijakan-privasi')}
                                className="font-semibold text-ocean hover:text-navy hover:underline"
                            >
                                {isEn ? 'Privacy Policy' : 'Kebijakan Privasi'}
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
