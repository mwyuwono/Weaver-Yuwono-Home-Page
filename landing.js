/* The landing page's light. The cursor is the sun: shadows fall away from it, and scrolling moves the arches under it. At rest the light stands at 45 degrees.
   On load the sun rises: a long, low shade shortens to its resting place. The sunrise is added to the light rather than replacing it, so the cursor can move during it.
   projects/hub.js has the same resting light; keep the numbers in step. */
(function () {
  var page = document.querySelector('.bf'), root = document.documentElement, touch = matchMedia('(hover: none)');
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var reach = function (el) { return parseFloat(getComputedStyle(page).getPropertyValue('--x')) / 96 * el.getAttribute('data-sun'); };
  var out = function (t) { return 1 - Math.pow(1 - clamp(t, 0, 1), 3.4); };
  // Where the cursor puts the sun, seen from an element
  var sun = function (p, r) {
    return [-clamp((p[0] - r.left - r.width / 2) / (innerWidth / 2), -1.15, 1.15) * 1.15,
      clamp(0.85 - (p[1] - r.top - Math.min(r.height, innerHeight) / 2) / (innerHeight / 2) * 0.45, 0.4, 1.3)];
  };

  // The header: its shade follows the cursor across the whole window
  function hero(el) {
    var m = reach(el), x = m, y = m, tx = m, ty = m, raf = 0, at = null, dawn = 0, RISE = 1350, LAG = 120;
    var niches = [].slice.call(el.querySelectorAll('.bf-niche'));
    function set(n, a, b) { n.style.setProperty('--x', a.toFixed(2) + 'px'); n.style.setProperty('--y', b.toFixed(2) + 'px'); }
    function put(now) {
      set(el, x, y);
      if (!dawn) return;
      var deep = parseFloat(getComputedStyle(el).getPropertyValue('--deep')) || 1, up = now - dawn, over = up > RISE + LAG * (niches.length - 1);
      niches.forEach(function (n, i) {
        var left = 1 - out((up - i * LAG) / RISE);
        if (over) { n.style.removeProperty('--x'); n.style.removeProperty('--y'); }
        else set(n, x + left * n.offsetWidth * 0.94 / deep, y - left * m * 0.6);
      });
      if (over) dawn = 0;
    }
    function step(now) {
      x += (tx - x) * 0.085; y += (ty - y) * 0.085;
      var done = Math.abs(tx - x) + Math.abs(ty - y) <= 0.15;
      if (done) { x = tx; y = ty; }
      put(now); raf = done && !dawn ? 0 : requestAnimationFrame(step);
    }
    function wake() { if (!raf) raf = requestAnimationFrame(step); }
    function aim() {
      var r = el.getBoundingClientRect(), s, gone = clamp(-r.top / r.height, 0, 1);
      if (r.bottom < 0) return;
      if (touch.matches) { tx = (clamp((r.top + r.height / 2) / innerHeight, 0, 1) * 2 - 1) * m * 1.1; ty = m; }
      else if (at) { s = sun(at, r); tx = s[0] * m; ty = s[1] * m; }
      else { tx = m * (1 + 0.3 * gone); ty = m * (1 - 0.5 * gone); }
      wake();
    }
    put(0);
    addEventListener('resize', function () { var n = reach(el); if (n !== m) { m = n; aim(); } });
    addEventListener('pointermove', function (e) { if (e.pointerType !== 'touch') { at = [e.clientX, e.clientY]; aim(); } }, { passive: true });
    addEventListener('scroll', aim, { passive: true });
    root.addEventListener('pointerleave', function () { at = null; aim(); });
    return function () { dawn = performance.now(); wake(); };
  }

  // The houses: a stone edge over the picture. The cursor moves it a third as far here, and it always stays at the top left.
  // It is deep as a house comes up the screen and shortens as the house reaches the middle. On a first visit it starts closed and draws back once.
  function house(el) {
    var shade = el.querySelector('path'), W = 0, H = 0, m = 0, cur = [1, 1], goal = [1, 1], raf = 0, at = null, shut = root.classList.contains('staged') ? 1 : 0, opened = 0;
    var n = function (v) { return Math.round(v * 100) / 100; };
    function paint() {
      var q = W / 2, x = cur[0] * m + shut * W, y = cur[1] * m;
      shade.setAttribute('d', 'M-9 -9H' + (W + 9) + 'V' + (H + 9) + 'H-9zM' + n(x) + ' ' + n(H + y + 60) + 'V' + n(q + y) + 'a' + q + ' ' + q + ' 0 0 1 ' + W + ' 0V' + n(H + y + 60) + 'z');
    }
    function step(now) {
      var dx = goal[0] - cur[0], dy = goal[1] - cur[1], done = Math.abs(dx) + Math.abs(dy) < 0.004;
      cur = done ? goal : [cur[0] + dx * 0.09, cur[1] + dy * 0.09];
      if (opened) { shut = 1 - out((now - opened) / 1500); if (!shut) opened = 0; }
      paint(); raf = done && !opened ? 0 : requestAnimationFrame(step);
    }
    function wake() { if (!raf) raf = requestAnimationFrame(step); }
    function aim() {
      var r = el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      var p = clamp((r.top + r.height / 2) / innerHeight, 0, 1) * 2 - 1, s = at && sun(at, r);
      goal = p > 0 ? [1 + 2.2 * Math.pow(p, 1.4), 1 - 0.2 * p] : [1 + 0.4 * p, 1 - 0.1 * p];
      if (s) goal = [Math.max(0.25, goal[0] + 0.33 * (s[0] - 1)), goal[1] + 0.33 * (s[1] - 1)];
      wake();
    }
    function lay() { W = el.clientWidth; H = el.clientHeight; m = reach(el) * (W <= 400 ? 0.82 : 1); if (W) { aim(); paint(); } }
    lay(); new ResizeObserver(lay).observe(el);
    el.addEventListener('pointermove', function (e) { if (e.pointerType !== 'touch') { at = [e.clientX, e.clientY]; aim(); } }, { passive: true });
    el.addEventListener('pointerleave', function () { at = null; aim(); });
    addEventListener('scroll', aim, { passive: true });
    if (shut) once(el, function () {
      var pic = el.querySelector('img'), go = function () { if (shut === 1) { opened = performance.now(); wake(); } };
      if (pic.complete) go(); else { pic.addEventListener('load', go); setTimeout(go, 1500); }
    });
  }

  // Runs once, when an element has come up into view
  function once(el, fn) {
    var io = new IntersectionObserver(function (seen) {
      if (seen.some(function (s) { return s.isIntersecting; })) { io.disconnect(); fn(); }
    }, { rootMargin: '0px 0px -14% 0px', threshold: 0.15 });
    io.observe(el);
  }

  // The headings come into focus word by word as they arrive
  function words(h) {
    var list = h.textContent.trim().split(/\s+/);
    h.textContent = '';
    list.forEach(function (w, i) {
      var s = document.createElement('span');
      s.className = 'w'; s.style.setProperty('--n', i); s.textContent = w;
      h.append(i ? ' ' : '', s);
    });
  }

  function start() {
    var rise = [].map.call(document.querySelectorAll('.ld-hero'), hero);
    if (root.classList.contains('staged')) {
      [].forEach.call(document.querySelectorAll('.ld-houses h2, .ld-houses h3'), words);
      [].forEach.call(document.querySelectorAll('.ld-houses > h2, .ld-lede, .ld-house > div'), function (el) { once(el, function () { el.classList.add('in'); }); });
    }
    [].forEach.call(document.querySelectorAll('.rl-arch'), house);
    // Phones show the pressed state of a link only if the page listens for touches
    addEventListener('touchstart', function () {}, { passive: true });
    clearTimeout(window.wyFinish);
    if (!root.classList.contains('dawn')) return;
    // The sun waits for the typeface and the portraits, but not for long
    var began = false, go = function () {
      if (began) return; began = true;
      rise.forEach(function (f) { f(); });
      root.classList.add('rise');
      setTimeout(function () { root.classList.remove('dawn', 'rise'); }, 2200);
    };
    var wait = [].map.call(document.querySelectorAll('.ld-who img'), function (i) { return i.decode(); });
    Promise.all(wait.concat(document.fonts.load('560 100px Newsreader'), document.fonts.load('300 80px Newsreader'))).then(go, go);
    setTimeout(go, 700);
  }
  // Safari can run this before a slow stylesheet arrives, and the light needs its measurements.
  if (getComputedStyle(page).getPropertyValue('--x')) start(); else addEventListener('load', start);
})();
