import { useEffect, useState } from 'react';
import { subscribeToasts, toast, type ToastItem, type ToastType } from '../lib/toast';

const TOAST_DURATION_MS = 4500;

const toastContainerClass: Record<ToastType, string> = {
  success: 'toast toast--success',
  error: 'toast toast--error',
  info: 'toast toast--info',
};

const toastIcon: Record<ToastType, string> = {
  success: '✓',
  error: '!',
  info: 'i',
};

export function Toaster() {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    return subscribeToasts((item) => {
      setToasts((current) => [...current.slice(-3), item]);

      window.setTimeout(() => {
        setToasts((current) => current.filter((entry) => entry.id !== item.id));
      }, TOAST_DURATION_MS);
    });
  }, []);

  if (toasts.length === 0) return null;

  return (
    <div
      className="pointer-events-none fixed inset-x-3 top-3 z-[100] flex flex-col items-stretch gap-2 sm:inset-x-auto sm:top-5 sm:right-5 sm:items-end"
      aria-live="polite"
    >
      {toasts.map((item) => (
        <div
          key={item.id}
          className={`${toastContainerClass[item.type]} pointer-events-auto flex w-full items-start gap-3 rounded-xl px-4 py-3 text-sm font-medium shadow-[0_12px_32px_rgba(15,23,42,0.18)] sm:w-auto sm:max-w-sm sm:min-w-72`}
          role={item.type === 'error' ? 'alert' : 'status'}
        >
          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-black/10 text-xs font-bold">
            {toastIcon[item.type]}
          </span>
          <span className="flex-1 break-words">{item.message}</span>
          <button
            type="button"
            className="shrink-0 rounded px-1 text-base leading-none opacity-60 transition hover:opacity-100"
            aria-label="Close notification"
            onClick={() =>
              setToasts((current) => current.filter((entry) => entry.id !== item.id))
            }
          >
            ×
          </button>
        </div>
      ))}
    </div>
  );
}

export function AlertToast({
  type,
  message,
}: {
  type: 'success' | 'error';
  message: string | null | undefined;
}) {
  useEffect(() => {
    if (!message) return;

    if (type === 'error') {
      toast.error(message);
    } else {
      toast.success(message);
    }
  }, [type, message]);

  return null;
}
