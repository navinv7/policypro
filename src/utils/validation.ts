import { DocumentAttachment } from '../types';
import { generateDocId } from './id';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^[6-9]\d{9}$/;

export function isValidEmail(email: string): boolean {
  return EMAIL_RE.test(email.trim());
}

export function isValidIndianPhone(phone: string): boolean {
  const digits = phone.replace(/[\s\-+]/g, '').replace(/^91/, '');
  return PHONE_RE.test(digits);
}

export const ALLOWED_DOC_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
];

export const MAX_DOC_SIZE_BYTES = 2 * 1024 * 1024; // 2 MB validation
const MAX_INLINE_DATAURL_BYTES = 1 * 1024 * 1024; // Store preview safely under 1 MB

export function validateAndReadDocument(
  file: File,
  category: DocumentAttachment['category']
): Promise<{ attachment?: DocumentAttachment; error?: string }> {
  return new Promise((resolve) => {
    if (!ALLOWED_DOC_TYPES.includes(file.type)) {
      resolve({ error: 'Only PDF, JPG, PNG, or WEBP files are allowed.' });
      return;
    }
    if (file.size > MAX_DOC_SIZE_BYTES) {
      resolve({ error: 'File size must not exceed 2 MB.' });
      return;
    }
    const baseAttachment: DocumentAttachment = {
      id: generateDocId(),
      name: file.name,
      type: file.type,
      size: file.size,
      uploadedAt: new Date().toISOString(),
      category,
    };

    if (file.size <= MAX_INLINE_DATAURL_BYTES) {
      const reader = new FileReader();
      reader.onload = () => {
        resolve({
          attachment: {
            ...baseAttachment,
            dataUrl: typeof reader.result === 'string' ? reader.result : undefined,
          },
        });
      };
      reader.onerror = () => resolve({ attachment: baseAttachment });
      reader.readAsDataURL(file);
    } else {
      resolve({ attachment: baseAttachment });
    }
  });
}
