// Hero: the photo stands inside a loss landscape. Back ridges pass behind, front ridges pass in front.
import { readFileSync } from 'node:fs';
import { Card, curve, measure, r1, seeded, EASE } from './svg.mjs';

const photo = readFileSync(new URL('../assets/portrait.webp', import.meta.url)).toString('base64');
const PHOTO = 731 / 612; // height over width
const bump = (x, z, cx, cz, sx, sz) => Math.exp(-(((x - cx) / sx) ** 2) - ((z - cz) / sz) ** 2);

export function hero({ identity: me }, theme, narrow) {
  const W = narrow ? 360 : 842, H = narrow ? 600 : 440, c = new Card(W, H, theme, `${me.name}. ${me.label}. ${me.statement}`);
  const rnd = seeded(19);
  const s = narrow
    ? { px: 360 - 296, py: 184, pw: 296, sun: [212, 322, 138], top: 392, front: 26, rows: 24, at: 13, path: [0.52, 0.2] }
    : { px: 842 - 312, py: 26, pw: 312, sun: [676, 190, 168], top: 262, front: 30, rows: 26, at: 17, path: [0.5, 0.3] };

  c.def(`<clipPath id="card"><rect width="${W}" height="${H}" rx="16"/></clipPath>`);
  c.add('<g clip-path="url(#card)">', `<rect width="${W}" height="${H}" fill="${c.gradient([[0, 'bg0'], [1, 'bg1']])}"/>`);

  // Sun and its rings.
  const [sx, sy, sr] = s.sun;
  c.add(`<circle class="halo" cx="${sx}" cy="${sy}" r="${sr * 1.75}" fill="${c.gradient([[0.3, 'glow', 0.34], [1, 'glow', 0]], { radial: true })}"/>`);
  c.add(`<circle cx="${sx}" cy="${sy}" r="${sr}" fill="${c.gradient([[0, 'sand', 0.95], [0.55, 'coral', 0.8], [1, 'coral', 0.12]])}"/>`);
  [1.16, 1.34, 1.54].forEach((k, i) => {
    const R = sr * k;
    c.add(`<g class="ring" style="animation-duration:${60 + i * 25}s${i % 2 ? ';animation-direction:reverse' : ''}"><circle cx="${sx}" cy="${sy}" r="${r1(R)}" fill="none" stroke="var(--sand)" stroke-opacity="${0.5 - i * 0.13}" stroke-width="1" stroke-dasharray="${[`1 7`, `90 14 2 14`, `1 11`][i]}" stroke-linecap="round"/><circle cx="${r1(sx - R * Math.cos(0.5 + i))}" cy="${r1(sy - R * Math.sin(0.5 + i))}" r="${3.4 - i * 0.6}" fill="var(--${['coral', 'mint', 'sand'][i]})"/></g>`);
  });
  c.move(`@keyframes ring{to{transform:rotate(360deg)}}.ring{transform-origin:${sx}px ${sy}px;animation:ring linear infinite}@keyframes halo{50%{opacity:.6}}.halo{animation:halo 9s ease-in-out infinite}`);

  // Dust in the light.
  for (let i = 0; i < (narrow ? 16 : 34); i++) {
    const x = rnd() * W, y = 30 + rnd() * (s.top + 20);
    c.add(`<circle class="dust" cx="${r1(x)}" cy="${r1(y)}" r="${r1(0.7 + rnd() * 1.1)}" fill="var(--${rnd() > 0.5 ? 'mint' : 'sand'})" opacity=".45" style="animation-delay:-${r1(rnd() * 9)}s"/>`);
  }
  c.move('@keyframes dust{0%{transform:translateY(16px);opacity:0}40%{opacity:.7}100%{transform:translateY(-22px);opacity:0}}.dust{animation:dust 9s linear infinite}');

  // Landscape. Height is a sum of smooth hills with one clear valley on the left.
  const n = narrow ? 34 : 64, ph = Array.from({ length: 6 }, () => rnd() * 6.28);
  const height = (x, z) => 0.95 * bump(x, z, 0.98, 0.1, 0.17, 0.4) + 0.6 * bump(x, z, 0.5, 0.05, 0.1, 0.3) + 0.36 * bump(x, z, 0.06, 0.3, 0.13, 0.35)
    + 0.34 * bump(x, z, 0.86, 0.85, 0.2, 0.25) + 0.3 * bump(x, z, 0.56, 0.75, 0.13, 0.25) - 0.22 * bump(x, z, 0.3, 0.62, 0.15, 0.3)
    + 0.045 * (Math.sin(x * 17 + ph[0] + z * 5) + Math.sin(x * 29 + ph[1] - z * 7) * 0.6 + Math.sin(x * 47 + ph[2] + z * 11) * 0.3);
  const point = (x, z) => [-8 + x * (W + 16), s.top + (H - s.top + s.front) * (z ** 1.45) - height(x, z) * (narrow ? 62 : 86) * (0.75 + z * 0.35)];
  const stroke = c.gradient([[0, 'sand'], [0.35, 'mint'], [1, 'teal']], { user: true, y1: s.top - 70, y2: H });
  const ground = c.gradient([[0, 'bg1'], [1, 'bg0']], { user: true, y1: s.top - 60, y2: H });
  const ridge = (i) => {
    const z = i / (s.rows - 1), pts = Array.from({ length: n + 1 }, (_, k) => point(k / n, z)), d = curve(pts);
    c.add(`<path d="${d}V${H + 30}H-8z" fill="${ground}"/><path d="${d}" fill="none" stroke="${stroke}" stroke-width="${r1(0.8 + z * 0.7)}" stroke-opacity="${r1(0.42 + z * 0.5)}"/>`);
    // A pulse of light travels along every third ridge.
    if (i % 3 === 1) c.add(`<path class="run" opacity="0" pathLength="100" d="${d}" fill="none" stroke="var(--${i % 2 ? 'sand' : 'mint'})" stroke-width="${r1(1.6 + z)}" stroke-linecap="round" stroke-dasharray="5 95" stroke-dashoffset="5" style="animation-delay:-${r1(rnd() * 11)}s;animation-duration:${r1(9 + rnd() * 6)}s"/>`);
  };
  for (let i = 0; i < s.at; i++) ridge(i);
  c.add(`<image x="${s.px}" y="${s.py}" width="${s.pw}" height="${r1(s.pw * PHOTO)}" href="data:image/webp;base64,${photo}"/>`);
  for (let i = s.at; i < s.rows; i++) ridge(i);
  c.move('@keyframes run{from{stroke-dashoffset:5}to{stroke-dashoffset:-100}}.run{opacity:1;animation:run linear infinite}');

  // Gradient descent: a point rolls from the ridge to the bottom of the valley.
  const steps = 14, path = Array.from({ length: steps + 1 }, (_, i) => { const t = 1 - (1 - i / steps) ** 2; return point(s.path[0] + (s.path[1] - s.path[0]) * t + 0.025 * Math.sin(i * 1.3) * (1 - t), (narrow ? 0.66 : 0.4) + (narrow ? 0.12 : 0.2) * t); });
  const [ex, ey] = path.at(-1);
  c.add(`<path class="trail" pathLength="1" d="${curve(path)}" fill="none" stroke="var(--coral)" stroke-width="2" stroke-dasharray="1 1" stroke-linecap="round"/>`);
  c.add(`<g class="ball"><circle cx="${r1(ex)}" cy="${r1(ey)}" r="13" fill="${c.gradient([[0, 'coral', 0.6], [1, 'coral', 0]], { radial: true })}"/><circle cx="${r1(ex)}" cy="${r1(ey)}" r="4.2" fill="var(--coral)"/></g>`);
  c.move(`@keyframes ball{${path.map(([x, y], i) => `${r1((i / steps) * 42)}%{transform:translate(${r1(x - ex)}px,${r1(y - ey)}px)}`).join('')}100%{transform:none}}.ball{animation:ball 9s linear infinite}@keyframes trail{0%{stroke-dashoffset:1}42%,88%{stroke-dashoffset:0;opacity:1}100%{stroke-dashoffset:0;opacity:0}}.trail{animation:trail 9s linear infinite}`);

  c.add('</g>');

  // Words.
  const x = narrow ? 24 : 40, size = narrow ? 58 : 82, ny = narrow ? 104 : 142;
  c.text(x, narrow ? 44 : 60, me.label, { size: narrow ? 14.5 : 15, fill: 'mute' });
  const nw = measure('t8', size, me.name);
  c.text(x - 4, ny, me.name, { face: 't8', size, paint: c.gradient([[0, 'name1'], [1, 'name2']], { x2: 1, y2: 0.4 }) });
  c.add(`<rect class="cur" x="${r1(x + nw + 2)}" y="${ny - 5}" width="${size * 0.4}" height="${r1(size * 0.085)}" rx="2" fill="var(--coral)"/>`);
  c.move(`@keyframes cur{0%,55%{opacity:1}56%,100%{opacity:0}}.cur{animation:cur 1.2s step-end infinite}`);
  c.para(x, narrow ? 144 : 186, me.statement, narrow ? 312 : 380, { face: 't6', size: narrow ? 18.5 : 22, lead: 1.32, max: 2 });
  return c;
}
