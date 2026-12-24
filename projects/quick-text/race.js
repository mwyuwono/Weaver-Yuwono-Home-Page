/* Quick Text race: the same prompt typed by hand and with a shortcut, side by side.
   QuickTextRace.mount(element, options) runs it; .html(options) gives the finished frame as markup, for pages without scripts;
   .metrics(options) gives the numbers. Styles: race.css. Tests and a page to try settings on: tools/quick-text-race/.
   Every frame is drawn from one number, the elapsed time, so the two rows cannot drift apart. */
(function (root) {
  const DEFAULTS = {
    fullPrompt:
      'I’ll proceed in a new chat. Prepare a handoff file in the project\'s working directory (or scratchpad). Include: objective, status, decisions, and next steps.\n\n' +
      'Reply with a resume prompt inside a code block containing the file path and instructions to execute.',
    typedPrefix: 'I’ll proceed in a new chat. ', // typed by hand before the shortcut; '' expands from the first character
    shortcutTrigger: ';handoff',
    baselineWpm: 45,
    triggerPauseMs: 250, // simulated
    playbackSpeed: 2.5,
    contrastExtraSec: 5, // simulated seconds the top row keeps typing after Quick Text has finished
    finishMode: 'holdAndLoop', // or 'runToEnd'
    showControls: true,
    showTimers: true,
    caption: { index: '03', title: 'See how fast your prompts flow' } // false for none; the line under it is worked out
  };
  // Wall-clock milliseconds, not affected by playbackSpeed
  const IDLE = 500, WASH = 550, POUR = 300, HOLD = 2500, FADE = 250, CLOSE = 400, MAX_FRAME = 100;
  const CHARS_PER_WORD = 5, JITTER = 0.15;

  const settings = (options) => {
    const c = { ...DEFAULTS, ...options };
    if (c.typedPrefix && !c.fullPrompt.startsWith(c.typedPrefix)) {
      if (root.console) root.console.warn('QuickTextRace: typedPrefix does not begin fullPrompt, so the shortcut expands from the first character.');
      c.typedPrefix = '';
    }
    return c;
  };

  function metrics(options) {
    const c = settings(options), standardWords = c.fullPrompt.length / CHARS_PER_WORD, baselineCharsPerSec = (c.baselineWpm * CHARS_PER_WORD) / 60;
    const quickTextTypedChars = c.typedPrefix.length + c.shortcutTrigger.length;
    const quickTextDurationSec = quickTextTypedChars / baselineCharsPerSec + c.triggerPauseMs / 1000;
    const quickTextWpm = Math.round(standardWords / (quickTextDurationSec / 60));
    return {
      characters: c.fullPrompt.length, standardWords, baselineCharsPerSec, quickTextTypedChars, quickTextDurationSec, quickTextWpm,
      typingDurationSec: c.fullPrompt.length / baselineCharsPerSec,
      speedMultiplier: (quickTextWpm / c.baselineWpm).toFixed(1)
    };
  }

  // When each key lands. Keys move around their even beat instead of adding up uneven gaps, so the average never drifts;
  // the shortcut's last key and the prompt's last key land exactly on it.
  function keyTime(i, m) {
    if (i <= 0) return 0;
    const n = Math.sin(i * 127.1) * 43758.5453, off = i === m.quickTextTypedChars || i === m.characters ? 0 : (n - Math.floor(n) - 0.5) * JITTER;
    return (i + off) / m.baselineCharsPerSec;
  }
  function keysBy(sec, m) {
    let i = Math.max(0, Math.floor(sec * m.baselineCharsPerSec) - 1);
    while (i < m.characters + m.quickTextTypedChars && keyTime(i + 1, m) <= sec + 1e-9) i++;
    return i;
  }

  function timeline(c, m) {
    const quick = m.quickTextDurationSec, all = Math.max(m.typingDurationSec, quick);
    const simEnd = c.finishMode === 'runToEnd' ? all : Math.min(all, quick + c.contrastExtraSec);
    const run = IDLE + (simEnd / c.playbackSpeed) * 1000;
    return { simEnd, run, hold: run + HOLD, total: run + HOLD + FADE + CLOSE };
  }

  const ease = (x) => x * x * (3 - 2 * x), part = (x) => Math.min(1, Math.max(0, x));
  // Everything on screen at wall time t
  function frame(t, c, m, line) {
    const sim = Math.min(line.simEnd, Math.max(0, ((t - IDLE) / 1000) * c.playbackSpeed)), quick = m.quickTextDurationSec, typed = quick - c.triggerPauseMs / 1000;
    const done = t >= IDLE && sim >= quick - 1e-9, since = done ? t - IDLE - (quick / c.playbackSpeed) * 1000 : 0;
    const typing = Math.min(m.characters, keysBy(sim, m)), typedKeys = Math.min(m.quickTextTypedChars, keysBy(sim, m)), wash = done ? Math.max(0, 1 - since / WASH) : 0, pour = done ? part(since / POUR) : 0;
    return {
      phase: t < IDLE ? 'idle' : !done ? (sim >= typed - 1e-9 ? 'beat' : 'type') : t < line.run ? 'contrast' : t < line.hold ? 'hold' : 'fade',
      typing, quick: typedKeys, done,
      // How far the Quick Text window has opened. It leads the phrase pouring in, so the words never pass its edge, and closes once they have faded.
      open: t > line.hold ? 1 - ease(part((t - line.hold - FADE) / CLOSE)) : 1 - Math.pow(1 - pour, 3), pour: done ? pour : 1,
      // characters in each window; Quick Text's climbs while the phrase pours in
      typingCount: typing, quickCount: done ? Math.round(typedKeys + (m.characters - typedKeys) * pour) : typedKeys,
      beat: done || !c.triggerPauseMs ? 0 : Math.min(1, Math.max(0, (sim - typed) / (c.triggerPauseMs / 1000))),
      wash,
      opacity: t < IDLE ? Math.min(1, t / 200) : t > line.hold ? Math.max(0, 1 - (t - line.hold) / FADE) : 1,
      typingSec: Math.min(sim, m.typingDurationSec), quickSec: Math.min(sim, quick)
    };
  }

  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const lines = (s) => s.split('\n').map((l) => l && `<span>${esc(l)}</span>`).join('\n');   // one per line, so the dark ground skips blank ones
  const secs = (s) => `${(Math.round(s * 10 + 1e-6) / 10).toFixed(1)}s`;
  const num = (n) => n.toLocaleString('en-US');
  const icon = (d, solid) => `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="${d}"${solid ? ' fill="currentColor"' : ' fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"'}/></svg>`;
  const ICON = {
    play: icon('M5 3.2v9.6l7.6-4.8z', true),
    pause: icon('M5.6 3.6v8.8M10.4 3.6v8.8'),
    replay: icon('M3.2 8a4.8 4.8 0 1 0 1.5-3.5M4.4 1.9v2.8h2.8'),
    check: icon('M3.4 8.4l3 3 6.2-6.6')
  };

  const summary = (c, m) =>
    `The same ${num(m.characters)}-character prompt written two ways. Typed by hand: ${num(c.baselineWpm)} words per minute. With the Quick Text shortcut ${c.shortcutTrigger}: ${num(m.quickTextWpm)} words per minute, ${m.speedMultiplier} times faster.`;

  function markup(c, m, f) {
    // Unseen words hold each row's height from the first frame, so nothing on the page moves: for typing, what it will have typed when the round ends
    // (to the end of its last word); for Quick Text, the whole prompt. Quick Text's window starts at the typing window's height and opens inside its row.
    const clock = c.showTimers ? '<span class="qtr-room"></span>' : '', last = finished(c, m).typing, word = c.fullPrompt.slice(last).search(/\s|$/);
    const ghost = (words) => `<div class="qtr-hold"><div>${esc(words)}${clock}</div><div>${esc(c.typedPrefix + c.shortcutTrigger)}</div></div>`;
    const row = (kind, name, count, wpm, pill, live, sec, tag) => `<div class="qtr-row qtr-${kind}">${ghost(kind === 'quick' ? c.fullPrompt : c.fullPrompt.slice(0, last + word))}<div class="qtr-win">${kind === 'quick' ? '<span class="qtr-halo"><i></i><span><i></i></span></span>' : ''}
<div class="qtr-tile"><span class="qtr-who">${name}</span><span class="qtr-count"><b data-r="${kind}Count">${num(count)}</b> <span>characters</span></span><span class="qtr-rate">${num(wpm)} wpm</span>${pill}</div>
<div class="qtr-pane"><div class="qtr-live">${live}</div>${c.showTimers ? `<span class="qtr-clock">${tag}<span data-r="${kind}Sec">${secs(sec)}</span></span>` : ''}</div>
</div></div>`;
    const caret = '<span class="qtr-caret"></span>', p = c.fullPrompt, cap = c.caption;
    return `<div class="qtr-in">
<div class="qtr-card" aria-hidden="true">
${row('typing', 'Typing', f.typingCount, c.baselineWpm, '', `<span data-r="shown">${esc(p.slice(0, f.typing))}</span>${caret}<span class="qtr-rest" data-r="rest">${esc(p.slice(f.typing))}</span>`, f.typingSec, '')}
${row('quick', 'Quick Text', f.quickCount, m.quickTextWpm, `<span class="qtr-pill">${m.speedMultiplier}× faster</span>`,
  `<span data-r="lead">${esc(c.typedPrefix)}</span><span class="qtr-key" data-r="key"></span><span class="qtr-new" data-r="new">${lines(p.slice(c.typedPrefix.length))}</span>${caret}`, f.quickSec, `<span class="qtr-tag">${ICON.check}Expanded</span>`)}
</div>
${cap || c.showControls ? `<div class="qtr-foot">${cap ? `<div class="qtr-cap">${cap.index ? `<small>${esc(cap.index)}</small>` : ''}${cap.title ? `<b>${esc(cap.title)}</b>` : ''}<span><em>${num(m.quickTextWpm)} wpm</em> with Quick Text versus ${num(c.baselineWpm)} typing</span></div>` : ''}${
    c.showControls ? `<div class="qtr-ctl"><button type="button" data-r="replay" aria-label="Replay">${ICON.replay}</button><button type="button" data-r="toggle" aria-label="Play">${ICON.play}</button></div>` : ''}</div>` : ''}
</div>`;
  }

  const finished = (c, m) => { const line = timeline(c, m); return frame(line.run, c, m, line); };
  // The whole element, resting on the finished comparison
  function html(options) {
    const c = settings(options), m = metrics(c);
    return `<div class="qtr" role="group" aria-label="${esc(summary(c, m))}" data-phase="hold" data-options="${esc(JSON.stringify(options || {}))}">${markup(c, m, finished(c, m))}</div>`;
  }

  function mount(el, options) {
    let c, m, line, parts, last = {}, t = 0, raf = 0, prev = 0, paused = false, seen = false, begun = false;
    const calm = root.matchMedia('(prefers-reduced-motion: reduce)');
    let given = options || JSON.parse(el.getAttribute('data-options') || '{}');

    const write = (key, value, how) => { if (last[key] !== value) { last[key] = value; how(value); } };
    const text = (name, value) => { if (parts[name]) write(name, value, (v) => { parts[name].textContent = v; }); };
    function draw() {
      const f = frame(t, c, m, line), p = c.fullPrompt, seed = c.typedPrefix + c.shortcutTrigger;
      write('phase', f.phase, (v) => el.setAttribute('data-phase', v));
      text('shown', p.slice(0, f.typing)); text('rest', p.slice(f.typing));
      text('lead', f.done ? c.typedPrefix : seed.slice(0, Math.min(f.quick, c.typedPrefix.length)));
      text('key', f.done ? '' : seed.slice(c.typedPrefix.length, f.quick));
      write('new', f.done ? p.slice(c.typedPrefix.length) : '', (v) => { parts.new.innerHTML = lines(v); });
      text('typingCount', num(f.typingCount)); text('quickCount', num(f.quickCount));
      text('typingSec', secs(f.typingSec)); text('quickSec', secs(f.quickSec));
      [['beat', Math.sin(f.beat * Math.PI)], ['heat', f.beat], ['wash', f.wash], ['pour', f.pour], ['open', f.open], ['opacity', f.opacity]].forEach(([k, v]) => write(k, v.toFixed(3), (x) => el.style.setProperty(`--qtr-${k}`, x)));
    }
    const running = () => !!raf;
    function label() {
      if (!parts.toggle) return;
      const on = !paused && begun;
      parts.toggle.innerHTML = on ? ICON.pause : ICON.play;
      parts.toggle.setAttribute('aria-label', on ? 'Pause' : 'Play');
      el.toggleAttribute('data-paused', paused);
    }
    function stop() { cancelAnimationFrame(raf); raf = 0; }
    function tick(now) {
      t += Math.min(MAX_FRAME, Math.max(0, now - prev)); prev = now;
      // Out of view, or when the visitor asks for less motion, the round ends on the finished comparison
      if (t >= line.hold && (calm.matches || !seen)) { t = line.hold; stop(); draw(); if (calm.matches) paused = true; label(); return; }
      if (t >= line.total) t %= line.total;
      draw(); raf = requestAnimationFrame(tick);
    }
    function go() { if (!running() && !paused) { begun = true; prev = performance.now(); raf = requestAnimationFrame(tick); } label(); }

    const api = {
      play() { paused = false; if (calm.matches && t >= line.run) t = 0; go(); },
      pause() { paused = true; stop(); label(); },
      replay() { t = frame(t, c, m, line).open ? Math.max(t, line.hold) : 0; draw(); paused = false; go(); },   // an open window closes first
      seek(ms) { t = Math.max(0, Math.min(line.total, ms)); draw(); },
      update(next) { given = { ...given, ...next }; build(); t = 0; draw(); label(); return api.metrics; },
      destroy() { stop(); eye.disconnect(); sized.disconnect(); calm.removeEventListener('change', still); el.removeEventListener('click', press); el.innerHTML = ''; },
      get metrics() { return { ...m }; }, get timeline() { return { idle: IDLE, ...line }; }, get time() { return t; }, get running() { return running(); }
    };
    function build() {
      c = settings(given); m = metrics(c); line = timeline(c, m); last = {};
      el.classList.add('qtr'); el.setAttribute('role', 'group'); el.setAttribute('aria-label', summary(c, m));
      el.innerHTML = markup(c, m, finished(c, m));
      sized.disconnect(); sized.observe(el.querySelector('.qtr-typing'));
      parts = {}; el.querySelectorAll('[data-r]').forEach((n) => { parts[n.getAttribute('data-r')] = n; });
    }
    function press(e) {
      const b = e.target.closest('button[data-r]'); if (!b) return;
      if (b === parts.replay) api.replay(); else if (paused || !begun) api.play(); else api.pause();
    }
    function still() { if (calm.matches) { stop(); t = line.run; paused = true; } else { paused = false; if (seen) go(); } draw(); label(); }

    const sized = new ResizeObserver((list) => { el.style.setProperty('--qtr-low', `${list[0].target.offsetHeight}px`); });
    build(); t = calm.matches ? line.run : line.hold; paused = calm.matches; draw(); label();
    el.addEventListener('click', press); calm.addEventListener('change', still);
    const eye = new IntersectionObserver((list) => { seen = list[list.length - 1].intersectionRatio >= 0.45; if (seen) go(); }, { threshold: [0, 0.45] });
    eye.observe(el);
    return api;
  }

  const api = { DEFAULTS, metrics, html, mount, keyTime: (i, options) => keyTime(i, metrics(options)), frameAt: (t, options) => { const c = settings(options), m = metrics(c); return frame(t, c, m, timeline(c, m)); }, timeline: (options) => { const c = settings(options); return { idle: IDLE, ...timeline(c, metrics(c)) }; } };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.QuickTextRace = api;
})(typeof window === 'object' ? window : globalThis);
