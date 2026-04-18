import { describe, it, expect } from 'vitest';
import { generateQrToken, QR_TOKEN_ALPHABET, QR_TOKEN_LENGTH } from './token';

describe('generateQrToken', () => {
  it('produces a string of configured length', () => {
    const token = generateQrToken();
    expect(token).toHaveLength(QR_TOKEN_LENGTH);
  });

  it('uses only the unambiguous alphabet', () => {
    for (let i = 0; i < 200; i++) {
      const token = generateQrToken();
      for (const ch of token) {
        expect(QR_TOKEN_ALPHABET).toContain(ch);
      }
    }
  });

  it('excludes visually ambiguous characters (0,O,o,1,l,I)', () => {
    const ambiguous = ['0', 'O', 'o', '1', 'l', 'I'];
    for (const ch of ambiguous) {
      expect(QR_TOKEN_ALPHABET).not.toContain(ch);
    }
  });

  it('yields unique tokens across 1000 generations (collision-resistant)', () => {
    const set = new Set<string>();
    for (let i = 0; i < 1000; i++) set.add(generateQrToken());
    expect(set.size).toBe(1000);
  });
});
