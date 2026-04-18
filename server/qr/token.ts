import { customAlphabet } from 'nanoid';

export const QR_TOKEN_ALPHABET =
  '23456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz';

export const QR_TOKEN_LENGTH = 8;

const nano = customAlphabet(QR_TOKEN_ALPHABET, QR_TOKEN_LENGTH);

export function generateQrToken(): string {
  return nano();
}
