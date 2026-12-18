/**
 * Bullfinch case page: adds one recording frame to each feature section rendered by case.js.
 *
 * Integration point. Name each recording's page in DEMOS (a self-contained page in demos/, authored at 1200 × 760
 * logical: a 1200 × 620 stage plus its own narration and controls). It loads in an iframe over the poster and
 * replaces it once it posts { type: 'bf-demo:ready' }. The page then sends { type: 'bf-demo:play' } and
 * { type: 'bf-demo:pause' } as the frame enters and leaves the screen. The recording handles reduced motion itself.
 *
 * On narrow screens a recording may reflow its narration below a scaled stage. It then posts
 * { type: 'bf-demo:size', height } (CSS pixels at the frame's current width) and the frame takes that height.
 * Put an optional still in POSTERS; until a recording is ready, or if it never reports ready, the poster shows.
 */
(function () {
  const DEMOS = {
    consequences: 'demos/consequences.html',
    learning: 'demos/learning.html',
    productivity: 'demos/productivity.html'
  };
  const POSTERS = {
    consequences: '',
    learning: '',
    productivity: ''
  };

  const el = (tag, cls) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    return n;
  };

  function animate(frame, src, title) {
    const live = el('iframe', 'bf-live');
    const send = (type) => live.contentWindow && live.contentWindow.postMessage({ type }, location.origin);
    let ready = false, visible = false;
    live.loading = 'lazy'; // before src, or it loads eagerly
    live.title = title;
    live.setAttribute('allow', 'autoplay');
    window.addEventListener('message', (e) => {
      if (e.origin !== location.origin || e.source !== live.contentWindow) return;
      const type = e.data && e.data.type;
      if (type === 'bf-demo:ready') {
        ready = true;
        frame.classList.add('is-live');
        send(visible ? 'bf-demo:play' : 'bf-demo:pause');
      } else if (type === 'bf-demo:size') {
        const { height, width } = e.data;
        if (frame.clientWidth > 700) {
          frame.classList.remove('is-sized');
          frame.style.removeProperty('height');
        } else if (Number.isFinite(height) && height > 0 && height <= 1400 &&
                   Number.isFinite(width) && Math.abs(width - frame.clientWidth) <= 2) {
          frame.classList.add('is-sized');
          frame.style.height = `${Math.ceil(height)}px`;
        }
      }
    });
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting && entry.intersectionRatio >= 0.35;
      if (ready) send(visible ? 'bf-demo:play' : 'bf-demo:pause');
    }, { threshold: [0, 0.35] }).observe(frame);
    live.src = `${src}?embed=1`;
    frame.append(live);
  }

  Object.keys(DEMOS).forEach((name) => {
    const section = document.querySelector(`.case-section--bf-${name}`);
    if (!section) return;
    const heading = section.querySelector('.case-heading');
    const title = heading ? heading.textContent : name;
    const fig = el('figure', 'bf-figure');
    const frame = el('div', 'bf-frame');
    const poster = el('div', 'bf-poster');
    if (POSTERS[name]) {
      const im = el('img');
      im.loading = 'lazy';
      im.decoding = 'async';
      im.src = POSTERS[name];
      im.alt = `${title}: a still from the recording`;
      poster.append(im);
    } else {
      poster.setAttribute('role', 'img');
      poster.setAttribute('aria-label', `${title}: recording`);
      poster.textContent = 'Recording';
    }
    frame.append(poster);
    fig.append(frame);
    section.append(fig);
    if (DEMOS[name]) animate(frame, DEMOS[name], `${title}, a 40-second recording`);
  });
})();
