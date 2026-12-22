// Fails when something would break on GitHub: missing files, malformed SVG, external resources, theme mix-ups.
import { readFile, readdir } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const errors = [];
const readme = await readFile(new URL('README.md', root), 'utf8');
const used = new Set([...readme.matchAll(/(?:src|srcset)="([^"]+)"/g)].map((m) => m[1]));
const files = (await readdir(new URL('profile/cards/', root))).map((f) => `profile/cards/${f}`);
for (const f of used) if (!files.includes(f)) errors.push(`README points to a missing file: ${f}`);
for (const f of files) if (!used.has(f)) errors.push(`Unused card: ${f}`);
for (const [img] of readme.matchAll(/<img[^>]*>/g)) if (!/alt="[^"]{10,}"/.test(img)) errors.push(`Image without useful alt text: ${img}`);
for (const [, media] of readme.matchAll(/media="([^"]+)"/g)) {
  if (media.includes('width') && media.includes('color-scheme')) errors.push(`"${media}" mixes width and theme; GitHub drops the width part when a viewer pins a theme`);
}
for (const [a] of readme.matchAll(/<a [^>]*>\s|\s<\/a>/g)) errors.push(`Space inside a link draws a stray underline: ${JSON.stringify(a)}`);

for (const f of files) {
  const svg = await readFile(new URL(f, root), 'utf8');
  const stack = [];
  for (const [, close, tag, self] of svg.replace(/<style>[^]*?<\/style>/g, '').matchAll(/<(\/?)([\w:-]+)(?:\s+[\w:-]+="[^"<]*")*\s*(\/?)>/g)) {
    if (close) { if (stack.pop() !== tag) { errors.push(`${f}: malformed near </${tag}>`); break; } } else if (!self) stack.push(tag);
  }
  if (stack.length) errors.push(`${f}: unclosed <${stack.at(-1)}>`);
  if (/<script|<foreignObject|\son\w+=|javascript:/i.test(svg)) errors.push(`${f}: active content`);
  if (/(?:href|src)="(?!#|data:image\/webp;base64,)|url\((?!#|data:font\/woff2)|@import/.test(svg)) errors.push(`${f}: external resource`);
  if (/NaN|undefined|Infinity/.test(svg.replace(/base64,[^)"]+/g, ''))) errors.push(`${f}: broken number`);
  if (/animation/.test(svg) && !svg.includes('prefers-reduced-motion:no-preference')) errors.push(`${f}: motion without a reduced-motion guard`);
  if (svg.length > 220_000) errors.push(`${f}: ${Math.round(svg.length / 1000)} kB is too heavy`);
}
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log(`${files.length} cards and README.md passed`);
