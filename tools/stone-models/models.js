/* Small 3D models for pages that are not about one project. No library and no model files: each model is built from its proportions when the page opens.
   This file holds all four. A page loads a copy with only the models it uses: see build.mjs.
     var m = StoneModels.mount(element, { model: 'order' });      // order, dome, stair or urn. Null where WebGL2 is missing: show something else there
     m.light(x, y);  // the page's light, 1, 1 at rest: how far a shadow falls to the right and down for each unit of depth
     m.stop();
   Options for every model: follow: false leaves the light to the page (use still), map is the size of the shadow map, after(canvas) runs when a picture
   is finished, lost() runs if the browser takes the graphics memory back.
   Options for the urn: bare leaves out the pedestal, wall: false leaves out its shade on the page, turns: false stops it following the cursor,
   view: { y, h } shows it without perspective, h urn heights tall around y, and match gives its flat faces the stone color of the drawn buildings.
   One light and one hard-edged shade, as on the Projects page. A model draws only while something moves: at rest it costs nothing. */
(function () {
  var PI = Math.PI, sin = Math.sin, cos = Math.cos;
  var add = function (a, b, k) { return [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]; };
  var sub = function (a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; };
  var cross = function (a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; };
  var dot = function (a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; };
  var unit = function (a) { var l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var mix = function (a, b, t) { return a + (b - a) * t; };

  /* ---------- building ---------- */
  // Everything is a patch: a function from (u, w) in 0..1 to a point. Its normal is the cross product of its two directions.
  function Mesh() { this.v = []; this.ix = []; this.ln = []; this.ax = []; this.mat = 0; }
  Mesh.prototype.patch = function (f, nu, nw, edges) {
    var v = this.v, base = v.length / 7, e = 1e-3, i, j, self = this;
    for (j = 0; j <= nw; j++) for (i = 0; i <= nu; i++) {
      var u = i / nu, w = j / nw, p = f(u, w), k = w < 0.5 ? w + 0.02 : w - 0.02, a = Math.max(0, u - e), b = Math.min(1, u + e), c = Math.max(0, w - e), d = Math.min(1, w + e);
      var n = cross(sub(f(b, w), f(a, w)), sub(f(u, d), f(u, c)));
      if (dot(n, n) < 1e-18) n = cross(sub(f(b, k), f(a, k)), sub(f(u, d), f(u, c)));
      n = unit(n); p = p.map(function (x) { return Math.round(x * 1e5) / 1e5; });                       // neighbors share their edges exactly
      v.push(p[0], p[1], p[2], n[0], n[1], n[2], this.mat);
      if (i < nu && j < nw) { var q = base + j * (nu + 1) + i, r = q + nu + 1; this.ix.push(q, q + 1, r, q + 1, r + 1, r); }
    }
    if (edges) edges.split('').forEach(function (s) {
      var along = s === 'b' || s === 't', n_ = along ? nu : nw, g = function (t) { return s === 'b' ? f(t, 0) : s === 't' ? f(t, 1) : s === 'l' ? f(0, t) : f(1, t); };
      for (var m = 0; m < n_; m++) self.ln.push.apply(self.ln, g(m / n_).concat(g((m + 1) / n_)));
    });
  };
  var steps = function (len, cell) { return clamp(Math.ceil(Math.abs(len) / cell), 1, 60); };
  // a box, or any shape a box can be bent into by map
  Mesh.prototype.box = function (a, b, map, cell, edges) {
    var M = map || function (p) { return p; }, s = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], self = this;
    [[0, 1, 2], [1, 2, 0], [2, 0, 1]].forEach(function (k) {
      [0, 1].forEach(function (far) {
        var i = far ? k[0] : k[1], j = far ? k[1] : k[0];
        self.patch(function (u, w) { var p = [0, 0, 0]; p[i] = a[i] + s[i] * u; p[j] = a[j] + s[j] * w; p[k[2]] = far ? b[k[2]] : a[k[2]]; return M(p); }, steps(s[i], cell || 9), steps(s[j], cell || 9), edges === false ? '' : 'btlr');
      });
    });
  };
  // a profile [radius, height] spun around an axis. rad may cut flutes into it.
  Mesh.prototype.lathe = function (c, profile, n, rows, rad, edges, from, to) {
    var f0 = from || 0, f1 = to === undefined ? 1 : to;
    this.patch(function (u, w) {
      var t = 2 * PI * mix(f0, f1, u), k = w * (profile.length - 1), i = Math.min(profile.length - 2, Math.floor(k)), a = profile[i], b = profile[i + 1], y = mix(a[1], b[1], k - i), r = mix(a[0], b[0], k - i);
      if (rad) r = rad(r, y, mix(f0, f1, u), w);
      return [c[0] + r * sin(t), c[1] + y, c[2] + r * cos(t)];
    }, n, rows || profile.length - 1, edges === undefined ? 'bt' : edges);
  };
  function smooth(p, k) {                                                                       // a curve through the points
    for (var o = [], i = 0; i < p.length - 1; i++) for (var a = p[Math.max(i - 1, 0)], b = p[i], c = p[i + 1], d = p[Math.min(i + 2, p.length - 1)], s = 0; s < (k || 6); s++) {
      var t = s / (k || 6); o.push([0, 1].map(function (q) { return 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t); }));
    }
    return o.concat([p[p.length - 1]]);
  }

  var MODELS = {};

  // model: order
  /* The corner of a Greek Doric temple. Lengths are in lower column diameters. The column's profile is the one on the Projects page. */
  MODELS.order = function () {
    var m = new Mesh(), H = 6, FACE = 0.48, TW = 0.507, FL = 20, i, j;
    // the last bay is narrower, so that a triglyph can stand both on the corner and over the next column
    var FRONT = 12.36, at = [0, 2.37, 4.91, 7.45, 9.99, 12.53], tri = [-FACE + TW / 2]; at.slice(1).forEach(function (x, k) { tri.push(k ? x - 1.27 : (x + tri[0]) / 2, x); });
    for (i = 0; i < 3; i++) at.push(at[at.length - 1] + 2.54); at.slice(6).forEach(function (x) { tri.push(x - 1.27, x); });
    var END = FRONT + FACE, FLANK = 19.5, cell = 0.3;
    var A0 = H, A1 = H + 0.73, A2 = H + 0.82, F1 = A2 + 0.81, G = F1;
    // the two sides that meet at the corner: s 0 is the front, running right; 1 is the flank, running back. u runs along, o outward
    var side = function (s, u, y, o) { return s ? [-(FACE + o), y, -u] : [u, y, FACE + o]; };

    var column = function (x, z) {
      // shaft: twenty shallow flutes that meet at sharp edges, with a slight swelling
      for (var k = 0; k < FL; k++) (function (k) {
        m.patch(function (u, w) {
          var y = w * (H - 0.5), g = y / H, r = mix(0.5, 0.395, g) + 0.007 * sin(PI * g), t = 2 * PI * (k + u) / FL;
          r = r * cos(PI / FL) / cos((u - 0.5) * 2 * PI / FL) - 0.12 * r * 2 * PI / FL * 4 * u * (1 - u) * 1.0;
          return [x + r * sin(t), y, z + r * cos(t)];
        }, 6, 12, 'l');
      })(k);
      [[[0.396, H - 0.5], [0.385, H - 0.49], [0.385, H - 0.478], [0.4, H - 0.468]], [[0.402, H - 0.468], [0.416, H - 0.456], [0.408, H - 0.449]], [[0.42, H - 0.449], [0.432, H - 0.437], [0.424, H - 0.43]], [[0.436, H - 0.43], [0.448, H - 0.418], [0.44, H - 0.412]]].forEach(function (p) { m.lathe([x, 0, z], p, 60, 0, null, 't'); });
      m.lathe([x, 0, z], smooth([[0.45, H - 0.412], [0.522, H - 0.35], [0.551, H - 0.3], [0.567, H - 0.255], [0.573, H - 0.225], [0.563, H - 0.19]], 4), 60, 0, null, 't');
      m.box([x - 0.6, H - 0.19, z - 0.6], [x + 0.6, H, z + 0.6], null, cell);
    };
    for (i = 0; i < 9; i++) { if (i < 6) column(i < 5 ? at[i] : FRONT, 0); if (i) column(0, -at[i]); }

    // beam, frieze and cornice are one outline carried along both sides and mitered at the corner
    var run = function (s, pts) {
      pts.slice(1).forEach(function (b, k) {
        var a = pts[k], n = steps(b[1] - a[1] + Math.abs(b[0] - a[0]), 0.3);
        m.patch(function (u, w) { var o = mix(a[0], b[0], w), y = mix(a[1], b[1], w), t0 = -(FACE + o), E = s ? FLANK : END, t = mix(t0, E, u); return s ? side(1, E + t0 - t, y, o) : side(0, t, y, o); }, s ? 54 : 40, n, 'bt');
      });
    };
    var soffit = function (o) { return G + 0.16 - 0.24 * (o - 0.04); };
    var outline = [[-0.96, A0], [0, A0], [0, A1], [0.05, A1], [0.05, A2], [-0.035, A2], [-0.035, F1], [0.04, F1], [0.04, soffit(0.04)], [0.6, soffit(0.6)], [0.6, G - 0.015], [0.67, G - 0.015], [0.67, G + 0.22], [0.7, G + 0.245], [0.745, G + 0.29], [0.745, G + 0.34], [-0.9, G + 0.34]];
    run(0, outline); run(1, outline);

    [0, 1].forEach(function (s) {
      var put = function (p) { return side(s, s ? -p[0] : p[0], p[1], p[2]); }, sgn = s ? -1 : 1;     // keeps the winding the same on both sides
      var block = function (u0, u1, y0, y1, o0, o1, map) { m.box(s ? [-u1, y0, o0] : [u0, y0, o0], s ? [-u0, y1, o1] : [u1, y1, o1], map || put, cell); };
      var drop = function (u, y, o, r, h) { var c = side(s, u, 0, o); m.lathe(c, [[r * 1.12, y - h], [r * 0.86, y]], 9, 1, null, 'b'); m.lathe(c, [[0, y - h], [r * 1.12, y - h]], 9, 1, null, ''); };
      tri.forEach(function (c, k) {
        if (c > (s ? FLANK : END + 0.3)) return;
        var l = c - TW / 2, q = TW / 12;
        block(l, l + TW, A1 - 0.05, A1, 0, 0.046); for (j = 0; j < 6; j++) drop(l + TW * (j + 0.5) / 6, A1 - 0.05, 0.024, 0.026, 0.045);
        block(l, l + TW, F1 - 0.12, F1, -0.035, 0.052);
        // two full channels and two halves
        var plan = [[0, -0.035], [0, 0.004], [1, 0.045], [3, 0.045], [4, 0.002], [5, 0.045], [7, 0.045], [8, 0.002], [9, 0.045], [11, 0.045], [12, 0.004], [12, -0.035]];
        plan.slice(1).forEach(function (b, n) { var a = plan[n]; m.patch(function (u, w) { if (s) u = 1 - u; return side(s, l + q * mix(a[0], b[0], u), mix(A2, F1 - 0.12, w), mix(a[1], b[1], u)); }, 1, 4, 'lr'); });
      });
      // a slab hangs under the cornice over every triglyph and every metope
      var slabs = []; tri.forEach(function (c, k) { slabs.push(c); if (tri[k + 1]) slabs.push((c + tri[k + 1]) / 2); });
      slabs.forEach(function (c) {
        if (c > (s ? FLANK : END + 0.3)) return;
        block(c - TW / 2, c + TW / 2, -0.05, 0, 0.075, 0.565, function (p) { return put([p[0], p[1] + soffit(p[2]), p[2]]); });
        for (i = 0; i < 3; i++) for (j = 0; j < 6; j++) { var o = 0.15 + i * 0.17; drop(c - TW / 2 + TW * (j + 0.5) / 6, soffit(o) - 0.048, o, 0.027, 0.022); }
      });
    });

    // the pediment rises from the corner along the front
    var SL = 0.2867, X0 = -(FACE + 0.745), T = G + 0.34, rake = function (p) { return [p[0], p[1] + T + SL * (p[0] - X0), FACE + p[2]]; };
    var MID = FRONT / 2, rise = function (x) { return SL * (Math.min(x, 2 * MID - x) - X0); };
    rake = function (p) { return [p[0], p[1] + T + rise(p[0]), FACE + p[2]]; };
    var ro = [[-0.12, -0.02], [0.6, -0.02], [0.6, 0.0], [0.67, 0.0], [0.67, 0.2], [0.72, 0.24], [0.72, 0.27], [0.76, 0.3], [0.82, 0.38], [0.83, 0.47], [0.83, 0.5], [-0.12, 0.5]];
    ro.slice(1).forEach(function (b, k) { var a = ro[k]; m.patch(function (u, w) { return rake([mix(X0 - 0.05, 2 * MID - X0 + 0.05, u), mix(a[1], b[1], w), mix(a[0], b[0], w)]); }, 48, 2, 'bt'); });
    m.patch(function (u, w) { var k = 1 + w * (ro.length - 3), n = Math.min(ro.length - 3, Math.floor(k)), a = ro[n], b = ro[n + 1]; return rake([X0 - 0.05, mix(a[1], b[1], k - n), mix(-0.12, mix(a[0], b[0], k - n), u)]); }, 3, ro.length - 3, 'btr');
    m.patch(function (u, w) { var x = mix(-FACE, END, u); return [x, mix(T, T + rise(x), w), FACE - 0.12]; }, 48, 6, '');
    m.box([0.4, A2, -FLANK], [END, A2 + 0.05, -0.4], null, 0.6, false);                             // the ceiling behind
    at.forEach(function (x, k) { if (k && k < 6) m.ax.push(0, 0, -x, 0, 11.5, -x); }); m.ax.push(0, 0, 0, 0, 12, 0);

    return { mesh: m, map: 3072, fit: { c: [4.4, 6.6, -4], r: 8.2, deep: 22 },
      dir: function (lx, ly) { return unit([-0.72 - (lx - 1) * 0.3, 0.62 + (ly - 1) * 0.3, 1.12 - (lx - 1) * 0.12]); }, wipe: true, paper: [236, 231, 221], ground: [18, 41, 31], start: { x: -0.6, y: 0.8 },
      // verticals stay vertical, as in a measured perspective: the camera looks level and the lens is shifted up
      cam: function (st, asp) { var wide = asp > 1, d = wide ? 9.6 : 12, a = -0.70 - (st.lx - 1) * 0.055, e = [d * sin(a) + 0.7, 3.1, d * cos(a) - 0.7]; return { eye: e, dir: [-sin(a - 0.03), 0, -cos(a - 0.03)], f: wide ? 2.86 : 2.8, shift: wide ? [0.0, -1.44] : [0, -1.2] }; } };
  };

  // model: dome
  /* The dome of the Pantheon from the floor. The unit is its radius (43.3 m across). Five rings of twenty-eight coffers and an open eye 8.8 m wide. */
  MODELS.dome = function () {
    var m = new Mesh(), N = 28, D = PI / 180, e = 8 * D, rows = [], i, k, EYE = 4.4 / 21.65, top = Math.acos(EYE);
    var P = function (az, el, r) { return [r * cos(el) * sin(az), r * sin(el), r * cos(el) * cos(az)]; };
    for (i = 0; i < 5; i++) { var h = 2 * PI / N * cos(e + 5 * D); rows.push([e, e + h]); e += h; }
    var quad = function (a, b, c, d, nu, nw, ed) { m.patch(function (u, w) { var az = mix(mix(a[0], b[0], u), mix(d[0], c[0], u), w), el = mix(mix(a[1], b[1], u), mix(d[1], c[1], u), w), r = mix(mix(a[2], b[2], u), mix(d[2], c[2], u), w); return P(az, el, r); }, nu, nw, ed || ''); };
    // two nested frames, corner to corner
    var band = function (A, B, n) { for (var s = 0; s < 4; s++) quad(A[(s + 1) % 4], A[s], B[s], B[(s + 1) % 4], n, 1); };
    rows.forEach(function (q) {
      for (k = 0; k < N; k++) {
        var w = 2 * PI / N, a0 = k * w, H = q[1] - q[0];
        var ring = function (s, up, r) { var c = a0 + w / 2, hw = w / 2 * s, mid = (q[0] + q[1]) / 2 + up * H, hh = H / 2 * s; return [[c - hw, mid - hh, r], [c + hw, mid - hh, r], [c + hw, mid + hh, r], [c - hw, mid + hh, r]]; };
        var a = ring(1, 0, 1), b = ring(0.8, 0, 1); band(a, b, 3);
        [[0.8, 0, 1, 1.006], [0.66, 0.01, 1.006, 1.012], [0.52, 0.02, 1.012, 1.018]].forEach(function (s, z) {
          var top_ = ring(s[0], s[1], s[2]), low = ring(s[0], s[1], s[3]); band(top_, low, 3);
          if (z < 2) { var next = [[0.66, 0.01], [0.52, 0.02]][z]; band(low, ring(next[0], next[1], s[3]), 3); } else quad(low[1], low[0], low[3], low[2], 3, 3);
        });
      }
    });
    var shell = function (e0, e1, r0, r1, n) { m.patch(function (u, w) { return P(-u * 2 * PI, mix(e0, e1, w), mix(r0, r1, w)); }, N * 3, n); };
    var solid_ = m.ix.length;                                             // the round eye is worked out exactly in the shader, so only the coffers go in the shadow map
    shell(e, top, 1, 1, 10); shell(0, rows[0][0], 1, 1, 3);
    var y1 = sin(top);
    m.lathe([0, 0, 0], [[EYE, y1], [EYE - 0.012, y1 + 0.004], [EYE - 0.012, y1 + 0.02], [EYE, y1 + 0.024], [EYE, y1 + 0.055]].map(function (p) { return p; }), 112, 0, null, '', 1, 0);
    // the cornice the dome stands on, and the wall below it
    [[0.97, 0.012], [0.95, 0], [0.945, -0.018], [0.965, -0.03], [0.975, -0.05], [1, -0.06], [1, -0.42], [0.965, -0.43], [0.95, -0.45], [0.95, -0.47], [1, -0.5], [1, -1.05]].reduce(function (a, b) { m.lathe([0, 0, 0], [b, a], 112, 1, null, ''); return b; }, [1, 0.012]);
    m.mat = 2; m.lathe([0, 0, 0], [[0, y1 + 0.054], [EYE, y1 + 0.054]], 72, 1, null, '');            // the sky
    return { mesh: m, casts: solid_, dome: true, eye: [EYE - 0.012, y1 + 0.05], ground: [30, 58, 45], sun: 1, start: { x: 2.6, y: 0.2 },
      // the sun's place in the sky: x turns it, y lowers it
      dir: function (lx, ly) { var az = -2.5 * PI / 14 + (lx - 1) * 0.5, alt = 0.62 - (ly - 1) * 0.3; return unit([cos(alt) * sin(az), sin(alt), cos(alt) * cos(az) + 0.0]); },
      cam: function (st, asp) { var wide = asp > 1.2, t = 0.94 + (st.ly - 1) * 0.02, z = (st.lx - 1) * 0.03; return { eye: [0.1 + z, -0.9, 0.5], dir: unit([-0.02 + z, sin(t), -cos(t)]), f: wide ? 1.95 : 1.3, shift: [0, 0] }; } };
  };

  // model: stair
  /* An endless stair with an open middle, after Palladio's rule: half the width for the steps, half for the void, lit from above.
     A spiral that turns looks the same as one that sinks, so going down needs only rotation. */
  MODELS.stair = function () {
    var m = new Mesh(), N = 32, RISE = 0.082, TURNS = 4.625, IN = 0.5, st = 2 * PI / N, UP = 0.625, i;
    var P = function (r, t, y) { return [r * sin(t), y, r * cos(t)]; };
    for (i = -UP * N; i < (TURNS - UP) * N; i++) (function (i) {
      var t0 = i * st, t1 = t0 + st, y = -i * RISE, nose = 0.022, soff = function (t) { return -(t / st) * RISE - 0.115; };
      m.patch(function (u, w) { return P(mix(IN, 1.02, w), mix(t0 - 0.0, t1 + nose / mix(IN, 1, w), u), y); }, 3, 5, 'lb');                  // tread
      m.patch(function (u, w) { return P(mix(IN - 0.012, 1.02, u), t1 + nose / mix(IN, 1, u), mix(y - 0.026, y, w)); }, 5, 1, 'bt');         // its front edge
      m.patch(function (u, w) { return P(mix(IN, 1.02, u), t1 + mix(0, nose, w) / mix(IN, 1, u), y - 0.026); }, 5, 1);
      m.patch(function (u, w) { return P(mix(IN, 1.02, u), t1, mix(y - RISE, y - 0.026, w)); }, 5, 1, 'b');                                  // riser
      m.patch(function (u, w) { var t = mix(t0, t1, u); return P(IN, t, mix(soff(t), y, w)); }, 3, 2, 'b');                                   // the end toward the void
      m.patch(function (u, w) { return P(IN - 0.012, mix(t0, t1 + nose / IN, u), mix(y - 0.026, y, w)); }, 2, 1, 'bt');
      m.patch(function (u, w) { var t = mix(t1, t0, u); return P(mix(IN, 1.02, w), t, soff(t)); }, 2, 3);                                      // the sloped underside
      m.mat = 1;
      [0.27, 0.77].forEach(function (k, n) { var t = mix(t0, t1, k), c = P(IN + 0.045, t, 0); m.lathe(c, [[0.0062, y], [0.0062, y + 0.44 - (k - 0.5) * RISE]], 6, 1, null, ''); });
      m.mat = 0;
    })(i);
    m.mat = 1;
    var rail = N * TURNS * 3; m.patch(function (u, w) { var t = mix(-UP * 2 * PI, (TURNS - UP) * 2 * PI, u), a = w * 2 * PI, r = IN + 0.045 + 0.02 * cos(a); return P(r, t, -(t / st - 0.5) * RISE + 0.45 + 0.013 * sin(a)); }, rail, 8);
    m.mat = 0;
    var yb = -(TURNS - UP) * N * RISE;
    m.patch(function (u, w) { return P(1, u * 2 * PI, mix(2.4, yb - 0.1, w)); }, 96, 40);                                                     // the wall, seen from inside
    m.patch(function (u, w) { return P(1.0 * w, u * 2 * PI, yb); }, 64, 4); m.mat = 2; m.patch(function (u, w) { return P(0.62 * w, u * 2 * PI, yb + 0.02); }, 64, 1);
    return { mesh: m, spin: true, turn: N * RISE, well: true, fit: { c: [0.25, -1.6, -0.2], r: 1.75, deep: 9 }, ground: [18, 41, 31], fog: [-1.2, yb + 0.2], sun: 1, start: { x: 0.2, y: 1 },
      dir: function (lx, ly) { var a = -0.9 + (lx - 1) * 0.5; return unit([0.3 * sin(a) * mix(1, ly, 0.5), 1, 0.3 * cos(a) * mix(1, ly, 0.5)]); },
      cam: function (st, asp) { var x = (st.lx - 1) * 0.045; return { eye: [0.1 + x, 1.12, 0.13], dir: unit([-0.055 - x * 0.5, -1, -0.075]), up: [0, 0, -1], f: asp > 1 ? 1.5 : 1.42, shift: [0, 0] }; } };
  };

  // model: urn
  /* The urn from the parapet of the Projects page, turned in the round, with flutes. Its shade falls on the page itself. */
  MODELS.urn = function (o) {
    var m = new Mesh(), W = 0.303, inv = function (p) { return p.map(function (q) { return [q[0] * W, 1 - q[1]]; }).reverse(); }, N = 24, k;
    var plain = function (p, ed) { m.lathe([0, 0, 0], inv(p), 72, 0, null, ed === undefined ? 'bt' : ed); };
    plain(smooth([[0.001, 0], [0.11, 0.022], [0.15, 0.055], [0.1, 0.09], [0.06, 0.11]], 5)); plain([[0.06, 0.11], [0.14, 0.116]], '');
    plain(smooth([[0.14, 0.116], [0.42, 0.132], [0.7, 0.168], [0.86, 0.212], [0.95, 0.24]], 5)); plain([[0.95, 0.24], [1, 0.25]]); plain([[1, 0.25], [1, 0.285]]); plain([[1, 0.285], [0.9, 0.3]]); plain([[0.9, 0.3], [0.85, 0.31]], '');
    // the body, fluted: each flute is rounded at both ends
    var body = inv(smooth([[0.85, 0.31], [0.75, 0.41], [0.71, 0.51], [0.74, 0.575]], 9)), bowl = inv(smooth([[0.79, 0.59], [0.72, 0.665], [0.48, 0.745], [0.2, 0.785]], 8));
    var y0 = body[0][1], y1 = body[body.length - 1][1];
    var R = function (y) { for (var n = 0; n < body.length - 2 && body[n + 1][1] < y; n++); return mix(body[n][0], body[n + 1][0], (y - body[n][1]) / (body[n + 1][1] - body[n][1])); };
    var F = 0.82, lo = y0 + 0.014, hi = y1 - 0.02, H = PI * R((lo + hi) / 2) / N * F, ends = function (w) { return mix(lo + H, hi - H, w); };
    for (k = 0; k < N; k++) {
var at = function (x, y, d) { var t = PI / N * (2 * k + 1 + x * F), q = R(y) - d; return [q * sin(t), y, q * cos(t)]; }, bow = function (x) { return H * Math.sqrt(Math.max(0, 1 - x * x)); };
      // the hollow follows its own rounded outline, so its edge is a clean curve; plain stone fills in around it
      m.patch(function (u, w) {
        var x = -cos(PI * u), b = bow(x), y = mix(lo + H - b, hi - H + b, w - 0.13 * sin(2 * PI * w)), h = Math.min(1, Math.min(y - lo, hi - y) / H), q = x * x + (1 - h) * (1 - h);
        return at(x, y, 0.6 * H * Math.sqrt(Math.max(0, 1 - q)));
      }, 20, 44);
      m.patch(function (u, w) { var x = -cos(PI * u); return at(x, mix(y0, lo + H - bow(x), w), 0); }, 20, 3);
      m.patch(function (u, w) { var x = -cos(PI * u); return at(x, mix(hi - H + bow(x), y1, w), 0); }, 20, 3);
      [-1, 1].forEach(function (e) {
        var x = function (u) { return e < 0 ? mix(-1 / F, -1, u) : mix(1, 1 / F, u); };
        m.patch(function (u, w) { return at(x(u), mix(y0, lo + H, w), 0); }, 2, 3);
        m.patch(function (u, w) { return at(x(u), ends(w - 0.13 * sin(2 * PI * w)), 0); }, 2, 44);
        m.patch(function (u, w) { return at(x(u), mix(hi - H, y1, w), 0); }, 2, 3);
      });
      m.lathe([0, 0, 0], bowl, 7, 14, function (r, y, f, w) { var u = (f * N - k) * 2 - 1; return r + 0.42 * PI * r / N * (Math.sqrt(Math.max(0, 1 - u * u * 0.96)) - 0.2) * Math.min(1, (1 - w) * 7 + 0.05); }, 'l', k / N, (k + 1) / N);
    }
    plain([[0.74, 0.575], [0.8, 0.578]], ''); plain(smooth([[0.8, 0.578], [0.825, 0.584], [0.8, 0.59]], 3), ''); plain([[0.2, 0.785], [0.16, 0.8]], '');
    plain(smooth([[0.16, 0.8], [0.15, 0.835], [0.24, 0.862]], 5)); plain([[0.24, 0.862], [0.36, 0.87]], ''); plain(smooth([[0.36, 0.87], [0.42, 0.89], [0.52, 0.915]], 4)); plain([[0.52, 0.915], [0.6, 0.92]], '');
    m.box([-0.6 * W, 0, -0.6 * W], [0.6 * W, 0.08, 0.6 * W], null, 0.06);
    if (!o.bare) { m.box([-0.27, -0.03, -0.27], [0.27, 0, 0.27], null, 0.07); m.box([-0.245, -1.1, -0.245], [0.245, -0.03, 0.245], null, 0.07); }
    var wall = new Mesh(); wall.patch(function (u, w) { return [mix(-3, 3, u), mix(-3, 3, w), -0.36]; }, 1, 1);
    return { mesh: m, wall: o.wall === false ? null : wall, near: o.view && 55, turns: o.turns !== false, fit: o.view ? { c: [0, o.bare ? 0.5 : 0.2, 0], r: o.bare ? 0.62 : 1, deep: 4 } : { c: [0.12, 0.15, -0.1], r: 1.15, deep: 4 }, sun: 1, start: { x: -0.9, y: 0.7 },
      cam: function (st, asp) { if (o.view) return { eye: [0, o.view.y, 60], dir: [0, 0, -1], f: 120 / o.view.h, shift: [0, 0] }; return { eye: [0.14, 0.5, 7], dir: unit([0, -0.012, -1]), f: asp > 1 ? 9.6 : 7.6, shift: [0, 0] }; } };
  };

  // models end
  /* ---------- drawing ---------- */
  var HEAD = '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2DShadow;\n';
  var SHADOW = 'uniform sampler2DShadow shadowMap;uniform mat4 S;uniform float texel,push;' +
    'float seen(vec3 w,vec3 n,float beyond){vec3 c=(S*vec4(w+n*push,1.)).xyz*.5+.5;if(any(lessThan(c,vec3(0.)))||any(greaterThan(c,vec3(1.))))return beyond;float r=0.;for(int i=-1;i<2;i++)for(int j=-1;j<2;j++)r+=texture(shadowMap,vec3(c.xy+vec2(i,j)*texel,c.z-.0004));return r/9.;}';
  var ATTR = 'layout(location=0) in vec3 p;layout(location=1) in vec3 n;layout(location=2) in float m;uniform mat4 M;';
  var SH = {
    depth: [ATTR + 'uniform mat4 S;void main(){gl_Position=S*M*vec4(p,1.);}', 'void main(){}'],
    // how much of the sky each point of the model can see: worked out once, in one small texture
    sky: [ATTR + SHADOW + 'uniform vec3 sun;uniform vec2 size;out float v;void main(){int i=gl_VertexID,w=int(size.x);gl_Position=vec4((vec2(i%w,i/w)+.5)/size*2.-1.,0.,1.);gl_PointSize=1.;v=max(dot(n,sun),0.)*seen(p,n,1.);}', 'in float v;out vec4 o;uniform float part;void main(){o=vec4(v*part);}'],
    main: [ATTR + 'uniform mat4 VP;uniform sampler2D sky;uniform float hull;uniform vec2 px;out vec3 w,q,g,gq;out float mat,ao;void main(){vec4 a=M*vec4(p,1.);w=a.xyz;q=p;g=mat3(M)*n;gq=n;mat=m;int i=gl_VertexID,W=textureSize(sky,0).x;ao=texelFetch(sky,ivec2(i%W,i/W),0).r;' +
      'gl_Position=VP*a;if(hull>0.){vec2 d=(VP*vec4(g,0.)).xy;gl_Position.xy+=normalize(d+1e-6)*px*hull*gl_Position.w;}}',
      SHADOW + 'in vec3 w,q,g,gq;in float mat,ao;out vec4 o;uniform vec3 sun,eye,paper;uniform float wipe,hull,dpr,dome,well,catcher,alpha,high;uniform vec2 fog;uniform vec3 pool;uniform vec4 hole;' +
      'const vec3 HI=vec3(246,243,234)/255.,MID=vec3(213,210,194)/255.,LO=vec3(128,130,110)/255.,SHADE=vec3(18,41,31)/255.,INK=vec3(20,24,15)/255.;' +
      'float ruled(float s,float t,float gap){float px=max(length(vec2(dFdx(s),dFdy(s))),1e-6),l=log2(gap*px),f=fract(l),P=exp2(floor(l)),k=s/P,i=floor(k+.5),d=abs(k-i)*P/px,odd=mod(abs(i),2.);float wd=t*gap*mix(1.,mix(1.5,0.,odd),f);return clamp(wd*.5+.5-d,0.,1.)*clamp(wd*2.,0.,1.);}' +
      'void main(){vec3 N=normalize(g);if(!gl_FrontFacing)N=-N;bool ink=gl_FragCoord.x<wipe;if(hull>0.){if(!ink)discard;o=vec4(INK,1.);return;}' +
      'float ndl=dot(N,sun),raw=seen(w,N,dome>0.?0.:1.),e;if(dome>0.){vec3 c=w;if(w.y>0.){vec3 v=normalize(w-eye);float k=dot(eye,v);c=eye+v*(sqrt(k*k-dot(eye,eye)+1.)-k);}float a=hole.x-length((c+sun*(hole.y-c.y)/sun.y).xz),b=hole.x-length((c+sun*(hole.y-.05-c.y)/sun.y).xz),d=min(a,b);raw*=clamp(d/max(fwidth(d),1e-5)+.5,0.,1.)*step(w.y,hole.y-.055);}e=max(fwidth(raw)*.75,.03);float lit=smoothstep(.5-e,.5+e,raw)*smoothstep(0.,max(fwidth(ndl)*1.5,.03),ndl);' +
      'if(catcher>0.){float a=1.-lit;o=vec4(SHADE*a,a);return;}' +
      'vec3 stone=mix(LO,MID,smoothstep(-.05,.3,ndl));stone=mix(stone,HI,smoothstep(high,1.02,ndl));vec3 dark;' +
      'if(dome>0.){vec3 a=pool-w,b=vec3(0.,hole.y,0.)-w,c=vec3(0.,-.95,0.)-w;float la=dot(a,a),lb=dot(b,b),k=max(dot(N,a)/sqrt(la+1e-4),0.)/(la*4.+.3)*.7+max(dot(N,b)/sqrt(lb),0.)/(lb+.25)*.34+max(dot(N,normalize(c)),0.)*.3;dark=mix(SHADE*.5,vec3(116,158,134)/255.,clamp(k*k*.7+k*.42,0.,1.));stone=mix(MID,HI,smoothstep(.1,.8,ndl))*vec3(1.02,1.01,.99);}' +
      'else if(well>0.){float up=N.y*.5+.5,in_=max(-dot(N.xz,w.xz)/max(length(w.xz),.01),0.),k=(pow(up,3.)*.85+in_*.26+.05)*exp(min(w.y,0.)*.16);dark=mix(SHADE*.55,vec3(120,160,137)/255.,clamp(k,0.,1.));}else{float back=max(dot(N,normalize(vec3(-sun.x,.35,-sun.z))),0.);dark=mix(SHADE*.72,vec3(58,92,75)/255.,clamp(ao*(.45+.35*N.y+.45*back),0.,1.));stone*=mix(.84,1.,smoothstep(.05,.5,ao));}' +
      'if(mat>.5&&mat<1.5){stone=mix(SHADE,vec3(70,104,86)/255.,smoothstep(.3,1.,ndl));dark=mix(SHADE*.45,SHADE*1.5,N.y*.5+.5);}' +
      'vec3 c=mix(dark,stone,lit);if(mat>1.5)c=HI;' +
      'if(fog.y<fog.x&&mat<1.5)c*=mix(vec3(1.),vec3(.12,.22,.17),smoothstep(fog.x,fog.y,w.y));' +
      'if(ink){bool flat_=abs(gq.y)>.9;float s=flat_?q.x-q.z:q.y,t=lit>.5?clamp((.62-ndl)*.55,0.,.34):mix(.66,.42,clamp(ao*1.5,0.,1.));float k=ruled(s,t,3.1*dpr);if(lit<.5)k=max(k,ruled((flat_?q.x+q.z:q.y+(q.x-q.z)*1.15),.2*(1.-smoothstep(.1,.45,ao)),3.1*dpr));c=mix(paper,INK,k);}' +
      'o=vec4(c,1.)*alpha;}'],
    line: ['layout(location=0) in vec3 p;uniform mat4 VP;uniform float near_;void main(){gl_Position=VP*vec4(p,1.);gl_Position.z-=near_*gl_Position.w;}', 'uniform float wipe,strength;out vec4 o;void main(){if(gl_FragCoord.x>=wipe)discard;o=vec4(vec3(20,24,15)/255.*strength,strength);}'],
    // the light in the air of the dome: one flat, hard-edged shaft
    shaft: ['uniform mat4 VP;uniform vec3 sun;uniform vec4 hole;uniform float len;void main(){int i=gl_VertexID;float t=float(i/2)/72.*6.2831853;vec3 a=vec3(hole.x*sin(t),hole.y,hole.x*cos(t));gl_Position=VP*vec4(i%2==0?a:a-sun*len,1.);}', 'out vec4 o;uniform float strength;void main(){o=vec4(vec3(246,243,234)/255.*strength,strength);}']
  };

  var mul = function (a, b) { var o = new Float32Array(16); for (var i = 0; i < 4; i++) for (var j = 0; j < 4; j++) for (var k = 0; k < 4; k++) o[j * 4 + i] += a[k * 4 + i] * b[j * 4 + k]; return o; };
  function look(eye, dir, up) { var z = unit([-dir[0], -dir[1], -dir[2]]), x = unit(cross(up, z)), y = cross(z, x); return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1]); }
  function lens(f, asp, shift, n, r) { var s = asp > 1 ? asp : 1; return new Float32Array([f / asp, 0, 0, 0, 0, f, 0, 0, shift[0], shift[1] * -1, (r + n) / (n - r), -1, 0, 0, 2 * r * n / (n - r), 0]); }
  function ortho(r, near, far) { return new Float32Array([1 / r, 0, 0, 0, 0, 1 / r, 0, 0, 0, 0, -2 / (far - near), 0, 0, 0, -(far + near) / (far - near), 1]); }
  function around(t) { var c = cos(t), s = sin(t); return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]); }

  function mount(el, options) {
    var T0 = performance.now(), d = MODELS[options.model](options), c = document.createElement('canvas'), gl = c.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'low-power' });
    if (!gl) return null;                                                                     // the still picture behind stays
    c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block'; c.setAttribute('aria-hidden', 'true'); el.appendChild(c);
    var prog = {}, tris = d.mesh.ix.length / 3, count = d.mesh.v.length / 7;
    Object.keys(SH).forEach(function (k) {
      if ((k === 'line' && !d.wipe) || (k === 'shaft' && !d.dome)) return;
      var p = gl.createProgram(), u = {};
      SH[k].forEach(function (s, i) { var o = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER); gl.shaderSource(o, HEAD + s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(k + ': ' + gl.getShaderInfoLog(o)); gl.attachShader(p, o); });
      gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(k + ': ' + gl.getProgramInfoLog(p));
      for (var i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { var a = gl.getActiveUniform(p, i); u[a.name] = [gl.getUniformLocation(p, a.name), a.type]; }
      prog[k] = { p: p, u: u };
    });
    var now_;
    function use(k, vals) { now_ = prog[k]; gl.useProgram(now_.p); set(vals); }
    function set(vals) { for (var k in vals) { var u = now_.u[k], v = vals[k]; if (!u) continue; if (u[1] === gl.FLOAT_MAT4) gl.uniformMatrix4fv(u[0], false, v); else if (u[1] === gl.FLOAT) gl.uniform1f(u[0], v); else if (u[1] === gl.FLOAT_VEC2) gl.uniform2fv(u[0], v); else if (u[1] === gl.FLOAT_VEC3) gl.uniform3fv(u[0], v); else if (u[1] === gl.FLOAT_VEC4) gl.uniform4fv(u[0], v); else gl.uniform1i(u[0], v); } }
    function vao(data, index, parts) {
      var a = gl.createVertexArray(), stride = parts.reduce(function (x, y) { return x + y; }, 0) * 4, off = 0; gl.bindVertexArray(a);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
      parts.forEach(function (n, i) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, stride, off); off += n * 4; });
      if (index) { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(index), gl.STATIC_DRAW); }
      gl.bindVertexArray(null); return { a: a, n: index ? index.length : data.length / parts[0] };
    }
    var body = vao(d.mesh.v, d.mesh.ix, [3, 3, 1]), wall = d.wall && vao(d.wall.v, d.wall.ix, [3, 3, 1]), lines = d.wipe && vao(d.mesh.ln, null, [3]), axes = d.wipe && vao(d.mesh.ax, null, [3]), empty = gl.createVertexArray();
    var hasWall = !!d.wall; d.mesh = d.wall = null;
    var solid = function (x, n) { gl.bindVertexArray(x.a); gl.drawElements(gl.TRIANGLES, n || x.n, gl.UNSIGNED_INT, 0); };

    // the shadow map
    var MAP = options.map || d.map || 2048, tex = gl.createTexture(), fb = gl.createFramebuffer();
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, MAP, MAP);
    [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]].forEach(function (s) { gl.texParameteri(gl.TEXTURE_2D, s[0], s[1]); });
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, tex, 0); gl.drawBuffers([gl.NONE]);
    gl.enable(gl.DEPTH_TEST);
    function cast(sun, fit, M) {
      var S = mul(ortho(fit.r, 0, fit.deep * 2), look(add(fit.c, sun, fit.deep), [-sun[0], -sun[1], -sun[2]], Math.abs(sun[1]) > 0.98 ? [0, 0, 1] : [0, 1, 0]));
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, MAP, MAP); gl.clear(gl.DEPTH_BUFFER_BIT); use('depth', { S: S, M: M });
      solid(body, d.casts); return S;
    }
    // the sky, once
    var SW = 512, SHt = Math.ceil(count / SW), sky = gl.createTexture(), id = around(0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, sky); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, SW, SHt); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    if (!d.dome) {
      var sf = gl.createFramebuffer(), RAYS = 96; gl.bindFramebuffer(gl.FRAMEBUFFER, sf); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, sky, 0); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      for (var i = 0; i < RAYS; i++) {
        var y = 1 - 2 * (i + 0.5) / RAYS, r = Math.sqrt(1 - y * y), a = i * 2.39996, s = [r * cos(a), y, r * sin(a)], S0 = cast(s, d.fit, id);
        gl.bindFramebuffer(gl.FRAMEBUFFER, sf); gl.viewport(0, 0, SW, SHt); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
        use('sky', { S: S0, M: id, sun: s, size: [SW, SHt], shadowMap: 0, texel: 1 / MAP, push: d.fit.r * 0.004, part: 4 / RAYS }); gl.bindVertexArray(body.a); gl.drawArrays(gl.POINTS, 0, count); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST);
      }
    }

    var st = { lx: d.start.x, ly: d.start.y, wipe: d.wipe ? 1.02 : 0, spin: 0 }, goal = { lx: 1, ly: 1, wipe: d.wipe ? (options.wipe || 0.46) : 0, spin: options.spin || 0 }, ease = 0.035, raf = 0, on = false, frames = 0, info = { model: options.model, triangles: tris, setup: 0, frames: 0 };
    function draw() {
      var w = c.width, h = c.height, asp = w / h, dpr = c.width / el.clientWidth, sun = d.dir ? d.dir(st.lx, st.ly) : unit([-(1 + (st.lx - 1) * d.sun), 1 + (st.ly - 1) * d.sun, 1]);
      var M = around(d.spin || d.turns ? st.spin : 0), fit = d.fit, pool = [0, 0, 0], hole = [0, 0, 0, 0], k = d.cam(st, asp);
      if (d.dome) {                                                                           // only the light through the eye matters, so the whole map is spent on it
        hole = [d.eye[0], d.eye[1], 0, 0]; var o = [0, d.eye[1], 0], b = dot(o, sun), t = b + Math.sqrt(b * b - dot(o, o) + 1); pool = add(o, sun, -t); if (pool[1] < 0) pool = add(o, sun, -Math.min(t, (o[1] + 1) / sun[1])); fit = { c: o, r: d.eye[0] * 1.06, deep: 2.4 };
      }
      var S = cast(sun, fit, M);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h);
      var wp = Math.round(st.wipe * w), g = d.sky || d.ground, bg = function (q, al) { gl.clearColor(q[0] / 255, q[1] / 255, q[2] / 255, al); };
      if (g) bg(g, 1); else gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      if (d.wipe && wp > 0) { gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, wp, h); bg(d.paper, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.disable(gl.SCISSOR_TEST); }
      var VP = mul(lens(k.f, asp, k.shift, d.near || (d.wipe ? 2 : hasWall ? 4 : 0.02), d.near ? 65 : d.wipe ? 40 : hasWall ? 12 : 14), look(k.eye, k.dir, k.up || [0, 1, 0]));
      var all = { VP: VP, M: M, S: S, sun: sun, eye: k.eye, shadowMap: 0, sky: 1, texel: 1 / MAP, push: fit.r * (d.dome ? 0.016 : 0.0022), px: [2 / w, 2 / h], dpr: dpr, wipe: wp, hull: 0, dome: d.dome ? 1 : 0, well: d.well ? 1 : 0, catcher: 0, alpha: 1, high: options.match ? 0.577 : 0.28, paper: (d.paper || [0, 0, 0]).map(function (x) { return x / 255; }), fog: d.fog || [0, 1], pool: pool, hole: hole };
      use('main', all);
      if (wall) { set({ catcher: 1 }); gl.depthMask(false); solid(wall); gl.depthMask(true); set({ catcher: 0 }); }
      if (d.wipe && wp > 0) { set({ hull: 1.1 * dpr }); gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT); solid(body); gl.disable(gl.CULL_FACE); set({ hull: 0 }); }
      solid(body);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
      if (d.wipe && wp > 0) { use('line', { VP: VP, near_: 0.0007, wipe: wp, strength: 0.85 }); gl.bindVertexArray(lines.a); gl.drawArrays(gl.LINES, 0, lines.n); gl.disable(gl.DEPTH_TEST); set({ strength: 0.3 }); gl.bindVertexArray(axes.a); gl.drawArrays(gl.LINES, 0, axes.n); gl.enable(gl.DEPTH_TEST); }
      if (d.dome) { gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); use('shaft', { VP: VP, sun: sun, hole: hole, len: 2.6, strength: 0.07 }); gl.bindVertexArray(empty); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 146); gl.disable(gl.CULL_FACE); }
      gl.depthMask(true); gl.disable(gl.BLEND); info.frames = ++frames; if (options.after) options.after(c);
    }
    var last = 0;
    function step(now) {
      raf = 0; if (!on) return; var far = 0, beats = clamp((now - last) / 16.7, 0.2, 3); last = now;       // the same pace on any screen, however often it refreshes
      for (var k in goal) { var e = 1 - Math.pow(1 - (k === 'spin' ? ease * 0.55 : ease), beats), x = goal[k] - st[k]; if (Math.abs(x) < 0.0006) st[k] = goal[k]; else { st[k] += x * e; far = 1; } }
      ease += (0.085 - ease) * 0.004 * beats; draw(); if (far) wake(); else last = 0;
    }
    function wake() { if (!raf && on) raf = requestAnimationFrame(step); }
    function size() { var r = Math.min(2, window.devicePixelRatio || 1), w = Math.round(el.clientWidth * r), h = Math.round(el.clientHeight * r); if (!w || !h || (c.width === w && c.height === h)) return; c.width = w; c.height = h; if (on) draw(); }
    // the cursor is the sun; on the drawing it also carries the edge of the sheet, on the stair it goes down, and it turns the urn
    function move(e) {
      if (e.pointerType === 'touch' && e.type === 'pointermove' && !e.isPrimary) return;
      var r = el.getBoundingClientRect(), x = clamp((e.clientX - r.left) / r.width, 0, 1), y = clamp((e.clientY - r.top) / r.height, 0, 1); ease = Math.max(ease, 0.07);
      goal.lx = hasWall ? clamp((0.5 - x) * 2.6, -1.3, 1.3) : 1 + (0.5 - x) * 1.7; goal.ly = clamp(0.85 - (y - 0.5) * 0.9, 0.4, 1.3);
      if (d.wipe) goal.wipe = clamp(x, 0.0, 1); if (d.turns) goal.spin = (options.spin || 0) + (x - 0.5) * 1.1; if (d.spin) goal.spin = (options.spin || 0) + (y - 0.5) * 2 * PI + (x - 0.5) * 0.6; wake();
    }
    function rest() { goal.lx = goal.ly = 1; goal.wipe = d.wipe ? (options.wipe || 0.46) : 0; if (!d.spin) goal.spin = options.spin || 0; wake(); }
    if (d.spin) st.spin = goal.spin - 2 * PI; if (d.turns) st.spin = goal.spin - 1.4;
    size(); gl.finish(); info.setup = Math.round(performance.now() - T0);
    if (options.follow === false) Object.assign(st, goal); else { el.addEventListener('pointermove', move, { passive: true }); el.addEventListener('pointerleave', rest); }
    if (options.lost) c.addEventListener('webglcontextlost', options.lost);
    var ro_ = new ResizeObserver(size); ro_.observe(el);
    var io = new IntersectionObserver(function (l) { on = l[l.length - 1].isIntersecting; if (on) { size(); wake(); } }); io.observe(el);
    var api = { info: info, canvas: c, size: size, light: function (x, y) { goal.lx = x; goal.ly = y; wake(); }, wipe: function (x) { goal.wipe = x; wake(); }, spin: function (x) { goal.spin = x; wake(); },
      still: function (over) { for (var k in goal) st[k] = goal[k]; Object.assign(st, over || {}); draw(); },
      stop: function () { on = false; if (options.lost) c.removeEventListener('webglcontextlost', options.lost); cancelAnimationFrame(raf); io.disconnect(); ro_.disconnect(); el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', rest); c.remove(); var x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } };
    return api;
  }
  window.StoneModels = { mount: mount, names: Object.keys(MODELS) };
})();
