// The HTML of the homepage, the "page not found" page and the layer around the tours. Texts about the parks come from parks.config.mjs.
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const svg = (d, extra = '') => `<svg viewBox="0 0 24 24" aria-hidden="true"${extra}><path d="${d}"/></svg>`;
const I = { arrow: 'M5 12h14M13 6l6 6-6 6', down: 'M12 4v16M6 14l6 6 6-6', pin: 'M12 21s-7-6.1-7-11.5a7 7 0 0 1 14 0C19 14.9 12 21 12 21zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z', menu: 'M4 8h16M4 16h16', close: 'M6 6l12 12M18 6L6 18', back: 'M19 12H5M11 6l-6 6 6 6', parks: 'M5 5h5v5H5zM14 5h5v5h-5zM5 14h5v5H5zM14 14h5v5h-5z', pause: 'M9 6v12M15 6v12', retry: 'M20 12a8 8 0 1 1-2.34-5.66M20 4v4h-4' };
export const ICON = `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='7' fill='%23071a38'/%3E%3Cpath d='M16 6l10 5-10 5-10-5z' fill='%23fff'/%3E%3Cpath d='M6 16l10 5 10-5M6 21l10 5 10-5' fill='none' stroke='%232076ee' stroke-width='2.5'/%3E%3C/svg%3E`;
const num = p => p.label.match(/\d+/)?.[0] || '';
const list = a => a.length > 2 ? `${a.slice(0, -1).join(', ')} and ${a.at(-1)}` : a.join(' and ');
const COUNT = ['', 'The building is', 'Both buildings are', 'All three buildings are', 'All four buildings are', 'All five buildings are'];
const site = c => c.url.replace(/\/+$/, '');

export function home(c, parks, v, ahead) {
  const old = parks.find(p => p.slug === c.oldLinks);
  const desc = `${c.subtitle} Walk through ${list(parks.map(p => p.name))} in 3D and 360°.`;
  const nav = name => `<a href="#top" aria-current="page">Home</a>${parks.map(p => `<a href="${p.slug}/" data-park="${p.slug}" title="${esc(p.name)}">${esc(p[name])}</a>`).join('')}`;      // name: 'short' where there is little room, else 'name'
  const picture = (p, first) => `<picture><source media="(max-width: 760px), (max-aspect-ratio: 4/5)" srcset="assets/img/${p.slug}-tall.webp"><img src="assets/img/${p.slug}-hero.webp" alt="" width="1920" height="1080"${first ? ' fetchpriority="high"' : ' loading="lazy" decoding="async"'}></picture>`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="theme-color" content="#050f22">
  <title>${esc(c.title)} | Saylani IT</title>
  <meta name="description" content="${esc(desc)}">
  <meta property="og:type" content="website">
  <meta property="og:title" content="${esc(c.title)}">
  <meta property="og:description" content="${esc(desc)}">${site(c) ? `
  <meta property="og:url" content="${site(c)}/">
  <meta property="og:image" content="${site(c)}/assets/img/share.jpg">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="canonical" href="${site(c)}/">` : ''}
  <link rel="icon" href="${ICON}">
  <link rel="preload" href="assets/fonts/bricolage-800.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="assets/fonts/dm-sans.woff" as="font" type="font/woff" crossorigin>
  <script>document.documentElement.classList.add('js','held')${old ? `;if(${JSON.stringify(old.ids)}.indexOf(location.hash.slice(1))>=0)location.replace('${old.slug}/'+location.search+location.hash)` : ''}</script>
  <link rel="stylesheet" href="assets/css/portal.css${v.css}">
  <script src="assets/js/portal.js${v.js}" defer></script>
</head>
<body id="top">
  <a class="skip" href="#parks">Skip to the IT parks</a>

  <header class="bar" id="bar">
    <a class="bar-logo" href="#top" aria-label="Saylani IT, home"><img src="assets/img/logo-saylani-it.png" alt="Saylani IT Training" width="908" height="204"></a>
    <nav class="bar-nav" aria-label="Main">${nav('short')}</nav>
    <button class="bar-menu" id="menuBtn" type="button" aria-expanded="false" aria-controls="menu" aria-label="Menu">${svg(I.menu, ' class="i-open"')}${svg(I.close, ' class="i-close"')}</button>
  </header>
  <nav class="menu" id="menu" aria-label="Main" hidden>${nav('name')}</nav>

  <main>
    <section class="hero" id="hero" aria-label="Introduction">
      <div class="hero-stage" aria-hidden="true">
        ${parks.map((p, i) => `<div class="hero-scene${i ? '' : ' on'}" data-video="assets/img/${p.slug}-hero.mp4">${picture(p, !i)}</div>`).join('\n        ')}
      </div>
      <div class="hero-text">
        <h1><span class="line"><span>Explore Our</span></span> <span class="line"><span>IT Parks in 3D</span></span></h1>
        <p class="hero-sub">${esc(c.subtitle)}</p>
      </div>
      <div class="hero-foot">
        <a class="explore" href="#parks"><span class="explore-mark">${svg(I.down)}</span>Choose your IT Park</a>
        <div class="scenes" id="scenes" role="group" aria-label="Building shown in the background">
          ${parks.map((p, i) => `<button type="button" aria-pressed="${!i}"><b>${num(p)}</b>${esc(p.short)}<i></i></button>`).join('\n          ')}
          <button type="button" class="scenes-stop" id="heroStop" aria-pressed="false" aria-label="Pause the background">${svg(I.pause, ' class="i-pause"')}${svg('M8 5.5v13l10-6.5z', ' class="i-play"')}</button>
        </div>
      </div>
    </section>

    <section class="parks" id="parks" aria-labelledby="parksTitle">
      <div class="head">
        <h2 id="parksTitle">Choose your IT&nbsp;Park</h2>
        <p>${COUNT[parks.length] || 'All buildings are'} modelled in 3D and photographed room by room in 360°. Turn the building, pick a floor and walk in.</p>
      </div>
      <div class="cards">
        ${parks.map(p => `<article class="card" data-park="${p.slug}" data-turn="assets/img/${p.slug}-turn/" data-frames="23" data-ahead="${esc(ahead(p).join(' '))}">
          <div class="card-media"><img src="assets/img/${p.slug}-turn/11.webp" alt="${esc(p.name)} at dusk" loading="lazy" decoding="async"><canvas aria-hidden="true"></canvas></div>
          <a class="card-hit" href="${p.slug}/" tabindex="-1" aria-hidden="true"></a>
          <span class="card-num" aria-hidden="true">${num(p)}</span>
          <span class="card-tip" aria-hidden="true">Move across to turn the building</span>
          <div class="card-glass">
            <div class="card-top">
              <h3>${esc(p.name)}</h3>
              <p class="card-place">${svg(I.pin)}${esc(p.place)}</p>
            </div>
            <p class="card-text">${esc(p.text)}</p>
            <div class="card-row">
              <a class="btn" href="${p.slug}/" aria-label="Explore ${esc(p.name)} in 3D">Explore in 3D${svg(I.arrow)}</a>
              <p class="card-facts"><b>${p.places}</b> places in 360°<span>${esc(p.floors.map(f => f.name.replace(/ Floor$/, '')).join(', '))}</span></p>
            </div>
          </div>
        </article>`).join('\n        ')}
      </div>
    </section>

    <section class="rooms" id="rooms" aria-labelledby="roomsTitle">
      <div class="head">
        <h2 id="roomsTitle">Or start inside a room</h2>
        <p>Every picture opens the 3D tour at that exact spot.</p>
      </div>
      <ul class="room-grid">
        ${parks.flatMap(p => p.rooms.map(r => `<li${r.wide ? ' class="wide"' : ''}><a href="${p.slug}/#${r.room}" data-park="${p.slug}">
          <span class="room-pic"><img src="assets/img/${r.img}.webp" srcset="assets/img/${r.img}-s.webp ${r.wide ? 660 : 450}w, assets/img/${r.img}.webp ${r.wide ? 1320 : 900}w" sizes="${r.wide ? '(max-width: 760px) 92vw, 48vw' : '(max-width: 760px) 45vw, 24vw'}" alt="${esc(r.alt)}" loading="lazy" decoding="async"></span>
          <span class="room-name">${esc(r.title)}${svg(I.arrow)}</span>
          <span class="room-where">${esc(p.short)}, ${esc(r.floor)}</span></a></li>`)).join('\n        ')}
      </ul>
    </section>
  </main>

  <footer class="foot">
    <img src="assets/img/logo-saylani-it.png" alt="Saylani IT Training" width="908" height="204" loading="lazy">
    <nav aria-label="Footer">${nav('name').replace(' aria-current="page"', '')}</nav>
  </footer>
</body>
</html>
`;
}

const BASE_CSS = `@font-face{font-family:PD;font-weight:800;font-display:swap;src:url(FONTS/bricolage-800.woff2) format("woff2")}@font-face{font-family:PS;font-weight:100 1000;font-display:swap;src:url(FONTS/dm-sans.woff) format("woff")}`;

export function notFound(c, parks) {
  const b = c.base;
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><meta name="theme-color" content="#050f22">
<title>Page not found | Saylani IT</title><link rel="icon" href="${ICON}">
<style>${BASE_CSS.replaceAll('FONTS', b + 'assets/fonts')}
*{box-sizing:border-box}body{margin:0;min-height:100vh;min-height:100svh;display:flex;flex-direction:column;justify-content:flex-end;padding:clamp(1.5rem,5vw,4.5rem);color:#f2f5f8;font:1.125rem/1.5 PS,system-ui,sans-serif;background:linear-gradient(0deg,#050f22 8%,rgba(5,15,34,.35)),url(${b}assets/img/${parks[0].slug}-hero.webp) center/cover #050f22}
h1{margin:0;font:800 clamp(2.5rem,7vw,5.5rem)/.96 PD,PS,sans-serif;letter-spacing:-.035em}p{margin:1.25rem 0 2rem;max-width:34em;color:#d3e0f5}nav{display:flex;flex-wrap:wrap;gap:.75rem}
a{display:inline-flex;align-items:center;min-height:3.25rem;padding:0 1.5rem;border-radius:1rem;border:1px solid rgba(255,255,255,.24);background:rgba(9,34,82,.6);color:inherit;font-weight:600;text-decoration:none}a:first-child{background:#1c6be0}a:hover{filter:brightness(1.15)}a:focus-visible{outline:3px solid #7db2ff;outline-offset:3px}</style></head>
<body><h1>This door leads nowhere</h1><p>The page you asked for does not exist. Go back to the main portal or step straight into one of the IT parks.</p>
<nav><a href="${b}">Main Portal</a>${parks.map(p => `<a href="${b}${p.slug}/">${esc(p.name)}</a>`).join('')}</nav></body></html>
`;
}

/* The layer around a tour. It is written into the page itself, so the loading screen needs nothing else to appear. */
export function shell(c, park, boot, file) {
  const others = c.parks, data = { slug: park.slug, name: park.name, boot };
  const links = `<a class="ps-link ps-out" href="../">${svg(I.back)}<span>Main Portal</span></a>${others.map(p => `<a class="ps-link ps-num" href="../${p.slug}/"${p.slug === park.slug ? ' aria-current="page"' : ''} title="${esc(p.label + ': ' + p.name)}" aria-label="${esc(p.label + ': ' + p.name)}">${num(p)}</a>`).join('')}`;
  return {
    // Before anything else: the page's files are found relative to /it-park-01/, so the address needs its last "/"
    first: `  <script>if(!/(\\/|\\.html)$/.test(location.pathname))location.replace(location.pathname+'/'+location.search+location.hash)</script>\n`,
    head: `  <!-- Added by the IT Park portal (src/shell/): loading screen, way back, error messages -->
  <link rel="expect" href="#psLoad" blocking="render">
  <link rel="preload" href="../assets/fonts/bricolage-800.woff2" as="font" type="font/woff2" crossorigin>${site(c) ? `
  <link rel="canonical" href="${site(c)}/${park.slug}/">
  <meta property="og:title" content="${esc(park.name)} in 3D">
  <meta property="og:image" content="${site(c)}/assets/img/${park.slug}-hero.webp">` : ''}
  <style>${BASE_CSS.replaceAll('FONTS', '../assets/fonts')}\n${file.css}</style>`,
    body: `  <!-- Portal: loading screen -->
  <div id="psLoad" class="ps-load">
    <picture class="ps-stage"><source media="(max-width: 760px), (max-aspect-ratio: 4/5)" srcset="../assets/img/${park.slug}-tall.webp"><img src="../assets/img/${park.slug}-hero.webp" alt=""></picture>
    <div class="ps-text">
      <div class="ps-label">${esc(park.label)}</div>
      <div class="ps-name">${esc(park.name)}</div>
      <div class="ps-run">
        <div class="ps-line" role="progressbar" aria-label="Loading ${esc(park.name)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i></i></div>
        <div class="ps-state"><span id="psSay" role="status">Opening the doors</span><b id="psNum">0%</b></div>
      </div>
      <div class="ps-fail" id="psFail" role="alert" hidden>
        <p id="psWhy"></p>
        <button type="button" id="psRetry">${svg(I.retry)}Try again</button><a href="../">Main Portal</a>
      </div>
    </div>
  </div>
  <template id="psNav"><nav class="ps-nav" aria-label="IT Park portal"><button type="button" class="ps-toggle" aria-expanded="false" aria-label="Main Portal and IT parks">${svg(I.parks)}</button><div class="ps-links">${links}</div></nav></template>
  <noscript><div class="ps-load"><div class="ps-text"><div class="ps-name">${esc(park.name)}</div><p>This 3D tour needs JavaScript. Please switch it on in your browser.</p><p><a href="../">Main Portal</a></p></div></div></noscript>
  <script>window.PORTAL = ${JSON.stringify(data)};\n${file.js}</script>`,
  };
}
