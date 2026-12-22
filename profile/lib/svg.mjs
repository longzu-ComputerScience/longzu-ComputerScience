// Small SVG toolkit: themes, text measurement, font subsetting, curves, seeded randomness.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import * as fontkit from 'fontkit';
import subsetFont from 'subset-font';

const require = createRequire(import.meta.url);
const mona = (s) => `@fontsource-variable/mona-sans/files/mona-sans-${s}-standard-normal.woff2`;
const jet = (s) => `@fontsource/jetbrains-mono/files/jetbrains-mono-${s}-400-normal.woff2`;
const FACES = {
  t4: { path: mona, axes: { wght: 400, wdth: 100 }, fallback: '-apple-system,"Segoe UI",Helvetica,Arial,sans-serif' },
  t6: { path: mona, axes: { wght: 640, wdth: 104 }, fallback: '-apple-system,"Segoe UI",Helvetica,Arial,sans-serif' },
  t8: { path: mona, axes: { wght: 780, wdth: 118 }, fallback: '-apple-system,"Segoe UI",Helvetica,Arial,sans-serif' },
  m4: { path: jet, fallback: 'ui-monospace,Consolas,monospace' },
};
// Variable fonts are pinned to one static instance per style, then subset again for each card.
const CHARS = Array.from({ length: 0x24f - 0x20 }, (_, i) => String.fromCodePoint(0x20 + i)).join('')
  + Array.from({ length: 0x1ef9 - 0x1ea0 + 1 }, (_, i) => String.fromCodePoint(0x1ea0 + i)).join('') + '–’“”→±·×✓';
await Promise.all(Object.values(FACES).map(async (f) => {
  f.files = await Promise.all(['latin', 'vietnamese'].map(async (s) => {
    const buf = await subsetFont(readFileSync(require.resolve(f.path(s))), CHARS, { targetFormat: 'sfnt', ...(f.axes && { variationAxes: f.axes }) });
    return { buf, font: fontkit.create(buf) };
  }));
}));
const fileFor = (face, ch) => FACES[face].files.find((x) => x.font.hasGlyphForCodePoint(ch.codePointAt(0)));

// coral means "look here". Everything else runs from deep teal through mint to sand.
export const THEMES = {
  dark: { bg0: '#0a121b', bg1: '#102431', edge: '#1c2c39', text: '#eef4f7', mute: '#97a6b3', deep: '#17404b', teal: '#2f8b8c', mint: '#9ef5d9', sand: '#ffd3a6', coral: '#ff8561', hot: '#ff9a7a', glow: '#ff9d6e', num1: '#ffd3a6', num2: '#ff8561', name1: '#ffffff', name2: '#a9f3dc', faint: '#22343f' },
  light: { bg0: '#fbfdfc', bg1: '#e3f1ed', edge: '#d3e0dc', text: '#0b1720', mute: '#52616c', deep: '#bcdcd5', teal: '#4fa79d', mint: '#0f8a6c', sand: '#eea972', coral: '#e2582f', hot: '#b8401a', glow: '#ffb27d', num1: '#e2582f', num2: '#a93712', name1: '#0b2a2c', name2: '#0f8a6c', faint: '#d5e2de' },
};
const vars = (t) => Object.entries(THEMES[t]).map(([k, v]) => `--${k}:${v}`).join(';');

export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const r1 = (n) => +n.toFixed(1);
export const EASE = 'cubic-bezier(.2,.7,.2,1)';

// Same numbers on every run, so regenerating never changes a file by itself.
export function seeded(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export function measure(face, size, str) {
  let w = 0;
  for (const ch of str) {
    const f = fileFor(face, ch);
    if (!f) throw new Error(`No glyph for "${ch}" in ${face}`);
    w += (f.font.glyphForCodePoint(ch.codePointAt(0)).advanceWidth / f.font.unitsPerEm) * size;
  }
  return w;
}

export function wrap(face, size, str, width) {
  const lines = [];
  let line = '';
  for (const word of str.split(' ')) {
    const next = line ? `${line} ${word}` : word;
    if (line && measure(face, size, next) > width) { lines.push(line); line = word; } else line = next;
  }
  return [...lines, line];
}

// Smooth curve through points, written with relative coordinates to stay small.
export function curve(pts) {
  let [px, py] = pts[0].map(r1), d = `M${px} ${py}`;
  for (let i = 1; i < pts.length; i++) {
    const last = i === pts.length - 1, [cx, cy] = pts[i], [nx, ny] = last ? pts[i] : [(cx + pts[i + 1][0]) / 2, (cy + pts[i + 1][1]) / 2];
    const x = r1(nx), y = r1(ny);
    d += `q${r1(cx - px)} ${r1(cy - py)} ${r1(x - px)} ${r1(y - py)}`;
    [px, py] = [x, y];
  }
  return d;
}

export class Card {
  constructor(w, h, theme, title) {
    Object.assign(this, { w, h, theme, title, parts: [], defs: [], css: [], ids: 0, bottom: 0, glyphs: Object.fromEntries(Object.keys(FACES).map((k) => [k, new Set()])) });
  }
  add(...p) { this.parts.push(...p); return this; }
  def(...p) { this.defs.push(...p); return this; }
  // Animation only; dropped entirely for viewers who prefer reduced motion.
  move(css) { this.css.push(css); return this; }
  gradient(stops, { x1 = 0, y1 = 0, x2 = 0, y2 = 1, user = false, radial } = {}) {
    const id = `g${this.ids++}`;
    const s = stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="var(--${c})"${a === undefined ? '' : ` stop-opacity="${a}"`}/>`).join('');
    const units = user ? ' gradientUnits="userSpaceOnUse"' : '';
    this.def(radial ? `<radialGradient id="${id}">${s}</radialGradient>` : `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"${units}>${s}</linearGradient>`);
    return `url(#${id})`;
  }
  text(x, y, str, { face = 't4', size = 14, fill = 'text', paint, anchor, attr = '' } = {}) {
    for (const ch of str) this.glyphs[face].add(ch);
    const len = measure(face, size, str), left = anchor === 'end' ? x - len : anchor === 'middle' ? x - len / 2 : x;
    const turn = Number(attr.match(/rotate\((-?[\d.]+)/)?.[1] ?? 0) * (Math.PI / 180);
    if (left < 0 || left + Math.cos(turn) * len > this.w || y + Math.sin(turn) * len < 0) throw new Error(`Text leaves the card "${this.title}": ${str}`);
    this.bottom = Math.max(this.bottom, y);
    return this.add(`<text class="${face}" x="${r1(x)}" y="${r1(y)}" font-size="${size}" fill="${paint ?? `var(--${fill})`}"${anchor ? ` text-anchor="${anchor}"` : ''}${attr ? ` ${attr}` : ''}>${esc(str)}</text>`);
  }
  // Wrapped paragraph; returns the baseline of its last line.
  para(x, y, str, width, { lead = 1.45, max, ...o } = {}) {
    const size = o.size ?? 14, lines = wrap(o.face ?? 't4', size, str, width);
    if (max && lines.length > max) throw new Error(`"${this.title}": text needs ${lines.length} lines, room for ${max}: ${str}`);
    lines.forEach((l, i) => this.text(x, y + i * lead * size, l, o));
    return y + (lines.length - 1) * lead * size;
  }
  async render() {
    if (this.bottom + 3 > this.h) throw new Error(`Content is taller than the card "${this.title}"`);
    const faces = [];
    for (const [key, set] of Object.entries(this.glyphs)) {
      const byFile = new Map();
      for (const ch of [...set].sort()) { const f = fileFor(key, ch); byFile.set(f, (byFile.get(f) ?? '') + ch); }
      for (const [f, chars] of byFile) {
        const buf = await subsetFont(f.buf, chars, { targetFormat: 'woff2' });
        const range = byFile.size > 1 ? `;unicode-range:${[...chars].map((c) => `U+${c.codePointAt(0).toString(16)}`).join(',')}` : '';
        faces.push(`@font-face{font-family:${key};src:url(data:font/woff2;base64,${buf.toString('base64')})${range}}`);
      }
    }
    const root = this.theme === 'auto' ? `:root{${vars('light')}}@media(prefers-color-scheme:dark){:root{${vars('dark')}}}` : `:root{${vars(this.theme)}}`;
    const css = [root, ...faces, ...Object.entries(FACES).filter(([k]) => this.glyphs[k].size).map(([k, f]) => `.${k}{font-family:${k},${f.fallback}}`),
      ...(this.css.length ? [`@media(prefers-reduced-motion:no-preference){${this.css.join('')}}`] : [])].join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${this.w}" height="${this.h}" viewBox="0 0 ${this.w} ${this.h}" role="img"><title>${esc(this.title)}</title><style>${css}</style><defs>${this.defs.join('')}</defs>${this.parts.join('')}</svg>\n`;
  }
}
