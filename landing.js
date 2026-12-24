/* The landing page's light. The cursor is the sun: shadows fall away from it. At rest the light stands at 45 degrees; touch screens use scroll position.
   projects/hub.js has the same light() and house(); keep the numbers in step. */
(function () {
  var page = document.querySelector('.bf'), touch = matchMedia('(hover: none)');
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var reach = function (el) { return parseFloat(getComputedStyle(page).getPropertyValue('--x')) / 96 * el.getAttribute('data-sun'); };

  // The header: its shade follows the cursor across the whole window
  function hero(el) {
    var m = reach(el), x = m, y = m, tx = m, ty = m, raf = 0;
    function put() { el.style.setProperty('--x', x.toFixed(2) + 'px'); el.style.setProperty('--y', y.toFixed(2) + 'px'); }
    function step() {
      x += (tx - x) * 0.085; y += (ty - y) * 0.085;
      var done = Math.abs(tx - x) + Math.abs(ty - y) <= 0.15;
      if (done) { x = tx; y = ty; }
      put(); raf = done ? 0 : requestAnimationFrame(step);
    }
    function go(nx, ny) { tx = nx; ty = ny; if (!raf) raf = requestAnimationFrame(step); }
    function rest() { go(m, m); }
    put();
    addEventListener('resize', function () { var n = reach(el); if (n !== m) { m = n; rest(); } });
    addEventListener('pointermove', function (e) {
      var r = el.getBoundingClientRect();
      if (e.pointerType === 'touch' || r.bottom < 0) return;
      var cx = (e.clientX - r.left - r.width / 2) / (innerWidth / 2), cy = (e.clientY - r.top - Math.min(r.height, innerHeight) / 2) / (innerHeight / 2);
      go(-clamp(cx, -1.15, 1.15) * m * 1.15, clamp(0.85 - cy * 0.45, 0.4, 1.3) * m);
    }, { passive: true });
    addEventListener('scroll', function () {
      var r = el.getBoundingClientRect();
      if (touch.matches && r.bottom > 0) go((clamp((r.top + r.height / 2) / innerHeight, 0, 1) * 2 - 1) * m * 1.1, m);
    }, { passive: true });
    document.documentElement.addEventListener('pointerleave', rest);
  }

  // The houses: a stone edge over the picture. The light swings a third as far here, so the edge always stays at the top left.
  function house(el) {
    var shade = el.querySelector('path'), W = 0, H = 0, m = 0, cur = [1, 1], goal = [1, 1], raf = 0;
    var n = function (v) { return Math.round(v * 100) / 100; };
    function paint() {
      var q = W / 2, x = cur[0] * m, y = cur[1] * m;
      shade.setAttribute('d', 'M-9 -9H' + (W + 9) + 'V' + (H + 9) + 'H-9zM' + n(x) + ' ' + n(H + y + 60) + 'V' + n(q + y) + 'a' + q + ' ' + q + ' 0 0 1 ' + W + ' 0V' + n(H + y + 60) + 'z');
    }
    function step() {
      var dx = goal[0] - cur[0], dy = goal[1] - cur[1], done = Math.abs(dx) + Math.abs(dy) < 0.004;
      cur = done ? goal : [cur[0] + dx * 0.09, cur[1] + dy * 0.09];
      paint(); raf = done ? 0 : requestAnimationFrame(step);
    }
    function aim(x, y, k) { goal = [1 + k * (x - 1), 1 + k * (y - 1)]; if (!raf) raf = requestAnimationFrame(step); }
    function lay() { W = el.clientWidth; H = el.clientHeight; m = reach(el) * (W <= 400 ? 0.82 : 1); if (W) paint(); }
    lay(); new ResizeObserver(lay).observe(el);
    el.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch') return;
      var r = el.getBoundingClientRect(), cx = (e.clientX - r.left - r.width / 2) / (innerWidth / 2), cy = (e.clientY - r.top - Math.min(r.height, innerHeight) / 2) / (innerHeight / 2);
      aim(-clamp(cx, -1.15, 1.15) * 1.15, clamp(0.85 - cy * 0.45, 0.4, 1.3), 0.33);
    }, { passive: true });
    el.addEventListener('pointerleave', function () { aim(1, 1, 0); });
    addEventListener('scroll', function () {
      var r = el.getBoundingClientRect();
      if (touch.matches && r.bottom > 0 && r.top < innerHeight) aim((clamp((r.top + r.height / 2) / innerHeight, 0, 1) * 2 - 1) * 1.1, 1, 0.2);
    }, { passive: true });
  }

  function start() {
    [].forEach.call(document.querySelectorAll('.ld-hero'), hero);
    [].forEach.call(document.querySelectorAll('.rl-arch'), house);
  }
  // Safari can run this before a slow stylesheet arrives, and the light needs its measurements.
  if (getComputedStyle(page).getPropertyValue('--x')) start(); else addEventListener('load', start);
})();
