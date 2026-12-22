// Project cards: one illustration per project, drawn from what the project does.
import { Card, curve, measure, r1, seeded, EASE } from './svg.mjs';

export const FULL = 842, NARROW = 360, HALF = 419;
const M = 4; // transparent margin, so cards placed side by side keep an even gap
const TAU = Math.PI * 2;

function frame(w, h, theme, title) {
  const c = new Card(w, h, theme, title);
  c.def(`<clipPath id="card"><rect x="${M}" y="${M}" width="${w - M * 2}" height="${h - M * 2}" rx="16"/></clipPath>`);
  c.add(`<rect x="${M + 0.5}" y="${M + 0.5}" width="${w - M * 2 - 1}" height="${h - M * 2 - 1}" rx="15.5" fill="${c.gradient([[0, 'bg1'], [0.75, 'bg0'], [1, 'bg0']])}" stroke="var(--edge)"/>`);
  return c;
}
const dot = (x, y, r, fill, extra = '') => `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r1(r)}" fill="var(--${fill})"${extra ? ` ${extra}` : ''}/>`;
const glow = (c, tone, a = 0.55) => c.gradient([[0, tone, a], [1, tone, 0]], { radial: true });

// ---------------------------------------------------------------- kaggle
// One grain per team, larger for a better rank. Large grains settle first, fine ones end up on top,
// which is how graded sediment forms in nature.
const layers = new Map();
function sediment(teams, rank, w, h) {
  const id = `${teams} ${rank} ${w} ${h}`;
  if (layers.has(id)) return layers.get(id);
  const rnd = seeded(teams), size = (i) => 0.36 + 1.7 * (1 - i / teams) ** 2.4;
  let area = 0;
  for (let i = 0; i < teams; i++) area += Math.PI * size(i) ** 2;
  const k = Math.sqrt((w * h * 0.7) / area), out = [];
  for (let i = 0; i < teams; i++) {
    const r = k * size(i);
    let best = null;
    for (let t = 0; t < 40; t++) {
      const x = i === rank - 1 ? w * (0.2 + 0.25 * rnd()) : r + (w - 2 * r) * rnd(); // kept clear of the corners
      let y = r;
      for (const g of out) { const dx = Math.abs(g.x - x), d = g.r + r + 0.6; if (dx < d) y = Math.max(y, g.y + Math.sqrt(d * d - dx * dx)); }
      if (!best || y < best.y) best = { x, y, r };
    }
    out.push(best);
  }
  layers.set(id, out);
  return out;
}

export function kaggle({ kaggle: k }, theme, narrow) {
  const W = narrow ? NARROW : FULL, H = narrow ? 716 : 540, P = narrow ? 24 : 40, rnd = seeded(5);
  const c = frame(W, H, theme, `${k.title}: ${k.rank}th of ${k.teams} teams on Kaggle`);
  const total = k.teams.toLocaleString('en-US'), big = `${k.rank}th`;

  c.text(P, P + 16, k.context, { size: 14.5, fill: 'mute' });
  let y;
  if (narrow) {
    c.text(P - 2, P + 82, big, { face: 't8', size: 72, paint: c.gradient([[0, 'num1'], [1, 'num2']]) });
    c.text(P, P + 110, `of ${total} teams`, { face: 't6', size: 17 });
    c.text(P, P + 152, k.title, { face: 't6', size: 21 });
    y = c.para(P, P + 178, k.body, W - P * 2, { size: 15, max: 5 }) + 34;
  } else {
    c.text(P, P + 50, k.title, { face: 't8', size: 28 });
    c.para(P, P + 82, k.body, 416, { size: 15.5, lead: 1.5, max: 4 });
    const bw = measure('t8', 104, big);
    c.text(W - P - bw, P + 80, big, { face: 't8', size: 104, paint: c.gradient([[0, 'num1'], [1, 'num2']]) });
    c.text(W - P, P + 108, `of ${total} teams, top ${((k.rank / k.teams) * 100).toFixed(2)}%`, { face: 't6', size: 16, anchor: 'end' });
    y = P + 142;
  }

  // Error per submission.
  const x0 = narrow ? P : W - P - 288, xw = narrow ? W - P * 2 : 288, top = k.steps[0].value;
  c.text(narrow ? x0 : W - P, y + (narrow ? 0 : 6), k.metric, { size: 13, fill: 'mute', anchor: narrow ? undefined : 'end' });
  const pts = k.steps.map((s, i) => [x0 + 6 + (i * (xw - 46)) / (k.steps.length - 1), y + 34 + (1 - s.value / top) * 56]);
  const mid = (a, b) => `C${r1((a[0] + b[0]) / 2)} ${r1(a[1])} ${r1((a[0] + b[0]) / 2)} ${r1(b[1])} ${r1(b[0])} ${r1(b[1])}`;
  c.add(`<path class="fall" pathLength="1" d="M${pts[0].map(r1).join(' ')}${pts.slice(1).map((p, i) => mid(pts[i], p)).join('')}" fill="none" stroke="${c.gradient([[0, 'teal'], [1, 'coral']], { x2: 1, y2: 0 })}" stroke-width="3" stroke-dasharray="1 1" stroke-linecap="round"/>`);
  k.steps.forEach((s, i) => {
    const last = i === k.steps.length - 1;
    c.add(dot(...pts[i], last ? 6 : 4.5, last ? 'coral' : 'teal'));
    c.text(pts[i][0] + (i ? 0 : -6), pts[i][1] + 24, s.short, { size: 12.5, fill: 'mute', anchor: i ? 'middle' : undefined });
    c.text(pts[i][0] + (i ? 0 : -6), pts[i][1] - 13, s.value.toFixed(1), { face: 't6', size: last ? 18 : 15, fill: last ? 'hot' : 'text', anchor: i ? 'middle' : undefined });
  });
  c.move(`@keyframes fall{0%{stroke-dashoffset:1}22%,100%{stroke-dashoffset:0}}.fall{animation:fall 10s ${EASE} infinite}`);
  const noteY = narrow ? y + 140 : P + 198;
  c.para(P, noteY, k.note, narrow ? W - P * 2 : 400, { size: 13.5, fill: 'mute', max: 4 });

  // The sediment itself.
  const gw = W - M * 2, gh = narrow ? 150 : 184, base = H - M;
  const grains = sediment(k.teams, k.rank, gw, gh), me = grains[k.rank - 1];
  const tones = ['deep', 'teal', 'mint', 'sand', 'teal', 'deep', 'mint'], groups = {};
  for (const g of grains) if (g !== me) (groups[`${tones[Math.floor(rnd() * tones.length)]}|${Math.floor(rnd() * 3)}`] ??= []).push(g);
  c.add('<g clip-path="url(#card)">');
  for (const [key, list] of Object.entries(groups)) {
    const [tone, phase] = key.split('|');
    c.add(`<g${tone === 'sand' ? ' class="tw"' : ''} fill="var(--${tone})" opacity="${{ deep: 0.95, teal: 0.85, mint: 0.8, sand: 0.85 }[tone]}" style="animation-delay:-${phase * 2.3}s">${list.map((g) => `<circle cx="${r1(M + g.x)}" cy="${r1(base - g.y)}" r="${r1(g.r)}"/>`).join('')}</g>`);
  }
  const mx = M + me.x, my = base - me.y;
  c.add(`<circle class="pulse" cx="${r1(mx)}" cy="${r1(my)}" r="${r1(me.r * 3)}" fill="${glow(c, 'coral', 0.75)}"/>`, dot(mx, my, me.r, 'coral', 'stroke="var(--text)" stroke-width="2"'));
  // Say what the grains mean and point at the one that matters.
  const surface = base - gh - (narrow ? 20 : 22), tag = `rank ${k.rank}`, tw = measure('t6', 13, tag) + 22, tx = Math.min(W - P - tw, Math.max(P, mx - tw / 2));
  c.add('</g>');
  c.add(`<path d="M${r1(mx)} ${surface + 6}V${r1(my - me.r - 1)}" stroke="var(--coral)" stroke-width="1.8"/><rect x="${r1(tx)}" y="${surface - 18}" width="${r1(tw)}" height="25" rx="12.5" fill="var(--hot)"/>`);
  c.text(tx + tw / 2, surface - 1, tag, { face: 't6', size: 13, fill: 'bg0', anchor: 'middle' });
  const legend = narrow ? 'One grain per team' : 'One grain per team, larger for a better rank', right = mx < W / 2;
  c.text(right ? W - P : P, surface - 1, legend, { size: 13, fill: 'mute', anchor: right ? 'end' : undefined });
  c.add('<g clip-path="url(#card)">');
  // A few late grains still falling.
  for (let i = 0; i < (narrow ? 8 : 16); i++) c.add(dot(M + 20 + rnd() * (gw - 40), base - gh - 6, 1.2 + rnd() * 2, ['mint', 'sand', 'teal'][i % 3], `class="drop" opacity="0" style="animation-delay:-${r1(rnd() * 7)}s"`));
  c.add('</g>');
  c.move('@keyframes tw{50%{opacity:.55}}.tw{animation:tw 7s ease-in-out infinite}@keyframes pulse{50%{transform:scale(1.35);opacity:.55}}.pulse{transform-box:fill-box;transform-origin:center;animation:pulse 3.4s ease-in-out infinite}@keyframes drop{0%{transform:translateY(-34px);opacity:0}15%{opacity:.9}45%,100%{transform:translateY(12px);opacity:0}}.drop{animation:drop 7s ease-in infinite}');
  return c;
}

// ---------------------------------------------------------------- illustrations, 411 x 196 at (4, 4)
const art = {
  // 52 topics in embedding space; 18 of them have fewer than ten examples.
  clusters(c, d) {
    const rnd = seeded(52), centres = [];
    const gauss = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(TAU * rnd());
    for (let i = 0; i < 52; i++) {
      let best, gap = -1;
      for (let t = 0; t < 24; t++) {
        const p = [26 + rnd() * 367, 24 + rnd() * 156], q = Math.min(999, ...centres.map((o) => Math.hypot(o[0] - p[0], (o[1] - p[1]) * 1.2) - o[2]));
        const clear = p[0] > 190 && p[1] > 104 ? -1 : q;
        if (clear > gap) { gap = clear; best = p; }
      }
      const rare = i >= 34, n = rare ? 1 + Math.floor(rnd() * 9) : Math.round(12 + 74 * (1 - i / 34) ** 2.4);
      centres.push([...best, rare ? 4 : 5 + Math.sqrt(n) * 1.3, n, rare]);
    }
    const tone = ['teal', 'mint', 'teal', 'sand', 'deep'];
    centres.forEach(([x, y, s, n, rare], i) => {
      if (rare) c.add(`<circle class="ping" cx="${r1(x)}" cy="${r1(y)}" r="9" fill="none" stroke="var(--coral)" stroke-opacity=".7" style="animation-delay:-${r1(rnd() * 4)}s"/>`);
      c.add(`<g fill="var(--${rare ? 'coral' : tone[i % 5]})"${rare ? '' : ' opacity=".85"'}>${Array.from({ length: n }, () => `<circle cx="${r1(x + gauss() * s * 0.55)}" cy="${r1(y + gauss() * s * 0.5)}" r="${rare ? 1.9 : r1(1 + rnd() * 0.8)}"/>`).join('')}</g>`);
    });
    c.move('@keyframes ping{0%{transform:scale(.4);opacity:1}70%,100%{transform:scale(1.7);opacity:0}}.ping{transform-box:fill-box;transform-origin:center;animation:ping 4s ease-out infinite}');
    stat(c, d);
  },

  // Prompts stream in, one model sorts them into three outcomes.
  stream(c, d) {
    const rnd = seeded(7), gate = [190, 88], outs = [[36, 'mint', 'benign'], [80, 'sand', 'jailbreak'], [112, 'coral', 'injection']];
    for (let i = 0; i < 39; i++) {
      const lane = i % 13 < 7 ? 0 : i % 13 < 10 ? 1 : 2, [oy, tone] = outs[lane];
      const y0 = 14 + (i / 38) * 176, g = gate[1] + (i - 19) * 1.5, y1 = oy + (rnd() - 0.5) * (lane ? 12 : 32);
      const p = `M4 ${r1(y0)}C90 ${r1(y0)} 120 ${r1(g)} ${gate[0]} ${r1(g)}S${lane ? 262 : 280} ${r1(y1)} ${lane ? 316 : 330} ${r1(y1)}`;
      c.add(`<path d="${p}" fill="none" stroke="var(--${tone})" stroke-opacity="${lane ? 0.34 : 0.26}"/>`);
      if (i % 2 === 0) c.add(`<path class="flow" opacity="0" pathLength="100" d="${p}" fill="none" stroke="var(--${tone})" stroke-width="2" stroke-linecap="round" stroke-dasharray="4 96" stroke-dashoffset="4" style="animation-delay:-${r1(rnd() * 6)}s;animation-duration:${r1(4 + rnd() * 3)}s"/>`);
    }
    c.move('@keyframes flow{from{stroke-dashoffset:4}to{stroke-dashoffset:-100}}.flow{opacity:1;animation:flow linear infinite}');
    c.add(`<ellipse class="lens" cx="${gate[0]}" cy="${gate[1]}" rx="34" ry="72" fill="${glow(c, 'mint', 0.35)}"/><rect x="${gate[0] - 2}" y="${gate[1] - 42}" width="4" height="84" rx="2" fill="var(--text)"/>`);
    c.move('@keyframes lens{50%{opacity:.45}}.lens{animation:lens 4s ease-in-out infinite}');
    outs.forEach(([y, tone, label]) => { c.add(dot(326, y, 3.5, tone)); c.text(336, y + 4.5, label, { size: 13 }); });
    stat(c, d);
  },

  // Items are measured on a marker board, then packed.
  packing(c) {
    const u = 19, k = 0.866;
    const at = (ox, oy) => (x, y, z) => [ox + (x - y) * u * k, oy - (x + y) * u * 0.5 - z * u].map(r1).join(' ');
    const quad = (p, a, fill, op = 1) => `<path d="M${a.map((q) => p(...q)).join('L')}z" fill="var(--${fill})"${op < 1 ? ` fill-opacity="${op}"` : ''}/>`;
    const box = (p, [x, y, z], [w, d, h], tone) => quad(p, [[x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h]], tone)
      + `<g>${quad(p, [[x, y, z], [x, y + d, z], [x, y + d, z + h], [x, y, z + h]], tone)}<path d="M${[[x, y, z], [x, y + d, z], [x, y + d, z + h], [x, y, z + h]].map((q) => p(...q)).join('L')}z" fill="#06131a" fill-opacity=".26"/></g>`
      + `<g>${quad(p, [[x, y, z], [x + w, y, z], [x + w, y, z + h], [x, y, z + h]], tone)}<path d="M${[[x, y, z], [x + w, y, z], [x + w, y, z + h], [x, y, z + h]].map((q) => p(...q)).join('L')}z" fill="#06131a" fill-opacity=".5"/></g>`;
    // Marker board with the item being measured.
    const b = at(104, 184);
    c.add(quad(b, [[0, 0, 0], [5, 0, 0], [5, 5, 0], [0, 5, 0]], 'text', 0.1));
    for (const [x, y] of [[0.3, 0.3], [3.9, 0.3], [0.3, 3.9], [3.9, 3.9]]) c.add(quad(b, [[x, y, 0], [x + 0.8, y, 0], [x + 0.8, y + 0.8, 0], [x, y + 0.8, 0]], 'text', 0.75), quad(b, [[x + 0.25, y + 0.25, 0], [x + 0.55, y + 0.25, 0], [x + 0.55, y + 0.55, 0], [x + 0.25, y + 0.55, 0]], 'bg1'));
    c.add(box(b, [1.3, 1.5, 0], [2.4, 1.8, 1.6], 'coral'));
    const plane = [[1, 1.2], [4, 1.2], [4, 3.6], [1, 3.6]].map(([x, y]) => b(x, y, 0)).join('L');
    c.add(`<path class="scan" d="M${plane}z" fill="var(--sand)" fill-opacity=".16" stroke="var(--sand)" stroke-width="1.6"/>`);
    c.move('@keyframes scan{0%,100%{transform:translateY(0)}50%{transform:translateY(-42px)}}.scan{animation:scan 5s ease-in-out infinite}');
    // Carton.
    const p = at(292, 186), wall = (a, op) => quad(p, a, 'sand', op);
    c.add(wall([[0, 5, 0], [6, 5, 0], [6, 5, 3.6], [0, 5, 3.6]], 0.2), wall([[6, 0, 0], [6, 5, 0], [6, 5, 3.6], [6, 0, 3.6]], 0.3));
    const items = [[[3, 2.5, 0], [3, 2.5, 2.4], 'mint'], [[0, 2.5, 0], [3, 2.5, 1.6], 'teal'], [[3, 0, 0], [3, 2.5, 1.5], 'sand'], [[0, 0, 0], [3, 2.5, 1.1], 'mint'], [[3.2, 0.2, 1.5], [2.4, 1.8, 1.6], 'coral']];
    items.forEach(([o, s, t], i) => c.add(`<g class="put" style="animation-delay:${r1(i * 0.45)}s">${box(p, o, s, t)}</g>`));
    c.add(`<path d="M${p(0, 0, 0)}L${p(6, 0, 0)}L${p(6, 0, 3.6)}L${p(0, 0, 3.6)}zM${p(0, 0, 0)}L${p(0, 5, 0)}L${p(0, 5, 3.6)}L${p(0, 0, 3.6)}" fill="var(--sand)" fill-opacity=".07" stroke="var(--sand)" stroke-opacity=".75" stroke-width="1.3" stroke-linejoin="round"/>`);
    c.move(`@keyframes put{0%{transform:translateY(-60px);opacity:0}7%{opacity:1}12%,94%{transform:none;opacity:1}100%{opacity:0}}.put{animation:put 11s ${EASE} infinite backwards}`);
    c.add(`<path class="hop" pathLength="1" d="M112 92C150 36 210 26 262 60" fill="none" stroke="var(--coral)" stroke-width="1.6" stroke-dasharray=".025 .025" stroke-linecap="round"/>`);
  },

  // A question in Vietnamese becomes a chart, and the reviewer marks what the answer rests on.
  answer(c, d) {
    const rnd = seeded(31), x0 = 26, x1 = 393, base = 186, n = 22;
    const v = Array.from({ length: n }, (_, i) => 52 + 34 * Math.sin(i / 3.4) + i * 1.5 + rnd() * 9 - 58 * Math.exp(-(((i - 14.5) / 1.9) ** 2)));
    const pts = v.map((h, i) => [x0 + (i * (x1 - x0)) / (n - 1), base - 22 - h * 0.72]), line = curve(pts);
    [0, 1, 2, 3].forEach((i) => c.add(`<path d="M${x0} ${base - i * 30}H${x1}" stroke="var(--edge)"/>`));
    c.add(`<path d="${line}V${base}H${x0}z" fill="${c.gradient([[0, 'mint', 0.42], [1, 'mint', 0]])}"/>`);
    c.add(`<path class="draw" pathLength="1" d="${line}" fill="none" stroke="var(--mint)" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="1 1"/>`);
    const low = pts.reduce((a, b, i) => (i > 10 && i < 19 && b[1] > a[1] ? b : a), [0, 0]);
    c.add(`<g class="find"><path d="M${r1(low[0])} ${r1(low[1] - 8)}V64" stroke="var(--coral)" stroke-width="1.5" stroke-dasharray="3 4"/><circle cx="${r1(low[0])}" cy="${r1(low[1])}" r="16" fill="${glow(c, 'coral', 0.6)}"/>${dot(...low, 5, 'coral')}`);
    const label = 'reviewed', lw = measure('t6', 12.5, label) + 36, lx = Math.min(low[0] - 22, 407 - lw);
    c.add(`<rect x="${r1(lx)}" y="40" width="${r1(lw)}" height="25" rx="12.5" fill="var(--hot)"/><path d="M${r1(lx + 11)} 53l3.6 3.6 6.6-7.4" fill="none" stroke="var(--bg0)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`);
    c.text(lx + 26, 57, label, { face: 't6', size: 12.5, fill: 'bg0' });
    c.add('</g>');
    const q = d.question, qw = measure('t4', 14, q) + 28;
    c.add(`<path d="M38 24h${r1(qw - 24)}a12 12 0 0 1 12 12v8a12 12 0 0 1-12 12h-${r1(qw - 30)}l-12 9v-29a12 12 0 0 1 12-12z" fill="var(--text)"/>`);
    c.text(40, 45, q, { size: 14, fill: 'bg0' });
    c.move(`@keyframes draw{0%{stroke-dashoffset:1}20%,100%{stroke-dashoffset:0}}.draw{animation:draw 10s ease-in-out infinite}@keyframes find{0%,18%{opacity:0;transform:translateY(6px)}24%,100%{opacity:1;transform:none}}.find{animation:find 10s ${EASE} infinite}`);
  },

  // Research, build and verify keep circling the same core.
  orbits(c, d) {
    const [cx, cy] = [209, 102], tilt = [-26, 26, 0], R = [[142, 48], [142, 48], [108, 42]];
    c.add(`<circle class="halo" cx="${cx}" cy="${cy}" r="96" fill="${glow(c, 'mint', 0.3)}"/>`);
    d.steps.forEach((_, i) => {
      const tone = ['mint', 'sand', 'coral'][i], [a, b] = R[i], start = [12, 47, 80][i];
      const e = `<path pathLength="100" d="M${a} 0A${a} ${b} 0 1 1 ${-a} 0A${a} ${b} 0 1 1 ${a} 0" fill="none" stroke="var(--${tone})"`;
      c.add(`<g transform="translate(${cx} ${cy}) rotate(${tilt[i]})">${e} stroke-opacity=".3" stroke-width="1.2"/>`);
      // A comet: stacked dashes that share a head and get longer and thinner towards the tail.
      for (const [len, w, o] of [[20, 1.6, 0.35], [13, 2.8, 0.45], [7, 4.2, 0.6], [0.01, 12, 1]]) c.add(`${e} stroke-linecap="round" stroke-width="${w}" stroke-opacity="${o}" stroke-dasharray="${len} ${r1(100 - len) || 100}" stroke-dashoffset="${r1(len - start)}" class="orb" style="--a:${r1(len - start)};--b:${r1(len - start - 100)};animation-duration:${[9, 12, 7][i]}s"/>`);
      c.add('</g>');
    });
    c.move('@keyframes orb{from{stroke-dashoffset:var(--a)}to{stroke-dashoffset:var(--b)}}.orb{animation:orb linear infinite}@keyframes halo{50%{opacity:.5}}.halo{animation:halo 5s ease-in-out infinite}');
    c.add(`<rect x="${cx - 34}" y="${cy - 27}" width="68" height="54" rx="14" fill="var(--bg0)" stroke="var(--mint)" stroke-width="1.4"/>`);
    c.add(`<path d="M${cx - 15} ${cy - 10}l11 10-11 10" fill="none" stroke="var(--mint)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><rect class="cur" x="${cx + 1}" y="${cy + 7}" width="15" height="4" rx="1.5" fill="var(--coral)"/>`);
    c.move('@keyframes cur{0%,55%{opacity:1}56%,100%{opacity:0}}.cur{animation:cur 1.2s step-end infinite}');
    [[28, 34, 'mint'], [28, 186, 'coral', 2], [391, 34, 'sand', 1]].forEach(([x, y, tone, n = 0]) => {
      const w = measure('t6', 13.5, d.steps[n]), left = x < 200 ? x : x - w - 14;
      c.add(dot(left + 4, y - 4.5, 4, tone)); c.text(left + 14, y, d.steps[n], { face: 't6', size: 13.5 });
    });
  },

  // A full order-3 B-tree: 1, 3, 9 and 27 nodes. One lookup runs from root to leaf.
  btree(c) {
    const ys = [30, 76, 124, 172], pos = (l, i) => 14 + ((i + 0.5) * 391) / 3 ** l, hit = [0, 1, 5, 16];
    const link = (l, i, j) => { const a = pos(l, i), b = pos(l + 1, j), y0 = ys[l] + 8, y1 = ys[l + 1] - 7, m = (y0 + y1) / 2; return `M${r1(a)} ${y0}C${r1(a)} ${m} ${r1(b)} ${m} ${r1(b)} ${y1}`; };
    const w = [44, 34, 25, 10];
    for (let l = 0; l < 3; l++) c.add(`<path d="${Array.from({ length: 3 ** (l + 1) }, (_, j) => link(l, Math.floor(j / 3), j)).join('')}" fill="none" stroke="var(--teal)" stroke-opacity="${0.75 - l * 0.15}" stroke-width="${r1(1.6 - l * 0.3)}"/>`);
    const path = [0, 1, 2].map((l) => link(l, hit[l], hit[l + 1])).join('');
    c.add(`<path d="${path}" fill="none" stroke="var(--coral)" stroke-width="2.6" stroke-linecap="round"/>`);
    for (let l = 0; l < 4; l++) for (let i = 0; i < 3 ** l; i++) {
      const x = pos(l, i), on = hit[l] === i, h = l === 3 ? 12 : 15;
      const slot = (w[l] - (l === 3 ? 0 : 3)) / (l === 3 ? 1 : 2), fill = on ? 'coral' : ['mint', 'mint', 'teal', 'teal'][l];
      if (on) c.add(`<circle class="hit" cx="${r1(x)}" cy="${ys[l]}" r="${[34, 28, 23, 18][l]}" fill="${glow(c, 'coral', 0.5)}" style="animation-delay:${r1(0.5 + l * 0.55)}s"/>`);
      for (let s = 0; s < (l === 3 ? 1 : 2); s++) c.add(`<rect x="${r1(x - w[l] / 2 + s * (slot + 3))}" y="${ys[l] - h / 2}" width="${r1(slot)}" height="${h}" rx="3.5" fill="var(--${fill})"${on || l < 2 ? '' : ' fill-opacity=".8"'}/>`);
    }
    c.add(`<path class="walk" opacity="0" pathLength="100" d="M${r1(pos(0, 0))} 30V38${path.replaceAll('M', 'L')}" fill="none" stroke="var(--text)" stroke-width="3.4" stroke-linecap="round" stroke-dasharray="7 100" stroke-dashoffset="7"/>`);
    c.move('@keyframes walk{0%{stroke-dashoffset:7}34%,100%{stroke-dashoffset:-100}}.walk{opacity:1;animation:walk 6s .4s ease-in-out infinite backwards}@keyframes hit{0%{transform:scale(.4);opacity:.2}10%{transform:scale(1.4);opacity:1}40%,100%{transform:scale(1);opacity:.8}}.hit{transform-box:fill-box;transform-origin:center;animation:hit 6s ease-out infinite backwards}');
  },
};

// Headline number over the lower corner of an illustration.
function stat(c, d) {
  const w = Math.max(measure('t8', 34, d.value), measure('t4', 12.5, d.label));
  c.text(393, 166, d.value, { face: 't8', size: 34, paint: c.gradient([[0, 'num1'], [1, 'num2']]), anchor: 'end' });
  c.text(393, 185, d.label, { size: 12.5, fill: 'mute', anchor: 'end' });
  return w;
}

export function project(p, theme) {
  const H = 350, c = frame(HALF, H, theme, p.title);
  c.add('<g clip-path="url(#card)">');
  art[p.figure](c, p.data ?? {});
  c.add('</g>');
  c.text(28, 234, p.title, { face: 't6', size: 19 });
  c.para(28, 259, p.body, HALF - 56, { size: 14.5, lead: 1.42, max: 2 });
  c.para(28, H - 41, p.foot, HALF - 56, { size: 12.5, lead: 1.36, fill: 'mute', max: 2 });
  return c;
}

// ---------------------------------------------------------------- stack
export function stack({ stack: s }, repos, theme, narrow) {
  const count = (t) => repos.filter((r) => r.tools.includes(t.name)).length;
  const groups = s.groups.map((g) => ({ ...g, tools: g.tools.filter(count) })).filter((g) => g.tools.length);
  const tone = ['mint', 'teal', 'sand', 'teal', 'mint'];
  const title = 'Which tools each public repository uses, read from its dependency files';
  if (narrow) {
    // No room for repository names: one row per tool, one lit dot per repository.
    const P = 24, lab = 104, rh = 24, step = (NARROW - P * 2 - lab - 28) / repos.length;
    const nTools = groups.reduce((n, g) => n + g.tools.length, 0);
    const c = frame(NARROW, 74 + nTools * rh + groups.length * 10, theme, title);
    c.text(P, 42, `Lit dots: repositories using it, of ${repos.length}`, { size: 14, fill: 'mute' });
    let y = 66;
    groups.forEach((g, gi) => {
      for (const t of g.tools) {
        const n = count(t);
        c.text(P, y + 5, t.name, { size: 14.5 });
        repos.forEach((_, i) => c.add(dot(P + lab + (i + 0.5) * step, y, i < n ? step * 0.4 : 1.5, i < n ? tone[gi] : 'faint')));
        c.text(NARROW - P, y + 5, String(n), { face: 'm4', size: 13, fill: 'mute', anchor: 'end' });
        y += rh;
      }
      y += 10;
    });
    return c;
  }
  const P = 40, lab = 142, date = 74, top = 128, rh = 26, gap = 14;
  const nTools = groups.reduce((n, g) => n + g.tools.length, 0), cw = (FULL - P * 2 - lab - date - gap * (groups.length - 1)) / nTools;
  const c = frame(FULL, top + repos.length * rh + 38, theme, title);
  const month = (d) => new Date(d).toLocaleString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' });
  repos.forEach((r, i) => {
    const y = top + i * rh;
    c.text(P, y + 5, r.name, { size: 14.5 });
    c.text(FULL - P, y + 5, month(r.pushed), { size: 13, fill: 'mute', anchor: 'end' });
  });
  c.text(FULL - P, top - 26, 'Last push', { size: 13, fill: 'mute', anchor: 'end' });
  let x = P + lab + cw / 2, col = 0;
  groups.forEach((g, gi) => {
    for (const t of g.tools) {
      const tx = x + 4, ty = top - 22, on = repos.map((r) => r.tools.includes(t.name)), last = on.lastIndexOf(true), first = on.indexOf(true);
      c.text(tx, ty, t.name, { size: 13.5, attr: `transform="rotate(-45 ${r1(tx)} ${ty})"` });
      // A thread ties together the repositories that share a tool.
      c.add(`<path d="M${r1(x)} ${top + first * rh}V${top + last * rh}" stroke="var(--${tone[gi]})" stroke-opacity=".28" stroke-width="2"/>`);
      c.add(`<g class="col" style="animation-delay:-${r1(8 - col * 0.18)}s">${on.map((v, i) => (v ? dot(x, top + i * rh, 7.5, tone[gi]) : '')).join('')}</g>`, on.map((v, i) => (v ? '' : dot(x, top + i * rh, 1.8, 'faint'))).join(''));
      x += cw; col++;
    }
    x += gap;
  });
  c.move('@keyframes col{0%,100%{opacity:1}6%{opacity:.35}14%{opacity:1}}.col{animation:col 8s ease-in-out infinite}');
  return c;
}
