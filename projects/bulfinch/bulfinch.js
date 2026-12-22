// Bulfinch case page: light and shadow, the gallery card's button, the chat, and the claim demo's frame. Needs orb.js.
// The cursor is the sun: shadows fall away from it. At rest the light is the 45-degree convention of classical shadow drawing. Touch screens use scroll position.
function light(root) {
  var scenes = [].slice.call(root.querySelectorAll('[data-sun]')),
    near = [].slice.call(root.querySelectorAll('[data-near]'));
  var touch = matchMedia('(hover: none)'),
    raf = 0;
  function reach(el) {
    return (parseFloat(getComputedStyle(root).getPropertyValue('--x')) / 96) * el.getAttribute('data-sun');
  }
  var s = scenes.map(function (el) {
    var m = reach(el);
    el.style.setProperty('--x', m + 'px');
    el.style.setProperty('--y', m + 'px');
    return { el: el, m: m, x: m, y: m, tx: m, ty: m };
  });
  var card = root.querySelector('.glass.find');
  function fit() {
    if (card) root.style.setProperty('--fh', card.offsetHeight + 'px');
  }
  fit();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
  function resize() {
    fit();
    s.forEach(function (o) {
      o.m = reach(o.el);
    });
    rest();
  }
  addEventListener('resize', resize);
  var store = root.querySelector('[data-store]');
  // The gallery card's avatar follows the button: it asks while the choice is open, works while the copies clear, and settles when the last one has gone.
  var mk = root.querySelector('[data-live] svg'),
    orb = mk && ORB.live(mk, { state: 'settled', tone: 'signal' }),
    asked = 0;
  if (orb)
    new IntersectionObserver(
      function (en, o) {
        if (en[0].isIntersecting) {
          o.disconnect();
          if (!asked++ && store.getAttribute('aria-pressed') !== 'true') orb.set('attention', { calls: 3 });
        }
      },
      { threshold: 1 },
    ).observe(store);
  function clear() {
    asked = 1;
    if (!orb) return;
    var tiles = store.closest('.scene').querySelectorAll('.front i'),
      last = tiles[tiles.length - 1],
      t0 = performance.now(),
      part = function (now) {
        return Math.min(1, (now - t0) / 940);
      };
    var ticket = orb.set('working', {
        busy: 1,
        blend: 260,
        beats: [t0, t0 + 420],
        progress: part,
      }),
      done = function (e) {
        if (e && e.target !== last) return;
        last.removeEventListener('transitionend', done);
        clearTimeout(late);
        orb.finish(ticket, 'settled');
      },
      late = setTimeout(done, 1600);
    last.addEventListener('transitionend', done);
  }
  // The figures fall with their meters.
  var figures = store ? [].slice.call(store.parentNode.querySelectorAll('[data-to]')) : [],
    shown = 0,
    counting = 0;
  function count(on) {
    var a = shown,
      t0 = performance.now();
    cancelAnimationFrame(counting);
    (function tick(now) {
      var p = Math.min(1, Math.max(0, now - t0) / 940);
      shown = a + ((on ? 1 : 0) - a) * p * p * (3 - 2 * p);
      figures.forEach(function (b) {
        var from = +b.dataset.from;
        b.textContent = (from + (b.dataset.to - from) * shown).toFixed(1) + ' ' + b.dataset.unit;
      });
      if (p < 1) counting = requestAnimationFrame(tick);
    })(t0);
  }
  if (store)
    store.onclick = function () {
      var on = store.getAttribute('aria-pressed') !== 'true';
      store.setAttribute('aria-pressed', on);
      store.textContent = on ? 'Images stored once' : 'Store the images once';
      store.closest('.scene').classList.toggle('stored', on);
      count(on);
      if (on) clear();
      else if (orb) orb.set('attention', { calls: 1 });
    };
  function clamp(v, a, b) {
    return Math.max(a, Math.min(b, v));
  }
  function step() {
    raf = 0;
    var go = false;
    s.forEach(function (o) {
      o.x += (o.tx - o.x) * 0.085;
      o.y += (o.ty - o.y) * 0.085;
      if (Math.abs(o.tx - o.x) + Math.abs(o.ty - o.y) > 0.15) go = true;
      else {
        o.x = o.tx;
        o.y = o.ty;
      }
      o.el.style.setProperty('--x', o.x.toFixed(2) + 'px');
      o.el.style.setProperty('--y', o.y.toFixed(2) + 'px');
    });
    if (go) raf = requestAnimationFrame(step);
  }
  function wake() {
    if (!raf) raf = requestAnimationFrame(step);
  }
  function rest() {
    s.forEach(function (o) {
      o.tx = o.ty = o.m;
    });
    wake();
  }
  function move(e) {
    if (e.pointerType === 'touch') return;
    s.forEach(function (o) {
      var r = o.el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      var cx = (e.clientX - r.left - r.width / 2) / (innerWidth / 2),
        cy = (e.clientY - r.top - Math.min(r.height, innerHeight) * 0.5) / (innerHeight / 2);
      o.tx = -clamp(cx, -1.15, 1.15) * o.m * 1.15;
      o.ty = clamp(0.85 - cy * 0.45, 0.4, 1.3) * o.m;
    });
    near.forEach(function (g) {
      var r = g.getBoundingClientRect();
      g.style.setProperty('--mx', e.clientX - r.left + 'px');
      g.style.setProperty('--my', e.clientY - r.top + 'px');
    });
    wake();
  }
  function roll() {
    if (!touch.matches) return;
    s.forEach(function (o) {
      var r = o.el.getBoundingClientRect(),
        t = clamp((r.top + r.height / 2) / innerHeight, 0, 1);
      o.tx = (t * 2 - 1) * o.m * 1.1;
      o.ty = o.m;
    });
    wake();
  }
  addEventListener('pointermove', move, { passive: true });
  document.documentElement.addEventListener('pointerleave', rest);
  addEventListener('scroll', roll, { passive: true });
  return function () {
    cancelAnimationFrame(raf);
    removeEventListener('resize', resize);
    removeEventListener('pointermove', move);
    document.documentElement.removeEventListener('pointerleave', rest);
    removeEventListener('scroll', roll);
  };
}
// light() reads the shadow distance from the stylesheet. Safari can run this script before a slow stylesheet arrives, so wait for it.
(function () {
  var page = document.querySelector('.page');
  if (getComputedStyle(page).getPropertyValue('--x')) light(page);
  else
    addEventListener('load', function () {
      light(page);
    });
})();
// A glow turns only while its card is in view.
(function () {
  var o = new IntersectionObserver(function (en) {
    en.forEach(function (e) {
      e.target.classList.toggle('away', !e.isIntersecting);
    });
  });
  document.querySelectorAll('.halo').forEach(function (h) {
    o.observe(h);
  });
})();
// The chat plays only while it is in view. The reply's height is how far it pushes the request up. Without this script both messages simply show.
(function () {
  var chat = document.querySelector('.chat'),
    reply = chat.querySelector('.reply');
  function fit() {
    chat.style.setProperty('--push', reply.offsetHeight + 28 + 'px');
  }
  fit();
  chat.classList.add('live');
  new ResizeObserver(fit).observe(reply);
  new IntersectionObserver(
    function (en) {
      chat.classList.toggle('playing', en[en.length - 1].intersectionRatio >= 0.35);
    },
    { threshold: [0, 0.35] },
  ).observe(chat);
  // The player is a simulation without sound: the bars move and the time counts down at the real rate.
  var button = chat.querySelector('[data-listen]'),
    time = chat.querySelector('[data-time]'),
    bars = chat.querySelectorAll('.bars i'),
    LONG = 1240,
    PLAY = 'M5 2.5 L13.5 8 L5 13.5 Z',
    PAUSE = 'M4 2.5 H6.8 V13.5 H4 Z M9.2 2.5 H12 V13.5 H9.2 Z',
    at = 0,
    timer = 0;
  function show() {
    var left = LONG - at;
    time.textContent = Math.floor(left / 60) + ':' + ('0' + (left % 60)).slice(-2);
    bars.forEach(function (b, i) {
      b.classList.toggle('p', at > 0 && i <= (at / LONG) * bars.length);
    });
  }
  button.onclick = function () {
    var on = !timer;
    chat.classList.remove('live');
    chat.classList.toggle('listening', on);
    button.setAttribute('aria-pressed', on);
    button.querySelector('path').setAttribute('d', on ? PAUSE : PLAY);
    clearInterval(timer);
    timer = on
      ? setInterval(function () {
          at = (at + 1) % LONG;
          show();
        }, 1000)
      : 0;
  };
})();
// The demo reports its height and plays only while it is in view.
(function () {
  var f = document.querySelector('.demo'),
    ready = false,
    want = false;
  function send() {
    if (ready) f.contentWindow.postMessage({ type: want ? 'bf-demo:play' : 'bf-demo:pause' }, location.origin);
  }
  addEventListener('message', function (e) {
    if (e.origin !== location.origin || e.source !== f.contentWindow || !e.data) return;
    if (e.data.type === 'bf-demo:ready') {
      ready = true;
      send();
    } else if (e.data.type === 'bf-demo:size' && e.data.height > 0) {
      f.style.height = e.data.height + 'px';
    }
  });
  // The demo may have loaded before this script did; hello asks it to report again.
  f.contentWindow.postMessage({ type: 'bf-demo:hello' }, location.origin);
  new IntersectionObserver(
    function (en) {
      want = en[en.length - 1].intersectionRatio >= 0.35;
      send();
    },
    { threshold: [0, 0.35, 1] },
  ).observe(f);
})();
