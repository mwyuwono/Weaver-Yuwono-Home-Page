// Bulfinch's agent avatar: a flat green disc inside three flat rings.
// How the rings move shows what Bulfinch is doing. Red-orange at the rim shows only that there is a problem.
// pose() and sample() are pure functions of time, so the claim demo can be scrubbed; live() drives the same poses from real events.
const ORB = (function () {
  const R = 20,
    TIGHT = [1.152, 1.294, 1.42],
    WIDE = [1.294, 1.588, 1.885], // ring radii as multiples of the disc: tight at rest, wide when a person is needed
    ARC = 26.6; // the progress arc's radius
  const GREEN = [18, 76, 43],
    ON_DARK = [47, 128, 84],
    WASH = [143, 161, 147],
    CALM = [111, 199, 160],
    SIGNAL = [255, 74, 28];
  // Each ring lies on the ones outside it, so the tints add up toward the disc. The last figure is the soft light against the disc.
  const TINT = { calm: [0.09, 0.075, 0.055, 0.09], signal: [0.2, 0.1, 0.07, 0.26], dark: [0.13, 0.11, 0.09, 0.04] };
  const clamp = (x) => Math.max(0, Math.min(1, x)),
    mix = (a, b, p) => a + (b - a) * p,
    mix3 = (a, b, p) => a.map((x, i) => mix(x, b[i], p)),
    r3 = (x) => Math.round(x * 1000) / 1000,
    rgb = (c) => `rgb(${c.map(Math.round).join(',')})`;
  const io = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  // One beat: quick out, slow back. Rings answer in order, inside first.
  const beat = (t) =>
    t <= 0 || t >= 900 ? 0 : t < 150 ? Math.sin(((t / 150) * Math.PI) / 2) : Math.pow(1 - (t - 150) / 750, 2.2);
  const beats = (list, t, lag) => list.reduce((m, at) => Math.max(m, beat(t - at - lag)), 0);
  const cycle = (t, period, offs) => offs.map((o) => (((t - o) % period) + period) % period).map((d) => (t < 0 ? 0 : d));

  // heat: 0 green, 1 red-orange at the rim and in the rings. wide: 0 tight rings, 1 wide. o/s: ring strength and scale.
  // arc/done: the progress arc's strength and how much of it is drawn. still: a resting drawing, for marks.
  function pose(e, ms, now, still) {
    const p = { tone: 'calm', heat: 0, wide: 0, wash: e.tone === 'wash' ? 1 : 0, core: 1, s: [1, 1, 1], o: [1, 1, 1], arc: 0, done: 0, glow: 0.7 };
    const say = (amp, f) => {
      p.s = [0, 1, 2].map((i) => 1 + amp[i] * f(i * 75));
      p.core = 1 + 0.035 * f(0);
    };
    const hot = () => {
      p.tone = 'signal';
      p.heat = 1;
      p.wash = 0;
    };
    switch (e.state) {
      case 'standby': // the neutral drawing, still. Mark is this drawing
        if (e.tone === 'signal') hot();
        p.glow = 0;
        break;
      case 'reading': // one ripple for each line read
        p.wide = 0.15;
        if (!still) say([0.08, 0.13, 0.17], (l) => beats(e.beats || [], now, l));
        break;
      case 'thinking': // rings open; a slow ripple travels outward
        p.wide = 0.5;
        if (!still) {
          const f = (l) => Math.max(...cycle(ms, 2000, [150 + l * 2.6]).map(beat));
          say([0.06, 0.1, 0.14], f);
          p.o = [0, 1, 2].map((i) => 0.85 + 0.5 * f(i * 75));
        }
        break;
      case 'working': { // a thin arc closes as the work goes from start to finish
        const done = typeof e.progress === 'function' ? e.progress(now) : e.progress;
        p.arc = 1;
        p.done = clamp(done || 0);
        p.wide = 0.2;
        p.glow = 0.85;
        if (!still) p.s = [0, 1, 2].map((i) => 1 + [0.05, 0.08, 0.1][i] * beats(e.beats || [], now, i * 55));
        break;
      }
      case 'attention': // red-orange, wide rings, two beats and a rest
        hot();
        p.wide = 1;
        p.glow = 1;
        // calls: ask this many times, then wait quietly.
        if (!still && !(e.calls && ms - (e.after || 0) > e.calls * 2400)) {
          const f = (l) => Math.max(...cycle(ms - (e.after || 0), 2400, [l, 330 + l]).map(beat));
          say([0.1, 0.15, 0.2], f);
        }
        break;
      case 'settled': // one ripple, then still
        if (e.tone === 'signal') hot();
        p.glow = 0.35;
        if (!still) say([0.1, 0.2, 0.3], (l) => beat(ms - 120 - l));
        break;
    }
    return p;
  }
  function blend(a, b, v) {
    if (v >= 1) return b;
    const k = io(v),
      swap = a.tone !== b.tone;
    const n3 = (x, y) => x.map((q, i) => mix(q, y[i], k));
    return {
      tone: (k < 0.5 ? a : b).tone,
      heat: mix(a.heat, b.heat, k),
      wide: mix(a.wide, b.wide, k),
      wash: mix(a.wash, b.wash, k),
      core: mix(a.core, b.core, k),
      s: n3(a.s, b.s),
      o: n3(a.o, b.o),
      arc: mix(a.arc, b.arc, k),
      done: !b.arc ? a.done : !a.arc ? b.done : mix(a.done, b.done, k), // the arc keeps its length while it fades
      glow: mix(a.glow, b.glow, k) * (swap ? Math.abs(2 * k - 1) : 1), // a pool of light goes out before it changes color
    };
  }
  // track: [{ at, state, ... }] in time order. Each state blends from whatever was showing, so an interruption never jumps.
  function sample(track, now) {
    let i = 0,
      p;
    while (i < track.length - 1 && track[i + 1].at <= now) i++;
    let j = i;
    while (j > 0 && now - track[j].at < (track[j].blend || 420)) j--;
    p = pose(track[j], now - track[j].at, now);
    for (j++; j <= i; j++)
      p = blend(p, pose(track[j], now - track[j].at, now), clamp((now - track[j].at) / (track[j].blend || 420)));
    return p;
  }
  // Every attribute that a pose changes, as [part, attribute, value]. html() and paint() both draw from this list.
  function attrs(q, dark, boost) {
    const disc = mix3(dark ? ON_DARK : GREEN, WASH, q.wash),
      tint = rgb(mix3(dark ? CALM : disc, SIGNAL, q.heat)),
      a = mix3(TINT[dark ? 'dark' : 'calm'], TINT.signal, q.heat),
      r = [0, 1, 2].map((i) => R * mix(TIGHT[i], WIDE[i], q.wide) * q.s[i]),
      edge = (R * q.core) / r[0];
    const out = [];
    [0, 1, 2].forEach((i) => out.push(['h' + i, 'r', r3(r[i])], ['h' + i, 'fill', tint], ['h' + i, 'opacity', r3(clamp(a[i] * q.o[i] * boost))]));
    out.push(['g', 'r', r3(r[0])], ['g', 'opacity', r3(clamp(a[3] * q.o[0] * boost))], ['g0', 'offset', r3(clamp(edge))], ['g0', 'stop-color', tint], ['g1', 'stop-color', tint]);
    out.push(['b', 'r', r3(r[2] + 1.5)], ['c', 'r', r3(R * q.core)], ['c', 'fill', rgb(disc)], ['e', 'r', r3(R * q.core)]);
    // The red-orange starts outside the disc and closes in on it, so it grows from the rim.
    out.push(['eg', 'gradientTransform', `scale(${r3(q.core * (1 + 0.95 * (1 - q.heat)))})`], ['e', 'opacity', q.heat > 0.002 ? 1 : 0]);
    out.push(['a', 'opacity', r3(q.arc)], ['a', 'stroke', rgb(dark ? CALM : disc)], ['a', 'stroke-dasharray', `${r3(q.done)} 2`]);
    return out;
  }
  const RIM = [[0.55, 0], [0.63, 0.08], [0.71, 0.18], [0.78, 0.3], [0.86, 0.44], [0.94, 0.59], [1, 0.68]];
  let uid = 0;
  // size: the box in px; the disc is 40% of it. rim: a paper disc behind the rings that keeps them clear of what they pass over.
  // crop: draw only as far as the resting rings, so they fill the box. boost: stronger rings, for very small sizes.
  function html(size, p, opts) {
    const o = opts || {},
      id = (o.id || 'bo') + ++uid,
      boost = o.boost || 1,
      v = o.crop ? R * TIGHT[2] : 50,
      by = {};
    attrs(p || pose({ state: 'standby' }, 0, 0, true), o.dark, boost).forEach(([k, n, x]) => (by[k] = (by[k] || '') + ` ${n}="${x}"`));
    const part = (k) => ` data-k="${k}"${by[k] || ''}`;
    return (
      `<svg class="orb" data-orb="${id}" data-boost="${boost}"${o.dark ? ' data-dark' : ''} width="${size}" height="${size}" viewBox="${-v} ${-v} ${2 * v} ${2 * v}" aria-hidden="true" focusable="false" style="display:block; overflow:visible"><defs>` +
      `<radialGradient id="${id}g"><stop${part('g0')}></stop><stop offset="1" stop-opacity="0"${part('g1')}></stop></radialGradient>` +
      `<radialGradient id="${id}e" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="${R}"${part('eg')}>${RIM.map(([at, x]) => `<stop offset="${at}" stop-color="${rgb(SIGNAL)}" stop-opacity="${x}"></stop>`).join('')}</radialGradient></defs>` +
      (o.rim ? `<circle fill="#FCF9F2"${part('b')}></circle>` : '') +
      `<circle${part('h2')}></circle><circle${part('h1')}></circle><circle${part('h0')}></circle><circle fill="url(#${id}g)"${part('g')}></circle>` +
      `<circle r="${ARC}" fill="none" stroke-width="1.7" pathLength="1" transform="rotate(-90)"${part('a')}></circle>` +
      `<circle${part('c')}></circle><circle fill="url(#${id}e)"${part('e')}></circle></svg>`
    );
  }
  function paint(svg, q) {
    const k = svg.__orb || (svg.__orb = { el: {}, v: {} });
    attrs(q, svg.hasAttribute('data-dark'), +svg.dataset.boost || 1).forEach(([part, name, val]) => {
      const key = part + name;
      if (k.v[key] === val) return;
      k.v[key] = val;
      const e = part in k.el ? k.el[part] : (k.el[part] = svg.querySelector(`[data-k="${part}"]`));
      if (e) e.setAttribute(name, val);
    });
  }
  // For interfaces that run in real time: set(state) from the event itself. It draws only while something moves and is in view.
  function live(svg, first) {
    const RUN = { reading: 1, thinking: 1, attention: 1 };
    let track = [{ at: -1e4, state: 'standby', ...first }],
      raf = 0,
      seen = true,
      token = 0;
    const draw = (now) => {
      raf = 0;
      paint(svg, sample(track, now));
      wake(now);
    };
    const busy = (now) => {
      const e = track[track.length - 1];
      return (RUN[e.state] && !(e.calls && now - e.at > e.calls * 2400 + 600)) || e.busy || now - e.at < 1600;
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
      },
    };
  }
  return { pose, sample, html, paint, live };
})();
