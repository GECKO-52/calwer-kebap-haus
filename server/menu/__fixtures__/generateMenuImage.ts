import sharp from 'sharp';

export interface MenuImageFixture {
  buffer: Buffer;
  base64: string;
  mediaType: 'image/png';
  expectedItems: Array<{ name: string; priceCents: number }>;
}

// Cross-platform font-stack. Arial exists on macOS/Windows, Liberation Sans on
// most Linux distros, DejaVu Sans in Docker base images. `sans-serif` as final
// generic family so FontConfig always resolves to *something* readable —
// prevents the "empty rectangles" failure mode in CI / containers.
const FONT_STACK = "Arial, 'Liberation Sans', 'DejaVu Sans', sans-serif";

export async function generateMenuImage(): Promise<MenuImageFixture> {
  // Denser, more realistic layout — vision LLMs are noticeably more reliable
  // on text-heavy menus than on sparse ones. 6 items across 2 categories
  // mirrors the information density of an actual printed Imbiss card.
  const items = [
    { name: 'Döner Kebap', priceCents: 850 },
    { name: 'Dürüm', priceCents: 950 },
    { name: 'Falafel Teller', priceCents: 950 },
    { name: 'Pizza Margherita', priceCents: 900 },
    { name: 'Pizza Salami', priceCents: 1000 },
    { name: 'Pizza Thunfisch', priceCents: 1100 },
  ];

  const formatPrice = (cents: number) =>
    (cents / 100).toFixed(2).replace('.', ',') + ' €';

  const row = (y: number, name: string, price: string) => `
    <text x="90" y="${y}" font-family="${FONT_STACK}" font-size="28" fill="black">${name}</text>
    <line x1="90" y1="${y + 10}" x2="1000" y2="${y + 10}" stroke="#ddd" stroke-width="1" stroke-dasharray="3,3"/>
    <text x="1000" y="${y}" font-family="${FONT_STACK}" font-size="28" fill="black" text-anchor="end">${price}</text>`;

  const svg = `<svg width="1080" height="900" xmlns="http://www.w3.org/2000/svg">
    <rect width="1080" height="900" fill="white"/>
    <text x="540" y="90" font-family="${FONT_STACK}" font-size="52" font-weight="bold" fill="black" text-anchor="middle">Speisekarte</text>
    <line x1="340" y1="115" x2="740" y2="115" stroke="black" stroke-width="2"/>

    <text x="90" y="200" font-family="${FONT_STACK}" font-size="32" font-weight="bold" fill="black">Türkische Küche</text>
    ${row(270, items[0].name, formatPrice(items[0].priceCents))}
    ${row(330, items[1].name, formatPrice(items[1].priceCents))}
    ${row(390, items[2].name, formatPrice(items[2].priceCents))}

    <text x="90" y="520" font-family="${FONT_STACK}" font-size="32" font-weight="bold" fill="black">Pizza</text>
    ${row(590, items[3].name, formatPrice(items[3].priceCents))}
    ${row(650, items[4].name, formatPrice(items[4].priceCents))}
    ${row(710, items[5].name, formatPrice(items[5].priceCents))}
  </svg>`;

  const buffer = await sharp(Buffer.from(svg))
    .resize(1080, null, { fit: 'inside', withoutEnlargement: false })
    .png({ quality: 90 })
    .toBuffer();

  return {
    buffer,
    base64: buffer.toString('base64'),
    mediaType: 'image/png',
    expectedItems: items,
  };
}

/**
 * Dev-only helper: persist the fixture PNG to disk for manual inspection.
 * Not called from any test — useful when the live-vision test fails and you
 * need to eyeball what Claude actually sees. Dynamic import of fs so the
 * helper imposes no overhead on normal test runs.
 */
export async function writeFixtureToDisk(outPath: string): Promise<void> {
  const fixture = await generateMenuImage();
  const fs = await import('node:fs/promises');
  await fs.writeFile(outPath, fixture.buffer);
}
