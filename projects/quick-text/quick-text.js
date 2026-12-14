/**
 * Quick Text case page: adds one figure to each feature section rendered by case.js.
 *
 * Every figure is a finished still in HTML. To animate one, put a self-contained page in demos/ and name it in DEMOS:
 * it loads in an iframe over the still and replaces it once it posts { type: 'qt-demo:ready' }. The page then sends it
 * { type: 'qt-demo:play' } and { type: 'qt-demo:pause' } as it enters and leaves the screen. Readers who prefer
 * reduced motion, and any demo that fails to report ready, keep the still.
 */
(function () {
  const DEMOS = { assemble: 'demos/assemble.html', sync: null, variables: null, dictate: null };

  // Real phrases, word for word, all marked public in the app's library.
  const PHRASES = [
    { code: 'xint', title: 'Interview before proceeding', text: 'Ask any questions needed for clarification.' },
    { code: 'xlabel', title: 'Label everything for easy reference', text: 'When asking for a decision or approval, assign a unique 3-digit code to each choice so I can respond using only the code.\nTo prevent typos, choices must differ by at least two digits and avoid simple sequential numbers.' },
    { code: 'xbg', title: 'Use background agent', text: 'If appropriate, delegate to one or more background agents. Choose the model by weighing cost against quality: use a cheaper model for routine, well-scoped work, and reserve a more expensive model for tasks that genuinely need its capability. Don’t default to the most expensive model when a smaller one can complete the task correctly.' },
    { code: 'xintro', title: 'Avoid commentary & filler', text: 'Provide only the requested output. Omit introductions, acknowledgments, setup commentary, and closing remarks.' }
  ];
  const REQUEST = 'Redesign the settings page.';
  const strokes = PHRASES.reduce((n, p) => n + p.code.length + 1, 0); // each code plus the space that expands it
  const chars = PHRASES.reduce((n, p) => n + p.text.length, 0);

  const tile = (p, n) => `<li class="qt-tile" data-n="${n}"><code>${p.code}</code><b>${p.title}</b></li>`;

  const STILLS = {
    assemble: {
      label: `Four phrases from the library, with the codes xint, xlabel, xbg and xintro. Typed after the request “${REQUEST}”, the codes expand into four paragraphs of instructions: ${strokes} keystrokes become ${chars} characters.`,
      html: `
        <ul class="qt-tiles">${PHRASES.map(tile).join('')}</ul>
        <div class="qt-window">
          <p class="qt-typed">${REQUEST} ${PHRASES.map((p, n) => `<code data-n="${n}">${p.code}</code>`).join(' ')}</p>
          <div class="qt-prose">${PHRASES.map((p, n) => `<p data-n="${n}">${p.text.replace('\n', ' ')}</p>`).join('')}</div>
        </div>
        <p class="qt-count"><span><b>${strokes}</b> keystrokes</span><i></i><span><b>${chars}</b> characters</span></p>`
    },
    sync: {
      label: 'A phrase card on the Mac with the code xintro and its sync switch on. iCloud carries the code to an iPhone, where typing xintro after “Summarize this article.” expands into the full instruction.',
      html: `
        <div class="qt-device">
          <p class="qt-eyebrow">On the Mac</p>
          <div class="qt-window qt-card">
            <code data-n="3">xintro</code>
            <h3>Avoid commentary &amp; filler</h3>
            <p class="qt-read">${PHRASES[3].text}</p>
            <p class="qt-switch"><span>Sync to macOS/iOS</span><i></i></p>
          </div>
        </div>
        <p class="qt-cloud"><svg viewBox="0 0 48 32" aria-hidden="true"><path d="M13 28a9 9 0 0 1-1.2-17.9A13 13 0 0 1 36.6 13 7.6 7.6 0 0 1 37 28Z"/></svg><span>iCloud</span></p>
        <div class="qt-device qt-device--phone">
          <p class="qt-eyebrow">On the iPhone</p>
          <div class="qt-phone">
            <p class="qt-phone__typed">Summarize this article. <code data-n="3">xintro</code></p>
            <p class="qt-phone__sent">Summarize this article. <span data-n="3">${PHRASES[3].text}</span></p>
          </div>
        </div>`
    },
    variables: {
      label: 'An example phrase, “Render this elevation in watercolor, as seen in late October, using the House palette.” Watercolor is picked from three choices, late October is typed, and House palette is a shared variable. The copied text spells the palette out in full. Below it is the phrase as stored, with its three placeholders in double braces.',
      html: `
        <div class="qt-window qt-card">
          <p class="qt-eyebrow">The card</p>
          <p class="qt-read qt-read--large">Render this elevation in <mark data-n="0">watercolor</mark>, as seen in <mark data-n="1">late October</mark>, using <mark data-n="2">House palette</mark>.</p>
          <dl class="qt-fields">
            <div data-n="0"><dt>Choice</dt><dd class="qt-choices"><b>watercolor</b><span>pencil</span><span>gouache</span></dd></div>
            <div data-n="1"><dt>Blank</dt><dd>late October</dd></div>
            <div data-n="2"><dt>Shared variable</dt><dd>filled in automatically</dd></div>
          </dl>
        </div>
        <div class="qt-window qt-card qt-card--copied">
          <p class="qt-eyebrow">What gets copied</p>
          <p class="qt-read qt-read--large">Render this elevation in <span data-n="0">watercolor</span>, as seen in <span data-n="1">late October</span>, using <span data-n="2">taupe shingles, warm greige trim and columns, soft red brick, and a cedar shake roof</span>.</p>
          <p class="qt-eyebrow qt-stored">How the phrase is stored</p>
          <p class="qt-source">Render this elevation in <code data-n="0">{{watercolor/pencil/gouache}}</code>, as seen in <code data-n="1">{{season}}</code>, using <code data-n="2">{{@House palette}}</code>.</p>
        </div>`
    },
    dictate: {
      label: 'The dictation panel listening, with a rambling spoken request appearing as text. Below it, the same request after cleanup: three numbered instructions for a coding agent.',
      html: `
        <div class="qt-hud">
          <p class="qt-hud__top"><span class="qt-bars">${[5, 9, 14, 20, 12, 17, 22, 15, 8, 13, 19, 11, 16, 7].map((h) => `<i style="height:${h / 16}em"></i>`).join('')}</span><b>Listening</b><time>0:14</time></p>
          <p class="qt-hud__text">um, so the settings page, can you make the sidebar narrower, actually no, leave the sidebar alone, just put all the dictation stuff together, and, uh, show me before you change anything</p>
          <p class="qt-hud__hint">Release the trigger key to finish · Esc cancels</p>
        </div>
        <div class="qt-window qt-card qt-result">
          <p class="qt-eyebrow">Processed as agent instructions</p>
          <ol class="qt-read"><li>Leave the settings sidebar unchanged.</li><li>Group all dictation settings together.</li><li>Show the proposed change for approval before editing.</li></ol>
        </div>`
    }
  };

  const el = (tag, cls) => {
    const node = document.createElement(tag);
    node.className = cls;
    return node;
  };

  // Same unit, same month: October 2026 is 101 live minutes at Google's published rate ($0.91) plus $0.08 recorded for other takes and cleanup.
  function priceChart() {
    const rows = [
      { name: 'Wispr Flow Pro, billed monthly', value: 15, text: '$15' },
      { name: 'Wispr Flow Pro, billed annually', value: 12, text: '$12' },
      { name: 'Quick Text, October 2026', value: 1, text: 'about $1', mine: true }
    ];
    const fig = el('figure', 'qt-price');
    fig.innerHTML = `<h3>Dictation, cost per month</h3><dl>${rows.map((r) => `<div${r.mine ? ' class="is-mine"' : ''}><dt>${r.name}</dt><dd><i style="--share:${r.value / 15}"></i><span>${r.text}</span></dd></div>`).join('')}</dl>
      <figcaption>Quick Text: about 130 minutes of dictation and its cleanup, an estimate from my usage log and Google’s published rates rather than a bill. Wispr Flow: list prices on its website. Both checked December 13, 2026.</figcaption>`;
    return fig;
  }

  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function animate(frame, src, title) {
    const live = el('iframe', 'qt-live');
    const send = (type) => live.contentWindow && live.contentWindow.postMessage({ type }, location.origin);
    let ready = false, visible = false;
    live.loading = 'lazy'; // before src, or it loads eagerly
    live.title = title;
    window.addEventListener('message', (e) => {
      if (e.origin !== location.origin || e.source !== live.contentWindow || e.data?.type !== 'qt-demo:ready') return;
      ready = true;
      frame.classList.add('is-live');
      send(visible ? 'qt-demo:play' : 'qt-demo:pause');
    });
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (ready) send(visible ? 'qt-demo:play' : 'qt-demo:pause');
    }, { threshold: 0.35 }).observe(frame);
    live.src = `${src}?embed=1`;
    frame.append(live);
  }

  Object.entries(STILLS).forEach(([name, still]) => {
    const section = document.querySelector(`.case-section--qt-${name}`);
    if (!section) return;
    const fig = el('figure', 'qt-figure');
    const frame = el('div', 'qt-frame');
    const picture = el('div', `qt-still qt-still--${name}`);
    picture.setAttribute('role', 'img');
    picture.setAttribute('aria-label', still.label);
    picture.innerHTML = still.html;
    frame.append(picture);
    fig.append(frame);
    section.append(fig);
    if (name === 'dictate') section.append(priceChart());
    if (DEMOS[name] && !calm) animate(frame, DEMOS[name], still.label);
  });
})();
