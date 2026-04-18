export interface QrContext {
  src: string | null;
  camp: string | null;
  table: number | null;
  utm: Record<string, string>;
}

const MAX_PARAM_LENGTH = 64;

function clamp(value: string | null): string | null {
  if (value === null) return null;
  return value.length > MAX_PARAM_LENGTH ? value.slice(0, MAX_PARAM_LENGTH) : value;
}

function parseTable(raw: string | null): number | null {
  if (raw === null) return null;
  if (!/^[1-9]\d*$/.test(raw)) return null;
  const n = Number(raw);
  return Number.isSafeInteger(n) && n > 0 ? n : null;
}

export function parseQrParams(input: string): QrContext {
  const query = input.includes('?') ? input.slice(input.indexOf('?') + 1) : '';
  const params = new URLSearchParams(query);

  const utm: Record<string, string> = {};
  for (const [key, value] of params.entries()) {
    if (key.startsWith('utm_')) {
      utm[key.slice(4)] = value;
    }
  }

  return {
    src: clamp(params.get('src')),
    camp: clamp(params.get('camp')),
    table: parseTable(params.get('t')),
    utm,
  };
}
