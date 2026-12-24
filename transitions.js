/* Names what travels between the landing page, the Projects page and the two house pages. Load it in the head, before the first paint. See transitions.css. */
(function () {
  var KEY = 'wy-move', HOUSE = /^\/projects\/(connecticut-cottage|rome-renovation)\/$/, root = document.documentElement, here = location.pathname, link = null, named = [];
  // Its place in the window, if at least half of it shows
  var inView = function (el) { var r = el && el.getBoundingClientRect(); return r && r.width && Math.min(r.bottom, innerHeight) - Math.max(r.top, 0) >= Math.min(r.height, innerHeight) / 2 ? r : null; };
  var name = function (el, n) { el.style.viewTransitionName = n; named.push(el); };
  var clear = function () { named.forEach(function (el) { el.style.viewTransitionName = ''; }); named = []; root.removeAttribute('data-move'); };
  // The arch that stands for a page: the house's own picture, or Matt's arch on the landing page for the Projects page
  var archOf = function (path) {
    if (here === '/' && path === '/projects/') return document.querySelector('.ld-n2');
    return [].filter.call(document.querySelectorAll('.rl-arch'), function (a) { var l = a.closest('a'); return l && l.pathname === path; })[0];
  };
  var picture = function () { return HOUSE.test(here) ? document.querySelector('.case-hero img') : null; };

  addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    link = a && a.origin === location.origin ? a : null;
  }, true);
  // Fetch the next page's opening picture as soon as a visitor reaches for the link
  ['pointerover', 'touchstart', 'focusin'].forEach(function (t) {
    addEventListener(t, function (e) {
      var a = e.target.closest && e.target.closest('a[href]');
      if (!a || a.pathname !== '/projects/rome-renovation/' || here === a.pathname || window.wyPic) return;
      var i = window.wyPic = new Image();
      i.sizes = '(max-width: 1100px) 100vw, 1040px';
      i.srcset = '/projects/assets/images/rome-house-street-900.webp 900w, /projects/assets/images/rome-house-street-1536.webp 1536w';
    }, { passive: true });
  });

  addEventListener('pageswap', function (e) {
    if (!e.viewTransition) return;
    var url = e.activation && e.activation.entry && e.activation.entry.url, next = url ? new URL(url).pathname : link && link.pathname;
    var move = { from: here }, el = archOf(next), r = inView(el);
    if (r) { name(el, 'wy-arch'); move.box = [r.top, r.right, r.bottom, r.left]; }
    // No arch in view: one rises from the words that were clicked
    else if (link && link.pathname === next && next !== '/' && !HOUSE.test(here) && (r = inView(link))) move.box = [r.bottom, r.right, r.bottom, r.left];
    else if (inView(picture())) { name(picture(), 'wy-arch'); move.picture = true; }
    link = null;
    try { sessionStorage.setItem(KEY, JSON.stringify(move)); } catch (x) {}
  });

  addEventListener('pagereveal', function (e) {
    var move = null, el, r;
    clear();
    try { move = JSON.parse(sessionStorage.getItem(KEY)); sessionStorage.removeItem(KEY); } catch (x) {}
    if (!e.viewTransition || !move) return;
    var play = function (m, b) {
      root.style.setProperty('--vt-box', b[0] + 'px ' + (innerWidth - b[1]) + 'px ' + (innerHeight - b[2]) + 'px ' + b[3] + 'px');
      root.style.setProperty('--vt-arc', (b[1] - b[3]) / 2 + 'px');
      root.setAttribute('data-move', m);
    };
    if (move.box) {
      if (inView(picture())) { name(picture(), 'wy-arch'); play('grow', move.box); } else play('open', move.box);
    } else if ((el = archOf(move.from)) && (r = inView(el))) {
      if (move.picture) name(el, 'wy-arch');
      play(move.picture ? 'shrink' : 'close', [r.top, r.right, r.bottom, r.left]);
    }
    e.viewTransition.finished.then(clear, clear);
  });
})();
