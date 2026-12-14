/**
 * Quick Text figures that animate in place. Each scene takes its still and returns { steps, still, measure, render }.
 * render(ms) is a pure function of time, so a scene can be paused, scrubbed or replayed and always draws the same frame;
 * `still` is the moment shown to readers who prefer reduced motion. Add ?t=<ms> to the page address to freeze every scene.
 */
(function () {
  const clamp = (x) => Math.max(0, Math.min(1, x));
  const smooth = (x) => { const v = clamp(x); return v * v * (3 - 2 * v); };
  const out = (x) => 1 - (1 - clamp(x)) ** 3;
  const lerp = (a, b, k) => a + (b - a) * k;
  const bump = (x) => Math.sin(Math.PI * clamp(x));
  const mix = (a, b, k) => `color-mix(in srgb, ${b} ${(100 * k).toFixed(2)}%, ${a})`;

  // steps: [stable ID, name, milliseconds]. at(id) gives that step's progress from 0 to 1.
  function timeline(list) {
    let total = 0;
    const steps = list.map(([id, name, d]) => { const start = total; total += d; return { id, name, d, start }; });
    const find = (id) => steps.find((s) => s.id === id);
    return { steps, total, start: (id) => find(id).start, at: (id, ms) => clamp((ms - find(id).start) / find(id).d) };
  }

  const box = (el, frame) => {
    const a = el.getBoundingClientRect(), b = frame.getBoundingClientRect();
    return { l: a.left - b.left, t: a.top - b.top, w: a.width, h: a.height, x: a.left - b.left + a.width / 2, y: a.top - b.top + a.height / 2 };
  };
  const place = (el, x, y, scale = 1) => { el.style.transform = `translate(${x}px, ${y}px) scale(${scale})`; };

  const SCENES = {
    // Switch a phrase on once on the Mac, then use its code in Gemini in Chrome on the iPhone.
    sync(root) {
      const T = timeline([
        [138, 'Ready', 900], [264, 'Approach the switch', 750], [391, 'Click the switch', 240], [427, 'Switch turns on', 650],
        [513, 'iCloud carries the code', 1500], [685, 'Phone ready', 350], [749, 'Type xaudio', 1150], [872, 'Press space', 320],
        [956, 'Expand', 850], [207, 'Review', 2100], [316, 'Tap Send', 420], [480, 'Submit', 750], [571, 'Gemini answers', 2900], [693, 'Reset', 800]
      ]);
      const $ = (s) => root.querySelector(s);
      const toggle = $('.qt-switch i'), card = $('.qt-window'), phone = $('.qt-phone'), cloud = $('.qt-cloud svg'), token = $('.qt-token'), pointer = $('.qt-pointer'), touch = $('.qt-touch');
      const field = $('.qt-input__text'), code = $('.qt-input code'), full = $('.qt-input__full'), hint = $('.qt-input em'), key = $('.qt-input kbd'), send = $('.qt-send');
      const thread = $('.qt-thread'), talk = thread.firstElementChild, bars = [...root.querySelectorAll('.qt-answer i')];
      const CODE = 'xaudio';
      let size;
      return {
        ...T,
        still: T.start(207) + 1500,
        measure() { size = { line: hint.offsetHeight, full: full.offsetHeight, talk: talk.offsetHeight }; },
        render(ms) {
          const at = (id) => T.at(id, ms), back = at(693), keep = 1 - smooth(back), gone = 1 - smooth(back * 2);
          const on = smooth(at(427) * 1.6) * keep, go = at(513), open = smooth(at(956)), sub = smooth(at(480));
          toggle.style.setProperty('--on', on);

          // Pointer on the Mac
          const s = box(toggle, root), near = out(at(264)), em = parseFloat(getComputedStyle(root).fontSize);
          pointer.style.opacity = out(at(264) * 3) * (1 - smooth(at(427) * 1.5 - 0.5));
          place(pointer, s.x + em * 0.1 - em * 5 * (1 - near), s.y + em * 0.2 + em * 3 * (1 - near) ** 2, 1 - 0.14 * bump(at(391)));

          // The code travels from the card, behind the cloud, to the phone
          const a = box(card, root), b = box(phone, root), c = box(cloud, root), wide = b.l > a.l + a.w, w = token.offsetWidth, h = token.offsetHeight, k = smooth(go);
          const from = wide ? [a.l + a.w - w * 0.5, c.y] : [c.x, a.t + a.h], to = wide ? [b.l + w * 0.5, c.y] : [c.x, b.t];
          if (wide) { from[0] = a.l + a.w; to[0] = b.l; }
          // It fades into the cloud and out the other side
          token.style.opacity = smooth(go * 6) * smooth((1 - go) * 6) * smooth(Math.abs(k - 0.5) * 5 - 0.6);
          place(token, lerp(from[0], to[0], k) - w / 2, lerp(from[1], to[1], k) - h / 2);
          const pass = bump((go - 0.2) / 0.6) * (go > 0.2 && go < 0.8 ? 1 : 0);
          cloud.style.stroke = mix('var(--qt-soft)', 'var(--c)', pass);
          cloud.style.fill = mix('var(--qt-bg)', 'var(--c)', pass * 0.22);

          // Typing and expansion on the phone
          const n = Math.round(at(749) * CODE.length), press = at(872), empty = n ? smooth(sub * 2 - 1) : 1;
          code.textContent = CODE.slice(0, n);
          code.style.opacity = smooth(at(685) * 2) * (1 - smooth(at(956) * 3));
          full.style.opacity = smooth((at(956) - 0.3) / 0.6) * (1 - smooth(sub * 3));
          full.style.color = mix('var(--c)', 'var(--qt-ink)', smooth(at(207) * 2 - 0.2));
          hint.style.opacity = empty;
          field.style.height = `${size.line + (size.full - size.line) * open * (1 - sub)}px`;
          key.style.opacity = out(press * 3) * (1 - smooth(at(956) * 3));
          key.style.transform = `translateX(-50%) scale(${1 - 0.1 * bump(press)})`;
          const armed = (n ? 1 : 0) * smooth(at(749) * 6) * (1 - sub);
          send.style.background = mix('var(--qt-idle)', 'var(--qt-accent)', armed);
          send.style.color = mix('var(--qt-soft)', 'var(--qt-ink)', armed);
          send.style.transform = `scale(${1 - 0.12 * bump((at(316) - 0.4) / 0.6)})`;
          const d = box(send, root), tap = at(316);
          touch.style.opacity = 0.5 * out(tap * 3) * (1 - smooth(at(480) * 4));
          place(touch, d.x, d.y, 1.35 - 0.35 * out(tap * 1.6) + 0.5 * out(at(480) * 4));

          // The message joins the conversation and Gemini starts its answer
          thread.style.height = `${size.talk * sub * keep}px`;
          talk.style.opacity = smooth(sub * 1.6 - 0.6) * gone;
          bars.forEach((bar, i) => {
            bar.style.transform = `scaleX(${out((at(571) * 2900 - 250 - i * 380) / 700)})`;
            bar.style.opacity = 0.75 + 0.25 * Math.cos(ms / 260 - i * 0.9);
          });
        }
      };
    },

    // Fill in a phrase about an attached sketch, send it, and watch the sketch become the rendering.
    variables(root) {
      const T = timeline([
        [147, 'Ready', 1200], [283, 'Approach watercolor', 750], [359, 'Click watercolor', 240], [416, 'Choice fills in', 700],
        [674, 'Approach the blank', 650], [732, 'Click the blank', 240], [913, 'Type rolling countryside', 1400], [206, 'Read', 500],
        [687, 'Trace the shared variable', 1500], [371, 'Approach Send', 800], [498, 'Click Send', 240], [552, 'Submit', 450],
        [865, 'Rendering', 1300], [528, 'Watercolor washes in', 2000], [729, 'Pull back', 1900], [940, 'Hold the result', 3600], [894, 'Reset', 900]
      ]);
      const $ = (s) => root.querySelector(s), $$ = (s) => [...root.querySelectorAll(s)];
      const options = $$('.qt-choices > span'), slider = $('.qt-choices > i'), blank = $('.qt-blank'), caret = $('.qt-caret'), pointer = $('.qt-pointer'), send = $('.qt-send');
      const swaps = $$('[data-swap]'), settings = $$('[data-setting]'), shared = $$('[data-shared]'), status = $$('.qt-status > span');
      const sketch = $('.qt-plate img'), paint = $('.qt-paint'), sheen = $('.qt-sheen'), inset = $('.qt-inset');
      const SETTING = 'rolling countryside';
      // Puts the painted house exactly over the sketched one: scale, then shift as a share of the picture
      const ALIGN = { scale: 1.66, x: -31.5, y: -39.3 };
      let widths;
      return {
        ...T,
        still: T.start(940) + 1000,
        measure() {
          slider.style.left = `${options[0].offsetLeft}px`;
          slider.style.width = `${options[0].offsetWidth}px`;
          widths = swaps.map((s) => [...s.children].map((c) => c.getBoundingClientRect().width));
        },
        render(ms) {
          const at = (id) => T.at(id, ms), reset = smooth(at(894)), em = parseFloat(getComputedStyle(root).fontSize);
          const glow = (start, hold) => smooth(start * 4) * (1 - smooth(hold * 1.6 - 0.4));

          // Choice: the word rolls from its placeholder to the pick
          const pick = smooth(at(416)) * (1 - reset);
          slider.style.opacity = pick;
          options.forEach((o, j) => { o.style.color = mix('var(--qt-soft)', 'var(--qt-ink)', j ? 0 : pick); });
          swaps.forEach((s, n) => {
            s.style.width = `${lerp(widths[n][0], widths[n][1], pick) + parseFloat(getComputedStyle(s).paddingLeft) * 2}px`;
            [...s.children].forEach((c, j) => { const d = j - pick; c.style.opacity = smooth((1 - Math.abs(d)) * 1.5 - 0.4); c.style.transform = `translateY(${d * 1.1}em)`; });
          });
          swaps[1].style.setProperty('--lit', glow(at(416), at(674)));

          // Blank: typed in the field, repeated in the phrase and the prompt
          const back = at(894) > 0.5, text = back ? '' : SETTING.slice(0, Math.round(at(913) * SETTING.length));
          const shown = at(894) ? Math.abs(1 - 2 * at(894)) : 1, hint = text ? 0 : back ? shown : 1 - smooth(at(732) * 2 - 1);
          blank.textContent = text || '\u200b'; blank.style.opacity = shown;
          blank.previousElementSibling.style.opacity = hint;
          settings.forEach((s) => {
            s.lastElementChild.textContent = text || '\u200b'; s.lastElementChild.style.opacity = shown;
            s.firstElementChild.style.opacity = hint * 0.75;
          });
          settings[1].style.setProperty('--lit', glow(at(732), at(206)));
          const typing = at(732) > 0.5 && at(206) < 0.6, busy = at(913) > 0 && at(913) < 1;
          caret.style.opacity = typing ? (busy ? 1 : 0.5 + 0.5 * Math.cos(ms / 140)) : 0;
          shared.forEach((s) => s.style.setProperty('--lit', bump(at(687)) ** 0.5));

          // Submit
          const armed = smooth(at(206) * 2) * (1 - smooth(at(552)));
          send.style.background = mix('var(--qt-idle)', 'var(--qt-accent)', armed);
          send.style.color = mix('var(--qt-soft)', 'var(--qt-ink)', armed);
          send.style.transform = `scale(${1 - 0.12 * bump(at(498))})`;
          const wait = smooth(at(552)), done = smooth(at(528) * 3 - 2);
          status[0].style.opacity = Math.max(1 - smooth(wait * 2), smooth(reset * 2 - 1));
          status[1].style.opacity = smooth(wait * 2 - 1) * (1 - smooth(done * 2));
          status[2].style.opacity = smooth(done * 2 - 1) * (1 - smooth(reset * 2));

          // The painting washes in over the sketch, aligned to it, then the view pulls back to the whole scene
          const wash = at(528), far = smooth(at(729));
          sketch.style.opacity = 1 - 0.3 * wait * (1 - reset);
          sheen.style.opacity = bump(at(865));
          sheen.style.transform = `translateX(${lerp(-100, 100, (at(865) * 2) % 1.0001)}%)`;
          paint.style.setProperty('--wash', `${lerp(-30, 102, lerp(wash, smooth(wash), 0.5))}%`);
          paint.style.opacity = wash ? 1 - reset : 0;
          paint.style.transform = `translate(${ALIGN.x * (1 - far)}%, ${ALIGN.y * (1 - far)}%) scale(${lerp(ALIGN.scale, 1, far)})`;
          const tuck = out(at(729) * 2 - 1) * (1 - smooth(reset * 2));
          inset.style.opacity = tuck;
          inset.style.transform = `translateY(${(1 - tuck) * 0.6}em)`;

          const stops = [[283, 359, options[0], 0.6], [674, 732, blank.parentNode, 0.72], [371, 498, send, 0.55]].map(([go, hit, el, u]) => ({ k: smooth(at(go)), hit: at(hit), b: box(el, root), u }));
          let x = stops[0].b.x - em, y = stops[0].b.y - em * 6;
          stops.forEach(({ k, b, u }) => { x = lerp(x, b.l + b.w * u, k); y = lerp(y, b.y + em * 0.15, k); });
          pointer.style.opacity = out(at(283) * 3) * (1 - smooth(at(865) * 4));
          place(pointer, x, y, 1 - 0.14 * stops.reduce((m, s) => m + bump(s.hit), 0));
        }
      };
    }
  };

  function play(name, root, calm) {
    const scene = SCENES[name](root);
    const frozen = new URLSearchParams(location.search).get('t');
    let ms = 0, last = null, id = 0;
    const draw = () => { scene.render(ms); root.dataset.step = scene.steps.findLast((s) => ms >= s.start).id; };
    const tick = (now) => {
      if (last !== null) ms = (ms + Math.min(now - last, 100)) % scene.total;
      last = now; draw(); id = requestAnimationFrame(tick);
    };
    const stop = () => { cancelAnimationFrame(id); id = 0; last = null; };
    document.fonts.ready.then(() => {
      scene.measure();
      if (frozen !== null) ms = clamp(Number(frozen) / scene.total) * (scene.total - 1);
      else if (calm) ms = scene.still;
      draw();
      new ResizeObserver(() => { scene.measure(); draw(); }).observe(root);
      if (calm || frozen !== null) return;
      new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) stop(); else if (!id) id = requestAnimationFrame(tick);
      }, { threshold: 0.35 }).observe(root);
    });
    root.scene = { ...scene, seek(v) { stop(); ms = v; draw(); } };
  }

  window.QT_SCENES = { has: (name) => name in SCENES, play };
})();
