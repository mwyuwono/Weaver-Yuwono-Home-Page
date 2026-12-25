/* The Projects page, Personal tab. The words and pictures are in index.html, written from projects-data.js by tools/projects-page/build.mjs.
   This file moves the light and draws the buildings around them.
   Relief: flat stone shapes with a depth. A shape at depth z throws its outline onto the surface behind it, and the band it
   sweeps on the way is the shade. Nothing here is a picture or a 3D scene, except the round urns on the arcade (stone/urn.js). */
(function () {
  // The cursor is the sun: shadows fall away from it. At rest the light stands at 45 degrees. Touch screens use scroll position.
  function light(root) {
    var touch = matchMedia('(hover: none)'), raf = 0;
    var near = [], s = [];
    var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
    var reach = function (el) { return (parseFloat(getComputedStyle(root).getPropertyValue('--x')) / 96) * el.getAttribute('data-sun'); };
    var put = function (o) { o.el.style.setProperty('--x', o.x.toFixed(2) + 'px'); o.el.style.setProperty('--y', o.y.toFixed(2) + 'px'); };
    function scan() {
      near = [].slice.call(root.querySelectorAll('[data-near]'));
      s = [].map.call(root.querySelectorAll('[data-sun]'), function (el) {
        var m = reach(el), o = { el: el, m: m, x: m, y: m, tx: m, ty: m };
        put(o);
        return o;
      });
    }
    scan();
    function step() {
      raf = 0;
      var go = false;
      s.forEach(function (o) {
        o.x += (o.tx - o.x) * 0.085; o.y += (o.ty - o.y) * 0.085;
        if (Math.abs(o.tx - o.x) + Math.abs(o.ty - o.y) <= 0.15) { o.x = o.tx; o.y = o.ty; } else go = true;
        put(o);
      });
      if (go) raf = requestAnimationFrame(step);
    }
    function wake() { if (!raf) raf = requestAnimationFrame(step); }
    function rest() { s.forEach(function (o) { o.tx = o.ty = o.m; }); wake(); }
    function resize() { s.forEach(function (o) { o.m = reach(o.el); }); rest(); }
    function move(e) {
      if (e.pointerType === 'touch') return;
      s.forEach(function (o) {
        var r = o.el.getBoundingClientRect();
        if (r.bottom < 0 || r.top > innerHeight) return;
        var cx = (e.clientX - r.left - r.width / 2) / (innerWidth / 2), cy = (e.clientY - r.top - Math.min(r.height, innerHeight) * 0.5) / (innerHeight / 2);
        o.tx = -clamp(cx, -1.15, 1.15) * o.m * 1.15;
        o.ty = clamp(0.85 - cy * 0.45, 0.4, 1.3) * o.m;
      });
      near.forEach(function (g) { var r = g.getBoundingClientRect(); g.style.setProperty('--mx', e.clientX - r.left + 'px'); g.style.setProperty('--my', e.clientY - r.top + 'px'); });
      wake();
    }
    function roll() {
      if (!touch.matches) return;
      s.forEach(function (o) { var r = o.el.getBoundingClientRect(), t = clamp((r.top + r.height / 2) / innerHeight, 0, 1); o.tx = (t * 2 - 1) * o.m * 1.1; o.ty = o.m; });
      wake();
    }
    addEventListener('resize', resize); addEventListener('pointermove', move, { passive: true }); addEventListener('scroll', roll, { passive: true });
    document.documentElement.addEventListener('pointerleave', rest);
  }

  // proportions in column diameters, Greek Doric
  var AB = 0.19, AH = 0.6, RB = 0.5, RT = 0.395, ARCH = 0.62, FRZ = 0.76, COR = 0.36, PC = 0.42, PS = 0.18, SLOPE = 0.2867;
  var ECH = [[0.563, 0.19], [0.573, 0.229], [0.567, 0.267], [0.551, 0.325], [0.522, 0.383], [0.468, 0.441], [0.409, 0.461], [0.395, 0.51]];
  var n2 = function (v) { return Math.round(v * 100) / 100; };
  var R = function (x, y, w, h) { return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]; };
  var path = function (p) { return 'M' + p.map(function (q) { return n2(q[0]) + ' ' + n2(q[1]); }).join('L') + 'z'; };
  var area = function (p) { for (var a = 0, i = 0, j = p.length - 1; i < p.length; j = i++) a += p[j][0] * p[i][1] - p[i][0] * p[j][1]; return a; };
  var box = function (p) { var x = p.map(function (q) { return q[0]; }), y = p.map(function (q) { return q[1]; }); return [Math.min.apply(0, x), Math.min.apply(0, y), Math.max.apply(0, x), Math.max.apply(0, y)]; };

  // where the light through (x, y, z) meets a surface: flat at depth a, or falling by b along one axis between o and o + w
  function land(q, z, s, l) {
    var d = z - s.a, k = s.axis;
    if (s.b && q[k] + d * l[k] > s.o) {
      var end = s.a + s.b * s.w;
      if (q[k] + (z - end) * l[k] >= s.o + s.w) d = z - end;
      else d = (z - s.a - s.b * (q[k] - s.o)) / (1 + s.b * l[k]);
    }
    return [q[0] + d * l[0], q[1] + d * l[1]];
  }
  // a straight edge bends where it crosses a joint: split it there
  function bend(p, z, s, l) {
    if (!s.b) return p;
    var k = s.axis, at = [s.o - (z - s.a) * l[k], s.o + s.w - (z - s.a - s.b * s.w) * l[k]], out = [];
    p.forEach(function (q, i) {
      var t = p[(i + 1) % p.length], d = t[k] - q[k]; out.push(q);
      if (d) at.map(function (v) { return (v - q[k]) / d; }).filter(function (f) { return f > 0 && f < 1; }).sort(function (a, b) { return a - b; })
        .forEach(function (f) { out.push([q[0] + (t[0] - q[0]) * f, q[1] + (t[1] - q[1]) * f]); });
    });
    return out;
  }
  function shade(s, l) {
    var out = '', x0 = s.bb[0], y0 = s.bb[1], x1 = s.bb[2], y1 = s.bb[3], deep = s.a + Math.min(0, (s.b || 0) * (s.w || 0));
    var pt = function (q) { return n2(q[0]) + ' ' + n2(q[1]); };
    s.from.forEach(function (c) {
      var t = c.z - deep, cb = c.bb || (c.bb = box(c.p)), sx = t * l[0], sy = t * l[1], i, j, q, v, f, h;
      if (t <= 0 || cb[2] + Math.max(0, sx) < x0 || cb[0] + Math.min(0, sx) > x1 || cb[3] + sy < y0 || cb[1] > y1) return;
      var p = bend(c.p, c.z, s, l), far = p.map(function (a) { return land(a, c.z, s, l); });
      out += path(area(far) < 0 ? far.slice().reverse() : far);
      for (i = 0; i < p.length; i++) {
        j = (i + 1) % p.length; q = p[i]; v = p[j]; f = far[i]; h = far[j];
        if (Math.max(q[0], v[0], f[0], h[0]) < x0 || Math.min(q[0], v[0], f[0], h[0]) > x1 || Math.max(f[1], h[1]) < y0 || Math.min(q[1], v[1]) > y1) continue;
        var turn = (h[0] - q[0]) * (f[1] - v[1]) - (f[0] - v[0]) * (h[1] - q[1]);          // keep every piece wound the same way
        out += turn < 0 ? 'M' + pt(f) + 'L' + pt(h) + 'L' + pt(v) + 'L' + pt(q) + 'z' : 'M' + pt(q) + 'L' + pt(v) + 'L' + pt(h) + 'L' + pt(f) + 'z';
      }
    });
    return out;
  }

  var HI = [246, 243, 234], MID = [213, 210, 194], LO = [125, 131, 117];
  // a sloping face is brighter the more squarely it meets the light
  function tone(t) { var a = t < 0 ? LO : HI, k = Math.min(1, Math.abs(t)); return 'rgb(' + MID.map(function (m, i) { return Math.round(m + (a[i] - m) * k); }).join() + ')'; }

  function build(W, phone, textH, full, tall) {
    // Greek Doric is six diameters tall. On narrow screens the columns grow until the race fits between them (tall: its height), slender as in a Federal porch.
    var HC = 6, tw = phone ? Math.min(W - 24, 420) : Math.min(0.94 * W, 640 + 0.22 * W, 940);   // wide enough for the race's text
    var pw = phone ? 7.9 : (HC + 0.02) * 1.4817, span = pw + 0.68, face = span + 2 * RB, D = tw / (face + 2 * (PC + PS)), cx = W / 2;
    var r = Math.round, X = function (u) { return r(cx + (u - face / 2) * D); };
    HC = Math.max(phone ? 10 : HC, tall / D);
    var rise = (face / 2 + PC) * SLOPE, rk = 0.5, top = 2, eave = r(top + (rise + rk) * D);          // eave: top of the level cornice
    var yF = r(eave + COR * D), yT = r(yF + (FRZ - 0.12) * D), yA = r(yT + 0.12 * D), yC = r(yA + (ARCH - 0.02) * D), yS = r(yC + HC * D);
    var yK = r(yS + 0.32 * D), kH = Math.max(9, r(0.26 * D)), yD = yK + kH, yB = yD + textH, ch = Math.max(5, r(0.14 * D)), yE = yB + ch + Math.max(18, r(0.42 * D));
    var led = Math.max(26, r(0.8 * D)), H = yE + led, far = Math.ceil((full - W) / 2) + 4, x0 = -far, ww = W + 2 * far;
    var wall = [], temple = [], defs = {};

    /* the temple */
    var ax = [X(RB), X(RB + span)], shaft = function (a, hw) { return a.map(function (q) { return [hw + q[0] * D, yC + q[1] * D]; }); };
    var right = ECH.concat([[RB, HC]]), left = right.slice().reverse().map(function (q) { return [-q[0], q[1]]; });
    var col = ax.map(function (a) { return { p: shaft(right.concat(left), a), z: 1 }; });
    var aba = ax.map(function (a) { return { p: R(a - AH * D, yC, 2 * AH * D, AB * D), z: 1.1 }; });
    var ech = ax.map(function (a) { return shaft(ECH.slice(0, 7).concat(ECH.slice(0, 7).reverse().map(function (q) { return [-q[0], q[1]]; })), a); });
    var eL = X(-PC), eR = X(face + PC), pk = eave - rise * D;
    var rake = function (lo, hi, out, z) { lo *= D; hi *= D; out *= D; var d = out * SLOPE; return { p: [[eL - out, eave + d - lo], [cx, pk - lo], [eR + out, eave + d - lo], [eR + out, eave + d - hi], [cx, pk - hi], [eL - out, eave + d - hi]], z: z }; };
    var arch = { p: R(X(0), yA, face * D, yC - yA), z: 1 }, frz = { p: R(X(0), yF, face * D, yT - yF), z: 1 }, tae = { p: R(X(-0.07), yT, (face + 0.14) * D, yA - yT), z: 1.12 };
    var cor = { p: R(eL, eave, eR - eL, yF - eave), z: 1.5 }, rk1 = rake(-0.02, 0.2, 0, 1.44), rk2 = rake(0.2, 0.3, 0.05, 1.5), rk3 = rake(0.3, rk, PS, 1.62);
    var step = { p: R(X(-0.24), yS, (face + 0.48) * D, yK - yS), z: 1.16 }, cap = { p: R(X(-0.46), yK, (face + 0.92) * D, kH), z: 1.36 };
    var die = { p: R(X(-0.28), yD, (face + 0.56) * D, yB - yD), z: 1.08 }, base = { p: R(X(-0.46), yB + ch, (face + 0.92) * D, yE - yB - ch), z: 1.3 };
    var cham = { p: [[X(-0.28), yB], [X(face + 0.28), yB], [X(face + 0.46), yB + ch], [X(-0.46), yB + ch]], z: 1.08 };
    var tri = [[eL + 0.12 * D, eave], [cx, pk + 0.05 * D], [eR - 0.12 * D, eave]];
    var front = [arch, frz, tae, cor, rk1, rk2, rk3, step, cap, die, cham, base].concat(col, aba);
    var solid = { p: R(X(0), yF, face * D, yC - yF), z: 1 }, back = { p: [[X(0), yS], [X(RB - RT), yC + 0.5 * D], [X(face - RB + RT), yC + 0.5 * D], [X(face), yS]], z: 1 };

    /* the wall: a cornice, coursed stones with V joints, and a ledge */
    var u = phone ? 0.7 : W < 960 ? 0.8 : 1, bands = [[3, 0.36, 0.7], [11, 0.36, 0.12], [7, 0.3, -0.42], [14, 0.27, 0.12], [6, 0.2, -0.42], [7, 0.2, 0.12]], y = eave, corn = [];
    bands.forEach(function (b) { var h = Math.max(2, r(b[0] * u)); corn.push({ p: R(x0, y, ww, h), z: b[1], t: b[2] }); y += h; });
    var yW = y, temp = [solid, back, cor, rk1, rk2, rk3, tae, step, cap, die, cham, base].concat(aba, col), cast = corn.concat(temp);
    var hh = Math.max(5, r(9.5 * u)), g = 0.1, n = Math.max(4, r((yE - yW) / (phone ? 74 : 104 * u))), cH = (yE - yW) / n, bl = cH * 2.3;
    wall.push({ p: R(x0, yW, ww, yE - yW), a: 0, from: cast, fill: 'var(--rl-wall)' });
    var i, k, yc, a, b;
    for (i = 0; i <= n; i++) {
      yc = r(yW + i * cH);
      if (i) wall.push({ p: R(x0, yc - hh, ww, hh), a: 0, b: -g / hh, axis: 1, w: hh, o: yc - hh, from: cast, n: [0, -1] });
      if (i && i < n) wall.push({ p: R(x0, yc, ww, hh), a: -g, b: g / hh, axis: 1, w: hh, o: yc, from: cast, n: [0, 1] });
    }
    for (i = 0; i < n; i++) {
      a = r(yW + i * cH); b = r(yW + (i + 1) * cH);
      for (k = -Math.ceil((W / 2 + far) / bl); k <= Math.ceil((W / 2 + far) / bl); k++) {
        var xc = r(cx + (k + (i % 2 ? 0.5 : 0)) * bl);
        if (xc > X(0) + 4 && xc < X(face) - 4) continue;
        var hit = xc > X(0) - 2.9 * D && xc < X(face) + 2.9 * D ? cast : i ? [] : corn;   // only stones near the building can lie in its shade
        wall.push({ p: [[xc - hh, i ? a + hh : a], [xc, a], [xc, b], [xc - hh, b - hh]], a: 0, b: -g / hh, axis: 0, w: hh, o: xc - hh, from: hit, n: [-1, 0] });
        wall.push({ p: [[xc, a], [xc + hh, i ? a + hh : a], [xc + hh, b - hh], [xc, b]], a: -g, b: g / hh, axis: 0, w: hh, o: xc, from: hit, n: [1, 0] });
      }
    }
    corn.slice().reverse().forEach(function (c) { wall.push({ p: c.p, a: c.z, from: temp, t: c.t }); });
    wall.push({ p: R(x0, yE, ww, led), a: 9, from: [], fill: 'var(--rl-wall)' });
    wall.push({ p: R(x0, yE, ww, 2), a: 9, from: [], t: 0.8 });

    var F = 'var(--rl-stone)', put = function (c, o) { temple.push(Object.assign({ p: c.p, a: c.z, from: front, fill: F }, o)); };
    var open = R(ax[0], yC, ax[1] - ax[0], yS - yC);
    temple.push({ p: open, a: 0.36, from: [arch].concat(col, aba), fill: 'none' });
    temple.push({ p: tri, a: 0.86, from: [rk1, rk2, rk3], fill: F });
    put(arch); put(frz); col.forEach(function (c) { put(c); });
    ech.forEach(function (p) { temple.push({ p: p, a: 1.02, from: aba, t: -0.32 }); });
    aba.forEach(function (c) { put(c); }); put(tae); put(die); put(step); put(cap); put(base);
    temple.push({ p: cham.p, a: 1.3, from: [], n: [0, 1] });
    put(cor); put(rk1, { from: [] }); put(rk2, { t: -0.42, from: [] }); put(rk3);
    [[step, 1.16], [cap, 1.36], [cor, 1.5], [tae, 1.12]].concat(aba.map(function (c) { return [c, 1.1]; })).forEach(function (c) { var q = c[0].p; temple.push({ p: R(q[0][0], q[0][1], q[1][0] - q[0][0], 2), a: c[1], from: front, t: 0.85 }); });
    return { W: W, H: H, D: D, wall: wall, temple: temple, open: box(open), die: box(die.p), left: X(1.0), right: X(face - 1.0) };
  }

  var ids = 0;
  function draw(svg, list, g) {
    var id = 'rl' + (++ids), html = g.cut ? '<clipPath id="' + id + '-cut"><path clip-rule="evenodd" d="' + g.cut + '"/></clipPath>' : '', live = [];
    svg.setAttribute('viewBox', '0 0 ' + g.W + ' ' + g.H);
    list.forEach(function (s, i) {
      s.bb = box(s.p);
      var c = s.bb[0] / 2 + s.bb[2] / 2, d = s.bb[1] / 2 + s.bb[3] / 2, clip = 'url(#' + id + '-' + i + ')';
      var fill = s.n ? 'var(--rl-' + (s.n[0] ? (s.n[0] < 0 ? 'left' : 'right') : s.n[1] < 0 ? 'down' : 'up') + ')' : s.fill && !s.t ? s.fill : tone(s.t || 0);
      var was = html; html = '';
      if (fill !== 'none') html += '<path d="' + path(s.p) + '" fill="' + fill + '"/>';
      // a joint's shade runs a hair past its edge, so no light leaks where two faces meet
      if (s.from.length) html += '<clipPath id="' + id + '-' + i + '"><path d="' + path(s.n ? s.p.map(function (q) { return [q[0] + (q[0] < c ? -0.7 : 0.7), q[1] + (q[1] < d ? -0.7 : 0.7)]; }) : s.p) + '"/></clipPath><g clip-path="' + clip + '"><path data-s="' + i + '" fill="var(--shade)"/></g>';
      html = was + (s.cut ? '<g clip-path="url(#' + id + '-cut)">' + html + '</g>' : html);
    });
    svg.innerHTML = html;
    list.forEach(function (s, i) { if (s.from.length) live.push({ s: s, c: svg.querySelector('[data-s="' + i + '"]'), last: '' }); });
    return function (l, m) {
      var x = 0.66 * l[0] / m, y = 0.66 * l[1] / m;
      [['left', -x - 0.16], ['right', x - 0.16], ['down', -y], ['up', y]].forEach(function (t) { svg.style.setProperty('--rl-' + t[0], tone(t[1])); });
      live.forEach(function (o) { var d = shade(o.s, l); if (d !== o.last) o.c.setAttribute('d', o.last = d); });
    };
  }

  // Below the header the light only drifts: about a third of the header's range, so shade always falls to the lower right.
  // It answers the cursor in the section it is over (the two houses answer together), and the scroll on touch screens; otherwise it rests at 45 degrees.
  function sunlit(el, paint) {
    var cur = [1, 1], goal = [1, 1], over = false, raf = 0, touch = window.matchMedia('(hover: none)').matches, m = 1;
    function rest() { return (parseFloat(getComputedStyle(el.closest('.bf') || el).getPropertyValue('--x')) || 82) / 96 * el.getAttribute('data-sun'); }
    function now() { m = rest() * (el.clientWidth <= 400 ? 0.82 : 1); paint([cur[0] * m, cur[1] * m], m); }
    function step() {
      var dx = goal[0] - cur[0], dy = goal[1] - cur[1], done = Math.abs(dx) + Math.abs(dy) < 0.004;
      cur = done ? goal.slice() : [cur[0] + dx * 0.09, cur[1] + dy * 0.09];
      paint([cur[0] * m, cur[1] * m], m); raf = done ? 0 : requestAnimationFrame(step);
    }
    function aim() {
      var x = parseFloat(el.style.getPropertyValue('--x')), y = parseFloat(el.style.getPropertyValue('--y')), k = touch ? 0.2 : 0.33, r = rest();
      goal = (touch || over) && !isNaN(x) && !isNaN(y) ? [1 + k * (x / r - 1), 1 + k * (y / r - 1)] : [1, 1];
      if (!raf && Math.abs(goal[0] - cur[0]) + Math.abs(goal[1] - cur[1]) > 0.004) raf = requestAnimationFrame(step);
    }
    var into = function () { over = true; aim(); }, out = function () { over = false; aim(); }, mo = new MutationObserver(aim);
    mo.observe(el, { attributes: true, attributeFilter: ['style'] });
    var zone = el.closest('.hl-list') || el;   // the two houses share one hover area
    zone.addEventListener('pointerenter', into); zone.addEventListener('pointerleave', out);
    return now;
  }

  // Quick Text's front, on its wall
  function temple(el) {
    var q = function (s) { return el.querySelector(s); }, a, b, sun = 0, room = window.BulfinchRoom && window.BulfinchRoom.mount(q('.rl-pic'), { room: 'panelled', src: 'assets/images/quick-text-room-2200.webp' }), now = sunlit(el, function (l, m) {
      sun = m; if (a) { a(l, m); b(l, m); }
      var r = q('.qtr').style; r.setProperty('--race-x', n2(l[0] / m)); r.setProperty('--race-y', n2(l[1] / m));   // the race's windows stand in the same light
      if (room) room.light(l[0] / m, l[1] / m);
    });
    function lay() {
      var W = el.clientWidth, phone = W <= 680, t = q('.rl-text'), pic = q('.rl-pic'), race = q('.qtr-in'), tall = 0, full = el.closest('.bf').clientWidth;
      if (!W) return;
      now();   // sun: how far the shade reaches at this width
      var g = build(W, phone, 100, full, 0), o = g.open;
      // what the columns and the resting shade cover, so the race stands in the lit part
      pic.style.cssText = 'left:' + o[0] + 'px;width:' + (o[2] - o[0]) + 'px;--post:' + n2(g.D * 0.5) + 'px;--cast:' + n2(sun * 0.64) + 'px';
      tall = race.offsetHeight + sun * 0.64 + (phone ? 64 : 150);
      t.style.left = g.left + 'px'; t.style.width = g.right - g.left + 'px';
      g = build(W, phone, Math.ceil(t.offsetHeight), full, tall); o = g.open;
      el.style.height = g.H + 'px'; t.style.top = g.die[1] + 'px';
      pic.style.top = o[1] + 'px'; pic.style.height = o[3] - o[1] + 'px';
      a = draw(q('.rl-wall'), g.wall, g); b = draw(q('.rl-front'), g.temple, g); now();
      if (room) room.size();
    }
    keep(lay);
  }

  // The houses: the design system's arch, its shade falling over the edge of the picture
  var arc = function (x, y, w, h, dx, dy, foot) { var q = w / 2; return 'M' + n2(x + dx) + ' ' + n2(y + h + foot) + 'V' + n2(y + q + dy) + 'a' + q + ' ' + q + ' 0 0 1 ' + w + ' 0V' + n2(y + h + foot) + 'z'; };
  function house(el) {
    var shadeOf = el.querySelector('path'), W = 0, H = 0;
    var now = sunlit(el, function (l) { if (W) shadeOf.setAttribute('d', 'M-9 -9H' + (W + 9) + 'V' + (H + 9) + 'H-9z' + arc(0, 0, W, H, l[0], l[1], 60)); });
    keep(function () { W = el.clientWidth; H = el.clientHeight; if (!W) return; el.style.clipPath = 'path("' + arc(0, 0, W, H, 0, 0, 0) + '")'; now(); });
  }

  /* The last three projects: an arcade on rusticated piers. One light moves the shade of all three bays. */
  function smooth(p) {
    for (var o = [], i = 0; i < p.length - 1; i++) for (var a = p[Math.max(i - 1, 0)], b = p[i], c = p[i + 1], d = p[Math.min(i + 2, p.length - 1)], t = 0; t < 1; t += 0.125)
      o.push([0, 1].map(function (k) { return 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t); }));
    return o.concat([p[p.length - 1]]);
  }
  var URN = [].concat(smooth([[0.02, 0], [0.11, 0.022], [0.15, 0.055], [0.1, 0.09], [0.06, 0.11]]), smooth([[0.14, 0.116], [0.42, 0.132], [0.7, 0.168], [0.86, 0.212], [0.95, 0.24]]), [[1, 0.25], [1, 0.285], [0.9, 0.3]],
    smooth([[0.85, 0.31], [0.75, 0.41], [0.71, 0.51], [0.74, 0.575]]), smooth([[0.78, 0.585], [0.72, 0.665], [0.48, 0.745], [0.2, 0.785]]), smooth([[0.16, 0.8], [0.15, 0.835], [0.24, 0.862]]), smooth([[0.36, 0.87], [0.42, 0.89], [0.52, 0.915]]), [[0.6, 0.92], [0.6, 1]]);
  var BAL = [].concat([[0.74, 0], [0.74, 0.09], [0.5, 0.1]], smooth([[0.42, 0.12], [0.34, 0.2], [0.4, 0.33], [0.74, 0.5], [1, 0.65], [0.84, 0.77], [0.4, 0.86]]), [[0.52, 0.87], [0.52, 0.905], [0.78, 0.91], [0.78, 1]]);
  function turned(pr, cx, top, h, w, k0, k1) {
    var at = function (k) { return function (q) { return [cx + q[0] * k * w / 2, top + q[1] * h]; }; };
    return pr.map(at(k1)).concat(pr.slice().reverse().map(at(k0)));
  }
  // round: the urns are drawn in the round by urns() below, so only their shade is drawn here
  function arcade(W, n, textH, phone, round) {
    var r = Math.round, u = phone ? 0.62 : Math.max(0.52, Math.min(1.12, W / 1280)), m = 42 * u + (phone ? 0 : 0), pier = r(62 * u), cx = W / 2;
    var op = r(((phone ? W - 71 : W * 0.86) - (n + 1) * pier) / n), B = n * op + (n + 1) * pier, x0 = r(cx - B / 2), x1 = x0 + B, F = 'var(--rl-stone)';
    var px = [], ox = [], i, j; for (i = 0; i <= n; i++) { px.push(x0 + i * (op + pier)); if (i < n) ox.push(x0 + i * (op + pier) + pier); }
    var U = function (v, lo) { return Math.max(lo || 1, r(v * u)); }, ring = U(25), rad = op / 2, h = U(7, 4);
    var urnH = U(122), balH = U(60), yU = 2, yR = yU + urnH, yB0 = yR + U(15, 8), yB1 = yB0 + balH, yP = yB1 + U(13, 7);     // urns, rail, balusters, lower rail
    var c1 = U(4, 2), c2 = U(22), c3 = U(6, 3), c4 = U(13), yW = yP + c1 + c2 + c3 + c4, yS = r(yW + U(22) + ring + rad), imp = U(19, 10), yI = yS + imp, yT = r(yS - rad + op * 13 / 12);
    var belt = U(24, 14), yL = yT + belt, yG = yL + textH, plin = U(30, 16), H = yG + plin, back = [], L = [], solid = [];
    var push = function (p, z, o) { var s = Object.assign({ p: p, a: z, from: [], fill: F }, o); L.push(s); return s; }, cast = function (p, z) { var c = { p: p, z: z }; solid.push(c); return c; };

    // what throws shade
    var cor = [cast(R(x0 - U(32), yP, B + 2 * U(32), c1 + c2), 1.46), cast(R(x0 - U(20), yP + c1 + c2, B + 2 * U(20), c3 + c4), 1.3)];
    var body = cast(R(x0, yW, B, yT - yW), 1), blt = cast(R(x0 - U(13), yT, B + 2 * U(13), belt), 1.35), par = cast(R(x0, yR, B, yP - yR), 1), rail = cast(R(x0 - U(5), yR, B + 2 * U(5), yB0 - yR), 1.1);
    var notch = function (x, w, y, hgt, rows, d) { var a = [], b = []; for (var k = 0; k <= rows; k++) { var yy = y + hgt * k / rows; if (k) { a.push([x + w, yy - d]); b.push([x, yy - d]); } if (k && k < rows) { a.push([x + w - d, yy]); b.push([x + d, yy]); } if (k < rows) { a.push([x + w, yy + (k ? d : 0)]); b.push([x, yy + (k ? d : 0)]); } } return a.concat(b.reverse()); };
    var piers = px.map(function (x) { return { p: R(x, yS, pier, yT - yS), z: 1 }; });
    var imps = px.map(function (x) { return cast(R(x - U(9), yS, pier + 2 * U(9), r(imp * 0.62)), 1.24); }).concat(px.map(function (x) { return cast(R(x - U(5), yS + r(imp * 0.62), pier + 2 * U(5), imp - r(imp * 0.62)), 1.14); }));
    var half = function (x, R0, R1) { var a = [], b = []; for (var t = 0; t <= 48; t++) { var g = Math.PI * t / 48; a.push([x + rad - R0 * Math.cos(g), yS - R0 * Math.sin(g)]); b.push([x + rad - R1 * Math.cos(g), yS - R1 * Math.sin(g)]); } return a.concat(b.reverse()); };
    var rings = ox.map(function (x) { return { p: half(x, rad, rad + ring), z: 1.12 }; });
    var pw = pier + 2 * U(6), capH = U(15, 8), baseH = U(30, 16), yQ = yL + capH, yZ = yG - baseH, rows = Math.max(3, r((yZ - yQ) / Math.max(50 * u, phone ? 54 : 44))), peds = px.map(function (x) { return cast(notch(x - U(6), pw, yQ, yZ - yQ, rows, U(5, 3)), 1); });
    var caps = [], bases = [];
    px.forEach(function (x) {
      [[13, 0, 0.42, 1.2], [9, 0.42, 0.74, 1.12], [6, 0.74, 1, 1.05]].forEach(function (c) { caps.push(cast(R(x - U(c[0]), yL + r(capH * c[1]), pier + 2 * U(c[0]), r(capH * c[2]) - r(capH * c[1])), c[3])); });
      [[9, 0, 0.18, 1.06], [13, 0.18, 0.5, 1.16], [13, 0.5, 1, 1.2]].forEach(function (c) { bases.push(cast(R(x - U(c[0]), yZ + r(baseH * c[1]), pier + 2 * U(c[0]), r(baseH * c[2]) - r(baseH * c[1])), c[3])); });
    });
    var foot = cast(R(x0 - U(13), yG, B + 2 * U(13), plin), 1.3), ua = px.map(function (x) { return x + pier / 2; }), slip = round ? 1.2 : 0, urns = ua.map(function (x) { return cast(turned(URN, x, yU + slip, urnH - slip, 74 * u - 2 * slip, -1, 1), 0.95); });   // slip: keeps the shade from showing around a round urn
    back.push({ p: R(-W, 0, 3 * W, H), a: 0, from: solid, fill: 'none' });

    // the openings and the wall around them
    ox.forEach(function (x, k) { push(half(x, rad, 0).slice(0, 49).concat([[x + op, yT], [x, yT]]), 0.08, { from: [rings[k], piers[k], piers[k + 1]].concat(imps, [body].slice(1)), fill: 'none' }); });
    var onWall = cor.concat(rings, imps), co = 4, ch = (yS - yW) / co, y;
    push(R(x0, yW, B, yS - yW), 1, { from: onWall, cut: 1 });
    var joint = function (x, y, w, n_) { push(R(x, y - h, w, h), 1, { from: onWall, n: [0, -1], cut: 1 }); push(R(x, y, w, h), 1, { from: onWall, n: [0, 1], cut: 1 }); };
    var upright = function (x, a, b, first) { push([[x - h, first ? a : a + h], [x, a], [x, b], [x - h, b - h]], 1, { from: onWall, n: [-1, 0], cut: 1 }); push([[x, a], [x + h, first ? a : a + h], [x + h, b - h], [x, b]], 1, { from: onWall, n: [1, 0], cut: 1 }); };
    for (i = 1; i < co; i++) joint(x0, r(yW + i * ch), B);
    for (i = 0; i < co; i++) {
      y = r(yW + i * ch); var y2 = r(yW + (i + 1) * ch);
      push([[x0, y], [x0 + h, i ? y + h : y], [x0 + h, y2 - h], [x0, y2]], 1, { from: onWall, n: [1, 0] });
      push([[x1, y], [x1 - h, i ? y + h : y], [x1 - h, y2 - h], [x1, y2]], 1, { from: onWall, n: [-1, 0] });
      if (i === 0) ox.forEach(function (x) { upright(r(x + op * 0.16), y, y2, 1); upright(r(x + op * 0.84), y, y2, 1); });
      if (i === 1) px.slice(1, -1).forEach(function (x) { upright(r(x + pier / 2), y, y2); });
    }
    // cut stones, each with four sloping edges
    var stones = function (x, w, y, hgt, rows, from, z) {
      for (var k = 0; k < rows; k++) {
        var a = r(y + hgt * k / rows), b = r(y + hgt * (k + 1) / rows), o = function (nx, ny) { return { from: from, n: [nx, ny] }; };
        push(R(x, a, w, b - a), z, { from: from });
        push([[x, a], [x + w, a], [x + w - h, a + h], [x + h, a + h]], z, o(0, 1)); push([[x, b], [x + w, b], [x + w - h, b - h], [x + h, b - h]], z, o(0, -1));
        push([[x, a], [x + h, a + h], [x + h, b - h], [x, b]], z, o(1, 0)); push([[x + w, a], [x + w - h, a + h], [x + w - h, b - h], [x + w, b]], z, o(-1, 0));
      }
    };
    px.forEach(function (x) { stones(x, pier, yI, yT - yI, 3, imps, 1); });
    rings.forEach(function (c, k) {
      push(c.p, 1.12, { from: cor.concat(imps) }); push(half(ox[k], rad + ring * 0.6, rad + ring * 0.74), 1.12, { t: -0.4, from: cor });
      push(half(ox[k], rad + ring * 0.9, rad + ring), 1.12, { t: 0.45, from: cor });
    });
    var slab = function (c, from, t) { push(c.p, c.z, { from: from || [], t: t }); var q = c.p; push(R(q[0][0], q[0][1], q[1][0] - q[0][0], U(2.4, 1.5)), c.z, { t: 0.85, from: from || [] }); };
    imps.slice(n + 1).forEach(function (c) { push(c.p, c.z, { t: -0.3 }); }); imps.slice(0, n + 1).forEach(function (c) { slab(c); });

    // balustrade
    push(R(x0, yB0, B, balH), 0, { fill: 'var(--shade)' });
    for (i = 0; i < n; i++) {
      var a0 = px[i] + pier, span = op, cnt = Math.max(5, r(span / (31 * (phone ? 0.74 : u)))), st = span / cnt, bw = st * 0.6;
      for (j = 0; j <= cnt; j++) [[-1, 1, 0], [-1, -0.5, 0.6], [0.45, 1, -0.32]].forEach(function (k) { push(turned(BAL, a0 + j * st, yB0, balH, bw, k[0], k[1]), 0.8, { t: k[2] || undefined }); });
    }
    px.forEach(function (x) { push(R(x, yB0, pier, balH), 1, { from: [rail] }); push(R(x + pier - U(5, 3), yB0, U(5, 3), balH), 1, { t: -0.35 }); push(R(x, yB0, U(5, 3), balH), 1, { t: 0.55, from: [rail] }); });
    push(R(x0, yB1, B, yP - yB1), 1, {}); push(R(x0, yB1, B, U(2.4, 1.5)), 1, { t: 0.85 }); slab(rail);
    if (!round) ua.forEach(function (x) { [[-1, 1, 0], [-1, -0.58, 0.55], [0.34, 1, -0.4]].forEach(function (k) { push(turned(URN, x, yU, urnH, 74 * u, k[0], k[1]), 1, { t: k[2] || undefined }); }); 
      push(turned(URN.filter(function (q) { return q[1] >= 0.3 && q[1] <= 0.36; }), x, yU, urnH, 74 * u, -1, 1), 1, { t: -0.55 }); push(turned([[1, 0.25], [1, 0.285]], x, yU, urnH, 74 * u, -1, 1), 1, { t: 0.7 }); });

    // cornice, belt, panels, lower piers, foot
    push(cor[1].p, 1.3, {}); push(R(x0 - U(20), yP + c1 + c2, B + 2 * U(20), c3), 1.3, { t: -0.45 }); slab(cor[0]);
    var pan = []; ox.forEach(function (x, k) { var q = R(x - U(1), yL, op + 2 * U(1), yG - yL); pan.push(q); push(q, 0.55, { from: [blt].concat(peds.slice(k, k + 2), caps.slice(3 * k, 3 * k + 6), bases.slice(3 * k, 3 * k + 6)), fill: 'var(--rl-panel)' }); });
    px.forEach(function (x) { stones(x - U(6), pw, yQ, yZ - yQ, rows, caps, 1); });
    caps.forEach(function (c, k) { push(c.p, c.z, { t: [0.3, -0.12, -0.42][k % 3] }); }); bases.forEach(function (c, k) { push(c.p, c.z, { t: [-0.3, 0.45, 0][k % 3] || undefined }); });
    slab(blt); slab(foot);
    return { urns: { at: ua, top: yU, h: urnH, w: 74 * u }, W: W, H: H, m: m, back: back, front: L, cut: path(R(x0, yW, B, yS - yW)) + ox.map(function (x) { return path(half(x, rad, 0).slice(0, 49)); }).join(''),
      bays: ox.map(function (x) { return { x: x, w: op, top: r(yS - rad), pic: yT - r(yS - rad), text: yL - r(yS - rad), tx: U(6) + r(m * 0.45) + (phone ? 8 : U(12)), tr: U(6) + (phone ? 4 : U(8)) }; }) };
  }
  /* The arcade's urns, in the round. One model is drawn, in the first urn's place, and its picture is copied to the others: they share one stone and one light.
     Where WebGL2 is missing, or the browser takes the memory back, the flat urns stand. */
  function urns(again) {
    var one = null, spots = [], used = 0;
    function drop() { var was = one; one = null; if (was) was.stop(); spots.forEach(function (s) { s.remove(); }); spots = []; again(); }
    return {
      open: function () {
        var el = document.createElement('div'); el.className = 'ra-urn'; el.setAttribute('aria-hidden', 'true'); el.style.cssText = 'top:0;width:83px;height:126px'; document.body.appendChild(el);
        try { one = window.StoneModels && window.StoneModels.mount(el, { model: 'urn', bare: true, wall: false, turns: false, follow: false, match: true, map: 1024, view: { y: 0.5, h: 1 + 4 / 122 }, lost: drop, after: function (c) {
          spots.forEach(function (s, i) { if (!i) return; if (s.width !== c.width || s.height !== c.height) { s.width = c.width; s.height = c.height; } var g = s.getContext('2d'); g.clearRect(0, 0, s.width, s.height); g.drawImage(c, 0, 0); });
        } }); } catch (e) { one = null; }
        if (one) { spots = [el]; again(); } else el.remove();
      },
      round: function () { return !!one; },
      start: function () { used = 0; },
      stand: function (building, q) {
        if (one) q.at.forEach(function (x) {
          var s = spots[used] || (spots[used] = document.createElement('canvas')), h = q.h * (1 + 4 / 122), w = q.w * 1.12; used++;
          s.className = 'ra-urn'; s.setAttribute('aria-hidden', 'true'); s.style.cssText = 'left:' + n2(x - w / 2) + 'px;top:' + n2(q.top + (q.h - h) / 2) + 'px;width:' + n2(w) + 'px;height:' + n2(h) + 'px';
          if (s.parentNode !== building) building.appendChild(s);
        });
      },
      end: function () { spots.splice(used).forEach(function (s) { s.remove(); }); if (one) one.size(); },
      paint: function (x, y) { if (one) one.still({ lx: x, ly: y }); }
    };
  }
  function arcadeOf(el, set) {
    var bays = [].slice.call(el.querySelectorAll('.ra-bay')), texts = bays.map(function (b) { return b.querySelector('.pp-t'); }), a, b, reach = 0;
    function lay() {
      var W = el.clientWidth, phone = W <= 680, n = bays.length; if (!W) return;
      var g = arcade(W, n, 200, phone); el.style.setProperty('--top', Math.round(g.m * 0.8 + (phone ? 20 : 26)) + 'px'); el.style.setProperty('--end', (phone ? 26 : 34) + 'px');
      texts.forEach(function (t, i) { t.style.minHeight = 0; t.style.left = g.bays[i].tx + 'px'; t.style.width = g.bays[i].w - g.bays[i].tx - g.bays[i].tr + 'px'; });
      var tall = Math.ceil(Math.max.apply(0, texts.map(function (t) { return t.offsetHeight; }))); g = arcade(W, n, tall, phone, set.round()); set.stand(el, g.urns);
      el.style.height = g.H + 'px';
      bays.forEach(function (b, i) {
        var q = g.bays[i];
        b.style.cssText = 'left:' + q.x + 'px;top:' + q.top + 'px;width:' + q.w + 'px;height:' + (q.text + tall) + 'px';
        b.querySelector('.ra-pic').style.height = q.pic + 'px'; texts[i].style.top = q.text + 'px'; texts[i].style.minHeight = tall + 'px';
      });
      reach = g.m; a = draw(el.querySelector('.ra-back'), g.back, { W: g.W, H: g.H }); b = draw(el.querySelector('.ra-front'), g.front, g);
    }
    // x and y are shares of the resting light, so every building keeps its own depth
    return { lay: lay, paint: function (x, y) { if (a) { var l = [x * reach, y * reach]; a(l, reach); b(l, reach); } } };
  }
  // one building of three bays, or on phones a building for each project
  function row(el) {
    var bays = [].slice.call(el.querySelectorAll('.ra-bay')), narrow = window.matchMedia('(max-width: 680px)'), lays = [], set = urns(function () { lay(); });
    function arrange() {
      el.textContent = '';
      lays = (narrow.matches ? bays.map(function (b) { return [b]; }) : [bays]).map(function (group) {
        var b = document.createElement('div'); b.className = 'ra';
        b.innerHTML = '<svg class="ra-back" aria-hidden="true"></svg><svg class="ra-front" aria-hidden="true"></svg>';
        group.forEach(function (x) { b.insertBefore(x, b.lastChild); }); el.appendChild(b); return arcadeOf(b, set);
      });
    }
    var now = sunlit(el, function (l, m) { lays.forEach(function (f) { f.paint(l[0] / m, l[1] / m); }); set.paint(l[0] / m, l[1] / m); });
    var lay = function () { set.start(); lays.forEach(function (f) { f.lay(); }); set.end(); now(); };
    arrange(); narrow.addEventListener('change', function () { arrange(); lay(); }); keep(lay);
    // the model is built shortly before the arcade comes into view
    var near = new IntersectionObserver(function (l) { if (l.some(function (e) { return e.isIntersecting; })) { near.disconnect(); (window.requestIdleCallback || setTimeout)(function () { set.open(); }); } }, { rootMargin: '900px 0px' }); near.observe(el);
  }

  // draw now, when the size changes and when the fonts arrive
  function keep(lay) {
    var w = 0;
    lay(); new ResizeObserver(function () { if (page.clientWidth !== w) { w = page.clientWidth; lay(); } }).observe(page);
    if (document.fonts) document.fonts.ready.then(lay);
  }
  var page = document.querySelector('.bf'), each = function (s, f) { [].forEach.call(page.querySelectorAll(s), f); };
  function start() {
    document.documentElement.classList.remove('no-js');
    light(page); each('.rl', temple); each('.rl-arch', house); each('.ra-row', row); each('.qtr', function (el) { window.QuickTextRace.mount(el); });
    // a glow turns only while it is in view
    var glow = new IntersectionObserver(function (list) { list.forEach(function (e) { e.target.classList.toggle('bf-away', !e.isIntersecting); }); });
    each('.bf-halo', function (h) { glow.observe(h); });
  }
  // Safari can run this before a slow stylesheet arrives, and the drawing needs its measurements.
  if (getComputedStyle(page).getPropertyValue('--x')) start(); else window.addEventListener('load', start);
})();
