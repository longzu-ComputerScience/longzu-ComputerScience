// The project table, drawn row by row so that every row links to its project.
import { Figure, dots, r, rng, wrap } from './svg.mjs';
import { icons } from './icons.mjs';

const W = 846, SPLIT = 404, PHONE = 340, R = 12;
// The outline of the table: only the first and last row have round corners.
function cell(f, w, h, { first, last, split }) {
  const top = first ? R : 0, end = last ? R : 0, a = 0.5, b = w - 0.5, y0 = first ? 0.5 : 0, y1 = last ? h - 0.5 : h;
  f.add(`<path d="M${a} ${y0 + top}${top ? `Q${a} ${y0} ${a + top} ${y0}` : ''}H${b - top}${top ? `Q${b} ${y0} ${b} ${y0 + top}` : ''}V${y1 - end}${end ? `Q${b} ${y1} ${b - end} ${y1}` : ''}H${a + end}${end ? `Q${a} ${y1} ${a} ${y1 - end}` : ''}Z" fill="var(--card)"/>`);
  f.add(`<path d="M${a} ${y1 - end}V${y0 + top}${first ? `Q${a} ${y0} ${a + top} ${y0}H${b - top}Q${b} ${y0} ${b} ${y0 + top}` : `M${b} ${y0}`}V${last ? y1 - end : h}${last ? `Q${b} ${y1} ${b - end} ${y1}H${a + end}Q${a} ${y1} ${a} ${y1 - end}` : ''}${last ? '' : `M${a} ${h - 0.5}H${b}`}${split ? `M${split} 0V${h}` : ''}" stroke="var(--line)" fill="none"/>`);
}
export function header([left, right], phone) {
  const w = phone ? PHONE : W, h = phone ? 50 : 56, size = phone ? 17 : 20, y = h / 2 + size * 0.35, f = new Figure(w, h, `${left}. ${right}`);
  cell(f, w, h, { first: true, split: phone ? 0 : SPLIT });
  f.text(phone ? 18 : 24, y, left, { face: 'strong', size, fill: 'mute' });
  return f.text(phone ? 92 : SPLIT + 24, y, right, { face: 'strong', size, fill: 'mute' });
}
export function row(p, phone, last) {
  const w = phone ? PHONE : W, tw = phone ? w - 36 : w - SPLIT - 48, size = phone ? 18 : 20, lead = phone ? 27 : 30;
  const title = wrap('text', size, p.title, (phone ? w - 106 : SPLIT - 114) - (p.star ? 30 : 0)), lines = even(p.description, size, tw);
  const h = phone ? 93 + lines.length * lead + 12 : Math.max(96, lines.length * lead + 40);
  const f = new Figure(w, h, `${p.title}${p.star ? ' (featured)' : ''}. ${p.description.replaceAll('**', '')}`);
  cell(f, w, h, { last, split: phone ? 0 : SPLIT });
  const iy = phone ? 18 : (h - 60) / 2, tx = phone ? 92 : 102;
  icon(f, icons[p.icon], phone ? 16 : 24, iy, p.id.length * 7 + p.id.charCodeAt(0));
  title.forEach((s, i) => f.text(tx, iy + 30 + (i - (title.length - 1) / 2) * lead + size * 0.35, s, { face: 'text', size }));
  if (p.star) star(f, tx + Figure.width([['text', title.at(-1)]], size) + 17, iy + 30 + ((title.length - 1) / 2) * lead);
  const x = phone ? 18 : SPLIT + 24, y = phone ? 109 : (h - lines.length * lead) / 2 + lead / 2 + size * 0.35;
  lines.forEach((runs, i) => f.runs(x, y + i * lead, runs, size));
  return f;
}
// The mark of a featured project. It pops in after the icon, then gives a slow, small twinkle.
function star(f, x, y) {
  const pts = Array.from({ length: 10 }, (_, i) => { const a = (i * Math.PI) / 5 - Math.PI / 2, d = i % 2 ? 5.7 : 12; return `${r(x + Math.cos(a) * d)} ${r(y + Math.sin(a) * d)}`; });
  f.add(`<g class="s"><path class="t" d="M${pts.join('L')}Z" fill="var(--star)" stroke="var(--star)" stroke-width="2" stroke-linejoin="round"/></g>`);
  f.move(`.s,.t{transform-origin:${r(x)}px ${r(y)}px}.s{animation:s .7s cubic-bezier(.3,1.5,.5,1) 1.3s backwards}@keyframes s{0%{transform:scale(0) rotate(-72deg)}}.t{animation:t 4.8s ease-in-out 3s infinite}@keyframes t{0%,30%,100%{transform:none}15%{transform:scale(1.18) rotate(12deg)}}`);
}
// Breaks a sentence with **bold** parts into lines of [face, text] runs.
function rich(str, size, width) {
  const words = str.split('**').flatMap((part, i) => part.split(/(?<=\s)/).filter(Boolean).map((t) => [i % 2 ? 'strong' : 'text', t])), marks = [];
  // Glue a run without a space before it, such as the full stop after a bold part.
  for (const w of words) { const prev = marks.at(-1); if (prev && !/\s$/.test(prev.at(-1)[1])) prev.push(w); else marks.push([w]); }
  const lines = [[]];
  for (const m of marks) { const next = [...lines.at(-1), ...m]; if (Figure.width(next, size) <= width) lines[lines.length - 1] = next; else lines.push(m); }
  return lines.map((l) => l.reduce((out, [face, t]) => { if (out.at(-1)?.[0] === face) out.at(-1)[1] += t; else out.push([face, t]); return out; }, []));
}
// Lines of similar length, so that no word is left alone on the last one.
function even(str, size, width) {
  const n = rich(str, size, width).length;
  let w = width;
  while (rich(str, size, w - 6).length === n && rich(str, size, w - 6).every((l) => Figure.width(l, size) <= w)) w -= 6;
  return rich(str, size, w);
}
function icon(f, { map, list, move }, x, y, seed) {
  const step = 60 / 13, rand = rng(seed), all = list
    ? list.map(([px, py, d, hit], i) => ({ x: x + px, y: y + py - 13, d: d * 0.86, hit, gx: i, gy: 0 }))
    : map.flatMap((line, gy) => [...line].map((c, gx) => ({ x: x + (gx + 0.5) * step, y: y + (gy + 0.5) * step, d: step * 0.74, hit: c === 'o', gx, gy, on: c !== '.' }))).filter((p) => p.on);
  const path = (pts, fill, attr) => { const by = new Map(); for (const p of pts) by.set(p.d, [...(by.get(p.d) ?? []), [p.x, p.y]]); const s = [...by].map(([d, q]) => dots(q, d, fill)).join(''); return attr ? `<g ${attr}>${s}</g>` : s; };
  // Entrance: the same loose grains as in the headings.
  const loose = (pts, fill) => { const g = Array.from({ length: Math.min(12, pts.length) }, () => []); pts.forEach((p) => g[Math.floor(rand() * g.length)].push(p)); return g.filter((q) => q.length).map((q) => { const a = rand() * 6.3, d = 14 + rand() * 34; return path(q, fill, `class="n" style="--x:${Math.round(Math.cos(a) * d + 8)}px;--y:${Math.round(Math.sin(a) * d)}px;--a:${Math.round((rand() - 0.5) * 80)}deg;--d:${r(rand() * 0.5)}s"`); }).join(''); };
  const plain = all.filter((p) => !p.hit), hit = all.filter((p) => p.hit);
  f.move(`.n{transform-origin:${r(x + 30)}px ${r(y + 30)}px;animation:n 1.9s cubic-bezier(.16,.84,.24,1) var(--d) backwards}@keyframes n{0%{transform:translate(var(--x),var(--y)) rotate(var(--a));opacity:0}25%{opacity:.6}}`);
  f.add(loose(plain, 'ink'));
  const groups = (key) => { const m = new Map(); for (const p of hit) { const k = key(p); m.set(k, [...(m.get(k) ?? []), p]); } return [...m]; };
  if (move === 'blink') { f.add(`<g class="m">${loose(hit, 'hit')}</g>`); f.move('.m{animation:m 2.4s ease-in-out 2.4s infinite}@keyframes m{0%,45%,100%{opacity:1}65%,80%{opacity:.18}}'); }
  if (move === 'float') { f.add(`<g class="m">${loose(hit, 'hit')}</g>`); f.move('.m{animation:m 4.6s ease-in-out 2.4s infinite}@keyframes m{0%,100%{transform:none}50%{transform:translateY(-6px)}}'); }
  if (move === 'type') { for (const [k, pts] of groups((p) => Math.floor(p.gx / 3))) f.add(`<g class="m" style="--e:${r(2.4 + k * 0.22)}s">${loose(pts, 'hit')}</g>`); f.move('.m{animation:m 2.6s ease-in-out var(--e) infinite}@keyframes m{0%,50%,100%{transform:none}20%{transform:translateY(-5px)}}'); }
  if (move === 'wave') { const ring = map.length === 13 && map[6].length === 13; for (const [k, pts] of groups((p) => ring ? Math.abs(p.gx - 6) + Math.abs(p.gy - 6) : p.gy)) f.add(`<g class="m" style="--e:${r(2.4 + k * (ring ? 0.16 : 0.09))}s">${loose(pts, 'hit')}</g>`); f.move('.m{animation:m 3.4s ease-in-out var(--e) infinite}@keyframes m{0%,55%,100%{opacity:1}25%{opacity:.45}}'); }
  if (move === 'pulse') { const [g] = hit; f.add(`<circle class="m" cx="${r(g.x)}" cy="${r(g.y)}" r="${r(g.d / 2)}" fill="var(--hit)"/>`, loose(hit, 'hit')); f.move(`.m{transform-origin:${r(g.x)}px ${r(g.y)}px;animation:m 3.4s ease-out 2.4s infinite backwards}@keyframes m{0%{transform:none;opacity:.6}70%,100%{transform:scale(3.4);opacity:0}}`); }
}
