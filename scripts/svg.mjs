// SVG toolkit: theme colours, fonts, letter outlines and dot sampling.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import * as fontkit from 'fontkit';
import subsetFont from 'subset-font';

const require = createRequire(import.meta.url);
// Everything except the name uses the font GitHub shows around it, so it is never embedded.
// Inter is the widest of that family of fonts. It is only used to measure and to place dots.
const SYSTEM = '"Mona Sans VF",-apple-system,BlinkMacSystemFont,"Segoe UI","Noto Sans",Helvetica,Arial,sans-serif';
const FACES = {
  text: { family: 'inter', kind: 'wght-normal', axes: { wght: 400 } },
  strong: { family: 'inter', kind: 'wght-normal', axes: { wght: 600 } },
  name: { family: 'bricolage-grotesque', kind: 'standard-normal', axes: { wght: 800, wdth: 84, opsz: 96 } },
};
const span = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => String.fromCodePoint(a + i)).join('');
const CHARS = `${span(0x20, 0x7e)}${span(0xc0, 0xff)}ĂăĐđĨĩŨũƠơƯư·–—’“”×${span(0x1ea0, 0x1ef9)}`;
await Promise.all(Object.values(FACES).map(async (f) => {
  f.fonts = await Promise.all(['latin', 'vietnamese'].map(async (s) => fontkit.create(await subsetFont(readFileSync(require.resolve(`@fontsource-variable/${f.family}/files/${f.family}-${s}-${f.kind}.woff2`)), CHARS, { targetFormat: 'sfnt', variationAxes: f.axes }))));
}));
const fontFor = (face, ch) => {
  const font = FACES[face].fonts.find((f) => f.hasGlyphForCodePoint(ch.codePointAt(0)));
  if (!font) throw new Error(`The font has no character "${ch}"`);
  return font;
};
export function measure(face, size, str) {
  let w = 0;
  for (const ch of str) { const font = fontFor(face, ch); w += (font.glyphForCodePoint(ch.codePointAt(0)).advanceWidth / font.unitsPerEm) * size; }
  return w;
}
export function wrap(face, size, str, width) {
  const lines = [''];
  for (const word of str.split(/\s+/)) { const next = lines.at(-1) ? `${lines.at(-1)} ${word}` : word; if (measure(face, size, next) <= width) lines[lines.length - 1] = next; else lines.push(word); }
  return lines.filter(Boolean);
}

const THEMES = {
  dark: { ink: '#eef3f7', mute: '#93a0ae', dot: '#566270', line: '#26303b', card: '#0a0f15', hit: '#9ef5d9', star: '#ffcf5c' },
  light: { ink: '#0b1a2b', mute: '#566779', dot: '#a9b5c1', line: '#d5dde5', card: '#fbfcfd', hit: '#0b8a68', star: '#e0a100' },
};
const vars = (t) => Object.entries(THEMES[t]).map(([k, v]) => `--${k}:${v}`).join(';');
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const r = (n) => +n.toFixed(1);
export const rng = (seed) => () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);

// Outline of a word as polygons per character, in em units, y pointing down.
export function outline(str, tracking = 0, face = 'name') {
  let x = 0;
  return [...str].map((ch) => {
    const font = fontFor(face, ch), glyph = font.glyphForCodePoint(ch.codePointAt(0)), k = 1 / font.unitsPerEm, polys = [];
    let cur, p;
    const at = (px, py) => [x + px * k, -py * k];
    for (const { command, args: a } of glyph.path.commands) {
      if (command === 'moveTo') polys.push((cur = [(p = at(a[0], a[1]))]));
      else if (command === 'lineTo') cur.push((p = at(a[0], a[1])));
      else if (command === 'quadraticCurveTo' || command === 'bezierCurveTo') {
        const pts = [p]; for (let i = 0; i < a.length; i += 2) pts.push(at(a[i], a[i + 1]));
        for (let i = 1; i <= 10; i++) {
          let q = pts; const t = i / 10;
          while (q.length > 1) q = q.slice(1).map((b, j) => [q[j][0] + (b[0] - q[j][0]) * t, q[j][1] + (b[1] - q[j][1]) * t]);
          cur.push(q[0]);
        }
        p = pts.at(-1);
      }
    }
    x += glyph.advanceWidth * k + tracking;
    return polys;
  });
}
export const bounds = (chars) => {
  const pts = chars.flat(2), xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
};
// Non-zero winding, because variable fonts overlap their contours.
const inside = (polys, x, y) => {
  let n = 0;
  for (const poly of polys) for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [x1, y1] = poly[j], [x2, y2] = poly[i];
    if ((y1 <= y) === (y2 <= y)) continue;
    if (x1 + ((y - y1) / (y2 - y1)) * (x2 - x1) > x) n += y2 > y1 ? 1 : -1;
  }
  return n !== 0;
};
// Dots on a regular grid inside the letters: [x, y, character index, size class].
// A dot shrinks with the share of its cell that the letter covers, which keeps the edges smooth.
const SUB = [-0.375, -0.125, 0.125, 0.375];
export const SIZES = [1, 0.76, 0.5];
export function sample(chars, step, ox = 0.5, oy = 0.5) {
  const out = [];
  chars.forEach((polys, c) => {
    if (!polys.length) return;
    const b = bounds([polys]);
    for (let gy = Math.floor(b.y0 / step) - 1; gy * step <= b.y1; gy++) for (let gx = Math.floor(b.x0 / step) - 1; gx * step <= b.x1; gx++) {
      const x = (gx + ox) * step, y = (gy + oy) * step;
      let hits = 0;
      for (const dx of SUB) for (const dy of SUB) hits += inside(polys, x + dx * step, y + dy * step);
      if (hits >= 4) out.push([x, y, c, hits >= 13 ? 0 : hits >= 8 ? 1 : 2]);
    }
  });
  return out;
}
export const dots = (pts, size, fill, attr = '') => pts.length ? `<path d="${pts.map(([x, y]) => `M${r(x)} ${r(y)}h0`).join('')}" stroke="var(--${fill})" stroke-width="${r(size)}" stroke-linecap="round" fill="none"${attr && ` ${attr}`}/>` : '';
export const grains = (pts, size, fill, attr = '') => {
  const paths = SIZES.map((k, i) => dots(pts.filter((p) => (p[3] ?? 0) === i), size * k, fill)).join('');
  return attr ? `<g ${attr}>${paths}</g>` : paths;
};

export class Figure {
  constructor(w, h, title) { Object.assign(this, { w, h, title, parts: [], css: [] }); }
  static width = (runs, size) => runs.reduce((w, [face, str]) => w + measure(face, size, str), 0);
  add(...p) { this.parts.push(...p); return this; }
  // Animation only. Readers who prefer reduced motion get the finished picture.
  move(css) { this.css.push(css); return this; }
  text(x, y, str, { face, size, fill = 'ink' }) {
    if (x + measure(face, size, str) > this.w) throw new Error(`"${str}" is too long`);
    return this.add(`<text class="${face}" x="${r(x)}" y="${r(y)}" font-size="${size}" fill="var(--${fill})">${esc(str)}</text>`);
  }
  // One line of plain and bold runs. Bold carries the accent colour.
  runs(x, y, runs, size) {
    if (x + Figure.width(runs, size) > this.w) throw new Error(`"${runs.map((q) => q[1]).join('')}" is too long`);
    return this.add(`<text x="${r(x)}" y="${r(y)}" font-size="${size}" fill="var(--ink)">${runs.map(([face, str]) => `<tspan class="${face}"${face === 'strong' ? ' fill="var(--hit)"' : ''}>${esc(str)}</tspan>`).join('')}</text>`);
  }
  render(theme) {
    const root = theme === 'auto' ? `:root{${vars('light')}}@media(prefers-color-scheme:dark){:root{${vars('dark')}}}` : `:root{${vars(theme)}}`;
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${this.w}" height="${this.h}" viewBox="0 0 ${this.w} ${this.h}" role="img"><title>${esc(this.title)}</title><style>${root}text{font-family:${SYSTEM};white-space:pre}.strong{font-weight:600}@media(prefers-reduced-motion:no-preference){${this.css.join('')}}</style>${this.parts.join('')}</svg>\n`;
  }
}
