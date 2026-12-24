// Draws the headings of profile.json and the table of projects.json, and puts the table into README.md.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { esc } from './svg.mjs';
import { heading } from './heading.mjs';
import { icons } from './icons.mjs';
import { LAYOUTS, header, row } from './table.mjs';

const root = fileURLToPath(new URL('../', import.meta.url)), dir = path.join(root, 'profile/generated');
const { headings } = JSON.parse(fs.readFileSync(path.join(root, 'profile.json'), 'utf8'));
let readme = fs.readFileSync(path.join(root, 'README.md'), 'utf8').replace(/\r\n/g, '\n'), out = {}, ids = new Set();
for (const h of headings) {
  if (!/^[a-z0-9-]+$/.test(h.id ?? '') || ids.has(h.id)) throw new Error(`Heading "${h.id}": "id" must be unique, lowercase letters, digits and hyphens`);
  ids.add(h.id);
  if (![1, 2].includes(h.level) || !Array.isArray(h.text) || !h.text.length || h.text.join(' ').length > 24) throw new Error(`Heading "${h.id}": "level" must be 1 or 2, and "text" a list of at most 24 characters in total`);
  // The README keeps the real words for screen readers and search.
  if (!readme.includes(`alt="${h.text.join(' ')}" src="profile/generated/${h.id}-light.svg"`)) throw new Error(`Heading "${h.id}": README.md must show it with alt="${h.text.join(' ')}"`);
  const wide = heading(h, false), phone = h.level === 1 ? heading(h, true) : null;
  for (const t of ['dark', 'light']) { out[`${h.id}-${t}.svg`] = await wide.render(t); }
  if (phone) out[`${h.id}-phone.svg`] = await phone.render('auto');
}

const { columns, projects, textSize } = JSON.parse(fs.readFileSync(path.join(root, 'projects.json'), 'utf8'));
for (const p of projects) {
  const fail = (why) => { throw new Error(`Project "${p.id}": ${why}`); };
  if (!/^[a-z0-9-]+$/.test(p.id ?? '') || ids.has(p.id)) fail('"id" must be unique, lowercase letters, digits and hyphens');
  ids.add(p.id);
  if (!/^https:\/\/[^\s<>"]+$/.test(p.url ?? '')) fail('"url" must start with https://');
  for (const [k, max] of [['title', 40], ['description', 260]]) if (typeof p[k] !== 'string' || !p[k].trim() || p[k].length > max) fail(`"${k}" must be text of at most ${max} characters`);
  if (![undefined, true, false].includes(p.star)) fail('"star" must be true or false');
  if (!Object.hasOwn(icons, p.icon)) fail(`"icon" must be one of ${Object.keys(icons).join(', ')}`);
}
if (![14, 16].includes(textSize)) throw new Error('projects.json: "textSize" must be 14 or 16');
// `align="top"` and the line break join the rows without a gap.
// GitHub drops the width from a condition that also names a colour scheme, so the narrow drawings come first and hold both.
// The narrowest the text column can be in a window of width v, on either page. A sidebar appears at 768px.
const column = (v) => v - (v <= 480 ? 82 : v < 544 ? 97 : v < 768 ? 113 : v < 1012 ? 385 : 457);
const BANDS = [];
for (let v = 320; column(v) < LAYOUTS.wide.w || v < 1012; v++) {
  const id = Object.keys(LAYOUTS).findLast((k) => LAYOUTS[k].w <= column(v));
  if (BANDS.at(-1)?.[1] === id) BANDS.at(-1)[0] = v; else BANDS.push([v, id]);
}
async function strip(id, draw) {
  const wide = draw('wide'), src = (v) => `profile/generated/${id}-${v}.svg`;
  for (const t of ['dark', 'light']) out[`${id}-${t}.svg`] = await wide.render(t);
  for (const v of Object.keys(LAYOUTS).filter((k) => k !== 'wide')) out[`${id}-${v}.svg`] = await draw(v).render('auto');
  return `<picture>${BANDS.map(([max, v]) => `<source media="(max-width: ${max}px)" srcset="${src(v)}">`).join('')}<source media="(prefers-color-scheme: dark)" srcset="${src('dark')}"><img align="top" width="100%" alt="${esc(wide.title)}" src="${src('light')}"></picture>`;
}
const rows = [await strip('table-header', (v) => header(columns, v, textSize))];
for (const p of projects) rows.push(`<a href="${esc(p.url)}">${await strip(p.id, (v) => row(p, v, textSize, p === projects.at(-1)))}</a>`);
const start = '<!-- projects:start -->', end = '<!-- projects:end -->', a = readme.indexOf(start), b = readme.indexOf(end);
if (a < 0 || b < a) throw new Error(`README.md needs ${start} and ${end}`);
readme = `${readme.slice(0, a + start.length)}\n\n<p>${rows.join('<br>\n')}</p>\n\n${readme.slice(b)}`;

// Nothing is written until every drawing has succeeded.
fs.mkdirSync(dir, { recursive: true });
for (const f of fs.readdirSync(dir)) if (f.endsWith('.svg') && !out[f]) fs.rmSync(path.join(dir, f));
for (const [f, svg] of Object.entries(out)) fs.writeFileSync(path.join(dir, f), svg);
fs.writeFileSync(path.join(root, 'README.md'), readme);
console.log(`${Object.keys(out).length} drawings`);
