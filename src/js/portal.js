/* Homepage of the IT Park portal. No live 3D runs here: the buildings are pictures and short films made from the real models,
 * and a tour starts to load only when somebody goes for it. */
(function () {
  'use strict';
  var $ = function (s, el) { return (el || document).querySelector(s); }, $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var net = navigator.connection || {}, thrifty = !!net.saveData || /(^|-)2g$/.test(net.effectiveType || '');      // few megabytes, please
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };

  /* ---------- bar and menu ---------- */
  var bar = $('#bar'), menu = $('#menu'), menuBtn = $('#menuBtn');
  function onScroll() { bar.classList.toggle('solid', scrollY > innerHeight * .55); }
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  function setMenu(open) {
    menu.hidden = !open; bar.classList.toggle('open', open);
    menuBtn.setAttribute('aria-expanded', open);
    document.documentElement.style.overflow = open ? 'hidden' : '';
    if (open) $('a', menu).focus({ preventScroll: true });
  }
  menuBtn.addEventListener('click', function () { setMenu(menu.hidden); });
  menu.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
  addEventListener('keydown', function (e) { if (e.key === 'Escape' && !menu.hidden) { setMenu(false); menuBtn.focus(); } });
  matchMedia('(min-width: 761px)').addEventListener('change', function (e) { if (e.matches && !menu.hidden) setMenu(false); });

  /* ---------- the opening plays when the page is really on the screen, not while the browser is still making its first picture ---------- */
  (function () {
    var go = function () { requestAnimationFrame(function () { document.documentElement.classList.remove('held'); }); };
    if (performance.getEntriesByType && performance.getEntriesByType('paint').length) go();
    else try { new PerformanceObserver(function (l, o) { o.disconnect(); go(); }).observe({ type: 'paint', buffered: true }); } catch (e) { go(); }
    addEventListener('load', function () { setTimeout(go, 1500); });                                             // a browser that does not tell
  })();

  /* ---------- hero: the two buildings take turns ---------- */
  (function () {
    var scenes = $$('.hero-scene'), tabs = $$('#scenes button:not(.scenes-stop)'), stop = $('#heroStop');
    var TURN = 11000, now = 0, seen = true, paused = calm, clock = null, soon = 0, begun = false, chosen = false, due = false;
    var film = !calm && !thrifty && matchMedia('(min-width: 900px) and (min-aspect-ratio: 1/1)').matches;             // phones keep the pictures
    function video(i) {
      var s = scenes[i];
      if (!film || s.film) return s.film;
      var v = s.film = document.createElement('video');
      v.muted = v.loop = v.playsInline = true; v.preload = 'auto'; v.setAttribute('muted', ''); v.tabIndex = -1;
      v.addEventListener('playing', function () { v.classList.add('ready'); });
      v.addEventListener('error', function () { v.rests = true; v.remove(); roll(); });                           // the picture behind it stays
      v.addEventListener('suspend', function () { v.rests = true; roll(); });                                     // the browser has fetched all it wants
      v.addEventListener('stalled', function () { if (there(v) < 1) { v.rests = true; roll(); } });               // it fetches nothing before the film is asked to play
      v.addEventListener('waiting', function () { if (!whole(v)) { v.caught = true; v.pause(); } });              // the line became slower: it stops once, not again and again
      v.addEventListener('progress', roll); v.addEventListener('canplaythrough', roll);
      v.since = performance.now(); v.src = s.dataset.video; s.appendChild(v);
      return v;
    }
    // On a slow line a film would stop again and again while it loads. So its picture stays until so much of it is there that it can run to its end
    function there(v) { return v.buffered.length ? v.buffered.end(v.buffered.length - 1) : 0; }
    function whole(v) { return v.rests || there(v) > v.duration - .3 || !v.buffered.length && v.readyState > 3; }       // the last one: a Safari that does not tell how much is there, only that it may begin
    function enough(v) {
      var got = there(v), rest = (v.duration - got) * (performance.now() - v.since) / 1000 / got;                // seconds until all of it is there
      return whole(v) || !v.caught && v.readyState > 2 && got > 2 && rest * 1.5 < v.duration - v.currentTime;
    }
    // The line under the name is the clock. The browser moves it by itself, so the page has nothing to calculate while it stands still
    function wind() {
      var line = $('i', tabs[now]);
      if (clock) clock.cancel();
      clock = line.animate ? line.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], TURN) : null;
      if (clock) clock.onfinish = function () { show((now + 1) % scenes.length); };
    }
    function run() {
      if (!begun) return;
      clearTimeout(soon);
      if (clock && going()) {
        clock.play();
        soon = setTimeout(function () { due = true; roll(); }, Math.max(0, TURN * .55 - (clock.currentTime || 0)));
      } else if (clock) clock.pause();
      roll();
    }
    function going() { return seen && !paused && !document.hidden; }
    function roll() {
      var at = clock && clock.currentTime || 0, busy = scenes.some(function (s) { return s.film && !whole(s.film); });
      if (!scenes[now].film) { if (chosen || !busy) video(now); }                                                 // one film after the other, they would only share the line. A chosen one does not wait
      else if (!busy && due && going()) video((now + 1) % scenes.length);                                         // the next film is fetched while this one plays
      scenes.forEach(function (s, i) {
        var v = s.film;
        if (!v) return;
        if (i !== now || !going()) v.pause();                                                                    // the film that goes stands still while it fades: two at once are too much for many computers
        else if (v.paused && enough(v) && (v.currentTime || TURN - at > 3000)) { var p = v.play(); if (p) p.catch(function () {}); }      // not for the last moments of its turn
      });
    }
    function show(i, byHand) {
      now = i; chosen = !!byHand; due = false;
      scenes.forEach(function (s, n) { s.classList.toggle('on', n === i); });
      tabs.forEach(function (t, n) { t.setAttribute('aria-pressed', n === i); });
      if (scenes[i].film) try { scenes[i].film.currentTime = 0; } catch (e) { /* not loaded yet */ }
      wind(); run();
    }
    function setPaused(p) { paused = p; stop.setAttribute('aria-pressed', p); stop.setAttribute('aria-label', p ? 'Play the background' : 'Pause the background'); run(); }
    tabs.forEach(function (t, i) { t.addEventListener('click', function () { show(i, true); }); });
    stop.addEventListener('click', function () { setPaused(!paused); });
    new IntersectionObserver(function (e) { seen = e[0].isIntersecting; run(); }, { threshold: .05 }).observe($('#hero'));
    document.addEventListener('visibilitychange', run);
    function begin() { begun = true; wind(); setPaused(paused); }
    if (document.readyState === 'complete') begin(); else addEventListener('load', begin);                              // the page first, then the film
  })();

  /* ---------- cards: moving across a card turns the building ---------- */
  var keep = matchMedia('(hover: hover)').matches && !!window.createImageBitmap && !!window.fetch;                    // phones have less memory: they unpack a picture when it is needed
  var scrolled = 0;
  addEventListener('scroll', function () { scrolled = performance.now(); }, { passive: true });
  function still() { return new Promise(function (ok) { (function look() { var t = 250 - (performance.now() - scrolled); if (t <= 0 || !scrolled) ok(); else setTimeout(look, t); })(); }); }
  $$('.card').forEach(function (card) {
    var N = +card.dataset.frames, mid = (N - 1) / 2, frames = [], ready = false, canvas = $('canvas', card), g = canvas.getContext('2d');
    var pos = mid, goal = mid, moving = false, drawn = -1, mouse = false;
    if (calm || thrifty) return;
    function fetchFrames() {
      var left = N, order = Array.from({ length: N }, function (_, i) { return i; }).sort(function (a, b) { return Math.abs(a - mid) - Math.abs(b - mid); });
      function next() {
        var i = order.shift();
        if (i == null) return;
        if (keep) {                                                                                               // unpacked once, in the background and never while the page is being scrolled
          fetch(card.dataset.turn + (i < 10 ? '0' : '') + i + '.webp').then(function (r) { if (!r.ok) throw 0; return r.blob(); }).then(function (b) { return still().then(function () { return createImageBitmap(b); }); })
            .then(function (b) { frames[i] = b; if (!--left) begin(); next(); }, next);
          return;
        }
        var im = new Image();
        im.onload = function () { (im.decode ? im.decode() : Promise.resolve()).catch(function () {}).then(function () { frames[i] = im; if (!--left) begin(); next(); }); };
        im.onerror = next;                                                                                      // one missing: the building simply stays still
        im.src = card.dataset.turn + (i < 10 ? '0' : '') + i + '.webp';
      }
      next(); next(); next(); next();
    }
    function begin() {
      ready = true; canvas.width = frames[0].naturalWidth || frames[0].width; canvas.height = frames[0].naturalHeight || frames[0].height;
      draw(); canvas.classList.add('ready'); card.classList.add('turns'); go();
    }
    function draw() {
      var at = Math.round(pos * 8) / 8, a = Math.floor(at), part = at - a;
      if (at === drawn) return;
      drawn = at; g.globalAlpha = 1; g.drawImage(frames[a], 0, 0);
      if (part && frames[a + 1]) { g.globalAlpha = part; g.drawImage(frames[a + 1], 0, 0); }                          // between two pictures: a little of both
    }
    function step() {
      pos += (goal - pos) * .09;
      if (Math.abs(goal - pos) < .02) { pos = goal; moving = false; }
      draw();
      if (moving) requestAnimationFrame(step);
    }
    function go() { if (ready && !moving && pos !== goal) { moving = true; requestAnimationFrame(step); } }

    card.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      var r = card.getBoundingClientRect(), x = clamp((e.clientX - r.left) / r.width, 0, 1), y = clamp((e.clientY - r.top) / r.height, 0, 1);
      mouse = true; goal = (1 - x) * (N - 1); go();
      card.style.setProperty('--ry', ((x - .5) * 3.2).toFixed(2) + 'deg'); card.style.setProperty('--rx', ((.5 - y) * 2.2).toFixed(2) + 'deg');
    });
    card.addEventListener('pointerleave', function () { mouse = false; goal = mid; go(); card.style.removeProperty('--ry'); card.style.removeProperty('--rx'); });
    // No mouse: the building turns a little while the page is scrolled past it
    if (!matchMedia('(hover: hover)').matches) addEventListener('scroll', function () {
      if (!ready || mouse) return;
      var r = card.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      goal = clamp((r.top + r.height * .4) / innerHeight, 0, 1) * (N - 1); go();
    }, { passive: true });

    new IntersectionObserver(function (e, o) {
      if (!e[0].isIntersecting) return;
      o.disconnect();
      (window.requestIdleCallback || setTimeout)(fetchFrames, { timeout: 1500 });
    }, { rootMargin: '250px' }).observe(card);
  });

  /* ---------- a tour is fetched ahead only when somebody is about to open it: its page and program, no photos ---------- */
  var asked = {};
  function ahead(slug) {
    var card = $('.card[data-park="' + slug + '"]');
    if (asked[slug] || thrifty || !card) return;
    asked[slug] = true;
    [slug + '/'].concat(card.dataset.ahead.split(' ')).forEach(function (href) {
      var l = document.createElement('link');
      l.rel = 'prefetch'; l.href = href; if (href.slice(-1) === '/') l.as = 'document';
      document.head.appendChild(l);
    });
  }
  $$('[data-park]').forEach(function (el) {
    ['pointerenter', 'focusin', 'touchstart'].forEach(function (ev) { el.addEventListener(ev, function () { ahead(el.dataset.park); }, { passive: true }); });
  });

  /* ---------- the picture that was clicked grows into the loading screen ---------- */
  var chosen = null;
  function forget() { if (chosen) chosen.style.viewTransitionName = ''; chosen = null; }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    forget();
    chosen = (a.closest('.card') && $('.card-media', a.closest('.card'))) || $('.room-pic', a);
  });
  addEventListener('pageswap', function (e) { if (e.viewTransition && chosen) chosen.style.viewTransitionName = 'park-stage'; });
  addEventListener('pageshow', function (e) { if (e.persisted) forget(); });

  /* ---------- things come in once ---------- */
  if (!calm && 'IntersectionObserver' in window) {
    var wait = $$('.head > *, .card, .room-grid li'), look = new IntersectionObserver(function (es) {
      es.filter(function (e) { return e.isIntersecting; }).forEach(function (e, n) {
        var el = e.target; look.unobserve(el);
        el.style.setProperty('--late', Math.min(n, 4) * .09 + 's'); el.classList.add('in');
        setTimeout(function () { el.classList.remove('in-wait', 'in'); el.style.removeProperty('--late'); }, 1700);
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    wait.forEach(function (el) { if (el.getBoundingClientRect().top > innerHeight * .9) { el.classList.add('in-wait'); look.observe(el); } });
  }
})();
