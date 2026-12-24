// The project table, drawn row by row so that every row links to its project.
import { Figure, SYSTEM, dots, esc, measure, r, rng } from './svg.mjs';
import { icons } from './icons.mjs';

// Always two columns, like a table written in Markdown: the text keeps the size of the text around the table
// and wraps inside its cell when the page gets narrower, and the icon shrinks. The browser breaks the lines.
// `w` is the narrowest page a layout must fit, `left` the first column. On phones the icon sits above the name.
export const LAYOUTS = {
  w238: { w: 238, left: 106, pad: 9, icon: 30, stack: true }, w264: { w: 264, left: 110, pad: 10, icon: 32, stack: true }, w290: { w: 290, left: 114, pad: 11, icon: 34, stack: true }, w340: { w: 340, left: 122, pad: 12, icon: 36, stack: true },
  w390: { w: 390, left: 154, pad: 12, icon: 32 }, w430: { w: 430, left: 168, pad: 13, icon: 36 }, w480: { w: 480, left: 190, pad: 14, icon: 40 },
  w554: { w: 554, left: 226, pad: 16, icon: 46 }, w650: { w: 650, left: 262, pad: 18, icon: 50 }, wide: { w: 762, left: 336, pad: 24, icon: 58 },
};
const R = 12;
// GitHub shows 16px text on a repository page and 14px on the profile page. At full width the two pages
// are 838px and 846px wide, which tells them apart. Any other width gets the size named in projects.json.
const fit = (size) => `.row{font:400 ${size}px/1.5 ${SYSTEM};color:var(--ink)}@media(min-width:836px) and (max-width:841px){.row{font-size:16px}}@media(min-width:842px) and (max-width:850px){.row{font-size:14px}}`;
function draw(name, size, h, title, { first, last, css = '' }, cells) {
  const { w, left, pad } = LAYOUTS[name], y = first ? 0.5 : -20;
  const f = new Figure(w, h, title, { fluid: true, css: `${fit(size)}.row{display:flex;align-items:center;height:${h}px}.row>*{box-sizing:border-box;padding:0 ${pad}px}.row>:first-child{flex:none;width:${left}px}.row b{font-weight:600}${css}` });
  f.add(`<rect x=".5" y="${y}" width="100%" height="${(last ? h - 0.5 : h + 20) - y}" rx="${R}" style="width:calc(100% - 1px)" fill="var(--card)" stroke="var(--line)"/>`);
  if (!last) f.add(`<line x1="0" x2="100%" y1="${h - 0.5}" y2="${h - 0.5}" stroke="var(--line)"/>`);
  f.add(`<line x1="${left + 0.5}" x2="${left + 0.5}" y1="0" y2="${h}" stroke="var(--line)"/>`);
  return f.add(`<foreignObject width="100%" height="${h}"><div xmlns="http://www.w3.org/1999/xhtml" class="row">${cells(f)}</div></foreignObject>`);
}
export const header = ([left, right], name, size) => draw(name, size, size * 3 - 4, `${left}. ${right}`, { first: true, css: '.row{color:var(--mute);white-space:nowrap}' }, () => `<b>${esc(left)}</b><b>${esc(right)}</b>`);
// Lines a text needs at most. Inter is wider than the fonts GitHub shows, so the real text never needs more.
function lines(str, size, width, at = /(?<=[\s-])/) {
  let n = 1, x = 0;
  str.split('**').forEach((part, i) => { for (const word of part.split(at)) { const face = i % 2 ? 'strong' : 'text', w = measure(face, size, word.trimEnd()); if (x && x + w > width) { n++; x = 0; } x += measure(face, size, word); } });
  return n;
}
export function row(p, name, size, last) {
  const { w, left, pad, icon: box, stack } = LAYOUTS[name], lead = size * 1.5, gap = stack ? 8 : Math.round(box / 4 + 1);
  const nameW = left - pad * 2 + (stack ? 0 : 6 - box - gap), title = lines(p.title, size, nameW - (p.star && stack ? 8 : 0), /(?<=\s)/) * lead;
  const h = Math.round(Math.max(lines(p.description, size, w - left - pad * 2) * lead, stack ? box + gap + title : Math.max(box, title)) + (stack ? 24 : name === 'wide' ? 40 : 30));
  const css = `.name{display:flex;align-items:center;gap:${gap}px${stack ? ';flex-direction:column;align-items:flex-start' : ''}}.row>.name{padding-right:${stack ? pad : pad - 6}px}.name i{font-style:normal;white-space:nowrap}.desc{text-wrap:pretty}.name svg{flex:none;display:block;overflow:visible}.name .end{white-space:nowrap}.name .end svg{display:inline-block;vertical-align:-.24em;margin-left:.4em}.row .desc b{color:var(--hit)}`;
  return draw(name, size, h, `${p.title}${p.star ? ' (featured)' : ''}. ${p.description.replaceAll('**', '')}`, { last, css }, (f) => {
    // The icon is drawn at 60px and scaled.
    const part = (view, px, paint) => { const g = new Figure(view, view, ''); paint(g); f.css.push(...g.css); return `<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="0 0 ${view} ${view}">${g.parts.join('')}</svg>`; };
    const pic = part(60, box, (g) => icon(g, icons[p.icon], 0, 0, p.id.length * 7 + p.id.charCodeAt(0))), words = p.title.split(' ').map((s) => (s.includes('-') ? `<i>${esc(s)}</i>` : esc(s))), end = words.pop();
    const label = p.star ? `${words.join(' ')} <span class="end">${end}${part(24, Math.round(size * 1.35), (g) => star(g, 12, 12.6))}</span>` : [...words, end].join(' ');
    return `<div class="name">${pic}<span>${label}</span></div><div class="desc">${p.description.split('**').map((s, i) => (i % 2 ? `<b>${esc(s)}</b>` : esc(s))).join('')}</div>`;
  });
}
// The mark of a featured project. It pops in after the icon, then gives a slow, small twinkle.
function star(f, x, y) {
  const pts = Array.from({ length: 10 }, (_, i) => { const a = (i * Math.PI) / 5 - Math.PI / 2, d = i % 2 ? 4.9 : 10.4; return `${r(x + Math.cos(a) * d)} ${r(y + Math.sin(a) * d)}`; });
  f.add(`<g class="s"><path class="t" d="M${pts.join('L')}Z" fill="var(--star)" stroke="var(--star)" stroke-width="2" stroke-linejoin="round"/></g>`);
  f.move(`.s,.t{transform-origin:${r(x)}px ${r(y)}px}.s{animation:s .7s cubic-bezier(.3,1.5,.5,1) 1.3s backwards}@keyframes s{0%{transform:scale(0) rotate(-72deg)}}.t{animation:t 4.8s ease-in-out 3s infinite}@keyframes t{0%,30%,100%{transform:none}15%{transform:scale(1.18) rotate(12deg)}}`);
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
