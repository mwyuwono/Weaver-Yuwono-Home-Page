// Bullfinch claim demo. Pure motion: draw(t) places everything from t (ms) alone, so the demo can be scrubbed. Needs ../orb.js.
function makeMotion(root, W, phone, still) {
  const els = {};
  root.querySelectorAll('[data-k]').forEach((e) => {
    els[e.dataset.k] = e;
  });
  const hot = [...root.querySelectorAll('[data-hot]')],
    cool = [...root.querySelectorAll('[data-cool]')];
  const words = [0, 1, 2, 3, 4].map((i) => [...els['cap' + i].querySelectorAll('span')]);
  const clamp = (x) => Math.max(0, Math.min(1, x));
  const lerp = (a, b, p) => a + (b - a) * p;
  const out = (x) => 1 - Math.pow(1 - x, 4);
  const io = (x) => (x < 0.5 ? 8 * x * x * x * x : 1 - Math.pow(-2 * x + 2, 4) / 2);
  const sine = (x) => 0.5 - Math.cos(Math.PI * x) / 2;
  const n = (x) => Math.round(x * 100) / 100,
    n4 = (x) => Math.round(x * 1e4) / 1e4;
  let T = 0;
  const seg = (a, b, e) => (e || out)(clamp((T - a) / (b - a)));

  // Geometry. S = the device's screen, D = the email window, N = the notification, B = Bullfinch's window. [x, y, w, h]
  const fw = Math.min(W - 28, 316),
    px = (W - fw) / 2 + 7,
    sw = fw - 14,
    sy = 104;
  const L = phone
    ? {
        S: [px, sy, sw, 560],
        D: [px, sy, sw, 560],
        N: [px + 8, sy + 46, sw - 16, 66],
        B: [px, sy + 98, sw, 520],
        x0: px + 30,
        x1: px + sw - 28,
        basisX: px + 30,
        sub: 20,
        head: sy + 200,
        r: [234, 282, 330, 378].map((v) => sy + v),
        rule: sy + 418,
        tot: sy + 439,
        bx0: px + 24,
        bx1: px + sw - 24,
        top: sy + 178,
        lab: sy + 214,
        bar: sy + 234,
        barH: 146,
        val: sy + 408,
        small: 23,
        res: sy + 190,
        half: 2250,
        home: [px + sw / 2 + 30, sy + 24],
        orbX: px + 14,
        k: [0.5, 0.9],
        tap: [px + sw * 0.62, sy + 82],
        pad: 7,
        edge: px + sw - 14,
        grow: 1.25,
        hl: [px + 12, sy + 269, sw - 24, 48],
        rad: 3,
      }
    : {
        S: [82, 118, 828, 484],
        D: [118, 162, 640, 398],
        N: [530, 156, 366, 72],
        B: [206, 214, 672, 370],
        x0: 164,
        x1: 712,
        basisX: 352,
        sub: 0,
        head: 313,
        r: [350, 387, 424, 461],
        rule: 487,
        tot: 512,
        bx0: 240,
        bx1: 844,
        top: 288,
        lab: 322,
        bar: 346,
        barH: 138,
        val: 516,
        small: 25,
        res: 298,
        half: 3000,
        home: [730.5, 131.5],
        orbX: 140,
        k: [0.66, 1],
        tap: [836, 197],
        pad: 12,
        edge: 862,
        grow: 1.4,
        hl: [136, 369, 604, 36],
        rad: 5,
      };
  const box = (k, r) => {
    const s = els[k].style;
    s.left = n(r[0]) + 'px';
    s.top = r[1] + 'px';
    s.width = n(r[2]) + 'px';
    s.height = r[3] + 'px';
  };
  box('scr', L.S);
  els.in.style.left = n(-L.S[0]) + 'px';
  els.in.style.top = -L.S[1] + 'px';
  box('mail', L.D);
  box('note', L.N);
  box('win', L.B);
  box('hl', L.hl);
  if (phone) {
    box('body', [px - 7, sy - 7, fw, 620]);
    box('bar0', [px, sy, sw, 50]);
  }
  box('bar', [L.bx0, L.bar - 6, L.bx1 - L.bx0, L.barH + 12]);

  const LISTED = 22500,
    SHOULD = 24000,
    FULL = 32000,
    U = FULL / 24,
    BW = L.bx1 - L.bx0;
  // Place an element by its vertical centre; ax 0 / .5 / 1 anchors it by its left, centre or right edge.
  const put = (k, x, y, ax, o, s) => {
    const e = els[k];
    e.style.opacity = n(o);
    e.style.transform = `translate(${n(x)}px,${n(y)}px) scale(${n4(s == null ? 1 : s)}) translate(${n(-ax * 100)}%,-50%)`;
  };
  const m = { a: els.b1a.offsetWidth, c: els.b1c.offsetWidth, sp: phone ? 3 : 4, v24: els.v24.offsetWidth };
  // What Bullfinch is doing, and when. The avatar's look is worked out from this list and the time, nothing else.
  // Each beat is a real step in the check: a line of the sheet being read, or six more rooms counted.
  const easeAt = (a, b, p) => a + ((b - a) * Math.acos(1 - 2 * p)) / Math.PI,
    ROOMS = 18;
  const rowsRead = [...L.r, L.tot].map((y) => easeAt(3500, 4300, (y - L.r[0]) / (L.tot - L.r[0]))),
    counted = [6, 12, 18].map((c) => easeAt(7250, 8600, c / ROOMS));
  const roomsDone = (t) => ROOMS * (0.5 - Math.cos(Math.PI * clamp((t - 7250) / 1350)) / 2);
  const three = (t) => ORB.REST + 270 * (roomsDone(t) / ROOMS); // 18 of 24 rooms is three quarters of a turn
  const TRACK = [
    { at: -1e4, state: 'standby', label: 'Standing by' },
    { at: 3050, state: 'reading', face: 90, beats: rowsRead, label: 'Reading the worksheet' },
    { at: 4430, state: 'attention', after: 370, label: 'Found a problem and is waiting for me' },
    { at: 5860, state: 'thinking', blend: 520, label: 'Opening the check' },
    { at: 7250, state: 'working', face: three, beats: counted, label: 'Counting 18 of 24 rooms' },
    { at: 8800, state: 'thinking', face: three, blend: 520, label: 'Comparing $24,000 with the $22,500 listed' },
    { at: 10350, state: 'settled', tone: 'signal', label: 'Found the line is $1,500 too low' },
  ];
  const MENU = [
    { at: -1e4, state: 'standby' },
    { at: 3050, state: 'standby', tone: 'wash' },
  ];
  const TITLE = [
    { at: -1e4, state: 'standby', tone: 'wash' },
    { at: 11250, state: 'settled', tone: 'signal' },
  ];
  const svg = (k) => els[k] && els[k].firstElementChild;
  const doing = (t) => TRACK.reduce((m, e) => (e.at <= t ? e : m));
  const TIMES = [0, 3000, 6900, 9000, 12200];

  function draw(t) {
    T = t;
    TIMES.forEach((at, i) => {
      const next = TIMES[i + 1],
        leave = next ? seg(next - 260, next - 20, sine) : 0;
      els['cap' + i].style.opacity = n(1 - leave);
      els['cap' + i].style.transform = `translateY(${n(-6 * leave)}px)`;
      els['cap' + i].style.visibility = T < at || leave === 1 ? 'hidden' : 'visible';
      words[i].forEach((w, j) => {
        const p = i === 0 ? 1 : seg(at + j * 45, at + j * 45 + 750);
        w.style.opacity = n(p);
        w.style.transform = `translateY(${n(0.5 * (1 - p))}em)`;
      });
    });

    // The draft email. The light leaves Bullfinch's own icon, reads down the sheet, then returns to the wrong line.
    const go = seg(3000, 3600, io),
      read = seg(3500, 4300, sine),
      back = seg(4300, 4800, io);
    const rowY = lerp(lerp(L.r[0], L.tot, read), L.r[1], back);
    const alive = seg(3000, 3250),
      dim = seg(4600, 5100),
      away = seg(5900, 6500, sine),
      lift = phone ? seg(5950, 7000, io) : seg(6050, 7050, io);
    const near = (y) => go * (1 - dim) * Math.exp(-Math.pow((rowY - y) / 20, 2)) * (phone ? 5 : 7);
    const q = lerp(1, 0.42, dim);
    put('head', L.x0, L.head, 0, q);
    put('status', L.x1, L.head, 1, q);
    [0, 2, 3].forEach((i) => {
      const a = near(L.r[i]);
      put('w' + i, L.x0 + a, L.r[i], 0, q);
      put('b' + i, L.basisX + a, L.r[i] + L.sub, 0, q);
      put('a' + i, L.x1 - a, L.r[i], 1, q);
    });
    const ta = near(L.tot);
    els.rule.style.width = n(L.x1 - L.x0) + 'px';
    els.rule.style.transform = `translate(${n(L.x0)}px,${L.rule}px)`;
    els.rule.style.opacity = n(q);
    put('tl', L.x0 + ta, L.tot, 0, q);
    put('ta', L.x1 - ta, L.tot, 1, q);
    els.veil.style.opacity = n(away);
    if (els.idle) els.idle.style.opacity = n(seg(5870, 6050, sine));
    const mark = seg(4600, 5150);
    els.hl.style.opacity = n(mark * (1 - seg(6050, 6450, sine)));
    els.hl.style.transform = `scale(${n4(lerp(0.985, 1, mark))})`;

    // The notification, and the one click (a tap on the phone).
    const come = seg(4800, 5400),
      leave = seg(5850, phone ? 6250 : 5980, sine),
      press = Math.sin(Math.PI * clamp((T - 5550) / 320));
    els.note.style.opacity = n(clamp(come * 3) * (phone ? 1 : 1 - leave));
    els.note.style.transform = phone
      ? `translateY(${n(-124 * (1 - come + leave))}px) scale(${n4(1 - 0.025 * press)})`
      : `translateX(${n(320 * (1 - come))}px)`;
    if (els.btn) els.btn.style.transform = `scale(${n4(1 - 0.05 * press)})`;
    const travel = seg(5000, 5550, io);
    els.ptr.style.opacity = n(seg(5000, 5250) * (1 - seg(5880, 6080, sine)));
    els.ptr.style.transform = phone
      ? `translate(${n(L.tap[0])}px,${n(L.tap[1])}px) scale(${n4(lerp(1.5, 1, travel) - 0.22 * press)})`
      : `translate(${n(lerp(L.tap[0] - 60, L.tap[0], travel))}px,${n(lerp(L.tap[1] + 190, L.tap[1], travel) + Math.sin(Math.PI * travel) * 14)}px) scale(${n4(1 - 0.12 * press)})`;

    // Bullfinch's window grows out of the notification; on the phone it rises as a sheet.
    const op = phone ? seg(5880, 6750, io) : seg(5850, 6450, io),
      W0 = L.B,
      N0 = L.N;
    els.win.style.opacity = phone ? 1 : n(seg(5790, 5850, sine));
    if (phone) els.win.style.transform = `translateY(${n(540 * (1 - op))}px)`;
    else {
      els.win.style.transform = `translate(${n((N0[0] - W0[0]) * (1 - op))}px,${n((N0[1] - W0[1]) * (1 - op))}px)`;
      els.win.style.width = n(lerp(N0[2], W0[2], op)) + 'px';
      els.win.style.height = n(lerp(N0[3], W0[3], op)) + 'px';
    }
    els.wt.style.opacity = n(phone ? 1 : seg(5980, 6300, sine));

    // The scale: 24 rooms = $32,000. It zooms in on the gap at the end.
    const zoom = seg(11300, 12700, io),
      mid = (LISTED + SHOULD) / 2;
    const d0 = lerp(0, mid - L.half, zoom),
      d1 = lerp(FULL, mid + L.half, zoom);
    const X = (v) => L.bx0 + ((v - d0) / (d1 - d0)) * BW;
    const barMid = L.bar + L.barH / 2;
    const sweep = seg(7250, 8600, sine) * SHOULD,
      unit = X(U) - X(0),
      gapPx = phone ? 2 : 3;
    const swell = (i) =>
      T > 7250 && T < 9300
        ? Math.exp(-Math.pow(((i + 0.5) * U - sweep) / (2.2 * U), 2)) * (1 - seg(8600, 9300, sine)) * seg(7250, 7500, sine)
        : 0;
    const grow = seg(10450, 11250, io),
      from = lerp(SHOULD, LISTED, grow),
      segW = X(SHOULD) - X(from) - (grow > 0 ? gapPx : 0);
    const cw = Math.max(0, unit - gapPx),
      rad = n(Math.min(phone ? 9 : 12, L.rad + (cw - 10) * 0.05)) + 'px',
      filled = grow > 0 ? from : sweep;
    for (let i = 0; i < 24; i++) {
      const g = seg(6650 + i * 20, 7300 + i * 20),
        c = els['c' + i].style;
      c.width = n(cw) + 'px';
      c.borderRadius = rad;
      c.transform = `translateX(${n(X(i * U) - L.bx0)}px) scaleY(${n4(g * (0.92 + 0.08 * swell(i)))})`;
      els['f' + i].style.transform = `scaleX(${n4(clamp((filled - i * U) / U))})`;
    }
    els.gap.style.transform = `translateX(${n(X(from) - L.bx0)}px)`;
    els.gap.style.width = n(Math.max(0, segW)) + 'px';
    els.gap.style.borderRadius = rad;
    els.bar.style.setProperty('--z', n(zoom));

    // The flagged line leaves the email and becomes the scale's own labels.
    const a1 = near(L.r[1]),
      y1 = L.r[1],
      off = 1 - seg(11050, 11500, sine);
    put('w1', lerp(L.x0 + a1, L.bx0, lift), lerp(y1, L.top, lift), 0, off, lerp(1, L.grow * 1.12, lift));
    put('b1a', lerp(L.basisX + a1, L.bx0, lift), lerp(y1 + L.sub, L.lab, lift), 0, off);
    put('b1c', L.basisX + a1 + m.a, y1 + L.sub, 0, 1 - seg(5900, 6100, sine));
    put('b1b', lerp(L.basisX + a1 + m.a + m.c + m.sp, L.bx1, lift), lerp(y1 + L.sub, L.lab, lift), lift, off);
    const land = seg(9450, 10200, io),
      drop = seg(9650, 10550, io);
    const ya = lerp(lerp(y1, L.top, lift), L.val, drop),
      outside = Math.max((phone ? L.lab - 12 : L.bar) - ya, ya - L.bar - L.barH);
    const hide = drop > 0 && drop < 1 ? clamp((outside - 8) / 20) : 1;
    put(
      'a1',
      lerp(lerp(L.x1 - a1, L.bx1, lift), X(LISTED) - L.pad, land),
      ya,
      1,
      hide,
      lerp(lerp(1, L.grow, lift), (phone ? 17 : 21) / 16, drop),
    );
    const s24 = seg(8500, 9100),
      x24 = Math.min(X(SHOULD) + L.pad, L.edge - m.v24);
    put('form', X(SHOULD) - L.pad, L.val, 1, seg(8150, 8700) * (1 - seg(9350, 9700, sine)));
    put('v24', x24, L.val + 8 * (1 - s24), 0, s24);
    put('l24', x24, L.val + L.small, 0, seg(9000, 9600));
    put('l22', X(LISTED) - L.pad, L.val + L.small, 1, seg(10200, 10800));
    const tick = (k, v, p) => {
      els[k].style.opacity = p ? 1 : 0;
      els[k].style.transform = `translate(${n(X(v))}px,${L.bar + L.barH + 4}px) scaleY(${n(p)})`;
    };
    tick('t24', SHOULD, seg(8400, 8900));
    tick('t22', LISTED, seg(10250, 10750));

    // The light: leaves its icon, reads, carries the fill across 18 rooms, then turns into the gap it found.
    const toBar = seg(6050, 7200, io);
    let ox = lerp(lerp(L.home[0], L.orbX, go), X(0), toBar);
    let oy =
      lerp(lerp(L.home[1], rowY, go) + Math.sin(Math.PI * go) * (phone ? 0 : 30), barMid, toBar) +
      Math.sin(Math.PI * toBar) * (phone ? 8 : 20);
    if (T > 7200) ox = X(T < 10450 ? sweep : from);
    // Green for ordinary work. Red-orange only while a problem is in front of me: at the wrong line, and again when its size is known.
    const now = ORB.sample(TRACK, T, still),
      signal = now.tone === 'signal';
    ORB.paint(svg('orb'), now);
    if (els.mk0) ORB.paint(svg('mk0'), ORB.sample(MENU, T, still));
    ORB.paint(svg('mk1'), ORB.sample(TITLE, T, still));
    hot.forEach((e) => {
      e.style.opacity = n(signal ? now.glow : 0);
    });
    cool.forEach((e) => {
      e.style.opacity = n(signal ? 0 : now.glow);
    });
    els.orb.style.opacity = n(alive * (1 - seg(11150, 11450, sine)));
    els.orb.style.transform = `translate(${n(ox)}px,${n(oy)}px) scale(${n4(lerp(lerp(0.3, L.k[0], go), L.k[1], toBar) * (1 - 0.1 * press) * (1 - 0.35 * seg(11050, 11450, sine)))})`;
    const settle = seg(11150, 12700, io);
    els.bloom.style.opacity = n(alive * lerp(1, 0.86 + 0.14 * Math.sin((T / 1000) * 1.5), settle));
    els.bloom.style.transform = `translate(${n(lerp(ox, (L.bx0 + L.bx1) / 2, settle))}px,${n(oy)}px) scale(${n4(lerp(0.8, phone ? 1.15 : 1.35, settle) * lerp(0.4, 1, go))})`;

    ['r0', 'r1', 'r2'].forEach((k, i) => {
      const p = seg(12200 + i * 90, 13200 + i * 90);
      els[k].style.opacity = n(p);
      els[k].style.transform = `translateY(${n(0.35 * (1 - p))}em)`;
    });
    els.res.style.transform = `translate(${n((L.bx0 + L.bx1) / 2)}px,${L.res}px) translate(-50%,-50%)`;
  }
  return { draw, doing: (t) => doing(t).label, state: (t) => doing(t).state, total: 16000 };
}

(function () {
  'use strict';
  // The figures on screen are fictional; stop if the sums ever disagree.
  if ((32000 * 18) / 24 !== 24000 || 24000 - 22500 !== 1500 || 6400 + 22500 + 9200 + 3900 !== 42000)
    throw new Error('Worksheet data check failed');
  const $ = (id) => document.getElementById(id),
    TOTAL = 16000;
  const params = new URLSearchParams(location.search),
    at = params.get('t');
  const embedded = params.get('embed') === '1' && window.parent !== window;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const PLAY = 'M4.5 2.5 L13 8 L4.5 13.5 Z',
    PAUSE = 'M4 2.5 H6.6 V13.5 H4 Z M9.4 2.5 H12 V13.5 H9.4 Z',
    AGAIN = 'M8 2.2 V0 L12 3.2 L8 6.4 V4 A4.3 4.3 0 1 0 12.3 8.3 H14.1 A6.1 6.1 0 1 1 8 2.2 Z';
  let pos = at !== null ? Math.min(TOTAL, Math.max(0, +at || 0)) : reduced.matches ? TOTAL : 0;
  let motion = null,
    visible = !embedded,
    intent = at !== null ? 'hold' : 'auto',
    playing = false,
    last = null,
    raf = 0,
    sent = '';
  function layout() {
    const w = document.documentElement.clientWidth,
      phone = w <= 636,
      H = 768,
      stage = $(phone ? 'phone' : 'wide'),
      scale = phone ? 1 : Math.min(1.25, w / 992),
      // The play bar keeps its size while the drawing shrinks, so small laptops get a little more room under the caption.
      tall = phone ? H : Math.ceil(664 * scale + Math.max(0, 0.76 - scale) * 100);
    $('phone').hidden = !phone;
    $('wide').hidden = phone;
    $('frame').classList.toggle('is-phone', phone);
    $('frame').style.cssText = phone ? 'height:' + H + 'px' : 'width:' + 992 * scale + 'px;height:' + tall + 'px;margin:0 auto';
    $('wide').style.transform = 'scale(' + scale + ')';
    motion = makeMotion(stage.firstElementChild, phone ? w : 992, phone, reduced.matches);
    render(pos);
    if (embedded) {
      const sig = w + ':' + tall;
      if (sig !== sent) {
        sent = sig;
        parent.postMessage({ type: 'bf-demo:size', height: tall, width: w }, location.origin);
      }
    }
  }
  let told = '';
  // The slider always says what Bullfinch is doing. The live region speaks only after someone presses Play, and only when the activity changes.
  function render(ms) {
    pos = Math.min(TOTAL, Math.max(0, ms));
    motion.draw(pos);
    const doing = motion.doing(pos);
    if (doing !== told) {
      told = doing;
      $('scrub').setAttribute('aria-valuetext', 'Bullfinch: ' + doing);
      if (playing && intent === 'play') $('status').textContent = 'Bullfinch: ' + doing;
    }
    $('scrub').value = pos;
    $('scrub').style.setProperty('--p', (pos / TOTAL) * 100 + '%');
  }
  function restart() {
    cancelAnimationFrame(raf);
    last = null;
    playing = visible && !document.hidden && pos < TOTAL && (intent === 'play' || (intent === 'auto' && !reduced.matches));
    $('icon').setAttribute('d', playing ? PAUSE : pos >= TOTAL ? AGAIN : PLAY);
    $('play').setAttribute('aria-label', playing ? 'Pause' : pos >= TOTAL ? 'Replay' : 'Play');
    if (playing) raf = requestAnimationFrame(tick);
  }
  function tick(now) {
    if (last !== null) render(pos + Math.min(now - last, 150));
    last = now;
    if (pos >= TOTAL) {
      intent = 'hold';
      restart();
    } else raf = requestAnimationFrame(tick);
  }
  function seek(ms) {
    intent = 'hold';
    render(ms);
    restart();
  }
  function play() {
    if (pos >= TOTAL) render(0);
    intent = 'play';
    restart();
  }
  function pause() {
    intent = 'hold';
    restart();
  }
  const toggle = () => (playing ? pause() : play());
  $('play').addEventListener('click', toggle);
  $('scrub').addEventListener('input', () => seek(+$('scrub').value));
  document.addEventListener('keydown', (e) => {
    if (e.code === 'Space' && e.target === document.body) {
      e.preventDefault();
      toggle();
    }
  });
  document.addEventListener('visibilitychange', restart);
  reduced.addEventListener('change', () => {
    layout();
    if (reduced.matches && intent === 'auto') render(TOTAL);
    restart();
  });
  if (embedded)
    window.addEventListener('message', (e) => {
      if (e.origin !== location.origin || e.source !== parent || !e.data) return;
      if (e.data.type === 'bf-demo:hello') {
        if (document.documentElement.dataset.ready) {
          sent = '';
          layout();
          parent.postMessage({ type: 'bf-demo:ready' }, location.origin);
        }
        return;
      }
      if (e.data.type === 'bf-demo:play') {
        visible = true;
        restart();
      } else if (e.data.type === 'bf-demo:pause') {
        visible = false;
        restart();
      }
    });
  else
    new IntersectionObserver(
      (en) => {
        visible = en[en.length - 1].intersectionRatio >= 0.35;
        restart();
      },
      { threshold: [0, 0.35, 1] },
    ).observe($('frame'));
  let pend = 0;
  window.addEventListener('resize', () => {
    cancelAnimationFrame(pend);
    pend = requestAnimationFrame(layout);
  });
  window.bullfinchDemo = {
    renderAt: render,
    seek,
    play,
    pause,
    total: TOTAL,
    get position() {
      return pos;
    },
    get playing() {
      return playing;
    },
    get doing() {
      return motion.doing(pos);
    },
    get state() {
      return motion.state(pos);
    },
  };
  layout();
  restart();
  Promise.all(
    [
      '400 20px Inter',
      '500 20px Inter',
      '600 20px Inter',
      '440 24px Newsreader',
      '600 40px Newsreader',
      '600 20px Newsreader',
    ].map((f) => document.fonts.load(f)),
  )
    .catch(() => {})
    .then(() => {
      sent = '';
      layout();
      document.documentElement.dataset.ready = '1';
      if (embedded) parent.postMessage({ type: 'bf-demo:ready' }, location.origin);
      restart();
    });
})();
