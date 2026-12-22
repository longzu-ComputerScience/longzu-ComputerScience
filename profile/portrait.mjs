// Prepares the hero photo: a PNG with a transparent background becomes profile/assets/portrait.webp.
//   npm run portrait -- path/to/cutout.png
import sharp from 'sharp';

const file = process.argv[2];
if (!file) throw new Error('Usage: npm run portrait -- path/to/cutout.png');
const info = await sharp(file).resize({ width: 612, withoutEnlargement: true }).webp({ quality: 82, alphaQuality: 90, effort: 6 })
  .toFile(new URL('./assets/portrait.webp', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1').replaceAll('%20', ' '));
console.log(`portrait.webp: ${info.width} x ${info.height}, ${Math.round(info.size / 1024)} kB`);
