import sharp from 'sharp';
import { mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const clientDir = path.resolve(scriptDir, '..');
const publicDir = path.join(clientDir, 'public');
const logoPath = path.join(publicDir, 'logo.svg');
const logoSvg = await readFile(logoPath);

await mkdir(publicDir, { recursive: true });

async function writeIcon(fileName, size) {
  await sharp(logoSvg, { density: 1024 })
    .resize(size, size, { fit: 'contain' })
    .png({ compressionLevel: 9 })
    .toFile(path.join(publicDir, fileName));
}

async function writeMaskableIcon(fileName, size) {
  const contentSize = Math.round(size * 0.8);
  const logo = await sharp(logoSvg, { density: 1024 })
    .resize(contentSize, contentSize, { fit: 'contain' })
    .png()
    .toBuffer();

  await sharp({
    create: {
      width: size,
      height: size,
      channels: 4,
      background: { r: 11, g: 110, b: 79, alpha: 1 },
    },
  })
    .composite([{ input: logo, gravity: 'centre' }])
    .png({ compressionLevel: 9 })
    .toFile(path.join(publicDir, fileName));
}

await Promise.all([
  writeIcon('pwa-192x192.png', 192),
  writeIcon('pwa-512x512.png', 512),
  writeIcon('apple-touch-icon.png', 180),
  writeMaskableIcon('maskable-192x192.png', 192),
  writeMaskableIcon('maskable-512x512.png', 512),
]);

console.log(`Generated PWA icons from ${path.relative(clientDir, logoPath)} in ${path.relative(clientDir, publicDir)}`);
