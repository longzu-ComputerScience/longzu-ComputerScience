// Reads public repositories and records which configured tools each one really uses.
// Works without a token (60 requests an hour); GITHUB_TOKEN only raises the limit.
import { readFile, writeFile } from 'node:fs/promises';

const here = (p) => new URL(p, import.meta.url);
const config = JSON.parse(await readFile(here('./config.json'), 'utf8'));
const OUT = here('./data/stack.json');
const previous = await readFile(OUT, 'utf8').then(JSON.parse).catch(() => ({ repos: [] }));
const token = process.env.GITHUB_TOKEN;
const { login, stack } = config;

async function get(url, type = 'json', tries = 3) {
  const api = url.startsWith('https://api.github.com/');
  const headers = { 'user-agent': 'profile-readme', ...(api && { accept: 'application/vnd.github+json', ...(token && { authorization: `Bearer ${token}` }) }) };
  for (let i = 1; ; i++) {
    const res = await fetch(url, { headers, signal: AbortSignal.timeout(20000) }).catch((e) => ({ ok: false, status: 0, statusText: e.message }));
    if (res.ok) return { body: await res[type](), link: res.headers.get('link') ?? '' };
    const limited = res.headers?.get('x-ratelimit-remaining') === '0';
    if (limited) throw new Error(`GitHub API limit reached${token ? '' : '; set GITHUB_TOKEN to raise it'}`);
    if (i === tries || (res.status >= 400 && res.status < 500 && res.status !== 429)) throw new Error(`${res.status} ${res.statusText}: ${url}`);
    await new Promise((r) => setTimeout(r, 1000 * i));
  }
}

async function publicRepos() {
  const all = [];
  let url = `https://api.github.com/users/${login}/repos?type=owner&per_page=100`;
  while (url) {
    const { body, link } = await get(url);
    all.push(...body);
    url = link.match(/<([^>]+)>;\s*rel="next"/)?.[1];
  }
  for (const full of stack.include) all.push((await get(`https://api.github.com/repos/${full}`)).body);
  // "private" is checked again so that a broader token can never leak a private repository.
  return all.filter((r) => !r.private && r.visibility === 'public' && !r.fork && !r.archived && r.size > 0 && !stack.exclude.includes(r.name));
}

const SKIP = /(^|\/)(node_modules|\.?venv|env|site-packages|dist|build|vendor|\.next)\//;
const MANIFEST = /(^|\/)(package\.json|pyproject\.toml|requirements[\w.-]*\.txt|requirements\/[\w.-]+\.txt|environment\.ya?ml)$/;
const NOTEBOOK = /\.ipynb$/;
const norm = (s) => s.toLowerCase().replace(/_/g, '-');

function dependencies(path, text) {
  if (path.endsWith('package.json')) {
    const p = JSON.parse(text);
    return Object.keys({ ...p.dependencies, ...p.devDependencies });
  }
  if (NOTEBOOK.test(path)) {
    const code = (JSON.parse(text).cells ?? []).filter((c) => c.cell_type === 'code').map((c) => [c.source].flat().join('')).join('\n');
    return [...code.matchAll(/^\s*(?:import|from)\s+([A-Za-z_]\w*)/gm)].map((m) => m[1]);
  }
  if (path.endsWith('.toml')) {
    // Quoted requirement strings ("torch>=2.1") and poetry style keys (torch = "^2.1").
    return [...text.matchAll(/["']([A-Za-z][\w.-]*)(?:\[[^\]]*\])?\s*(?:[<>=!~;@ ][^"']*)?["']|^([A-Za-z][\w-]*)\s*=\s*["{]/gm)].map((m) => m[1] ?? m[2]);
  }
  return [...text.matchAll(/^\s*(?:-\s*)?([A-Za-z][\w.-]*)/gm)].map((m) => m[1]);
}

async function inspect(repo) {
  const { body: tree } = await get(`https://api.github.com/repos/${repo.full_name}/git/trees/${repo.default_branch}?recursive=1`);
  if (tree.truncated) console.warn(`! ${repo.name}: file list truncated by GitHub, result may be incomplete`);
  const files = tree.tree.filter((f) => f.type === 'blob' && !SKIP.test(f.path));
  const read = files.filter((f) => MANIFEST.test(f.path) || (NOTEBOOK.test(f.path) && f.size < 3e6));
  const deps = new Set();
  await Promise.all(read.map(async (f) => {
    const path = f.path.split('/').map(encodeURIComponent).join('/');
    const { body } = await get(`https://raw.githubusercontent.com/${repo.full_name}/${repo.default_branch}/${path}`, 'text');
    try { for (const d of dependencies(f.path, body)) deps.add(norm(d)); } catch (e) { console.warn(`! ${repo.name}/${f.path}: ${e.message}`); }
  }));
  // A language counts when it makes up at least a tenth of the source files, so one helper script does not.
  const known = stack.groups.flatMap((g) => g.tools).flatMap((t) => t.ext ?? []);
  const source = files.map((f) => f.path.split('.').pop().toLowerCase()).filter((e) => known.includes(e));
  const speaks = (t) => t.ext && source.length > 0 && source.filter((e) => t.ext.includes(e)).length / source.length >= 0.1;
  const tools = stack.groups.flatMap((g) => g.tools).filter((t) => speaks(t) || t.deps?.some((d) => deps.has(norm(d)))).map((t) => t.name);
  return { repo: repo.full_name, at: repo.pushed_at, tools };
}

async function main() {
  const repos = await publicRepos();
  const results = await Promise.all(repos.map((r) => inspect(r).catch((e) => {
    const old = previous.repos.find((p) => p.repo === r.full_name);
    console.warn(`! ${r.name}: ${e.message}${old ? ', keeping the previous result' : ', skipped'}`);
    return old && { ...old, at: r.pushed_at };
  })));
  const list = results.filter(Boolean).sort((a, b) => b.at.localeCompare(a.at) || a.repo.localeCompare(b.repo))
    // Only the month is shown, so only the month is stored: pushing twice in a week is not a change.
    .map(({ repo, at, tools }) => ({ repo, pushed: at.slice(0, 7), tools }));
  if (!list.length) throw new Error('No repository could be read; existing data is left untouched');
  await writeFile(OUT, JSON.stringify({ source: 'GitHub REST API, public repositories only', repos: list }, null, 2) + '\n');
  for (const r of list) console.log(r.pushed, r.repo.padEnd(75), r.tools.join(', '));
}

await main().catch((e) => { console.error(e.message); process.exitCode = 1; });
