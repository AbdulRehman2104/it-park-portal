// Makes the whole website in dist/: the homepage and both tours under one address.   Usage:  node build.mjs
//
// The tours are copied exactly as they are. Only their index.html gets something added: the loading screen,
// the way back to the portal and the error messages (src/shell/). The tour projects themselves are never changed.
import { readFileSync as rd, writeFileSync, mkdirSync, rmSync, existsSync } from 'node:fs';
import { copyFile, readdir, stat, utimes, mkdir, rm } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { dirname, join, relative, resolve, sep } from 'node:path';
import config from './parks.config.mjs';
import { home, notFound, shell, ICON } from './src/pages.mjs';

const root = dirname(fileURLToPath(import.meta.url)), src = p => join(root, 'src', p), dist = p => join(root, 'dist', p);
const text = p => rd(p, 'utf8'), began = Date.now();

/* ---------- where the tours are ---------- */
// PARK_SOURCES is set by the automatic deployment: <PARK_SOURCES>/<slug>/<web>
export function sourceOf(park) {
  const from = process.env.PARK_SOURCES ? resolve(root, process.env.PARK_SOURCES, park.slug, park.web) : join(root, park.local);
  if (!existsSync(join(from, 'index.html'))) throw new Error(`${park.label} (${park.name}): no finished tour in ${from}\n  Check "local" in parks.config.mjs, or run  node build-web.mjs  in the tour project first.`);
  return from;
}
export const SKIP = new Set(['CNAME', '.nojekyll']);            // belong to the tour's own website, not to this one
export async function files(dir) {
  const all = await readdir(dir, { recursive: true, withFileTypes: true });
  return all.filter(e => e.isFile()).map(e => relative(dir, join(e.parentPath, e.name)).split(sep).join('/')).filter(f => !SKIP.has(f));
}

/* ---------- copy: only what is new or changed ---------- */
async function mirror(from, to, keep) {
  const want = await files(from), have = existsSync(to) ? await files(to) : [], dirs = new Set(want.map(f => dirname(f)));
  for (const d of dirs) await mkdir(join(to, d), { recursive: true });
  let copied = 0;
  const queue = want.filter(f => !keep.has(f)), work = async () => {
    for (let f; (f = queue.pop());) {
      const a = join(from, f), b = join(to, f), s = await stat(a), d = await stat(b).catch(() => null);
      if (d && d.size === s.size && Math.abs(d.mtimeMs - s.mtimeMs) < 2000) continue;
      await copyFile(a, b); await utimes(b, s.atime, s.mtime); copied++;
    }
  };
  await Promise.all(Array.from({ length: 24 }, work));
  const wanted = new Set([...want, ...keep]);
  for (const f of have) if (!wanted.has(f)) await rm(join(to, f));
  return { total: want.length, copied };
}

/* ---------- what the homepage tells about a tour is read from the tour itself ---------- */
function facts(park, from) {
  const w = {};
  new Function('window', text(join(from, 'js/tour-data.js')))(w);
  const floors = w.TOUR_DATA.parks.filter(f => f.scenes.length), scenes = new Map(floors.flatMap(f => f.scenes.map(s => [s.id, { ...s, floor: f.name }])));
  // A room that is no longer in the tour is left out of the homepage: an update of a tour must not stop because of it
  const rooms = park.rooms.filter(r => scenes.has(r.room) || console.log(`::warning::${park.name}: there is no place "${r.room}" in the tour any more, left out of the homepage (rooms in parks.config.mjs)`));
  for (const r of rooms) Object.assign(r, { title: scenes.get(r.room).title, floor: scenes.get(r.room).floor });
  return { rooms, ids: [...scenes.keys()], places: scenes.size, floors: floors.map(f => ({ name: f.name, sub: f.subtitle || '', mark: f.lift || '' })) };
}

/* ---------- the tour's page, with the portal around it ---------- */
function wrap(html, park, from) {
  const need = (ok, what) => { if (!ok) throw new Error(`${park.name}: ${what} not found in the tour's index.html. The tour changed; adapt wrap() in build.mjs.`); };
  const css = html.match(/^[ \t]*<link rel="stylesheet"[^>]*>\r?\n/gm) || [], js = [...html.matchAll(/<script src="([^"]+)"/g)].map(m => m[1]);
  need(css.length, 'the style sheets'); need(js.length, 'the scripts'); need(/<body>/.test(html), '<body>'); need(/id="boot"/.test(html), 'the start screen (#boot)');
  // Size of every file the tour needs before it can start: the progress bar counts these
  const boot = {};
  for (const f of [...css.map(l => l.match(/href="([^"]+)"/)[1]), ...js]) boot[f] = rd(join(from, f.split('?')[0])).length;
  const part = shell(config, park, boot, { css: text(src('shell/shell.css')), js: text(src('shell/shell.js')) });
  // The style sheets move from <head> to just behind the loading screen, in the same order: that way the loading screen is painted at once
  for (const l of css) html = html.replace(l, '');
  return html.replace('<head>', () => '<head>\n' + part.first).replace('</head>', () => part.head + '\n</head>').replace(/<body>\r?\n?/, () => '<body>\n' + part.body + '\n' + css.join(''));
}

/* ---------- build ---------- */
export async function build() {
  mkdirSync(dist(''), { recursive: true });
  const parks = config.parks.map(p => ({ ...p, from: sourceOf(p) }));
  for (const p of parks) Object.assign(p, facts(p, p.from));
  await Promise.all(parks.map(async p => {
    const n = await mirror(p.from, dist(p.slug), new Set(['index.html']));
    writeFileSync(dist(`${p.slug}/index.html`), wrap(text(join(p.from, 'index.html')), p, p.from));
    console.log(`/${p.slug}/  ${p.name}: ${p.places} places, ${n.total} files (${n.copied} new or changed)`);
  }));

  // The portal's own files. "?v=" changes whenever a file changes, so visitors never see an old copy
  rmSync(dist('assets'), { recursive: true, force: true });
  for (const d of ['img', 'fonts']) await mirror(src(d), dist(`assets/${d}`), new Set());
  const stamp = f => '?v=' + createHash('sha1').update(rd(f)).digest('hex').slice(0, 8);
  for (const d of ['css', 'js']) await mirror(src(d), dist(`assets/${d}`), new Set());
  const v = { css: stamp(src('css/portal.css')), js: stamp(src('js/portal.js')) };
  const ahead = p => [...rd(dist(`${p.slug}/index.html`), 'utf8').matchAll(/<(?:link rel="stylesheet" href|script src)="([^"]+)"/g)].map(m => `${p.slug}/${m[1]}`);
  writeFileSync(dist('index.html'), home(config, parks, v, ahead));
  writeFileSync(dist('404.html'), notFound(config, parks));
  writeFileSync(dist('.nojekyll'), '');
  // Which version of each tour this is (only in the automatic deployment, where the tours come from GitHub)
  const versions = process.env.PARK_SOURCES && resolve(root, process.env.PARK_SOURCES, 'versions.json');
  if (versions && existsSync(versions)) writeFileSync(dist('versions.json'), text(versions)); else rmSync(dist('versions.json'), { force: true });
  // Browser cache rules for Cloudflare Pages and Netlify (GitHub Pages sets its own)
  writeFileSync(dist('_headers'), ['/*', '  X-Content-Type-Options: nosniff', '  Referrer-Policy: strict-origin-when-cross-origin', '/assets/*', '  Cache-Control: public, max-age=604800',
    ...parks.flatMap(p => ['hd', 'photos', 'thumbs', 'phone'].flatMap(d => [`/${p.slug}/${d}/*`, '  Cache-Control: public, max-age=2592000']))].join('\n') + '\n');
  const url = config.url.replace(/\/+$/, '');
  if (url) {
    writeFileSync(dist('sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['', ...parks.map(p => p.slug + '/')].map(p => `  <url><loc>${url}/${p}</loc></url>`).join('\n')}\n</urlset>\n`);
    writeFileSync(dist('robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${url}/sitemap.xml\n`);
  } else for (const f of ['sitemap.xml', 'robots.txt']) rmSync(dist(f), { force: true });
  console.log(`dist/  ready in ${((Date.now() - began) / 1000).toFixed(1)} s`);
}
if (process.argv[1] === fileURLToPath(import.meta.url)) build().catch(e => { console.error('\n' + e.message + '\n'); process.exit(1); });
