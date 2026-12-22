// Local preview in a page that mimics GitHub's profile column and its theme handling.
//   npm run preview            then open http://localhost:4173
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, normalize } from 'node:path';

const root = new URL('../', import.meta.url);
const port = Number(process.env.PORT ?? 4173);
const inline = (s) => s.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');
// Only the Markdown that README.md uses: headings, paragraphs, links and raw HTML.
const markdown = (md) => md.split(/\n{2,}/).map((b) => b.trim()).filter((b) => b && !b.startsWith('<!--')).map((b) => (b.startsWith('### ') ? `<h3>${b.slice(4)}</h3>` : `<p>${inline(b)}</p>`)).join('\n');

const page = (body) => `<!doctype html><html lang="en" data-color-mode="auto"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Profile preview</title><style>
:root{color-scheme:light dark;--bg:#fff;--fg:#1f2328;--line:#d1d9e0;--link:#0969da;--side:#eff2f5}
@media(prefers-color-scheme:dark){:root:not([data-color-mode=light]){--bg:#0d1117;--fg:#f0f6fc;--line:#3d444d;--link:#4493f8;--side:#151b23}}
:root[data-color-mode=dark]{--bg:#0d1117;--fg:#f0f6fc;--line:#3d444d;--link:#4493f8;--side:#151b23}
:root[data-color-mode=light]{color-scheme:light}:root[data-color-mode=dark]{color-scheme:dark}
body{margin:0;background:var(--bg);color:var(--fg);font:14px/1.5 "Mona Sans",-apple-system,"Segoe UI",Helvetica,Arial,sans-serif}
nav{padding:10px 24px;border-bottom:1px solid var(--line);display:flex;gap:8px;align-items:center;font-size:13px}nav button{font:inherit;color:inherit;background:var(--side);border:1px solid var(--line);border-radius:6px;padding:3px 10px;cursor:pointer}
main{max-width:1216px;margin:24px auto;padding:0 32px;display:grid;grid-template-columns:296px minmax(0,1fr);gap:24px}
aside{height:296px;border-radius:50%;background:var(--side)}.box{border:1px solid var(--line);border-radius:6px;padding:24px;min-width:0}
article h3{font-size:1.25em;font-weight:600;margin:24px 0 16px}article p{margin:0 0 16px}article a{color:var(--link)}article img{max-width:100%;box-sizing:content-box}sub{font-size:75%;line-height:0;position:relative;vertical-align:baseline;bottom:-.25em}
@media(max-width:1011px){main{grid-template-columns:220px minmax(0,1fr)}aside{height:220px}}@media(max-width:767px){main{display:block;padding:0 16px}aside{display:none}}
</style><nav>Theme <button data-m="auto">System</button><button data-m="light">Light</button><button data-m="dark">Dark</button></nav><main><aside></aside><div class="box"><article>${body}</article></div></main><script>
// Same rewriting that GitHub's <themed-picture> performs for a pinned theme.
const src=[...document.querySelectorAll('source')].map(e=>[e,e.media]);
const set=m=>{document.documentElement.dataset.colorMode=m;for(const[e,o]of src){const t=o.includes('scheme: dark')?'dark':o.includes('scheme: light')?'light':null;e.media=m==='auto'||!t?o:t===m?'(prefers-color-scheme: light),(prefers-color-scheme: dark)':'not all'}};
document.querySelectorAll('button').forEach(b=>b.onclick=()=>set(b.dataset.m));set(new URLSearchParams(location.search).get('theme')??'auto');</script></html>`;

const types = { '.svg': 'image/svg+xml' };
createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/\\/g, '/');
  try {
    if (path === '/') return res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' }).end(page(markdown(await readFile(new URL('README.md', root), 'utf8'))));
    if (!/^\/profile\/cards\/[\w-]+\.svg$/.test(path)) throw new Error('not found');
    // Same headers as raw.githubusercontent.com.
    res.writeHead(200, { 'content-type': types[extname(path)], 'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; sandbox", 'cache-control': 'no-store' }).end(await readFile(new URL(`.${path}`, root)));
  } catch { res.writeHead(404).end('Not found'); }
}).listen(port, '127.0.0.1', () => console.log(`http://localhost:${port}`));
