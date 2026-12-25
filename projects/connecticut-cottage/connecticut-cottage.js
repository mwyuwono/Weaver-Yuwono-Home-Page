/**
 * Friday Cottage opens with its 3D model. The house stays in place while the page scrolls, and each stop lifts one more
 * floor off the one below. The words are ordinary page text from projects-data.js (`model.tour`), and the model is the page in
 * model/, in a frame. Until it is ready, or if the browser cannot draw it, the still picture of the whole house stands in.
 */
(function () {
  const project = (window.WY_PROJECTS || []).find((p) => p.slug === document.body.dataset.project);
  const root = document.getElementById('case-root');
  const title = root && root.querySelector('.case-title');
  if (!project || !project.model || !title) return;
  const { href, image, alt, tour: stops } = project.model;
  const el = (tag, cls, text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  };
  const button = (text, act) => {
    const b = el('button', null, text);
    b.type = 'button';
    b.addEventListener('click', act);
    return b;
  };

  const tour = el('div', 'cc-tour is-still');
  const panel = el('article');
  const header = el('header');
  const hint = el('span', 'cc-hint', 'Scroll to explore ↓');
  const stage = el('section');
  const still = el('img');
  const footer = el('footer');
  const bar = el('i');
  const words = el('div', 'cc-words');
  const nav = el('nav');
  stage.setAttribute('aria-label', '3D model of the house');
  nav.setAttribute('aria-label', 'View the house');
  still.width = 2400;
  still.height = 960;
  still.src = image;
  still.alt = alt;
  still.decoding = 'sync';
  stage.append(still);
  header.append(root.querySelector('.case-eyebrow'), hint);

  // The page title is the first stop's words
  const captions = stops.map((s, n) => {
    const box = el('div');
    if (n) box.append(el('h2', 'cc-title', s.title), el('p', 'cc-desc', s.body));
    else box.append(title);
    words.append(box);
    return box;
  });
  const buttons = stops.map((s, n) => {
    const b = button(s.label, () => go(n));
    if (s.more) b.append(el('span', null, s.more));
    nav.append(b);
    return b;
  });
  footer.append(bar, words, nav);
  panel.append(header, stage, footer);
  tour.append(panel);
  root.prepend(tour);

  let stop = -1;
  function mark(n) {
    if (n === stop) return;
    stop = n;
    captions.forEach((c, i) => c.classList.toggle('is-on', i === n));
    buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === n)));
    hint.textContent = n === stops.length - 1 ? 'Continue ↓' : 'Scroll to explore ↓';
  }
  mark(0);

  const probe = document.createElement('canvas');
  if (!probe.getContext('webgl2')) return;
  tour.classList.remove('is-still');

  const frame = el('iframe');
  frame.title = 'Interactive 3D model of the house';
  frame.allow = 'fullscreen';
  frame.tabIndex = -1;
  const expand = button('Full screen', () => setFull(!full));
  expand.className = 'cc-expand';
  stage.append(frame, expand);

  // Short windows, such as a phone on its side, have no room to hold the panel in place. There the buttons move the tour.
  const short = matchMedia('(max-height: 520px)');
  const clamp = (x) => Math.max(0, Math.min(1, x));
  const send = (data) => frame.contentWindow && frame.contentWindow.postMessage(data, location.origin);
  const inset = () => parseFloat(getComputedStyle(panel).top) || 0;
  const travel = () => Math.max(1, tour.offsetHeight - panel.offsetHeight);
  let progress = 0, turn = 0, ready = false, full = false, queued = false, moving = 0;

  function draw() {
    queued = false;
    bar.style.transform = `scaleX(${progress})`;
    mark(Math.round(progress * (stops.length - 1)));
    if (ready && !full) send({ type: 'cottage:tour', p: progress, turn });
  }
  function request() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(draw);
  }
  function set(p) {
    if (p === progress) return;
    turn *= Math.max(0, 1 - Math.abs(p - progress) * 6); // scrolling on brings a turned house back round
    progress = p;
    request();
  }
  function update() {
    if (full || short.matches) return;
    set(clamp((inset() - tour.getBoundingClientRect().top) / travel()));
  }
  function go(n) {
    const to = n / (stops.length - 1);
    if (!short.matches) {
      scrollTo({ top: scrollY + tour.getBoundingClientRect().top - inset() + travel() * to, behavior: 'smooth' });
      return;
    }
    cancelAnimationFrame(moving);
    const from = progress, t0 = performance.now(), ms = 500 + 700 * Math.abs(to - from);
    const tick = (now) => {
      const t = clamp((now - t0) / ms);
      set(from + (to - from) * t * t * (3 - 2 * t));
      if (t < 1) moving = requestAnimationFrame(tick);
    };
    moving = requestAnimationFrame(tick);
  }
  addEventListener('scroll', update, { passive: true });
  addEventListener('resize', update);
  short.addEventListener('change', update);

  // Drag sideways to turn the house. Up and down still scrolls the page.
  let from = null;
  stage.addEventListener('pointerdown', (e) => {
    if (!ready || full || e.target.closest('button') || (e.pointerType === 'mouse' && e.button)) return;
    from = e.clientX;
    stage.setPointerCapture(e.pointerId);
  });
  stage.addEventListener('pointermove', (e) => {
    if (from === null) return;
    turn -= ((e.clientX - from) / stage.clientWidth) * Math.PI;
    from = e.clientX;
    request();
  });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((t) => stage.addEventListener(t, () => { from = null; }));

  // Full screen hands the model over: turn, zoom, and one floor at a time
  const fullEl = () => document.fullscreenElement || document.webkitFullscreenElement;
  function setFull(on) {
    if (on === full) return;
    full = on;
    send({ type: 'cottage:mode', mode: on ? 'full' : 'tour', explode: stop > 0 });
    tour.classList.toggle('is-full', on);
    document.documentElement.classList.toggle('model-open', on);
    expand.textContent = on ? 'Close' : 'Full screen';
    frame.tabIndex = on ? 0 : -1;
    if (on) {
      const ask = stage.requestFullscreen || stage.webkitRequestFullscreen;
      try { const r = ask && ask.call(stage); if (r && r.catch) r.catch(() => {}); } catch (e) { /* it still fills the window */ }
      frame.focus();
    } else {
      if (fullEl()) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      expand.focus({ preventScroll: true });
      update();
      request();
    }
  }
  addEventListener('keydown', (e) => { if (e.key === 'Escape') setFull(false); });
  ['fullscreenchange', 'webkitfullscreenchange'].forEach((t) => document.addEventListener(t, () => { if (!fullEl()) setFull(false); }));

  addEventListener('message', (e) => {
    if (e.origin !== location.origin || e.source !== frame.contentWindow || !e.data) return;
    if (e.data.type === 'cottage:ready') {
      ready = true;
      update();
      draw();
      requestAnimationFrame(() => requestAnimationFrame(() => tour.classList.add('is-ready')));
    } else if (e.data.type === 'cottage:close') setFull(false);
    else if (e.data.type === 'cottage:unavailable') {
      tour.classList.add('is-still');
      frame.remove();
      expand.remove();
    }
  });

  // Building the model takes a moment of work, so it waits until the page has finished opening through its arch
  const load = () => { if (!frame.src) frame.src = `${href}?embed=1`; };
  if ('onpagereveal' in window) {
    addEventListener('pagereveal', (e) => { if (e.viewTransition) e.viewTransition.finished.then(load, load); else load(); });
    setTimeout(load, 3000);
  } else load();
})();
