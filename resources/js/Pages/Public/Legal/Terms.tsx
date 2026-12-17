import Container from '@/Components/layout/Container';
import PageHeader from '@/Components/layout/PageHeader';
import RichText from '@/Components/ui/RichText';
import PublicLayout from '@/Layouts/PublicLayout';
import { useLocale } from '@/lib/lroute';
import type { PageProps } from '@/types';
import { Head, Link, usePage } from '@inertiajs/react';

interface TermsProps {
    content: string;
}

export default function Terms({ content }: TermsProps) {
    const { props } = usePage<PageProps>();
    const { isEn, lp } = useLocale();
    const brandName = props.brand?.name || 'NSA (Nusantara Sustainable Aquatic)';
    const brandShort = props.brand?.short_name || 'NSA';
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
                    <RichText
                        content={content}
                        className="[&_ol]:list-decimal [&_ol]:space-y-5 [&_ol]:pl-6 [&_ol>li]:pl-1 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-6 [&_strong]:font-display [&_strong]:text-navy"
                    />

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
