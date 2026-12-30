// Shows dist/ on this computer the way a real web host does.   Usage:  node serve.mjs [port]   (default 4321)
import http from 'node:http';
import { createReadStream, readFileSync, statSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname, sep } from 'node:path';
const dist = join(dirname(fileURLToPath(import.meta.url)), 'dist'), port = +(process.argv[2] || process.env.PORT || 4321);
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.mp4': 'video/mp4', '.woff': 'font/woff', '.woff2': 'font/woff2', '.xml': 'application/xml', '.txt': 'text/plain' };
if (!existsSync(join(dist, 'index.html'))) { console.error('dist/ is empty: run  npm run build  first'); process.exit(1); }
http.createServer((req, res) => {
  let path;
  try { path = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { res.writeHead(400).end(); return; }
  let file = normalize(join(dist, path));
  if (file !== dist && !file.startsWith(dist + sep)) { res.writeHead(403).end(); return; }
  let s = existsSync(file) && statSync(file);
  if (s && s.isDirectory()) {
    if (!path.endsWith('/')) { res.writeHead(301, { Location: path + '/' }).end(); return; }        // /it-park-01  →  /it-park-01/
    file = join(file, 'index.html'); s = existsSync(file) && statSync(file);
  }
  if (!s) { res.writeHead(404, { 'Content-Type': TYPES['.html'] }).end(readFileSync(join(dist, '404.html'))); return; }
  const head = { 'Content-Type': TYPES[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache', 'Last-Modified': s.mtime.toUTCString(), 'Accept-Ranges': 'bytes' };
  if (req.headers['if-modified-since'] === head['Last-Modified']) { res.writeHead(304, head).end(); return; }
  const r = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');                                     // videos ask for parts
  if (r && (r[1] || r[2])) {
    const a = r[1] ? +r[1] : Math.max(0, s.size - +r[2]), b = r[1] && r[2] ? Math.min(+r[2], s.size - 1) : s.size - 1;
    if (a > b) { res.writeHead(416, { 'Content-Range': `bytes */${s.size}` }).end(); return; }
    res.writeHead(206, { ...head, 'Content-Range': `bytes ${a}-${b}/${s.size}`, 'Content-Length': b - a + 1 });
    createReadStream(file, { start: a, end: b }).pipe(res); return;
  }
  res.writeHead(200, { ...head, 'Content-Length': s.size });
  if (req.method === 'HEAD') res.end(); else createReadStream(file).pipe(res);
}).listen(port, () => console.log(`http://localhost:${port}/`));
