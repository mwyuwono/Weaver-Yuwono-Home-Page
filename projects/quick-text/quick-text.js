/**
 * Quick Text case page: adds one figure to each feature section rendered by case.js.
 *
 * Every figure is a finished still in HTML. The sync, variables and dictate figures animate in place (scenes.js). To animate one
 * with a separate page instead, put a self-contained page in demos/ and name it in DEMOS: it loads in an iframe over the still and replaces it once it posts { type: 'qt-demo:ready' }. The page then sends it
 * { type: 'qt-demo:play' } and { type: 'qt-demo:pause' } as it enters and leaves the screen. Readers who prefer
 * reduced motion, and any demo that fails to report ready, keep the still.
 */
(function () {
  const DEMOS = { assemble: 'demos/assemble.html' };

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

  // Written for these two figures. xaudio is a real code of mine; its own wording calls a skill that Gemini does not have.
  const AUDIO = 'Turn this page into an audio essay. Open with a strong hook, explain technical terms in plain language, and describe any diagrams in words. Write it for the ear, not the page.';
  const PALETTE = 'cream walls, a gray metal roof and dark green shutters';
  const swap = '<span>medium</span><span>watercolor</span>';
  const setting = '<i>setting</i><span></span>';
  const POINTER = '<svg class="qt-pointer" viewBox="0 0 24 28" aria-hidden="true"><path d="M2 2l19 13-9 1-5 9z"/></svg>';
  const PLUS = '<svg class="qt-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v16M4 12h16"/></svg>';
  const SEND = '<span class="qt-send"><svg class="qt-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20V4M5 11l7-7 7 7"/></svg></span>';

  // Written for the dictation figure. One list per spoken step in scenes.js; a pair is a first guess and its correction.
  const SPEECH = [
    ['um,', 'research', 'late', '18th-century', ['joining', 'joinery']],
    ['from', 'the', 'Massachusetts', 'North', 'Shore,'],
    ['actually,', 'just', ['marble head,', 'Marblehead,']],
    ['or,', 'no,', 'the', 'furniture', 'in', 'the', 'Jeremiah', ['Leigh', 'Lee'], 'Mansion,'],
    ['and,', 'uh,', 'explain', 'the', 'joinery,', 'with', 'sources']
  ];
  // Each instruction, draft by draft. Words line up in columns, so a revision changes only the words that differ.
  const DRAFTS = [
    [
      ['Research', 'late', '18th-century', 'joinery', '', '', '', '', '', ''],
      ['Research', 'late', '18th-century', 'joinery', 'from', 'the Massachusetts', 'North Shore', '', '', ''],
      ['Research', 'late', '18th-century', 'joinery', 'from', '', '', 'Marblehead.', '', ''],
      ['Research', 'late', '18th-century', 'furniture', 'from', '', '', 'Marblehead’s', 'Jeremiah Lee', 'Mansion.']
    ],
    [['Explain', 'the joinery'], ['Explain', 'how each piece was joined.']],
    [['Cite', '', 'sources.'], ['Cite', 'museum and archival', 'sources.']]
  ];
  // A word that changes: one child per distinct wording, and data-runs says which child each version shows.
  const slot = (versions) => {
    const words = versions.filter((v, n) => v !== versions[n - 1]);
    let run = -1;
    const runs = versions.map((v, n) => (v !== versions[n - 1] ? ++run : run));
    return `<span data-swap data-runs="${runs.join(' ')}">${words.map((w) => `<span>${w}</span>`).join('')}</span>`;
  };

  const STILLS = {
    assemble: {
      label: `Four phrases from the library, with the codes xint, xlabel, xbg and xintro. Typed after the request “${REQUEST}”, the codes expand into four paragraphs of instructions: ${strokes} keystrokes become ${chars} characters.`,
      html: `
        <ul class="qt-tiles">${PHRASES.map(tile).join('')}</ul>
        <div class="qt-window">
          <p class="qt-typed">${REQUEST} ${PHRASES.map((p, n) => `<code data-n="${n}">${p.code}</code>`).join(' ')}</p>
          <div class="qt-prose">${PHRASES.map((p, n) => `<p data-n="${n}">${p.text.replace('\n', ' ')}</p>`).join('')}</div>
        </div>
        <p class="qt-count"><span><b>${strokes}</b> keystrokes</span><span><b>${chars}</b> characters</span></p>`
    },
    sync: {
      label: 'On the Mac, the phrase “Audio essay from a page” has the code xaudio, and its sync switch is turned on. Quick Text adds the phrase to Apple’s built-in Text Replacement. iCloud syncs it across devices for use in any app that supports the feature. There, beside a web page about how RAG works, typing xaudio in Gemini in Chrome expands into the full instruction, which is sent with one tap. Gemini returns an audio essay and the listener taps Play. Playback is illustrated silently.',
      html: `
        <div class="qt-captions"></div>
        <div class="qt-device qt-mac">
          <div class="qt-window qt-card">
            <code data-n="3">xaudio</code>
            <h3>Audio essay from a page</h3>
            <p class="qt-read"><span>${AUDIO}</span><i></i></p>
            <p class="qt-switch"><span>Sync to macOS/iOS</span><i></i></p>
          </div>
        </div>
        <div class="qt-cloud" data-n="3"><svg viewBox="0 0 48 32" aria-hidden="true"><path d="M13 28a9 9 0 0 1-1.2-17.9A13 13 0 0 1 36.6 13 7.6 7.6 0 0 1 37 28Z"/></svg><span>iCloud</span><div class="qt-track"><i></i></div><code>xaudio</code>
          <div class="qt-devices">
            <div><svg viewBox="0 0 90 64"><rect x="10" y="9" width="70" height="44" rx="4"/><path d="M4 54h82l-4 4H8zM39 12h12"/></svg>MacBook</div>
            <div><svg viewBox="0 0 90 64"><rect x="23" y="3" width="44" height="56" rx="5"/><rect x="26" y="6" width="38" height="50" rx="2"/></svg>iPad</div>
            <div><svg viewBox="0 0 90 64"><rect x="31" y="5" width="28" height="54" rx="6"/><path d="M41 9h8M40 55h10"/></svg>iPhone</div>
            <div><svg viewBox="0 0 90 64"><path d="M34 18l2-13h18l2 13m0 28-2 13H36l-2-13"/><rect x="31" y="16" width="28" height="32" rx="8"/><path d="M62 24v5M45 22v10l7 4"/></svg>Apple Watch</div>
          </div>
        </div>
        <div class="qt-device qt-handset">
          <div class="qt-phone" data-n="3">
            <div class="qt-site">
              <p class="qt-url">rag-explained.example</p>
              <h3>How RAG works</h3>
              <p>A language model answers from what it learned in training. Retrieval-augmented generation looks up relevant passages first, then gives them to the model along with the question.</p>
              <ol class="qt-flow"><li>Question</li><li>Search</li><li>Passages</li><li>Answer</li></ol>
              <p>Because the answer draws on those passages, it can use material newer than the model and point to its sources.</p>
            </div>
            <div class="qt-sheet">
              <p class="qt-sheet__top"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.5c.8 6 4.5 9.7 10.5 10.5-6 .8-9.7 4.5-10.5 10.5-.8-6-4.5-9.7-10.5-10.5 6-.8 9.7-4.5 10.5-10.5z"/></svg>Gemini<span>This page</span></p>
              <div class="qt-thread"><div><p class="qt-bubble">${AUDIO}</p><div class="qt-answer">
                <span class="qt-wait">Generating audio<span>…</span></span>
                <div class="qt-player">
                  <div class="qt-play"><svg viewBox="0 0 24 24"><path d="M7 4L20 12 7 20Z"/><path d="M6 5h4v14H6zM14 5h4v14h-4z"/></svg></div>
                  <div class="qt-recording"><span>How RAG works.mp3</span><div class="qt-wave"></div><small><span>0:00</span><span>1:24</span></small></div>
                </div>
              </div></div></div>
              <div class="qt-input">
                <div class="qt-input__text"><em>Ask about this page</em><code></code><p class="qt-input__full">${AUDIO}</p></div>
                <div class="qt-tools">${PLUS}<kbd>space</kbd>${SEND}</div>
              </div>
            </div>
          </div>
        </div>
        ${POINTER}<i class="qt-touch"></i>`
    },
    variables: {
      label: 'A phrase reads “Render this sketch in a medium, set in a setting, using House palette.” A pencil sketch of a small house with an arched porch is attached. Watercolor is picked from three choices, “rolling countryside” is typed in the blank, and House palette, a shared variable, fills itself in as cream walls, a gray metal roof and dark green shutters. The finished prompt is sent, and the sketch becomes a watercolor of the same house among trees, hills and a winding road.',
      html: `
        <div class="qt-window qt-card">
          <p class="qt-eyebrow">Fill in the phrase</p>
          <p class="qt-read qt-read--large">Render this sketch in <br><mark data-n="0" data-swap>${swap}</mark>, set in <br><mark data-n="1" data-setting>${setting}</mark>, <br>using <mark data-n="2" data-shared>House palette</mark>.</p>
          <dl class="qt-fields">
            <div data-n="0"><dt>Choice</dt><dd class="qt-choices"><i></i><span>watercolor</span><span>ink</span><span>gouache</span></dd></div>
            <div data-n="1"><dt>Blank</dt><dd><em>Type a setting</em><span class="qt-blank"></span><i class="qt-caret"></i></dd></div>
            <div data-n="2"><dt>Shared variable</dt><dd>filled in automatically</dd></div>
          </dl>
        </div>
        <div class="qt-window qt-prompt">
          <p class="qt-eyebrow qt-status"><span>The prompt, with a sketch attached</span><span>Rendering…</span><span>The result</span></p>
          <div class="qt-picture">
            <div class="qt-plate">
              <img src="../assets/images/quick-text-sketch-1000.webp" width="1000" height="750" alt="">
              <img class="qt-paint" src="../assets/images/quick-text-watercolor-1200.webp" width="1200" height="900" alt="">
            </div>
            <i class="qt-sheen"></i>
            <img class="qt-inset" src="../assets/images/quick-text-sketch-1000.webp" width="1000" height="750" alt="">
          </div>
          <p class="qt-read">Render this sketch in <span data-n="0" data-swap>${swap}</span>, set in <span data-n="1" data-setting>${setting}</span>, using <span data-n="2" data-shared>${PALETTE}</span>.</p>
          ${SEND}
        </div>${POINTER}`
    },
    dictate: {
      label: 'The right Option key is held down and a small panel listens, its edge glowing. A spoken request appears word by word: “um, research late 18th-century joinery from the Massachusetts North Shore, actually, just Marblehead, or, no, the furniture in the Jeremiah Lee Mansion, and, uh, explain the joinery, with sources.” Below it, the request is drafted as instructions, and the first one narrows as the speaker does: from the North Shore, to Marblehead, to the mansion. When the key is released, three remain: research late 18th-century furniture from Marblehead’s Jeremiah Lee Mansion, explain how each piece was joined, and cite museum and archival sources.',
      html: `
        <div class="qt-hud"><div class="qt-hud__card">
          <p class="qt-hud__top">
            <span><span class="qt-bars">${'<i></i>'.repeat(14)}</span>Listening</span>
            <span><svg class="qt-icon qt-spinner" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a9 9 0 1 1-9 9"/></svg>Agent Instructions…</span>
            <span><svg class="qt-icon qt-check" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11"/><path d="M7 12.5l3.4 3.4L17 9"/></svg>Inserted</span>
            <time>0:00</time>
          </p>
          <div class="qt-hud__text"><em>Start speaking…</em><p>${SPEECH.map((part) => `<span data-say>${part.map((w) => w.map ? slot(w) : `<span>${w}</span>`).join(' ')}</span>`).join(' ')}</p></div>
          <p class="qt-hud__hint">Release the trigger key to finish · Esc cancels</p>
        </div></div>
        <div class="qt-window qt-card qt-result">
          <p class="qt-eyebrow" data-stage>Process${slot(['', 'ing', 'ed'])} as agent instructions</p>
          <ol class="qt-read">${DRAFTS.map((drafts) => `<li><span>${drafts[0].map((_, n) => slot(['', ...drafts.map((d) => d[n] && `${d[n]} `)])).join('')}</span></li>`).join('')}</ol>
        </div>
        <kbd class="qt-key">right option ⌥</kbd>`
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
    if (name === 'dictate') {
      // The last paragraph is about cost: it belongs with the chart, after the figure
      const cost = el('div', 'case-section__text qt-cost');
      cost.append(section.querySelector('.case-section__text').lastElementChild);
      section.append(cost, priceChart());
    }
    if (QT_SCENES.has(name)) QT_SCENES.play(name, picture, calm);
    else if (DEMOS[name] && !calm) animate(frame, DEMOS[name], still.label);
  });
})();
