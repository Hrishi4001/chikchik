import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, 'public', 'images', 'creatives');
const PRODUCTS_DIR = path.join(ROOT, 'public', 'images', 'products');

await fs.mkdir(OUT_DIR, { recursive: true });

// Remove previous slop drafts if any
for (const old of await fs.readdir(OUT_DIR)) {
  if (old.endsWith('.png')) await fs.unlink(path.join(OUT_DIR, old));
}

function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Samples the top-left corner pixel color of a studio image so we can extend
 * the studio backdrop seamlessly edge-to-edge with zero visible box edges.
 */
async function sampleCornerHex(filePath) {
  const { data } = await sharp(filePath)
    .resize(40, 40, { fit: 'cover' })
    .raw()
    .toBuffer({ resolveWithObject: true });
  const r = data[0];
  const g = data[1];
  const b = data[2];
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

/**
 * Studio poster ad (4:5 1080x1350): full-bleed seamless studio backdrop,
 * real open-lid/flame product photo dominating 75%+ of the canvas,
 * minimal Swiss/editorial poster typography — NO floating rounded boxes, NO pill buttons.
 */
async function buildStudioPoster({
  outFile,
  productFile,
  headline,
  subline,
  price = '₹499',
  edition,
  accent,
  darkBg = false,
  offsetY = 0
}) {
  const W = 1080;
  const H = 1350;
  const filePath = path.join(PRODUCTS_DIR, productFile);
  const cornerBg = await sampleCornerHex(filePath);
  const ink = darkBg ? '#F5F3EE' : '#12110F';
  const muted = darkBg ? 'rgba(245,243,238,0.72)' : 'rgba(18,17,15,0.62)';
  const rule = darkBg ? 'rgba(245,243,238,0.22)' : 'rgba(18,17,15,0.16)';

  const photoBuf = await sharp(filePath)
    .resize(W, H, { fit: 'cover', position: 'center' })
    .toBuffer();

  // For portrait images that already match 3:4, use full width edge-to-edge on matched background
  const meta = await sharp(filePath).metadata();
  const isCloseRatio = meta.width && meta.height && Math.abs(meta.width / meta.height - W / H) < 0.1;

  let baseLayers;
  if (isCloseRatio) {
    baseLayers = [{ input: photoBuf, top: 0, left: 0 }];
  } else {
    const fitted = await sharp(filePath)
      .resize(W, 1240, { fit: 'contain', background: cornerBg })
      .toBuffer();
    baseLayers = [{ input: fitted, top: Math.round((H - 1240) / 2) + offsetY, left: 0 }];
  }

  // Subtle top/bottom gradient scrim only where text sits so the lighter stays crisp & untouched
  const svg = Buffer.from(`
    <svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="topScrim" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${darkBg ? '#0A0A0B' : cornerBg}" stop-opacity="${darkBg ? '0.78' : '0.92'}"/>
          <stop offset="70%" stop-color="${darkBg ? '#0A0A0B' : cornerBg}" stop-opacity="0"/>
        </linearGradient>
        <linearGradient id="botScrim" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stop-color="${darkBg ? '#0A0A0B' : cornerBg}" stop-opacity="${darkBg ? '0.88' : '0.96'}"/>
          <stop offset="65%" stop-color="${darkBg ? '#0A0A0B' : cornerBg}" stop-opacity="0"/>
        </linearGradient>
      </defs>

      <rect x="0" y="0" width="${W}" height="240" fill="url(#topScrim)"/>
      <rect x="0" y="${H - 250}" width="${W}" height="250" fill="url(#botScrim)"/>

      <!-- Top editorial bar -->
      <text x="64" y="84" font-family="Helvetica Neue, Arial, sans-serif" font-size="22" font-weight="800" letter-spacing="3.5" fill="${ink}">CHIKCHIK</text>
      <text x="${W - 64}" y="84" text-anchor="end" font-family="Helvetica Neue, Arial, sans-serif" font-size="20" font-weight="700" letter-spacing="2.2" fill="${muted}">${escapeXml(edition)}</text>
      <line x1="64" y1="104" x2="${W - 64}" y2="104" stroke="${rule}" stroke-width="1.5"/>

      <!-- Bottom editorial lockup -->
      <line x1="64" y1="${H - 178}" x2="${W - 64}" y2="${H - 178}" stroke="${rule}" stroke-width="1.5"/>
      <text x="64" y="${H - 110}" font-family="Helvetica Neue, Arial, sans-serif" font-size="60" font-weight="900" letter-spacing="-1.5" fill="${ink}">${escapeXml(headline)}</text>
      <text x="64" y="${H - 64}" font-family="Helvetica Neue, Arial, sans-serif" font-size="24" font-weight="500" fill="${muted}">${escapeXml(subline)}</text>

      <!-- Right-aligned crisp price mark -->
      <text x="${W - 64}" y="${H - 108}" text-anchor="end" font-family="Helvetica Neue, Arial, sans-serif" font-size="52" font-weight="900" letter-spacing="-1" fill="${accent}">${escapeXml(price)}</text>
      <text x="${W - 64}" y="${H - 64}" text-anchor="end" font-family="Helvetica Neue, Arial, sans-serif" font-size="19" font-weight="700" letter-spacing="1.6" fill="${muted}">PRE-ORDER · SHIPS NEXT WK</text>
    </svg>
  `);

  await sharp({
    create: { width: W, height: H, channels: 4, background: cornerBg }
  })
    .composite([...baseLayers, { input: svg, top: 0, left: 0 }])
    .png()
    .toFile(path.join(OUT_DIR, outFile));
}

/**
 * Full-bleed 9:16 Story/Reel cover (1080x1920) using real open-flame hero shot.
 */
async function buildFullBleedStory({
  outFile,
  productFile,
  headline1,
  headline2,
  subline,
  edition,
  accent
}) {
  const W = 1080;
  const H = 1920;
  const filePath = path.join(PRODUCTS_DIR, productFile);

  const photo = await sharp(filePath)
    .resize(W, H, { fit: 'cover', position: 'center' })
    .toBuffer();

  const svg = Buffer.from(`
    <svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="topS" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#09090B" stop-opacity="0.82"/>
          <stop offset="100%" stop-color="#09090B" stop-opacity="0"/>
        </linearGradient>
        <linearGradient id="botS" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stop-color="#09090B" stop-opacity="0.92"/>
          <stop offset="100%" stop-color="#09090B" stop-opacity="0"/>
        </linearGradient>
      </defs>
      <rect x="0" y="0" width="${W}" height="420" fill="url(#topS)"/>
      <rect x="0" y="${H - 520}" width="${W}" height="520" fill="url(#botS)"/>

      <text x="68" y="210" font-family="Helvetica Neue, Arial, sans-serif" font-size="24" font-weight="800" letter-spacing="4" fill="#F5F3EE">CHIKCHIK</text>
      <text x="${W - 68}" y="210" text-anchor="end" font-family="Helvetica Neue, Arial, sans-serif" font-size="21" font-weight="700" letter-spacing="2.5" fill="rgba(245,243,238,0.75)">${escapeXml(edition)}</text>
      <line x1="68" y1="234" x2="${W - 68}" y2="234" stroke="rgba(245,243,238,0.28)" stroke-width="1.5"/>

      <text x="68" y="${H - 310}" font-family="Helvetica Neue, Arial, sans-serif" font-size="78" font-weight="900" letter-spacing="-2" fill="#F5F3EE">${escapeXml(headline1)}</text>
      <text x="68" y="${H - 228}" font-family="Helvetica Neue, Arial, sans-serif" font-size="78" font-weight="900" letter-spacing="-2" fill="${accent}">${escapeXml(headline2)}</text>

      <line x1="68" y1="${H - 188}" x2="${W - 68}" y2="${H - 188}" stroke="rgba(245,243,238,0.28)" stroke-width="1.5"/>
      <text x="68" y="${H - 134}" font-family="Helvetica Neue, Arial, sans-serif" font-size="27" font-weight="500" fill="rgba(245,243,238,0.85)">${escapeXml(subline)}</text>
      <text x="${W - 68}" y="${H - 130}" text-anchor="end" font-family="Helvetica Neue, Arial, sans-serif" font-size="38" font-weight="900" fill="#F5F3EE">₹499</text>
    </svg>
  `);

  await sharp(photo)
    .composite([{ input: svg, top: 0, left: 0 }])
    .png()
    .toFile(path.join(OUT_DIR, outFile));
}

/**
 * Full-bleed contact-sheet poster (4:5 1080x1350) featuring 4 real OPEN-FLAME lighters
 * tiled edge-to-edge with crisp hairline dividers — looks like a real print campaign.
 */
async function buildOpenFlameGrid() {
  const W = 1080;
  const H = 1350;
  const topH = 148;
  const botH = 162;
  const gridH = H - topH - botH;
  const cellW = W / 2;
  const cellH = gridH / 2;

  const tiles = [
    { file: '407-lorry-flip-top-lighter-4.jpg', tag: '02/07 ROAD KING' },
    { file: 'king-deluxe-jet-lighter-4.jpg', tag: '01/07 KING DELUXE' },
    { file: 'mexican-wrestler-flip-top-lighter-4.jpg', tag: '03/07 WRESTLER' },
    { file: 'lucifer-flip-top-lighter-4.jpg', tag: '04/07 LUCIFER' }
  ];

  const composites = [];
  const labelNodes = [];

  for (let i = 0; i < tiles.length; i++) {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = col * cellW;
    const y = topH + row * cellH;
    const buf = await sharp(path.join(PRODUCTS_DIR, tiles[i].file))
      .resize(cellW, cellH, { fit: 'cover', position: 'center' })
      .toBuffer();
    composites.push({ input: buf, top: y, left: x });
    labelNodes.push(
      `<text x="${x + 22}" y="${y + cellH - 22}" font-family="Helvetica Neue, Arial, sans-serif" font-size="18" font-weight="800" letter-spacing="1.6" fill="#FFFFFF" stroke="#000000" stroke-width="0.6" stroke-opacity="0.35">${escapeXml(tiles[i].tag)}</text>`
    );
  }

  const svg = Buffer.from(`
    <svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
      <!-- Top strip -->
      <rect x="0" y="0" width="${W}" height="${topH}" fill="#11100E"/>
      <text x="56" y="74" font-family="Helvetica Neue, Arial, sans-serif" font-size="22" font-weight="800" letter-spacing="3.5" fill="#F5F3EE">CHIKCHIK · DROP 01</text>
      <text x="${W - 56}" y="74" text-anchor="end" font-family="Helvetica Neue, Arial, sans-serif" font-size="20" font-weight="700" letter-spacing="2" fill="rgba(245,243,238,0.68)">SOLID METAL FLIP-TOPS</text>
      <text x="56" y="118" font-family="Helvetica Neue, Arial, sans-serif" font-size="38" font-weight="900" letter-spacing="-0.8" fill="#F5F3EE">NOT MATCHBOXES. REAL METAL LIGHTERS.</text>

      <!-- Crisp hairline cross divider -->
      <line x1="${cellW}" y1="${topH}" x2="${cellW}" y2="${topH + gridH}" stroke="#11100E" stroke-width="4"/>
      <line x1="0" y1="${topH + cellH}" x2="${W}" y2="${topH + cellH}" stroke="#11100E" stroke-width="4"/>

      <!-- Subtle bottom scrim inside each tile for label legibility -->
      <rect x="0" y="${topH + cellH - 64}" width="${W}" height="64" fill="#000000" fill-opacity="0.28"/>
      <rect x="0" y="${topH + gridH - 64}" width="${W}" height="64" fill="#000000" fill-opacity="0.28"/>
      ${labelNodes.join('\n')}

      <!-- Bottom strip -->
      <rect x="0" y="${H - botH}" width="${W}" height="${botH}" fill="#11100E"/>
      <text x="56" y="${H - 96}" font-family="Helvetica Neue, Arial, sans-serif" font-size="48" font-weight="900" letter-spacing="-1" fill="#F5F3EE">₹499 EACH</text>
      <text x="56" y="${H - 48}" font-family="Helvetica Neue, Arial, sans-serif" font-size="23" font-weight="600" fill="#E8622A">Collect 3+ &amp; save 10% · Pre-order</text>
      <text x="${W - 56}" y="${H - 72}" text-anchor="end" font-family="Helvetica Neue, Arial, sans-serif" font-size="21" font-weight="700" letter-spacing="2" fill="rgba(245,243,238,0.75)">CHIKCHIK.CLUB</text>
    </svg>
  `);

  await sharp({
    create: { width: W, height: H, channels: 4, background: '#11100E' }
  })
    .composite([...composites, { input: svg, top: 0, left: 0 }])
    .png()
    .toFile(path.join(OUT_DIR, 'drop-01-open-flame-grid.png'));
}

await Promise.all([
  buildStudioPoster({
    outFile: 'road-king-open-flame.png',
    productFile: '407-lorry-flip-top-lighter-4.jpg',
    headline: 'ROAD KING',
    subline: 'Solid metal flip-top · Pre-order only',
    edition: 'DROP 01 · 02/07',
    accent: '#C9471A'
  }),
  buildStudioPoster({
    outFile: 'king-deluxe-open-flame.png',
    productFile: 'king-deluxe-jet-lighter-4.jpg',
    headline: 'KING DELUXE',
    subline: '15 paise matchbox art. Real metal flame.',
    edition: 'DROP 01 · 01/07',
    accent: '#B3261E'
  }),
  buildStudioPoster({
    outFile: 'great-white-open-jaw.png',
    productFile: 'great-white-flip-top-lighter-3.jpg',
    headline: 'THE GREAT WHITE',
    subline: 'Flick the lid. Jaws snap open.',
    edition: 'DROP 01 · 07/07',
    accent: '#C81D25'
  }),
  buildStudioPoster({
    outFile: 'jager-bomb-open-flame.png',
    productFile: 'jager-bomb-flip-top-lighter-4.jpg',
    headline: 'JAGER BOMB',
    subline: 'Embossed bottle-green metal · Pre-order',
    edition: 'DROP 01 · 06/07',
    accent: '#E8622A',
    darkBg: true
  }),
  buildFullBleedStory({
    outFile: 'wrestler-story-flame.png',
    productFile: 'mexican-wrestler-flip-top-lighter-4.jpg',
    headline1: 'SOLID METAL.',
    headline2: 'REAL FLAME.',
    subline: 'Pre-order · Dispatches next week',
    edition: 'DROP 01 · 03/07',
    accent: '#E8622A'
  }),
  buildOpenFlameGrid()
]);

console.log('Generated 6 full-bleed open-flame creatives in', OUT_DIR);
