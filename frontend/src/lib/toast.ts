export type ToastType = 'success' | 'error' | 'info';

export interface ToastItem {
  id: number;
  type: ToastType;
  message: string;
}

type ToastListener = (item: ToastItem) => void;

const listeners = new Set<ToastListener>();
let nextId = 1;
let lastEmit: { type: ToastType; message: string; at: number } | null = null;

export function subscribeToasts(listener: ToastListener) {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

function emit(type: ToastType, message: string) {
  const now = Date.now();

  // The same alert can be triggered twice in a row (for example in StrictMode).
  if (lastEmit && lastEmit.type === type && lastEmit.message === message && now - lastEmit.at < 300) {
    return;
  }

  lastEmit = { type, message, at: now };

  const item: ToastItem = { id: nextId++, type, message };
  listeners.forEach((listener) => listener(item));
}

export const toast = {
  success: (message: string) => emit('success', message),
  error: (message: string) => emit('error', message),
  info: (message: string) => emit('info', message),
};
