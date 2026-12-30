// Checks the finished website in dist/ before it goes online.   Usage:  node check.mjs
//  - every file of both tours is there and exactly the same as in the tour project
//  - every file the pages ask for exists, every place of the tours has its photos
//  - the site fits the limits of GitHub Pages and Cloudflare Pages
import { readFileSync, existsSync, statSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import config from './parks.config.mjs';
import { files, sourceOf } from './build.mjs';
const dist = join(dirname(fileURLToPath(import.meta.url)), 'dist'), bad = [], began = Date.now();
const has = (f, who) => { if (!existsSync(join(dist, f.split(/[?#]/)[0]))) bad.push(`${who}: ${f} is missing`); };

await Promise.all(config.parks.map(async park => {
  const from = sourceOf(park), to = join(dist, park.slug), list = (await files(from)).filter(f => f !== 'index.html');
  let same = 0; const queue = [...list];
  await Promise.all(Array.from({ length: 16 }, async () => {
    for (let f; (f = queue.pop());) {
      const [a, b] = await Promise.all([readFile(join(from, f)), readFile(join(to, f)).catch(() => null)]);
      if (b && a.equals(b)) same++; else bad.push(`${park.slug}/${f}: ${b ? 'is not the same as in the tour project: run  npm run build' : 'is missing'}`);
    }
  }));
  // the page: with the portal's additions taken out again, it has to be the tour's own page
  const html = readFileSync(join(to, 'index.html'), 'utf8'), own = readFileSync(join(from, 'index.html'), 'utf8');
  const lines = s => s.split(/\r?\n/).map(l => l.trim()).filter(Boolean), mine = new Set(lines(html)), lost = lines(own).filter(l => !mine.has(l));
  if (lost.length) bad.push(`${park.slug}/index.html: lost ${lost.length} lines of the tour's page, first: ${lost[0].slice(0, 90)}`);
  for (const m of html.matchAll(/<(?:link|script|img|source|a)\b[^>]*?\s(?:href|src|srcset)="([^"]+)"/g)) if (!/^(data:|https?:|#)/.test(m[1])) has(m[1].startsWith('../') ? (m[1] === '../' ? 'index.html' : m[1].slice(3) + (m[1].endsWith('/') ? 'index.html' : '')) : `${park.slug}/${m[1]}`, `${park.slug}/index.html`);
  // the photos, for computers and for phones
  let places = 0;
  for (const lite of [false, true]) {
    const w = { TOUR_LITE: lite }; new Function('window', 'TOUR_DATA', `${readFileSync(join(to, 'js/tour-data.js'), 'utf8').replace(/window\.TOUR_DATA\s*=/, 'TOUR_DATA = window.TOUR_DATA =')}`)(w);
    const D = w.TOUR_DATA, H = w.TOUR_HD, all = D.parks.flatMap(p => p.scenes); places = all.length;
    for (const s of all) for (const f of [s.image, s.thumb]) if (f) has(`${park.slug}/${f}`, `place ${s.id}`);
    for (const n of H.places) for (let r = 0; r < H.rows; r++) for (let c = 0; c < H.cols; c++) has(`${park.slug}/${H.url}${n}/${r}${c}${H.ext || '.jpg'}`, `sharp photo ${n}`);
  }
  console.log(`/${park.slug}/  ${same} of ${list.length} files identical to the original, ${places} places`);
}));

const page = readFileSync(join(dist, 'index.html'), 'utf8');
for (const m of page.matchAll(/\s(?:href|src|srcset|data-video)="([^"]+)"/g)) for (const f of m[1].split(', ').map(x => x.trim().split(' ')[0])) if (!/^(data:|https?:|#)/.test(f)) has(f.replace(/\/(#.*)?$/, '/index.html'), 'homepage');
for (const m of page.matchAll(/data-ahead="([^"]+)"/g)) m[1].split(' ').forEach(f => has(f, 'fetched ahead'));
for (const m of page.matchAll(/data-turn="([^"]+)" data-frames="(\d+)"/g)) for (let i = 0; i < +m[2]; i++) has(`${m[1]}${String(i).padStart(2, '0')}.webp`, 'card');

const all = await files(dist), sizes = all.map(f => [statSync(join(dist, f)).size, f]).sort((a, b) => b[0] - a[0]), sum = sizes.reduce((n, s) => n + s[0], 0);
if (sum > 1e9) bad.push('the site is over 1 GB (limit of GitHub Pages)');
if (all.length > 20000) bad.push('more than 20,000 files (limit of Cloudflare Pages, free plan)');
if (sizes[0][0] > 25 * 1048576) bad.push(`${sizes[0][1]} is over 25 MB (limit of Cloudflare Pages)`);
console.log(`dist/  ${all.length} files, ${(sum / 1048576).toFixed(0)} MB, largest ${(sizes[0][0] / 1048576).toFixed(1)} MB (${sizes[0][1]}), checked in ${((Date.now() - began) / 1000).toFixed(1)} s`);
console.log(bad.length ? `\n${bad.length} problems:\n${bad.slice(0, 40).join('\n')}` : 'everything is in place');
process.exit(bad.length ? 1 : 0);
