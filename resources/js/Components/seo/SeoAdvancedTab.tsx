import Input from '@/Components/ui/Input';
import { AlertTriangle, Lock } from 'lucide-react';

interface SeoAdvancedTabProps {
    canManageAdvancedSeo: boolean;
    robotsIndex: boolean;
    onRobotsIndexChange: (val: boolean) => void;
    robotsFollow: boolean;
    onRobotsFollowChange: (val: boolean) => void;
    robotsAdvanced: string;
    onRobotsAdvancedChange: (val: string) => void;
    canonicalUrl: string;
    onCanonicalUrlChange: (val: string) => void;
    defaultCanonicalUrl: string;
    breadcrumbTitle: string;
    onBreadcrumbTitleChange: (val: string) => void;
    errors: Record<string, string>;
}

export default function SeoAdvancedTab(props: SeoAdvancedTabProps) {
    const hasCustomCanonical =
        props.canonicalUrl.trim() !== '' &&
        props.canonicalUrl.trim() !== props.defaultCanonicalUrl;

    return (
        <div className="space-y-5">
            {!props.canManageAdvancedSeo ? (
                <div className="flex items-start gap-2.5 rounded-lg border border-line bg-mist p-3.5 text-xs text-slate">
                    <Lock className="mt-0.5 h-4 w-4 shrink-0 text-navy" aria-hidden="true" />
                    <span>
                        Pengaturan indeksasi lanjutan hanya dapat diubah oleh Admin atau Superadmin yang berwenang.
                    </span>
                </div>
            ) : null}

            {(!props.robotsIndex || hasCustomCanonical) && (
                <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-lg border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-900"
                >
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
                    <div className="space-y-1">
                        {!props.robotsIndex ? (
                            <p>
                                <strong>Peringatan Noindex:</strong> Konten ini tidak akan diindeks oleh Google Search dan otomatis dikecualikan dari sitemap publik maupun Google News Sitemap.
                            </p>
                        ) : null}
                        {hasCustomCanonical ? (
                            <p>
                                <strong>Canonical Override Aktif:</strong> Google akan menganggap URL yang Anda masukkan sebagai sumber utama, bukan URL asli halaman ini.
                            </p>
                        ) : null}
                    </div>
                </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-line bg-white p-3.5">
                    <input
                        type="checkbox"
                        checked={props.robotsIndex}
                        disabled={!props.canManageAdvancedSeo}
                        onChange={(e) => props.onRobotsIndexChange(e.target.checked)}
                        className="mt-0.5 h-4 w-4 rounded border-line text-ocean focus:ring-ocean"
                    />
                    <div className="text-xs">
                        <span className="block font-semibold text-navy">
                            Izinkan mesin pencari mengindeks (index)
                        </span>
                        <span className="text-slate">
                            Default aktif untuk berita dan artikel publik.
                        </span>
                    </div>
                </label>

                <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-line bg-white p-3.5">
                    <input
                        type="checkbox"
                        checked={props.robotsFollow}
                        disabled={!props.canManageAdvancedSeo}
                        onChange={(e) => props.onRobotsFollowChange(e.target.checked)}
                        className="mt-0.5 h-4 w-4 rounded border-line text-ocean focus:ring-ocean"
                    />
                    <div className="text-xs">
                        <span className="block font-semibold text-navy">
                            Ikuti tautan di dalam halaman (follow)
                        </span>
                        <span className="text-slate">
                            Mengizinkan crawler menelusuri tautan internal dan referensi.
                        </span>
                    </div>
                </label>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                    <Input
                        id="seo-canonical-override"
                        label="Canonical URL Override (Opsional)"
                        type="url"
                        placeholder={props.defaultCanonicalUrl}
                        value={props.canonicalUrl}
                        disabled={!props.canManageAdvancedSeo}
                        onChange={(e) => props.onCanonicalUrlChange(e.target.value)}
                        error={props.errors.canonical_url}
                        maxLength={500}
                    />
                    <p className="mt-1 text-[11px] text-slate">
                        Kosongkan untuk memakai URL kanonik otomatis: <span className="font-mono">{props.defaultCanonicalUrl}</span>
                    </p>
                </div>

                <div>
                    <Input
                        id="seo-breadcrumb-title"
                        label="Judul Breadcrumb (Opsional)"
                        placeholder="Kosongkan untuk memakai judul utama"
                        value={props.breadcrumbTitle}
                        onChange={(e) => props.onBreadcrumbTitleChange(e.target.value)}
                        error={props.errors.breadcrumb_title}
                        maxLength={255}
                    />
                    <p className="mt-1 text-[11px] text-slate">
                        Digunakan pada BreadcrumbList JSON-LD jika judul utama terlalu panjang.
                    </p>
                </div>
            </div>

            <div>
                <Input
                    id="seo-robots-advanced"
                    label="Direktif Robots Lanjutan (max-image-preview, max-snippet, max-video-preview)"
                    placeholder="max-image-preview:large, max-snippet:-1, max-video-preview:-1"
                    value={props.robotsAdvanced}
                    disabled={!props.canManageAdvancedSeo}
                    onChange={(e) => props.onRobotsAdvancedChange(e.target.value)}
                    error={props.errors.robots_advanced}
                    maxLength={255}
                />
                <p className="mt-1 text-[11px] text-slate">
                    Standar rekomendasi Google News dan Discover: <span className="font-mono">max-image-preview:large, max-snippet:-1, max-video-preview:-1</span>.
                </p>
            </div>
        </div>
    );
}
