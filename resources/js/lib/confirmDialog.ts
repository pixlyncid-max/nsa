import { create } from 'zustand';

export type DialogTone = 'danger' | 'warning' | 'info' | 'success';

export interface DialogOptions {
    title?: string;
    message: string;
    confirmLabel?: string;
    cancelLabel?: string;
    tone?: DialogTone;
    mode?: 'confirm' | 'alert';
}

interface ActiveDialog extends Required<Omit<DialogOptions, 'title'>> {
    title: string;
    resolve: (value: boolean) => void;
}

interface ConfirmDialogState {
    current: ActiveDialog | null;
    open: (options: DialogOptions) => Promise<boolean>;
    close: (result: boolean) => void;
}

export const useConfirmDialogStore = create<ConfirmDialogState>((set, get) => ({
    current: null,
    open: (options) =>
        new Promise<boolean>((resolve) => {
            const prev = get().current;
            if (prev) {
                prev.resolve(false);
            }
            const mode = options.mode ?? 'confirm';
            const tone = options.tone ?? (mode === 'confirm' ? 'danger' : 'info');
            set({
                current: {
                    title:
                        options.title ??
                        (mode === 'confirm' ? 'Konfirmasi Tindakan' : 'Pemberitahuan'),
                    message: options.message,
                    confirmLabel:
                        options.confirmLabel ?? (mode === 'confirm' ? 'Ya, Lanjutkan' : 'Mengerti'),
                    cancelLabel: options.cancelLabel ?? 'Batal',
                    tone,
                    mode,
                    resolve,
                },
            });
        }),
    close: (result) => {
        const current = get().current;
        if (current) {
            current.resolve(result);
        }
        set({ current: null });
    },
}));

export function showConfirm(
    options: string | DialogOptions
): Promise<boolean> {
    const normalized: DialogOptions =
        typeof options === 'string' ? { message: options } : options;
    return useConfirmDialogStore.getState().open({
        ...normalized,
        mode: 'confirm',
    });
}

export function showAlert(options: string | DialogOptions): Promise<void> {
    const normalized: DialogOptions =
        typeof options === 'string' ? { message: options } : options;
    return useConfirmDialogStore
        .getState()
        .open({
            ...normalized,
            mode: 'alert',
            tone: normalized.tone ?? 'info',
        })
        .then(() => undefined);
}
