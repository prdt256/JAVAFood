/**
 * Lazy-loads Midtrans Snap.js only when the user initiates an online payment,
 * keeping initial page load zero-overhead.
 */

declare global {
    interface Window {
        snap?: {
            pay: (
                token: string,
                callbacks?: {
                    onSuccess?: (result: any) => void;
                    onPending?: (result: any) => void;
                    onError?: (result: any) => void;
                    onClose?: () => void;
                }
            ) => void;
        };
    }
}

let snapLoadPromise: Promise<void> | null = null;
let loadedScriptUrl: string | null = null;

export function loadMidtransSnap(snapJsUrl: string, clientKey: string): Promise<void> {
    if (typeof window === 'undefined') {
        return Promise.reject(new Error('Browser environment required'));
    }

    if (window.snap && loadedScriptUrl === snapJsUrl) {
        return Promise.resolve();
    }

    if (snapLoadPromise && loadedScriptUrl === snapJsUrl) {
        return snapLoadPromise;
    }

    loadedScriptUrl = snapJsUrl;
    snapLoadPromise = new Promise<void>((resolve, reject) => {
        const existing = document.querySelector<HTMLScriptElement>('script[data-midtrans-snap="1"]');
        if (existing) {
            existing.remove();
        }

        const script = document.createElement('script');
        script.src = snapJsUrl;
        script.async = true;
        script.setAttribute('data-client-key', clientKey);
        script.setAttribute('data-midtrans-snap', '1');
        script.onload = () => resolve();
        script.onerror = () => {
            snapLoadPromise = null;
            reject(new Error('Gagal memuat Midtrans Snap.js'));
        };
        document.body.appendChild(script);
    });

    return snapLoadPromise;
}

export interface PaymentSuccessToast {
    title: string;
    message: string;
    orderId?: string;
}

const PAYMENT_TOAST_KEY = 'javafood:payment_success_toast';
export const PAYMENT_TOAST_EVENT = 'javafood:payment-toast';

export function pushPaymentSuccessToast(payload: PaymentSuccessToast): void {
    if (typeof window === 'undefined') return;
    try {
        window.sessionStorage.setItem(PAYMENT_TOAST_KEY, JSON.stringify(payload));
    } catch {
        // Ignore storage errors
    }
    window.dispatchEvent(new CustomEvent<PaymentSuccessToast>(PAYMENT_TOAST_EVENT, { detail: payload }));
}

export function consumePaymentSuccessToast(): PaymentSuccessToast | null {
    if (typeof window === 'undefined') return null;
    try {
        const raw = window.sessionStorage.getItem(PAYMENT_TOAST_KEY);
        if (!raw) return null;
        window.sessionStorage.removeItem(PAYMENT_TOAST_KEY);
        return JSON.parse(raw) as PaymentSuccessToast;
    } catch {
        return null;
    }
}

export async function openMidtransSnap(params: {
    snapToken: string;
    clientKey: string;
    snapJsUrl: string;
    onSuccess?: (result: any) => void;
    onPending?: (result: any) => void;
    onError?: (result: any) => void;
    onClose?: () => void;
}): Promise<void> {
    await loadMidtransSnap(params.snapJsUrl, params.clientKey);
    if (!window.snap) {
        throw new Error('Midtrans Snap tidak tersedia.');
    }

    window.snap.pay(params.snapToken, {
        onSuccess: params.onSuccess,
        onPending: params.onPending,
        onError: params.onError,
        onClose: params.onClose,
    });
}
