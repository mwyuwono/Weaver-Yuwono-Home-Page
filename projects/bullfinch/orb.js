// Bullfinch's agent avatar: a small sphere lit from one side, with flat halos.
// How much of it is lit, which way it faces and how the halos move show what Bullfinch is doing. Color shows only whether there is a problem.
// pose() and sample() are pure functions of time, so the claim demo can be scrubbed; live() drives the same poses from real events.
const ORB = (function () {
  const R = 20,
    HALO = [27, 33.5, 39.5],
    REST = -45; // REST: light from the upper left, the 45-degree convention of the page's shadows
  const ALPHA = { calm: [0.46, 0.3, 0.18], signal: [0.34, 0.2, 0.11], wash: [0.3, 0.18, 0.1] };
  const TONE = { calm: ['#C9F0DC', '#6FC7A0'], signal: ['#FF8A5E', '#FF4A1C'], wash: ['#C6D2C8', '#8FA193'] };
  const clamp = (x) => Math.max(0, Math.min(1, x)),
    mix = (a, b, p) => a + (b - a) * p,
    r3 = (x) => Math.round(x * 1000) / 1000;
  const io = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  const turn = (a, b, p) => a + (((((b - a) % 360) + 540) % 360) - 180) * p;
  // One beat: quick out, slow back. Halos answer in order, inside first.
  const beat = (t) =>
    t <= 0 || t >= 900 ? 0 : t < 150 ? Math.sin(((t / 150) * Math.PI) / 2) : Math.pow(1 - (t - 150) / 750, 2.2);
  const beats = (list, t, lag) => list.reduce((m, at) => Math.max(m, beat(t - at - lag)), 0);
  const cycle = (t, period, offs) => offs.map((o) => (((t - o) % period) + period) % period).map((d) => (t < 0 ? 0 : d));

  // lit: 0 dark, 1 full. face: degrees clockwise from 12 o'clock. o/s: halo strength and scale. ring: a closed ring, only when a person is needed.
  function pose(e, ms, now, still) {
    const p = { tone: 'calm', lit: 0.5, face: REST, core: 1, s: [1, 1, 1], o: [1, 1, 1], ring: 0, rs: 1, glow: 0.7 };
    const say = (amp, f) => {
      p.s = [0, 1, 2].map((i) => 1 + amp[i] * f(i * 75));
      p.core = 1 + 0.035 * f(0);
    };
    if (e.face != null) p.face = typeof e.face === 'function' ? e.face(now) : e.face;
    switch (e.state) {
      case 'standby':
        p.tone = e.tone || 'calm';
        p.lit = 0.36;
        p.o = [0, 0, 0];
        p.s = [0.76, 0.62, 0.52];
        p.glow = 0;
        break;
      case 'reading': // half lit, facing the page; one ripple for each line read
        p.lit = 0.5;
        p.o = [1, 0.8, 0.55];
        if (!still) say([0.08, 0.13, 0.17], (l) => beats(e.beats || [], now, l));
        break;
      case 'thinking': // mostly lit; a slow ripple travels outward
        p.lit = 0.68;
        if (!still) {
          const f = (l) => Math.max(...cycle(ms, 2000, [150 + l * 2.6]).map(beat));
          say([0.06, 0.1, 0.14], f);
          p.o = [0, 1, 2].map((i) => 0.75 + 0.35 * f(i * 75));
        }
        break;
      case 'working': // half lit; the light turns as far as the work has gone, and the halos draw in
        p.lit = 0.5;
        p.o = [1.25, 1, 0];
        p.s = [0.95, 0.9, 0.7];
        p.glow = 0.85;
        if (!still) p.s = [0, 1, 2].map((i) => p.s[i] + [0.09, 0.12, 0][i] * beats(e.beats || [], now, i * 55));
        break;
      case 'attention': // full, ringed, two beats and a rest
        p.tone = 'signal';
        p.lit = 1;
        p.ring = 1;
        p.glow = 1;
        p.o = [1.15, 1, 0.9];
        // calls: ask this many times, then wait quietly.
        if (!still && !(e.calls && ms - (e.after || 0) > e.calls * 2400)) {
          const f = (l) => Math.max(...cycle(ms - (e.after || 0), 2400, [l, 330 + l]).map(beat));
          say([0.1, 0.15, 0.2], f);
          p.rs = 1 + 0.05 * f(0);
        }
        break;
      case 'settled':
        p.tone = e.tone || 'calm';
        p.lit = 1;
        p.o = [0.8, 0, 0];
        p.glow = 0.35;
        if (!still) {
          const f = (l) => beat(ms - 120 - l);
          say([0.1, 0.2, 0.3], f);
          p.o = [0.8, 0.9 * f(75), 0.7 * f(150)];
        }
        break;
    }
    return p;
  }
  function blend(a, b, v) {
    if (v >= 1) return b;
    const swap = a.tone !== b.tone,
      k = io(v),
      g = swap ? Math.abs(2 * k - 1) : 1,
      near = k < 0.5 ? a : b;
    const n3 = (x, y) => x.map((q, i) => mix(q, y[i], k));
    // A change of color passes through dark: the light goes out and comes back, so green and red never mix into brown.
    return {
      tone: near.tone,
      lit: swap ? near.lit * g : mix(a.lit, b.lit, k),
      face: turn(a.face, b.face, k),
      core: mix(a.core, b.core, k),
      s: n3(a.s, b.s),
      o: n3(a.o, b.o).map((x) => x * g),
      ring: mix(a.ring, b.ring, swap ? clamp(2 * k - 1) : k),
      rs: mix(a.rs, b.rs, k),
      glow: mix(a.glow, b.glow, k) * g,
    };
  }
  // track: [{ at, state, ... }] in time order. Each state blends from whatever was showing, so an interruption never jumps.
  function sample(track, now, still) {
    let i = 0,
      p;
    while (i < track.length - 1 && track[i + 1].at <= now) i++;
    let j = i;
    while (j > 0 && now - track[j].at < (track[j].blend || 420)) j--;
    p = pose(track[j], now - track[j].at, now, still);
    for (j++; j <= i; j++)
      p = blend(p, pose(track[j], now - track[j].at, now, still), clamp((now - track[j].at) / (track[j].blend || 420)));
    return p;
  }
  // The lit part of a sphere: half its outline, closed by an elliptical edge between light and shade.
  function lit(f, r) {
    if (f <= 0.004) return '';
    if (f >= 0.996) return `M${-r} 0A${r} ${r} 0 0 1 ${r} 0A${r} ${r} 0 0 1 ${-r} 0Z`;
    return `M${-r} 0A${r} ${r} 0 0 1 ${r} 0A${r} ${r3(Math.max(0.01, r * Math.abs(1 - 2 * f)))} 0 0 ${f > 0.5 ? 1 : 0} ${-r} 0Z`;
  }
  let uid = 0;
  // size: the box in px; the sphere is 40% of it. rim: a light edge that keeps the sphere clear of what it passes over.
  function html(size, p, opts) {
    const o = opts || {},
      id = (o.id || 'bo') + ++uid,
      q = p || pose({ state: 'standby' }, 0, 0, true),
      c = TONE[q.tone],
      a = ALPHA[q.tone];
    const grad = (t) =>
      `<radialGradient id="${id}${t}" gradientUnits="userSpaceOnUse" cx="0" cy="-11" r="27"><stop offset="0" stop-color="${TONE[t][0]}"></stop><stop offset=".72" stop-color="${TONE[t][1]}"></stop></radialGradient>`;
    return (
      `<svg class="orb" data-orb="${id}"${o.dark ? ' data-dark' : ''} width="${size}" height="${size}" viewBox="-50 -50 100 100" aria-hidden="true" focusable="false" style="display:block; overflow:visible"><defs>${Object.keys(TONE).map(grad).join('')}<radialGradient id="${id}b" gradientUnits="userSpaceOnUse" cx="0" cy="${R + 3}" r="24"><stop offset="0" stop-color="${o.dark ? '#365A4B' : '#2C5443'}"></stop><stop offset="1" stop-color="${o.dark ? '#1E3A2F' : '#12291F'}"></stop></radialGradient></defs>` +
      [2, 1, 'p', 0]
        .map((i) =>
          i === 'p'
            ? `<circle data-p r="31" fill="#FCF9F2" opacity="${r3(o.dark ? 0 : q.ring)}"></circle>`
            : `<circle data-h="${i}" r="${HALO[i]}" fill="${c[1]}" opacity="${r3(clamp(a[i] * q.o[i]))}" transform="scale(${r3(q.s[i])})"></circle>`,
        )
        .join('') +
      `<circle data-r r="31" fill="none" stroke="${TONE.signal[1]}" stroke-width="2.6" opacity="${r3(q.ring)}"></circle>` +
      `<g data-c transform="rotate(${r3(q.face)}) scale(${r3(q.core)})">${o.rim ? `<circle r="${R + 2.6}" fill="#FCF9F2"></circle>` : ''}<circle r="${R}" fill="url(#${id}b)"></circle><path data-l d="${lit(q.lit, R)}" fill="url(#${id}${q.tone})"></path></g></svg>`
    );
  }
  function paint(svg, q) {
    const k =
      svg.__orb ||
      (svg.__orb = {
        h: [0, 1, 2].map((i) => svg.querySelector(`[data-h="${i}"]`)),
        r: svg.querySelector('[data-r]'),
        p: svg.querySelector('[data-p]'),
        c: svg.querySelector('[data-c]'),
        l: svg.querySelector('[data-l]'),
        id: svg.dataset.orb,
        dark: svg.hasAttribute('data-dark'),
        v: {},
      });
    const set = (e, key, name, val) => {
      if (k.v[key] !== val) {
        k.v[key] = val;
        e.setAttribute(name, val);
      }
    };
    k.h.forEach((e, i) => {
      set(e, 'f' + i, 'fill', TONE[q.tone][1]);
      set(e, 'o' + i, 'opacity', r3(clamp(ALPHA[q.tone][i] * q.o[i])));
      set(e, 's' + i, 'transform', `scale(${r3(q.s[i])})`);
    });
    if (!k.dark) {
      set(k.p, 'po', 'opacity', r3(q.ring));
      set(k.p, 'ps', 'transform', `scale(${r3(q.rs)})`);
    }
    set(k.r, 'ro', 'opacity', r3(q.ring));
    set(k.r, 'rs', 'transform', `scale(${r3(q.rs)})`);
    set(k.c, 'ct', 'transform', `rotate(${r3(q.face)}) scale(${r3(q.core)})`);
    set(k.l, 'ld', 'd', lit(q.lit, R));
    set(k.l, 'lf', 'fill', `url(#${k.id}${q.tone})`);
  }
  // For interfaces that run in real time: set(state) from the event itself. It draws only while something moves, is in view and motion is allowed.
  function live(svg, first) {
    const still = matchMedia('(prefers-reduced-motion: reduce)'),
      RUN = { reading: 1, thinking: 1, attention: 1 };
    let track = [{ at: -1e4, state: 'standby', ...first }],
      raf = 0,
      seen = true,
      token = 0;
    const draw = (now) => {
      raf = 0;
      paint(svg, still.matches ? pose(track[track.length - 1], 0, now, true) : sample(track, now, false));
      wake(now);
    };
    const busy = (now) => {
      const e = track[track.length - 1];
      return !still.matches && ((RUN[e.state] && !(e.calls && now - e.at > e.calls * 2400 + 600)) || e.busy || now - e.at < 1600);
    };
    const wake = (now) => {
      if (!raf && seen && !document.hidden && busy(now)) raf = requestAnimationFrame(draw);
    };
    const show = () => {
      if (!raf && seen && !document.hidden) raf = requestAnimationFrame(draw);
    };
    const see = new IntersectionObserver((en) => {
      seen = en[en.length - 1].isIntersecting;
      show();
    });
    see.observe(svg);
    document.addEventListener('visibilitychange', show);
    still.addEventListener('change', show);
    show();
    // set() returns a ticket. finish(ticket, state) does nothing if a newer event has come since, so a late result cannot overwrite a newer one.
    const set = (state, more) => {
      track = track.slice(-3).concat({ at: performance.now(), state, ...more });
      svg.dataset.state = state;
      show();
      return ++token;
    };
    return {
      set,
      finish: (ticket, state, more) => ticket === token && !!set(state, more),
      get state() {
        return track[track.length - 1].state;
      },
      get running() {
        return !!raf;
      },
      stop() {
        cancelAnimationFrame(raf);
        see.disconnect();
        document.removeEventListener('visibilitychange', show);
        still.removeEventListener('change', show);
      },
    };
  }
  return { pose, sample, html, paint, live, REST };
})();
