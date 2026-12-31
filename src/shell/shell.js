/* The portal's layer over a tour. It runs before the tour's own files and only listens to them: loading progress, error messages,
 * the way back to the portal, links straight to a room, and giving the graphics memory back when the visitor leaves. */
(function () {
  'use strict';
  var P = window.PORTAL, $ = function (id) { return document.getElementById(id); };
  var box = $('psLoad'), line = box.querySelector('.ps-line'), over = false, failed = false, shown = performance.now();
  var room = address();

  /* ---------- the room in the address ---------- */
  function plain() { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* sandboxed */ } }
  function address() {                                                // a damaged one (cut off in a chat, for example) would stop the tour: it is taken away before the tour reads it
    try { return decodeURIComponent(location.hash.replace(/^#/, '')); } catch (e) { plain(); return ''; }
  }
  function atStart() { return document.body.classList.contains('k-at-home'); }
  addEventListener('hashchange', function (e) {                       // a room typed in while the start screen is open: go in, not only behind it
    var id = address();
    if (over && atStart() && window.TourApp.sceneInfo(id)) { e.stopImmediatePropagation(); room = id; toRoom(); }
  }, true);

  /* ---------- progress: the real sizes of the files the tour needs before it can start ---------- */
  var total = 0, got = 0, seen = {};
  Object.keys(P.boot).forEach(function (f) { total += P.boot[f]; });
  function progress(part, words) {
    var p = Math.round(part * 100);
    line.firstElementChild.style.transform = 'scaleX(' + part + ')';
    line.setAttribute('aria-valuenow', p); $('psNum').textContent = p + '%';
    if (words && $('psSay').textContent !== words) $('psSay').textContent = words;
  }
  function mine(el) { var f = el && el.getAttribute && (el.getAttribute('src') || el.getAttribute('href')); return f && P.boot[f] ? f : null; }
  document.addEventListener('load', function (e) {                    // "load" of a file does not bubble, but it can be caught on its way down
    var f = mine(e.target);
    if (!f || seen[f]) return;
    seen[f] = true; got += P.boot[f];
    if (/tour-data\.js/.test(f)) website(window.TOUR_DATA);
    if (!over) progress(.06 + .8 * got / total, got < total * .6 ? 'Opening the doors' : 'Raising the building');
  }, true);
  document.addEventListener('error', function (e) { if (!over && mine(e.target)) fail(); }, true);
  progress(.06);

  // At the gate the touch screen goes back to its start after 90 seconds, for the next visitor. On a website nobody
  // is waiting: whoever reads for a while, or was in another tab, must find the room where they left it.
  function website(data) { if (data && data.kiosk) data.kiosk.idleSeconds = Math.max(data.kiosk.idleSeconds || 0, 1800); }

  function fail(why) {
    if (over || failed) return;
    failed = true;
    $('psWhy').textContent = why || (navigator.onLine === false ? 'You seem to be offline. Check your internet connection, then try again.' : 'The tour could not be loaded completely. Check your internet connection, then try again.');
    box.querySelector('.ps-run').hidden = true; $('psFail').hidden = false;
  }
  $('psRetry').addEventListener('click', function () { location.reload(); });
  addEventListener('online', function () { if (failed && !over) location.reload(); });
  var slow = setTimeout(function () { if (!over && !failed) $('psSay').textContent = 'Still loading. Your connection seems slow'; }, 15000);

  /* ---------- the tour takes its own start screen (#boot) away when it is ready: that is the moment to open ---------- */
  function open() {
    if (over || failed) return;
    over = true; clearTimeout(slow); clearInterval(watch);
    progress(1, 'Welcome');
    setTimeout(function () {
      box.classList.add('gone');
      setTimeout(function () { box.remove(); }, 900);
      listen();
      toRoom();
    }, Math.max(150, 650 - (performance.now() - shown)));             // never just a flash
  }
  var watch = setInterval(function () {
    var boot = $('boot');
    if (window.TourApp && window.Kiosk && (!boot || boot.classList.contains('done'))) open();
  }, 60);
  addEventListener('load', function () { setTimeout(function () { if (!window.TourApp) fail(); }, 400); });

  /* ---------- /it-park-01/#2f-auditorium goes straight to that room ---------- */
  function toRoom() {
    var K = window.Kiosk;
    if (!room || !window.TourApp.sceneInfo(room)) return;
    var floor = K.floors.filter(function (f) { return f.scenes.some(function (s) { return s.id === room; }); })[0];
    if (!floor) return;
    var usual = floor.firstScene;                                    // the floor opens as always, but at this room
    floor.firstScene = room;
    try { K.enterFloor(floor); } finally { floor.firstScene = usual; }
  }

  function listen() {
    var V = window.TourApp.viewer;
    // The start screen is no room: without this its address would be that of the photo behind it, and a link to that room could not be told apart
    function noRoom() { if (atStart() && location.hash && window.TourApp.sceneInfo(address())) plain(); }
    noRoom();
    V.on('scenechange', noRoom);

    // Without a mouse: behind the start screen the view is no stop for the Tab key, and in a room it takes the arrow keys at once
    var pano = $('panorama'), start = null;
    function keys() {
      if (!pano || start === atStart()) return;
      var first = start === null, on = document.activeElement;
      start = atStart();
      pano.tabIndex = start ? -1 : 0;
      if (!first && !start && (!on || on === document.body || on.closest('.k-home'))) pano.focus({ preventScroll: true });
    }
    keys();
    new MutationObserver(function () { noRoom(); keys(); }).observe(document.body, { attributes: true, attributeFilter: ['class'] });

    // A photo that did not arrive: the name of the place has changed already, so choosing it again would do nothing. This button does.
    var note = document.querySelector('.tv-error');
    function again() { if (note && !note.hidden && !atStart()) V.loadScene(window.TourApp.currentScene()); }
    V.on('error', function () {
      if (!note || !window.TourApp.sceneInfo(window.TourApp.currentScene()) || V.getScene() === window.TourApp.currentScene()) return;
      note.textContent = navigator.onLine === false ? 'You seem to be offline. This place opens as soon as the connection is back.' : 'This place could not be loaded. Check your internet connection.';
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'ps-again'; b.textContent = 'Try again';
      ['pointerdown', 'mousedown', 'touchstart'].forEach(function (ev) { b.addEventListener(ev, function (e) { e.stopPropagation(); }, { passive: true }); });      // the view behind it takes every press for turning the picture
      b.addEventListener('click', again);
      note.appendChild(b);
    });
    addEventListener('online', again);
  }

  /* ---------- the way back, on the tour's start screen and in its rooms ---------- */
  document.addEventListener('DOMContentLoaded', function () {
    var t = $('psNav'), actions = document.querySelector('.topbar .topbar-actions'), right = document.querySelector('.k-home-top .k-top-right');
    if (actions) actions.parentNode.insertBefore(t.content.cloneNode(true), actions);
    if (right) right.insertBefore(t.content.cloneNode(true), right.firstChild);
    var navs = Array.prototype.slice.call(document.querySelectorAll('.ps-nav'));
    function set(nav, on) { nav.classList.toggle('open', on); nav.querySelector('.ps-toggle').setAttribute('aria-expanded', on); }
    navs.forEach(function (nav) { nav.querySelector('.ps-toggle').addEventListener('click', function () { set(nav, !nav.classList.contains('open')); }); });
    document.addEventListener('pointerdown', function (e) { navs.forEach(function (nav) { if (!nav.contains(e.target)) set(nav, false); }); }, true);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') navs.forEach(function (nav) { set(nav, false); }); });
  });

  /* ---------- memory: browsers keep a page that was left for the "back" button, with all its photos on the graphics card.
   * They are given back at once, so two tours are never in memory together. Coming "back" starts the tour again. ---------- */
  addEventListener('pagehide', function (e) {
    if (!e.persisted) return;
    addEventListener('webglcontextlost', function (ev) { ev.stopImmediatePropagation(); }, true);      // the tour must not rebuild itself now
    Array.prototype.forEach.call(document.querySelectorAll('canvas'), function (c) {
      var g = null, x;
      try { g = c.getContext('webgl2') || c.getContext('webgl'); } catch (err) { /* another kind of canvas */ }
      if (g && (x = g.getExtension('WEBGL_lose_context'))) x.loseContext();
    });
  });
  addEventListener('pageshow', function (e) { if (e.persisted) location.reload(); });
})();
