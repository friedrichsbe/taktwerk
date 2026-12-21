// Erzeugt alle App-Symbole aus einer Zeichnung: node scripts/icons.mjs
import sharp from 'sharp';
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const SKY = '#2a45b8';

// Kopf der Amsel, mittig in einem 100er-Quadrat.
const head = `
  <circle cx="34" cy="34" r="22" fill="#f5b81f"/>
  <path d="M25 58 C23 36 39 24 53 25 C71 26 79 39 77 55 C75 70 63 78 50 78 C36 77 26 70 25 58 Z" fill="#16141a"/>
  <path d="M46 26 C43 18 47 13 52 11 C51 17 53 22 57 26 Z" fill="#16141a"/>
  <path d="M73 47 L95 54 L74 62 C70 57 70 51 73 47 Z" fill="#f5b81f"/>
  <circle cx="60" cy="48" r="8" fill="#f5b81f"/>
  <circle cx="60.5" cy="48" r="4.2" fill="#16141a"/>
  <circle cx="62" cy="46" r="1.5" fill="#f8f6ef"/>`;

/** `scale` < 1 lässt Rand für Android, das Symbole rund oder eckig beschneidet. */
function svg({ size, scale = 1, background = 'square' }) {
  const shape =
    background === 'square' ? `<rect width="100" height="100" fill="${SKY}"/>`
    : background === 'round' ? `<circle cx="50" cy="50" r="50" fill="${SKY}"/>`
    : '';
  const offset = 50 * (1 - scale);
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100">${shape}<g transform="translate(${offset - 1} ${offset}) scale(${scale})">${head}</g></svg>`,
  );
}

const write = (path, options) => sharp(svg(options)).png().toFile(path);

const web = join(root, 'public', 'icons');
mkdirSync(web, { recursive: true });
await Promise.all([
  write(join(web, 'icon-192.png'), { size: 192 }),
  write(join(web, 'icon-512.png'), { size: 512 }),
  write(join(web, 'maskable-512.png'), { size: 512, scale: 0.75 }),
]);

const res = join(root, 'android', 'app', 'src', 'main', 'res');
if (existsSync(res)) {
  const densities = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
  await Promise.all(
    Object.entries(densities).flatMap(([name, factor]) => {
      const dir = join(res, `mipmap-${name}`);
      mkdirSync(dir, { recursive: true });
      return [
        write(join(dir, 'ic_launcher.png'), { size: 48 * factor, scale: 0.9 }),
        write(join(dir, 'ic_launcher_round.png'), { size: 48 * factor, scale: 0.75, background: 'round' }),
        write(join(dir, 'ic_launcher_foreground.png'), { size: 108 * factor, scale: 0.58, background: 'none' }),
      ];
    }),
  );
  writeFileSync(
    join(res, 'values', 'ic_launcher_background.xml'),
    `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">${SKY}</color>\n</resources>\n`,
  );

  // Startbild: statt des Capacitor-Logos die Amsel auf Blau, in den vorhandenen Größen.
  for (const dir of readdirSync(res).filter((d) => d.startsWith('drawable'))) {
    const file = join(res, dir, 'splash.png');
    if (!existsSync(file)) continue;
    const { width, height } = await sharp(file).metadata();
    const mark = await sharp(svg({ size: Math.round(Math.min(width, height) * 0.4), background: 'none' })).png().toBuffer();
    const image = await sharp({ create: { width, height, channels: 4, background: SKY } })
      .composite([{ input: mark }])
      .png()
      .toBuffer();
    writeFileSync(file, image);
  }
}
console.log('Symbole erzeugt.');
