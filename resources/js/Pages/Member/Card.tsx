import PageBanner from '@/Components/layout/PageBanner';
import OfficialKtaCard from '@/Components/member/OfficialKtaCard';
import Button from '@/Components/ui/Button';
import Card from '@/Components/ui/Card';
import PortalLayout, { defaultMemberMenuItems } from '@/Layouts/PortalLayout';
import {
    Download,
    ExternalLink,
    Printer,
    QrCode as QrCodeIcon,
} from 'lucide-react';
import { useRef } from 'react';

interface CardProps {
    cardData: {
        name: string;
        member_number: string;
        avatar: string | null;
        membership_type: string;
        membership_category: string;
        dpw: string;
        dpc: string;
        address_line_1: string;
        address_line_2: string;
        registered_at: string;
        approved_at: string;
        valid_until: string;
        verification_url: string;
        verification_token: string;
        brand_name: string;
        brand_short: string;
        brand_tagline: string;
    };
}

export default function MemberCard({ cardData }: CardProps) {
    const cardRef = useRef<HTMLDivElement | null>(null);

    const handlePrintOrDownload = () => {
        window.print();
    };

    return (
        <PortalLayout
            title="Kartu Anggota Digital"
            areaLabel="PORTAL ANGGOTA"
            menuItems={defaultMemberMenuItems}
        >
            <div className="space-y-8 print:m-0 print:p-0">
                {/* Banner */}
                <div className="print:hidden">
                    <PageBanner
                        eyebrow="KARTU TANDA ANGGOTA (KTA)"
                        title="Kartu Anggota Digital NSA"
                        subtitle="KTA digital resmi berhologram elektronik dan QR Code verifikasi publik yang sah diakui asosiasi."
                        action={
                            <div className="flex items-center gap-2">
                                <Button
                                    variant="secondary"
                                    onClick={handlePrintOrDownload}
                                    className="!bg-white !text-navy hover:!bg-white/90 font-display text-xs shadow-soft"
                                >
                                    <Printer className="mr-1.5 h-4 w-4 text-ocean" />
                                    Cetak / Unduh KTA
                                </Button>
                            </div>
                        }
                    />
                </div>

                <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
                    {/* Visual KTA Card */}
                    <div className="flex flex-col items-center lg:col-span-7">
                        <div ref={cardRef} className="w-full max-w-lg">
                            <OfficialKtaCard
                                data={{
                                    member_number: cardData.member_number || 'NSA-MEMBER',
                                    name: cardData.name,
                                    membership_type: cardData.membership_type,
                                    dpw: cardData.dpw,
                                    dpc: cardData.dpc,
                                    address_line_1: cardData.address_line_1,
                                    address_line_2: cardData.address_line_2,
                                    registered_at: cardData.registered_at,
                                    qr_value: cardData.verification_url,
                                }}
                                qrSize={54}
                                className="transition-transform hover:scale-[1.01]"
                            />
                        </div>

                        <p className="mt-3 text-center text-xs text-slate print:hidden">
                            Pindai QR code pada kartu untuk verifikasi publik identitas keanggotaan resmi.
                        </p>
                    </div>

                    {/* Informasi Validitas & Tautan Publik */}
                    <div className="space-y-6 lg:col-span-5 print:hidden">
                        <Card className="space-y-4 border-line p-6 shadow-soft">
                            <h3 className="flex items-center gap-2 font-display text-base font-bold text-navy">
                                <QrCodeIcon className="h-5 w-5 text-ocean" />
                                Verifikasi Keaslian KTA
                            </h3>
                            <p className="text-xs leading-relaxed text-slate">
                                Setiap KTA digital NSA dilengkapi kode identifikasi terenkripsi yang dapat dipindai oleh mitra perbankan, dinas kelautan dan perikanan, serta asosiasi perdagangan resmi.
                            </p>

                            <div className="rounded-xl border border-line bg-mist/50 p-3.5">
                                <span className="mb-1 block text-xs font-semibold text-slate">
                                    Tautan Verifikasi Publik:
                                </span>
                                <a
                                    href={cardData.verification_url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex items-center gap-1.5 break-all font-mono text-xs font-bold text-ocean underline hover:text-navy"
                                >
                                    {cardData.verification_url}
                                    <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                                </a>
                            </div>

                            <div className="pt-2">
                                <Button
                                    variant="primary"
                                    onClick={handlePrintOrDownload}
                                    className="w-full justify-center"
                                >
                                    <Download className="mr-2 h-4 w-4" />
                                    Cetak / Simpan KTA (PDF)
                                </Button>
                            </div>
                        </Card>
                    </div>
                </div>
            </div>
        </PortalLayout>
    );
}
