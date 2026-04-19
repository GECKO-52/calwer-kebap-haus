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
  const items = [
    { name: 'Döner Kebap', priceCents: 850 },
    { name: 'Pizza Margherita', priceCents: 900 },
    { name: 'Falafel Teller', priceCents: 950 },
  ];

  const formatPrice = (cents: number) =>
    (cents / 100).toFixed(2).replace('.', ',') + ' €';

  const svg = `<svg width="800" height="600" xmlns="http://www.w3.org/2000/svg">
    <rect width="800" height="600" fill="white"/>
    <text x="400" y="80" font-family="${FONT_STACK}" font-size="48"
          font-weight="bold" fill="black" text-anchor="middle">Speisekarte</text>
    <text x="400" y="140" font-family="${FONT_STACK}" font-size="28"
          fill="#555" text-anchor="middle">Hauptgerichte</text>
    ${items
      .map(
        (item, i) => `
      <text x="80" y="${240 + i * 80}" font-family="${FONT_STACK}"
            font-size="32" fill="black">${item.name}</text>
      <text x="720" y="${240 + i * 80}" font-family="${FONT_STACK}"
            font-size="32" fill="black" text-anchor="end">${formatPrice(item.priceCents)}</text>
    `
      )
      .join('')}
  </svg>`;

  const buffer = await sharp(Buffer.from(svg))
    .resize(1024, null, { fit: 'inside', withoutEnlargement: true })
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
