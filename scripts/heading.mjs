// A heading that assembles out of noise. Same idea as the opening of longzucs.vercel.app.
import { Figure, bounds, dots, grains, outline, r, rng, sample } from './svg.mjs';

// Level 1 fills the width. Level 2 has the size and font of a normal GitHub heading. Phones stack the parts of level 1.
// Segoe UI is narrower than Inter by this factor.
const NARROW = 0.92;

export function heading({ level, text }, phone) {
  const big = level === 1, lines = big && phone ? text.map((t) => [t]) : [text];
  const maxW = phone ? 324 : 800, step = big ? (phone ? 3.5 : 3.7) : 1.5, size = step * (big ? 0.76 : 0.8), pad = big ? (phone ? 12 : 18) : 9;
  const rand = rng(7), laid = lines.map((parts) => {
    const chars = big ? outline(parts.join(' '), -0.01) : outline(parts.join(' '), 0, 'strong').map((polys) => polys.map((poly) => poly.map(([px, py]) => [px * NARROW, py]))), b = bounds(chars);
    // In "Hi, I'm Long Vu" the greeting stays quiet and the name stands out.
    return { chars, b, quiet: big && parts.length > 1 ? parts[0].length : 0, line: parts.join(' ') };
  });
  const k = big ? (maxW - 4) / Math.max(...laid.map((l) => l.b.x1 - l.b.x0)) : 24;
  let y = pad;
  const pts = [];
  let baseline = 0;
  laid.forEach((l, n) => {
    const quiet = big && lines.length > 1 && n === 0 ? Infinity : l.quiet, base = y - l.b.y0 * k;
    for (const [px, py, c, s] of sample(l.chars, step / k)) pts.push([(px - l.b.x0) * k + 2, base + py * k, c + n * 20, s, c < quiet ? 'mute' : 'ink']);
    baseline = base;
    y = base + l.b.y1 * k + (n < laid.length - 1 ? 12 : pad);
  });
  const W = big ? maxW : Math.ceil(Math.max(...pts.map((p) => p[0])) + 26), H = Math.ceil(y);
  const f = new Figure(W, H, text.join(' '));

  if (big) {
    const dust = Array.from({ length: 4 }, () => []);
    for (let i = 0; i < (phone ? 50 : 150); i++) {
      const x = W * rand() ** 0.7, dy = H * rand();
      if (pts.every(([a, c]) => Math.hypot(a - x, c - dy) > step * 1.8)) dust[i % 4].push([x, dy]);
    }
    dust.forEach((d, i) => f.add(dots(d, i % 2 ? 1.5 : 2.2, i ? 'dot' : 'hit', `class="f f${i}" opacity="${[0.6, 0.6, 0.4, 0.75][i]}"`)));
    f.move('.f{animation:f 16s ease-in-out infinite alternate}.f1{animation-duration:21s;animation-direction:alternate-reverse}.f2{animation-duration:26s}.f3{animation-duration:19s;animation-direction:alternate-reverse}@keyframes f{from{transform:translate(-7px,4px)}to{transform:translate(8px,-6px)}}');
  }
  // Neighbouring dots belong to different groups, so moving a few hundred groups reads as loose grains.
  const groups = new Map(), per = big ? 18 : 9;
  for (const p of pts) {
    const key = `${p[2]} ${Math.floor(rand() * per)}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(p);
  }
  for (const [key, g] of groups) {
    const a = rand() * Math.PI * 2, d = big ? (phone ? 50 : 90) + rand() * (phone ? 90 : 200) : 20 + rand() * 60, c = +key.split(' ')[0];
    f.add(grains(g, size, g[0][4], `class="n"${big ? '' : ' opacity="0"'} style="--x:${Math.round(Math.cos(a) * d + d * 0.6)}px;--y:${Math.round(Math.sin(a) * d * 0.6)}px;--a:${Math.round((rand() - 0.5) * (big ? 60 : 30))}deg;--d:${r((c % 20) * 0.04 + rand() * 0.4)}s"`));
  }
  // Large words stay as dots. Small ones turn into real text, because dots that small are hard to read.
  const end = big ? '100%{transform:none;opacity:1}' : '75%{transform:none;opacity:1}100%{transform:none;opacity:0}';
  f.move(`.n{transform-origin:${r(W / 2)}px ${r(H / 2)}px;animation:n ${big ? 2.4 : 2.8}s cubic-bezier(.16,.84,.24,1) var(--d) backwards}@keyframes n{0%{transform:translate(var(--x),var(--y)) rotate(var(--a));opacity:0}25%{opacity:.55}${end}}`);
  const solid = (fill) => f.text(2 - laid[0].b.x0 * k, baseline, laid[0].line, { face: 'strong', size: k, fill });
  if (!big) { f.add('<g class="w">'); solid('ink'); f.add('</g>'); f.move('.w{animation:w .9s ease-out 1.3s backwards}@keyframes w{from{opacity:0}}'); }

  // A slow band of light crosses the finished words.
  const band = Math.round(W * 0.3);
  f.add(`<defs><linearGradient id="g"><stop stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><mask id="m" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect class="s" x="${-band}" width="${band}" height="${H}" fill="url(#g)"/></mask></defs><g mask="url(#m)">`);
  if (big) f.add(grains(pts, size, 'hit')); else solid('hit');
  f.add('</g>');
  f.move(`.s{animation:s 11s cubic-bezier(.45,0,.55,1) 3.2s infinite}@keyframes s{0%{transform:none}38%,100%{transform:translateX(${W + band * 2}px)}}`);
  return f;
}
