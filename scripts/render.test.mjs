import { after, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const repo = fileURLToPath(new URL('../', import.meta.url)), base = fs.mkdtempSync(path.join(os.tmpdir(), 'profile-test-')), links = [];
after(() => { for (const l of links) fs.unlinkSync(l); fs.rmSync(base, { recursive: true, force: true }); });
const drawings = (root) => Object.fromEntries((fs.existsSync(path.join(root, 'profile/generated')) ? fs.readdirSync(path.join(root, 'profile/generated')).sort() : []).map((f) => [f, fs.readFileSync(path.join(root, 'profile/generated', f), 'utf8')]));
// Builds a throwaway copy of the repository, optionally with other data.
function build(name, change) {
  const root = path.join(base, name), at = (p) => path.join(root, p);
  fs.mkdirSync(root); fs.cpSync(path.join(repo, 'scripts'), at('scripts'), { recursive: true });
  for (const f of ['README.md', 'profile.json', 'projects.json', 'package.json']) fs.copyFileSync(path.join(repo, f), at(f));
  fs.symlinkSync(path.join(repo, 'node_modules'), at('node_modules'), 'junction'); links.push(at('node_modules'));
  if (change) for (const [f, key] of [['profile.json', 'headings'], ['projects.json', 'projects']]) { const p = JSON.parse(fs.readFileSync(at(f), 'utf8')); change[key]?.(p[key]); if (p.projects) change.all?.(p); fs.writeFileSync(at(f), JSON.stringify(p)); }
  return new Promise((done) => { let err = ''; const p = spawn(process.execPath, ['scripts/render.mjs'], { cwd: root }); p.stderr.on('data', (d) => (err += d)); p.on('close', (code) => done({ ok: code === 0, err, files: drawings(root), readme: fs.readFileSync(at('README.md'), 'utf8') })); });
}

describe('profile', { concurrency: true }, () => {
  test('committed drawings are up to date and well formed', async () => {
    const r = await build('same'); assert.ok(r.ok, r.err);
    assert.deepEqual(r.files, drawings(repo), 'run npm run build');
    assert.equal(r.readme, fs.readFileSync(path.join(repo, 'README.md'), 'utf8').replace(/\r\n/g, '\n'));
    for (const [f, svg] of Object.entries(r.files)) {
      assert.doesNotMatch(svg, /NaN|undefined|https?:\/\/(?!www\.w3\.org)/, f);
      for (const [tag] of svg.matchAll(/<[a-zA-Z][^>]*>/g)) { const names = [...tag.matchAll(/\s([\w-]+)="/g)].map((m) => m[1]); assert.equal(new Set(names).size, names.length, `${f}: repeated attribute in ${tag.slice(0, 80)}`); }
    }
  });
  test('every drawing in the README exists', () => {
    const used = [...fs.readFileSync(path.join(repo, 'README.md'), 'utf8').matchAll(/profile\/generated\/([\w-]+\.svg)/g)].map((m) => m[1]).sort();
    assert.deepEqual([...new Set(used)], Object.keys(drawings(repo)));
  });
  test('every row shows the full text and links to its project', () => {
    const readme = fs.readFileSync(path.join(repo, 'README.md'), 'utf8'), files = drawings(repo), plain = (x) => x.replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/\s+/g, '');
    for (const p of JSON.parse(fs.readFileSync(path.join(repo, 'projects.json'), 'utf8')).projects) {
      const text = p.description.replaceAll('**', '');
      assert.ok(readme.includes(`<a href="${p.url}"><picture>`) && readme.includes(`alt="${p.title}${p.star ? ' (featured)' : ''}. ${text}"`), p.id);
      for (const v of ['dark', 'light', 'w238', 'w264', 'w290', 'w340', 'w390', 'w430', 'w480', 'w554', 'w650']) assert.equal(plain([...files[`${p.id}-${v}.svg`].matchAll(/<foreignObject.*?<\/foreignObject>/g)].join('')), plain(p.title + text), `${p.id}-${v}`);
      for (const v of ['dark', 'light', 'w238', 'w264', 'w290', 'w340', 'w390', 'w430', 'w480', 'w554', 'w650']) assert.equal(files[`${p.id}-${v}.svg`].includes('class="s"'), !!p.star, `${p.id}-${v}: star`);
    }
  });
  test('projects can be added, removed and reordered', async () => {
    const r = await build('edit', { projects: (l) => { l.splice(1, 4); l.unshift({ id: 'new-one', icon: 'box', title: 'New & shiny', url: 'https://example.com', description: 'A **bold** test.' }); } });
    assert.ok(r.ok, r.err); assert.ok(r.readme.indexOf('new-one-dark') < r.readme.indexOf('soil-grain-size-dark')); assert.ok(!r.files['optipack-dark.svg'] && r.files['new-one-w290.svg']);
  });
  test('the table can be drawn for the text size of the profile page', async () => {
    const r = await build('size-14', { all: (d) => { d.textSize = 14; } }); assert.ok(r.ok, r.err);
    for (const [f, svg] of Object.entries(r.files)) if (/^(soil|vmax|table)/.test(f)) assert.ok(svg.includes('.row{font:400 14px'), f);
  });
  const bad = [['heading id', { headings: (h) => { h[0].id = '../x'; } }, /"id"/], ['heading length', { headings: (h) => { h[1].text = ['x'.repeat(40)]; } }, /24 characters/], ['heading mismatch', { headings: (h) => { h[2].text = ['Say hello']; } }, /README\.md must show/], ['project url', { projects: (l) => { l[0].url = 'javascript:1'; } }, /"url"/], ['project icon', { projects: (l) => { l[0].icon = 'nope'; } }, /"icon"/], ['project star', { projects: (l) => { l[0].star = 'yes'; } }, /"star"/]];
  for (const [name, change, why] of bad) test(`refuses a bad ${name}`, async () => { const r = await build(name.replaceAll(' ', '-'), change); assert.equal(r.ok, false); assert.match(r.err, why); assert.deepEqual(r.files, {}); });
});
