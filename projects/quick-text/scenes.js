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
        [138, 'Ready', 460], [245, 'Write the phrase', 4200], [264, 'Approach the switch', 700],
        [391, 'Click the switch', 240], [427, 'Switch turns on', 1600], [513, 'Sync via iCloud', 5000],
        [685, 'Reveal iPhone', 1900], [749, 'Type xaudio', 1030], [872, 'Press space', 320],
        [956, 'Expand', 650], [207, 'Review', 1550], [316, 'Tap Send', 350], [480, 'Submit', 620],
        [571, 'Generate audio', 1250], [832, 'Show audio file', 850], [659, 'Tap Play', 330],
        [943, 'Play silently', 3800], [693, 'Reset', 800]
      ]);
      const $ = (s) => root.querySelector(s);
      const devices = [...root.querySelectorAll('.qt-devices > div')];
      // Captions share the playback clock, including reverse seeks and the loop seam.
      const captions = [
        [138, 'Create a shortcut in Quick Text on your Mac.'],
        [264, 'Turn on Sync to add it to Apple’s built-in Text Replacement.'],
        [513, 'iCloud syncs your shortcut across your Apple devices.'],
        [685, 'Use it on any iOS device, in any app that supports Text Replacement.'],
        [872, 'Press space to expand <code data-n="3">xaudio</code> into the full prompt.'],
        [316, 'Send the prompt to Gemini to create an audio essay.'],
        [832, 'Tap Play to listen to the article.']
      ].map(([id, text]) => {
        const el = document.createElement('p');
        el.innerHTML = text;
        $('.qt-captions').append(el);
        return { el, start: T.start(id) };
      });
      const toggle = $('.qt-switch i'), mac = $('.qt-mac'), phone = $('.qt-handset'), cloud = $('.qt-cloud');
      const pointer = $('.qt-pointer'), touch = $('.qt-touch'), progress = $('.qt-track i');
      const copy = $('.qt-mac .qt-read span'), cursor = $('.qt-mac .qt-read i'), phrase = copy.textContent;
      // Leave the trailing text in flow so words never jump between lines while being typed.
      const tail = document.createElement('span');
      tail.style.visibility = 'hidden';
      cursor.after(tail);
      let sum = 0;
      const beats = Array.from(phrase, (letter, i) => sum += 1 + .32 * Math.sin(i * 37) + (letter === ' ' ? .6 : /[.,]/.test(letter) ? 4 : 0));
      const field = $('.qt-input__text'), code = $('.qt-input code'), full = $('.qt-input__full'), hint = $('.qt-input em'), key = $('.qt-input kbd'), send = $('.qt-send');
      const site = $('.qt-site'), sheet = $('.qt-sheet');
      const thread = $('.qt-thread'), talk = thread.firstElementChild, answer = $('.qt-answer');
      const player = $('.qt-player'), play = $('.qt-play'), wait = $('.qt-wait'), clock = $('.qt-recording small span');
      const bars = Array.from({ length: 42 }, (_, i) => {
        const bar = document.createElement('i');
        bar.style.height = 18 + 74 * Math.abs(Math.sin(i * 3.62) * Math.cos(i * .18)) + '%';
        $('.qt-wave').append(bar);
        return bar;
      });
      const CODE = $('.qt-mac code').textContent;
      let size;
      return {
        ...T,
        still: T.start(659),
        measure() { size = { line: hint.offsetHeight, full: full.offsetHeight, talk: talk.offsetHeight, answer: answer.offsetHeight }; },
        render(ms) {
          const at = (id) => T.at(id, ms), reset = smooth(at(693)), keep = 1 - reset;
          const sync = at(513), leave = smooth(sync * 10), enter = out(at(685));
          captions.forEach(({ el, start }, i) => {
            const end = captions[i + 1]?.start ?? T.start(693);
            const show = i ? out((ms - start) / 310) : 1;
            const hide = smooth((ms - end + 180) / 180);
            el.style.opacity = show * (1 - hide) + (i ? 0 : reset);
            el.style.transform = 'translateY(' + (.35 * (1 - show - hide + (i ? 0 : reset))) + 'em)';
          });
          const open = smooth(at(956)), sub = smooth(at(480));
          const count = reset ? 0 : beats.filter(t => t <= at(245) * sum).length;
          copy.textContent = phrase.slice(0, count);
          tail.textContent = phrase.slice(count);
          cursor.style.opacity = Math.max(1 - smooth(at(264) * 2), reset);
          mac.style.opacity = 1 - leave + reset;
          mac.style.transform = 'translateY(' + (-1.5 * leave * keep) + 'em) scale(' + (1 - .08 * leave * keep) + ')';
          toggle.style.setProperty('--on', smooth(at(427) * 1.6) * keep);
          cloud.style.opacity = smooth((sync - .08) / .10) * (1 - smooth(at(685) * 2.7));
          cloud.style.transform = 'translateY(' + (1 - out((sync - .08) / .1) - smooth(at(685)) * 2) + 'em)';
          const loaded = clamp((sync - .17) / .67);
          progress.style.transform = 'scaleX(' + loaded + ')';
          devices.forEach((device, i) => {
            const k = clamp((loaded - (.09 + i * .255)) / .135);
            const scale = .76 + .24 * out(k) + .065 * bump(k);
            device.style.opacity = smooth(k * 1.7);
            device.style.transform = 'translateY(' + (1 - out(k)) + 'em) scale(' + scale + ')';
          });
          phone.style.opacity = smooth(at(685) * 2.2 - .6) * (1 - smooth(at(693) * 1.6));
          phone.style.transform = 'translateY(' + (4 * (1 - enter) + reset) + 'em) scale(' + (1 - .08 * (1 - enter)) + ')';

          // Pointer on the Mac
          const s = box(toggle, root), near = out(at(264)), em = parseFloat(getComputedStyle(root).fontSize);
          pointer.style.opacity = out(at(264) * 3) * (1 - smooth(at(427) * 1.5 - 0.5));
          place(pointer, s.x + em * 0.1 - em * 5 * (1 - near), s.y + em * 0.2 + em * 3 * (1 - near) ** 2, 1 - 0.14 * bump(at(391)));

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
          // The response grows below the submitted message, keeping the input pinned.
          const generating = smooth(at(571) * 2), ready = smooth(at(832) * 2);
          thread.style.height = ((size.talk - size.answer) * sub + size.answer * generating) + 'px';
          site.style.setProperty('--edge', (sheet.offsetTop - site.offsetTop) + 'px');
          talk.style.opacity = smooth(sub * 1.6 - .6);
          wait.style.opacity = generating * (1 - ready) * (.72 + .28 * Math.cos(ms / 150));
          player.style.opacity = ready;
          player.style.transform = 'translateY(' + (1 - ready) * .65 + 'em)';
          const playing = at(943), elapsed = Math.max(0, Math.min(ms, T.start(693)) - T.start(943));
          play.style.transform = 'scale(' + (1 - .14 * bump(at(659))) + ')';
          const change = smooth(elapsed / 160);
          play.querySelector('path').style.opacity = 1 - change;
          play.querySelector('path:last-child').style.opacity = change;
          clock.textContent = '0:0' + Math.floor(elapsed / 1000);
          bars.forEach((bar, i) => {
            const level = .8 + .38 * Math.cos(i * .75 - elapsed / 100);
            bar.style.transform = 'scaleY(' + lerp(1, level, change) + ')';
            bar.style.background = mix('var(--qt-soft)', 'var(--c)', clamp(elapsed / 84000 * bars.length - i));
          });
          const second = at(659) > 0, tap = second ? at(659) : at(316);
          const d = box(second ? play : send, root), fade = second ? playing * 18 : at(480) * 4;
          touch.style.opacity = .55 * out(tap * 3) * (1 - smooth(fade));
          place(touch, d.x, d.y, 1.3 - .4 * out(tap * 1.6) + .45 * out(fade));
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
    },

    // Hold the key and talk: the words arrive and correct themselves while the instructions are drafted and revised.
    // In the app the instructions are written once, after release; this figure shows them forming, to make the step visible.
    dictate(root) {
      const T = timeline([
        [153, 'Ready', 900], [268, 'Hold the key', 300], [374, 'Panel opens', 600], [481, 'Say: North Shore joinery', 1900], [517, 'Say: where it is from', 2000],
        [629, 'Change of mind', 900], [735, 'Say: just Marblehead', 1900], [842, 'Say: the Lee Mansion', 2900], [906, 'Say: joinery and sources', 2700], [190, 'Release the key', 300],
        [246, 'Finish the instructions', 1800], [361, 'Inserted', 500], [427, 'Hold the result', 4200], [584, 'Reset', 800]
      ]);
      const $ = (s) => root.querySelector(s), $$ = (s) => [...root.querySelectorAll(s)];
      const hud = $('.qt-hud'), bars = $$('.qt-bars i'), states = $$('.qt-hud__top > span'), time = $('time'), spinner = $('.qt-spinner');
      const view = $('.qt-hud__text'), prompt = view.firstElementChild, talk = view.lastElementChild, hint = $('.qt-hud__hint'), key = $('.qt-key'), lines = $$('.qt-result li');
      const SAY = [481, 517, 735, 842, 906], end = (id) => T.start(id) + T.steps.find((s) => s.id === id).d;
      const listen = T.start(374), release = T.start(246), done = T.start(361);

      // When each draft of each instruction lands. The first one narrows each time the speaker does.
      const REVISED = [[end(481) - 200, end(517), end(735), end(842)], [T.start(906) + 1450, release + 350], [T.start(906) + 2100, release + 750]];

      // A changing word: every version keeps its own child, and the width follows whichever is showing
      const swap = (el, roll = 1.1) => {
        const runs = el.dataset.runs.split(' ').map(Number), kids = [...el.children];
        let widths;
        return {
          el, runs,
          measure() { widths = kids.map((c) => c.getBoundingClientRect().width); },
          set(p) {
            const n = Math.min(Math.floor(p), kids.length - 1), m = Math.min(n + 1, kids.length - 1);
            el.style.width = `${lerp(widths[n], widths[m], p - n)}px`;
            kids.forEach((c, j) => { const d = j - p; c.style.opacity = smooth((1 - Math.abs(d)) * 1.5 - 0.4); c.style.transform = `translateY(${d * roll}em)`; });
          }
        };
      };
      const status = $('[data-stage]'), stage = swap(status.firstElementChild);
      const drafts = lines.map((li, n) => [...li.querySelectorAll('[data-swap]')].map((el, i) => ({ ...swap(el), times: REVISED[n].map((t) => t + i * 70) })));

      // Words arrive at an even pace by length; a wrong first guess is corrected shortly after
      const words = $$('[data-say]').flatMap((part, n) => {
        const list = [...part.children], size = list.map((w) => w.lastChild.textContent.length + 1), all = size.reduce((a, b) => a + b, 0);
        let sum = 0;
        return list.map((el, i) => { const at = T.start(SAY[n]) + T.steps.find((s) => s.id === SAY[n]).d * 0.94 * sum / all; sum += size[i]; return { el, at, fix: el.dataset.runs && swap(el, 0) }; });
      });
      const voice = (t) => {
        const on = Math.max(...SAY.map((id) => smooth((t - T.start(id)) / 140) * (1 - smooth((t - end(id) + 260) / 200))));
        return on * Math.abs(Math.sin(t / 97)) * (0.62 + 0.38 * Math.sin(t / 331 + 1)) * (0.8 + 0.2 * Math.sin(t / 53));
      };
      let size;
      return {
        ...T,
        still: T.start(427) + 1000,
        measure() {
          const swaps = [stage, ...drafts.flat(), ...words.filter((w) => w.fix).map((w) => w.fix)];
          swaps.forEach((s) => { s.measure(); s.set(s.runs.at(-1)); });
          lines.forEach((li) => { li.style.minHeight = ''; });
          lines.map((li) => li.offsetHeight).forEach((h, n) => { lines[n].style.minHeight = `${h}px`; });
          hint.style.height = '';
          const line = prompt.offsetHeight, top = talk.getBoundingClientRect().top;
          const rows = words.map((w) => { const b = w.el.getBoundingClientRect(); return Math.floor((b.top + b.height / 2 - top) / line); });
          size = { line, hint: hint.offsetHeight, max: Number(getComputedStyle(view).getPropertyValue('--lines')), breaks: words.filter((w, n) => n && rows[n] > rows[n - 1]).map((w) => w.at) };
        },
        render(ms) {
          const at = (id) => T.at(id, ms), keep = 1 - smooth(at(584) * 1.4), ended = smooth((ms - release) / 300), finished = smooth(at(361));

          key.style.setProperty('--on', smooth(at(268)) * (1 - smooth(at(190))));
          const open = out(at(374) * 2);
          hud.style.opacity = open * keep;
          hud.style.transform = `translateY(${(1 - open) * -0.5}em)`;

          // The glow turns once every 6 seconds, slows to 14 and dims while finishing, then turns green, as in the app
          const slow = clamp((ms - release) / (done - release)) * (done - release);
          hud.style.setProperty('--turn', `${(360 * ((Math.min(ms, release) - listen) / 6000 + slow / 14000 + Math.max(0, ms - done) / 6000)).toFixed(2)}deg`);
          hud.style.setProperty('--glow', 1 - 0.5 * ended);
          hud.style.setProperty('--done', finished);

          // Level meter: the newest sample enters on the right
          bars.forEach((bar, i) => { bar.style.height = `${0.25 + 1.12 * voice(ms - (13 - i) * 62)}em`; });
          const seconds = Math.floor(clamp((ms - listen) / (release - listen)) * (release - listen) / 1000);
          time.textContent = `0:${String(seconds).padStart(2, '0')}`;
          time.style.opacity = 1 - ended;
          states[0].style.opacity = 1 - smooth(ended * 2);
          states[1].style.opacity = smooth(ended * 2 - 1) * (1 - smooth(finished * 2));
          states[2].style.opacity = smooth(finished * 2 - 1);
          spinner.style.transform = `rotate(${(ms * 0.4) % 360}deg)`;

          // Transcript: the panel grows line by line to its limit, then the oldest line scrolls out
          prompt.style.opacity = 1 - smooth((ms - words[0].at) / 120);
          words.forEach(({ el, at: t, fix }) => { el.style.opacity = smooth((ms - t) / 160); if (fix) fix.set(smooth((ms - t - 620) / 260)); });
          const rows = 1 + size.breaks.reduce((n, t) => n + smooth((ms - t + 120) / 260), 0), over = Math.max(0, rows - size.max);
          view.style.height = `${Math.min(rows, size.max) * size.line}px`;
          view.style.setProperty('--fade', Math.min(1, over));
          talk.style.transform = `translateY(${-over * size.line}px)`;
          hint.style.opacity = 1 - smooth(ended * 2);
          hint.style.height = `${size.hint * (1 - ended)}px`;
          hint.style.marginTop = `${0.94 * (1 - ended)}em`;

          // Instructions: only the words that change move, and they cool from the accent to ink
          stage.set((smooth((ms - REVISED[0][0]) / 350) + finished) * (at(584) > 0.5 ? 0 : 1));
          status.style.opacity = Math.abs(1 - 2 * at(584));
          drafts.forEach((slots, n) => {
            lines[n].style.opacity = smooth((ms - REVISED[n][0]) / 250) * keep;
            slots.forEach((s) => {
              let p = 0, lit = 0;
              s.times.forEach((t, k) => {
                const step = s.runs[k + 1] - s.runs[k], go = smooth((ms - t) / 420);
                p += step * go;
                if (step) lit = Math.max(lit, go * (1 - smooth((ms - t - 800) / 900)));
              });
              s.set(p);
              s.el.style.color = mix('var(--qt-ink)', 'var(--qt-accent)', lit);
            });
          });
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
