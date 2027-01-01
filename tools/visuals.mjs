// Makes the homepage's pictures and films of the buildings again, from the real 3D models of the tours
// (park 03: from a given picture of the building, see tools/picture.mjs).
// Needed only when a building changed in its tour.   Usage:  npm run visuals            (all parks)
//                                                            npm run visuals it-park-02 (one of them)
//                                                            npm run visuals films      (only the films, the pictures stay)
// Uses the Chrome that is installed on this computer. The tour projects are only read.
import http from 'node:http';
import { readFileSync, writeFileSync, mkdirSync, readFile, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, extname } from 'node:path';
import puppeteer from 'puppeteer-core';
import config from '../parks.config.mjs';
import { sourceOf } from '../build.mjs';
import { pictureOf, withPicture } from './picture.mjs';

const root = dirname(dirname(fileURLToPath(import.meta.url))), img = p => join(root, 'src/img', p);
// yaw: the middle of the turn, in degrees. stage: where the building stands in the picture (0..1)
// swing: how far the film turns, lift: how far it rises, step: degrees from one card picture to the next.
// Park 03 is made from a given picture (tools/picture.mjs), which can turn only a little around the place it was taken from.
const SHOTS = {
  'it-park-01': { yaw: 16, hero: { x: .7, y: .47, w: .5, h: .8 }, tall: { x: .5, y: .36, w: .86, h: .5 }, card: { size: [860, 1080], out: [740, 929], yaw: 16, stage: { x: .5, y: .325, w: .8, h: .52 } } },
  'it-park-02': { yaw: 14, hero: { x: .57, y: .37, w: .82, h: .62 }, tall: { x: .5, y: .35, w: .78, h: .4 }, card: { size: [1080, 1080], out: [930, 930], yaw: 10, stage: { x: .5, y: .38, w: .97, h: .6 } } },
  'it-park-03': { yaw: 31, swing: 11, lift: 0, step: .65, hero: { x: .72, y: .44, w: .5, h: .72 }, tall: { x: .497, y: .37, w: .755, h: .44 }, card: { size: [1840, 920], out: [1600, 800], yaw: 31, stage: { x: .71, y: .46, w: .46, h: .78 } } },
};
for (const s of Object.values(SHOTS)) { s.swing ??= 20; s.lift ??= 3; s.step ??= 2; }
const FILM = 2400000;                                       // bits per second: 3.3 MB a film. Measured on 2027-01-01: 4200000 (5.8 MB) stops while it loads on an ordinary line, below 2000000 the bricks blur
const films = process.argv.includes('films'), only = process.argv.slice(2).filter(a => a !== 'films'), parks = config.parks.filter(p => SHOTS[p.slug] && (!only.length || only.includes(p.slug)));
const CHROME = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(p => p && existsSync(p));
if (!CHROME) throw new Error('Google Chrome was not found. Set CHROME to its path.');

/* ---------- a small studio: the tour's own model on an empty page, with one more function to put the camera somewhere ---------- */
const TYPES = { '.js': 'text/javascript', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.html': 'text/html; charset=utf-8' };
const STUDIO = '<!doctype html><meta charset=utf-8><style>html,body{margin:0;background:#000}canvas{display:block;width:100vw;height:100vh}</style><canvas id=c></canvas><script src="js/tour-data.js"></script><script src="js/building-studio.js"></script>';
const HANDLE = 'start: function () { if (running) return;';
const CAMERA = 'shot: function (yaw, up, st) { running = false; if (st) stage = st; orbit.yaw = yaw; orbit.dy = 0; orbit.dp = up || 0; quality = 1; hot = -1; layout(); camera(); fresh = 60; render(); render(); }, ' + HANDLE;
const from = Object.fromEntries(parks.map(p => [p.slug, sourceOf(p)]));
const server = http.createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname), send = (type, body) => res.writeHead(200, { 'Content-Type': type }).end(body);
  if (path === '/muxer.mjs') return send(TYPES['.js'], readFileSync(join(root, 'node_modules/mp4-muxer/build/mp4-muxer.mjs')));
  const [, slug, file] = path.match(/^\/([^/]+)\/(.*)$/) || [];
  if (!from[slug] || file.includes('..')) return res.writeHead(404).end();
  if (file === 'picture') return send('image/webp', readFileSync(join(root, 'tools/pictures', pictureOf(slug).file)));
  if (file === 'studio.html') return send(TYPES['.html'], STUDIO);
  if (file === 'js/building-studio.js') {
    const js = readFileSync(join(from[slug], 'js/building.js'), 'utf8');
    if (!js.includes(HANDLE)) { console.error(`${slug}: building.js changed; adapt HANDLE in tools/visuals.mjs`); process.exit(1); }
    return send(TYPES['.js'], (pictureOf(slug) ? withPicture(js, slug) : js).replace(HANDLE, () => CAMERA));
  }
  readFile(join(from[slug], file), (e, d) => e ? res.writeHead(404).end() : send(TYPES[extname(file)] || 'application/octet-stream', d));
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const at = `http://127.0.0.1:${server.address().port}/`;
const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, protocolTimeout: 170000, args: ['--enable-gpu', '--ignore-gpu-blocklist'] });

async function studio(slug, [w, h]) {
  const page = await browser.newPage();
  page.on('pageerror', e => console.error(slug, e.message));
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
  await page.goto(`${at}${slug}/studio.html`, { waitUntil: 'load' });
  await page.evaluate(async picture => {
    if (picture) { window.PICTURE = new Image(); PICTURE.src = 'picture'; await PICTURE.decode(); }
    const D = TOUR_DATA, some = (l, n) => l.length <= n ? l : Array.from({ length: n }, (_, i) => l[Math.round((i + .5) * l.length / n - .5)]);
    window.B = Building3D.create(document.getElementById('c'), { floors: D.parks.map(f => ({ lit: f.scenes.length > 0, photos: some(f.scenes, 5).map(s => s.thumb) })), accent: '#2f86ff', yaw: 16, still: true, lite: false, veil: false, sign: D.kiosk.buildingSign });
    let n = 0; B.on('frame', () => n++); B.start();
    for (const t = performance.now(); n < 260 && performance.now() - t < 30000;) await new Promise(r => setTimeout(r, 100));          // until all the lamps are on
    B.stop(); await new Promise(r => setTimeout(r, 200));
    window.snap = (yaw, stage, [w, h], type, q, cut) => {
      const c = document.getElementById('c'), o = document.createElement('canvas'), g = o.getContext('2d'); o.width = w; o.height = h; g.imageSmoothingQuality = 'high';
      B.shot(yaw, 0, stage); const [x, y, cw, ch] = cut || [0, 0, c.width, c.height]; g.drawImage(c, x, y, cw, ch, 0, 0, w, h);
      return o.toDataURL(type, q).split(',')[1];
    };
  }, !!pictureOf(slug));
  return page;
}
const save = (file, b64) => writeFileSync(img(file), Buffer.from(b64, 'base64'));

async function wide(slug, s) {                              // the hero: one picture and a film of 11 seconds that ends where it began
  const page = await studio(slug, [1920, 1080]);
  if (!films) save(`${slug}-hero.webp`, await page.evaluate((y, st) => snap(y, st, [1920, 1080], 'image/webp', .8), s.yaw - s.swing / 2, s.hero));
  if (!films && slug === 'it-park-02') save('share.jpg', await page.evaluate((y, st) => snap(y, st, [1200, 630], 'image/jpeg', .84, [272, 0, 1620, 850]), s.yaw - s.swing / 2, s.hero));
  save(`${slug}-hero.mp4`, await page.evaluate(async (from, swing, lift, stage, bitrate) => {
    const { Muxer, ArrayBufferTarget } = await import('/muxer.mjs'), N = 264, fps = 24, c = document.getElementById('c');
    const mux = new Muxer({ target: new ArrayBufferTarget(), video: { codec: 'avc', width: 1920, height: 1080, frameRate: fps }, fastStart: 'in-memory' });
    let wrong = null; const enc = new VideoEncoder({ output: (a, m) => mux.addVideoChunk(a, m), error: e => { wrong = e; } });
    enc.configure({ codec: 'avc1.640028', width: 1920, height: 1080, bitrate, framerate: fps, latencyMode: 'quality' });
    for (let i = 0; i < N && !wrong; i++) {
      const e = (1 - Math.cos(i / N * 2 * Math.PI)) / 2; B.shot(from + swing * e, lift * e, stage);
      const f = new VideoFrame(c, { timestamp: Math.round(i * 1e6 / fps), duration: Math.round(1e6 / fps) }); enc.encode(f, { keyFrame: i % 66 === 0 }); f.close();
      while (enc.encodeQueueSize > 4) await new Promise(r => setTimeout(r, 4));
    }
    if (wrong) throw wrong;
    await enc.flush(); mux.finalize();
    const u = new Uint8Array(mux.target.buffer); let t = ''; for (let i = 0; i < u.length; i += 32768) t += String.fromCharCode.apply(null, u.subarray(i, i + 32768));
    return btoa(t);
  }, s.yaw - s.swing / 2, s.swing, s.lift, s.hero, FILM));
  await page.close(); console.log(`${slug}: ${films ? 'film' : 'hero picture and film'}`);
}
async function rest(slug, s) {                              // the phone picture, and the 23 pictures of the turning card
  let page = await studio(slug, [1080, 1920]);
  save(`${slug}-tall.webp`, await page.evaluate((y, st) => snap(y, st, [900, 1600], 'image/webp', .76), s.yaw, s.tall));
  await page.close(); page = await studio(slug, s.card.size); mkdirSync(img(`${slug}-turn`), { recursive: true });
  for (let i = 0; i < 23; i++) save(`${slug}-turn/${String(i).padStart(2, '0')}.webp`, await page.evaluate((y, st, o) => snap(y, st, o, 'image/webp', .66), s.card.yaw + (i - 11) * s.step, s.card.stage, s.card.out));
  await page.close(); console.log(`${slug}: phone picture and turning card`);
}
try { for (const p of parks) await Promise.all([wide(p.slug, SHOTS[p.slug]), films || rest(p.slug, SHOTS[p.slug])]); console.log('Now run  npm run build'); }
finally { await browser.close(); server.close(); }
