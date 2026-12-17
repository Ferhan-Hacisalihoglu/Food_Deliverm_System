export const LIMITS = {
  userName: { min: 3, max: 50 },
  email: 254,
  password: { min: 6, max: 64 },
  restaurantName: { min: 2, max: 60 },
  restaurantDescription: 300,
  address: 200,
  phone: 15,
  menuItemName: { min: 2, max: 60 },
  menuItemDescription: 200,
  price: 8,
  search: 80,
  imageMaxBytes: 5 * 1024 * 1024,
} as const;

const CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export function sanitizeText(value: string, maxLength: number) {
  return value.replace(CONTROL_CHARS, '').replace(/[<>]/g, '').slice(0, maxLength);
}

export function sanitizeNumberText(value: string, maxLength: number) {
  return value
    .replace(CONTROL_CHARS, '')
    .replace(/[^0-9.-]/g, '')
    .slice(0, maxLength);
}

export function sanitizePhone(value: string, maxLength: number) {
  const cleaned = value.replace(CONTROL_CHARS, '').replace(/[^0-9+]/g, '');
  const withSinglePlus = cleaned.replace(/(?!^)\+/g, '');
  return withSinglePlus.slice(0, maxLength);
}

export function isValidEmail(value: string) {
  const trimmed = value.trim();
  return trimmed.length <= LIMITS.email && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed);
}

export function validateImageFile(file: File | null): string | null {
  if (!file) return 'Please choose an image.';

  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return 'Image must be a JPEG, PNG or WebP file.';
  }

  if (file.size > LIMITS.imageMaxBytes) {
    return 'Image must be 5 MB or smaller.';
  }

  return null;
}

export function safeImageUrl(value?: string | null) {
  if (!value) return '';

  const trimmed = value.trim();

  if (
    /^https?:\/\//i.test(trimmed) ||
    /^data:image\//i.test(trimmed) ||
    trimmed.startsWith('/')
  ) {
    return trimmed;
  }

  return '';
}
