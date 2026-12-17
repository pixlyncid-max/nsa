import Container from '@/Components/layout/Container';
import PageHeader from '@/Components/layout/PageHeader';
import RichText from '@/Components/ui/RichText';
import PublicLayout from '@/Layouts/PublicLayout';
import { useLocale } from '@/lib/lroute';
import type { PageProps } from '@/types';
import { Head, Link, usePage } from '@inertiajs/react';

interface PrivacyProps {
    content: string;
}

export default function Privacy({ content }: PrivacyProps) {
    const { props } = usePage<PageProps>();
    const { isEn, lp } = useLocale();
    const brandName = props.brand?.name || 'NSA (Nusantara Sustainable Aquatic)';
    const brandShort = props.brand?.short_name || 'NSA';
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
                    <RichText
                        content={content}
                        className="[&_ol]:list-decimal [&_ol]:space-y-5 [&_ol]:pl-6 [&_ol>li]:pl-1 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-6 [&_strong]:font-display [&_strong]:text-navy"
                    />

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
