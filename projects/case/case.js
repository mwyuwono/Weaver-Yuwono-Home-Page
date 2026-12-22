/**
 * Case page renderer. Each projects/<slug>/index.html sets <body data-project="<slug>">;
 * content comes from projects/projects-data.js (window.WY_PROJECTS).
 */
(function () {
  const slug = document.body.dataset.project;
  const all = window.WY_PROJECTS || [];
  const index = all.findIndex((p) => p.slug === slug);
  const root = document.getElementById('case-root');
  if (index < 0 || !root) return;
  const p = all[index];
  const pages = all.filter((x) => !x.href);
  const pi = pages.indexOf(p);
  const next = pages.length > 1 ? pages[(pi + 1) % pages.length] : null;

  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };
  const img = (src, alt, srcset, sizes) => {
    const i = el('img');
    // loading, sizes and srcset must be set before src, or the browser
    // starts fetching src immediately (ignoring lazy and the srcset choice).
    i.loading = 'lazy';
    i.decoding = 'async';
    if (sizes) i.sizes = sizes;
    if (srcset) i.srcset = srcset;
    i.src = src;
    i.alt = alt || '';
    return i;
  };

  function webgl() {
    try {
      const c = document.createElement('canvas');
      return !!(c.getContext('webgl2') || c.getContext('webgl'));
    } catch (e) {
      return false;
    }
  }

  // Static preview that opens the model page (no WebGL, or no embed configured).
  function modelLink(m) {
    const a = el('a', 'case-model');
    a.href = m.href;
    a.append(img(m.image, m.alt));
    a.append(el('span', 'case-model__cta', 'Open the interactive model'));
    return a;
  }

  // The model itself, inline: a lazy iframe over the preview image, which it replaces once its first frame is drawn.
  // "Full screen" expands it to the viewport (and real fullscreen where the browser allows it on an element).
  function liveModel(m) {
    const box = el('div', 'case-model case-model--live');
    const poster = img(m.image, '');
    poster.className = 'case-model__poster';
    const frame = el('iframe', 'case-model__frame');
    frame.loading = 'lazy'; // before src, or the model loads eagerly
    frame.src = m.href + '?embed=1';
    frame.title = 'Interactive 3D model of the house';
    frame.allow = 'fullscreen';
    const hint = el('span', 'case-model__hint', 'Drag to rotate');
    const toggle = el('button', 'case-model__expand');
    toggle.type = 'button';
    const label = el('span', null, 'Full screen');
    const svg = icon();
    const glyph = svg.firstChild;
    toggle.append(svg, label);
    const interior = el('button', 'case-model__expand case-model__interior', 'Explore interior');
    interior.type = 'button';
    interior.setAttribute('aria-label', 'Explore the interior: open the model full screen with the floors separated');
    const actions = el('div', 'case-model__actions');
    actions.append(interior, toggle);
    box.append(poster, frame, hint, actions);

    let full = false;
    const post = (mode, explode) => frame.contentWindow && frame.contentWindow.postMessage({ type: 'cottage:mode', mode, explode: !!explode }, location.origin);
    const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
    const set = (on, explode) => {
      if (on === full) return;
      full = on;
      post(on ? 'full' : 'inline', explode); // before the resize, so the model re-fits to the new size in one move
      box.classList.toggle('is-full', on);
      document.documentElement.classList.toggle('model-open', on);
      label.textContent = on ? 'Close' : 'Full screen';
      glyph.setAttribute('d', on ? CLOSE : EXPAND);
      toggle.setAttribute('aria-label', on ? 'Close full screen model' : 'View the model full screen');
      if (on) {
        const req = box.requestFullscreen || box.webkitRequestFullscreen;
        if (req) { try { const r = req.call(box); if (r && r.catch) r.catch(() => {}); } catch (e) { /* CSS expansion still applies */ } }
        frame.focus();
      } else {
        if (fsEl() === box) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
        toggle.focus();
      }
    };
    toggle.setAttribute('aria-label', 'View the model full screen');
    toggle.addEventListener('click', () => set(!full));
    interior.addEventListener('click', () => set(true, true));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') set(false); });
    ['fullscreenchange', 'webkitfullscreenchange'].forEach((t) => document.addEventListener(t, () => { if (!fsEl()) set(false); }));
    window.addEventListener('message', (e) => {
      if (e.origin !== location.origin || e.source !== frame.contentWindow || !e.data) return;
      if (e.data.type === 'cottage:ready') box.classList.add('is-ready');
      else if (e.data.type === 'cottage:close') set(false);
      else if (e.data.type === 'cottage:unavailable') box.replaceWith(modelLink(m));
    });
    return box;
  }

  const EXPAND = 'M2 6V2h4M10 2h4v4M14 10v4h-4M6 14H2v-4';
  const CLOSE = 'M3.5 3.5l9 9M12.5 3.5l-9 9';
  function icon() {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 16 16');
    svg.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS(ns, 'path');
    path.setAttribute('d', EXPAND);
    svg.append(path);
    return svg;
  }

  // Intro
  const intro = el('header', 'case-intro');
  intro.append(el('p', 'case-eyebrow', [p.location, p.year, p.type].filter(Boolean).join(' · ')));
  intro.append(el('h1', 'case-title', p.headline));
  // Optional `summaryFigure: { after, src, alt, caption }` places one drawing after summary[after].
  const sf = p.summaryFigure;
  [].concat(p.summary || []).forEach((para, n) => {
    intro.append(el('p', 'case-summary', para));
    if (!sf || sf.after !== n) return;
    // Same markup and zoom behaviour as the gallery figures.
    const fig = el('figure', 'case-feature');
    const a = el('a');
    a.href = sf.src;
    a.setAttribute('aria-label', `Open ${sf.caption || sf.alt} full size`);
    a.addEventListener('click', (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      if (drawing && !window.getSelection().isCollapsed) return;
      openViewer([{ drawing, src: sf.src, alt: sf.alt, label: '', title: sf.caption || '' }], 0, a, 'image');
    });
    const drawing = sf.drawing && document.getElementById(sf.drawing)?.content.firstElementChild.cloneNode(true);
    if (drawing) {
      drawing.querySelector('image').setAttribute('href', sf.src);
      drawing.setAttribute('aria-label', sf.alt);
      a.append(drawing);
    } else {
      a.append(img(sf.src, sf.alt));
    }
    fig.append(a);
    if (sf.caption) fig.append(el('figcaption', null, sf.caption));
    intro.append(fig);
  });
  const facts = el('dl', 'case-facts');
  (p.facts || []).forEach((f) => {
    const d = el('div', 'case-fact');
    d.append(el('dt', null, f.label), el('dd', null, f.value));
    facts.append(d);
  });
  intro.append(facts);
  root.append(intro);

  // Hero
  if (p.hero) {
    const fig = el('figure', 'case-hero');
    const i = img(p.hero.src, p.hero.alt, p.hero.srcset, p.hero.sizes || '(max-width: 1100px) 100vw, 1040px');
    i.loading = 'eager';
    fig.append(i);
    if (p.hero.caption) fig.append(el('figcaption', null, p.hero.caption));
    root.append(fig);
  }

  // Approach (or a project's own heading for it); `movesFirst` places it before the galleries.
  function renderMoves() {
    if (!p.moves || !p.moves.length) return;
    const sec = el('section', 'case-section case-section--moves');
    sec.append(el('h2', 'case-heading', p.movesHeading || 'Approach'));
    const ol = el('ol', 'case-moves');
    p.moves.forEach((m) => {
      const li = el('li');
      li.append(el('h3', null, m.title), el('p', null, m.body));
      ol.append(li);
    });
    sec.append(ol);
    root.append(sec);
  }
  if (p.movesFirst) renderMoves();

  // Before/after slider. An image entry with `compare: { before, after, width, height }` (each side
  // { src, srcset, alt, label }) renders as two stacked images; enhance() turns that into a draggable
  // slider, so the stacked markup is also the fallback if the script fails.
  function compareFigure(x) {
    const c = x.compare;
    const sizes = '(max-width: 1088px) 100vw, 1040px';
    const fig = el('figure', 'case-feature case-compare');
    const frame = el('div', 'case-compare__frame');
    const panes = [c.before, c.after].map((side, n) => {
      const pane = el('div', `case-compare__pane case-compare__pane--${n ? 'after' : 'before'}`);
      const im = img(side.src, side.alt, side.srcset, sizes);
      if (c.width && c.height) { im.width = c.width; im.height = c.height; }
      pane.append(im);
      if (side.label) pane.append(el('span', 'case-compare__label', side.label));
      frame.append(pane);
      return pane;
    });
    fig.append(frame);
    if (x.caption) fig.append(el('figcaption', null, x.caption));
    try { enhanceCompare(fig, frame, panes[1], c); } catch (e) { fig.classList.remove('is-enhanced'); }
    return fig;
  }

  function enhanceCompare(fig, frame, after, c) {
    const handle = el('div', 'case-compare__handle');
    handle.tabIndex = 0;
    handle.setAttribute('role', 'slider');
    handle.setAttribute('aria-label', 'Before and after comparison');
    handle.setAttribute('aria-valuemin', '0');
    handle.setAttribute('aria-valuemax', '100');
    handle.setAttribute('aria-orientation', 'horizontal');
    handle.append(el('span', 'case-compare__knob'));
    if (c.width && c.height) frame.style.aspectRatio = `${c.width} / ${c.height}`;
    let pos = 50;
    const set = (v) => {
      pos = Math.min(100, Math.max(0, v));
      frame.style.setProperty('--pos', `${pos}%`);
      handle.setAttribute('aria-valuenow', String(Math.round(pos)));
      handle.setAttribute('aria-valuetext', `${Math.round(pos)}% ${c.before.label || 'before'} image, ${Math.round(100 - pos)}% ${c.after.label || 'after'} image`);
    };
    const fromPointer = (e) => {
      const r = frame.getBoundingClientRect();
      if (r.width) set(((e.clientX - r.left) / r.width) * 100);
    };
    let dragging = false;
    frame.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      dragging = true;
      frame.setPointerCapture(e.pointerId);
      frame.classList.add('is-dragging');
      fromPointer(e);
      handle.focus({ preventScroll: true });
      e.preventDefault();
    });
    frame.addEventListener('pointermove', (e) => { if (dragging) fromPointer(e); });
    const end = () => { dragging = false; frame.classList.remove('is-dragging'); };
    frame.addEventListener('pointerup', end);
    frame.addEventListener('pointercancel', end);
    frame.addEventListener('lostpointercapture', end);
    handle.addEventListener('keydown', (e) => {
      const step = { ArrowLeft: -5, ArrowDown: -5, ArrowRight: 5, ArrowUp: 5, PageDown: -10, PageUp: 10 }[e.key];
      if (step != null) set(pos + step);
      else if (e.key === 'Home') set(0);
      else if (e.key === 'End') set(100);
      else return;
      e.preventDefault();
    });
    frame.append(handle);
    fig.classList.add('is-enhanced');
    // Intro: rest on the whole "before" image, then, once the slider scrolls into view, ease across to 20% before / 80% after
    // (a hint that it can be dragged). Any touch, key or drag by the reader cancels it; reduced motion keeps the 50% start.
    const calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (calm || !('IntersectionObserver' in window) || !window.requestAnimationFrame) { set(50); return; }
    set(100);
    let raf = 0, delay = 0;
    const stop = () => { cancelAnimationFrame(raf); clearTimeout(delay); };
    ['pointerdown', 'keydown'].forEach((t) => frame.addEventListener(t, stop, true));
    const io = new IntersectionObserver((entries) => {
      if (!entries.some((en) => en.isIntersecting)) return;
      io.disconnect();
      delay = setTimeout(() => {
        const from = pos, to = 20, ms = 1000, t0 = performance.now();
        const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2); // easeInOutCubic
        const tick = (now) => {
          const t = Math.min(1, (now - t0) / ms);
          set(from + (to - from) * ease(t));
          if (t < 1) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      }, 250);
    }, { threshold: 0.6 });
    io.observe(frame);
  }

  // Sections: a heading, optional text (body paragraphs, a quote, a facts list) and an optional gallery.
  // Galleries open their images in the same viewer as the drawing sets.
  // Optional: `variant` adds a section class; an image's `shape` adds an is-<shape> class;
  // an image's `label` is shown before its caption, as on drawing sheets.
  const features = p.features || (p.feature ? [p.feature] : []);
  features.forEach((f) => {
    const shots = f.images || (f.src ? [f] : []);
    const zoomable = shots.filter((x) => !x.compare);
    const viewerItems = zoomable.map((x) => ({ src: x.src, full: x.full, alt: x.alt, label: x.label || f.heading, title: x.caption || '' }));
    const sec = el('section', 'case-section');
    if (f.variant) sec.classList.add(`case-section--${f.variant}`);
    const gallery = f.grid ? el('div', 'case-sheets') : sec;
    const figureClass = f.grid ? 'case-sheet' : 'case-feature';
    sec.append(el('h2', 'case-heading', f.heading));
    if (f.body || f.quote || f.facts) {
      const text = el('div', 'case-section__text');
      [].concat(f.body || []).forEach((para) => text.append(el('p', 'case-summary', para)));
      if (f.quote) {
        const q = el('blockquote', 'case-quote');
        q.append(el('p', null, f.quote.text));
        if (f.quote.cite) q.append(el('footer', null, f.quote.cite));
        text.append(q);
      }
      if (f.facts) {
        const dl = el('dl', 'case-facts');
        f.facts.forEach((x) => {
          const d = el('div', 'case-fact');
          d.append(el('dt', null, x.label), el('dd', null, x.value));
          dl.append(d);
        });
        text.append(dl);
      }
      sec.append(text);
    }
    shots.forEach((x) => {
      if (x.compare) {
        gallery.append(compareFigure(x));
        return;
      }
      const i = zoomable.indexOf(x);
      const fig = el('figure', figureClass);
      if (x.shape) fig.classList.add(`is-${x.shape}`);
      const a = el('a');
      a.href = x.full || x.src;
      a.setAttribute('aria-label', `Open ${x.caption || x.alt || f.heading} full size`);
      a.addEventListener('click', (e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        openViewer(viewerItems, i, a, 'image');
      });
      a.append(img(x.src, x.alt));
      fig.append(a);
      if (x.label) {
        const cap = el('figcaption');
        cap.append(el('span', 'case-sheet__label', x.label), document.createTextNode(x.caption || ''));
        fig.append(cap);
      } else if (x.caption) fig.append(el('figcaption', null, x.caption));
      gallery.append(fig);
    });
    if (f.grid && shots.length) sec.append(gallery);
    root.append(sec);
  });

  if (!p.movesFirst) renderMoves();

  if (p.link) {
    const link = el('a', 'case-pdf', p.link.label);
    link.href = p.link.href;
    link.target = '_blank';
    link.rel = 'noopener';
    root.append(link);
  }

  // 3D model
  if (p.model) {
    const sec = el('section', 'case-section');
    sec.append(el('h2', 'case-heading', '3D model'));
    sec.append(p.model.embed && webgl() ? liveModel(p.model) : modelLink(p.model));
    if (p.model.caption) sec.append(el('p', 'case-note', p.model.caption));
    root.append(sec);
  }

  // Vector drawings are stored gzipped (.svg.gz), about a tenth of the size, because every deployment stores the committed
  // files as they are. The viewer unpacks one when it is opened, and again only after a failure.
  const PACKED = /\.svg\.gz$/;
  const unpacked = new Map();
  function unpack(url) {
    if (!unpacked.has(url)) {
      const job = (async () => {
        const res = await fetch(url);
        if (!res.ok) throw new Error(`${res.status} ${url}`);
        let data = await res.arrayBuffer();
        // A server may send Content-Encoding: gzip, in which case the browser has unpacked it already.
        const [a, b] = new Uint8Array(data, 0, 2);
        if (a === 0x1f && b === 0x8b) {
          data = await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
        }
        return URL.createObjectURL(new Blob([data], { type: 'image/svg+xml' }));
      })();
      job.catch(() => unpacked.delete(url));
      unpacked.set(url, job);
    }
    return unpacked.get(url);
  }

  // Drawings
  if (p.sheets && p.sheets.length) {
    const sec = el('section', 'case-section');
    sec.append(el('h2', 'case-heading', 'Drawings'));
    const grid = el('div', 'case-sheets');
    p.sheets.forEach((s, i) => {
      const fig = el('figure', 'case-sheet');
      const a = el('a');
      a.href = PACKED.test(s.full) ? s.src : s.full || s.src; // a packed drawing opens only in the viewer
      a.setAttribute('aria-label', `Open ${s.label}: ${s.title} full size`);
      a.addEventListener('click', (e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        openViewer(p.sheets, i, a);
      });
      a.append(img(s.src, `${s.label}: ${s.title}`, null, '(max-width: 700px) 100vw, 520px'));
      fig.append(a);
      const cap = el('figcaption');
      cap.append(el('span', 'case-sheet__label', s.label), document.createTextNode(s.title));
      fig.append(cap);
      grid.append(fig);
    });
    sec.append(grid);
    if (p.pdf) {
      const link = el('a', 'case-pdf');
      link.href = p.pdf.href;
      link.target = '_blank';
      link.rel = 'noopener';
      link.append(el('span', null, p.pdf.label), el('span', 'case-pdf__meta', p.pdf.meta));
      sec.append(link);
    }
    root.append(sec);
  }

  // Outcome (optional): one paragraph or several, under a project's own heading if it has one
  if (p.outcome) {
    const sec = el('section', 'case-section case-section--outcome');
    sec.append(el('h2', 'case-heading', p.outcomeHeading || 'Outcome'));
    [].concat(p.outcome).forEach((para) => sec.append(el('p', 'case-summary', para)));
    root.append(sec);
  }

  // Footer navigation
  const nav = el('nav', 'case-footer');
  nav.setAttribute('aria-label', 'Projects');
  const back = el('a', null, '← All projects');
  back.href = '../';
  nav.append(back);
  if (next) {
    const n = el('a', 'case-next');
    n.href = `../${next.slug}/`;
    n.append(el('span', 'case-next__label', 'Next project'), el('span', null, `${next.title}, ${next.location}`));
    nav.append(n);
  }
  root.append(nav);

  // Sheet viewer: full-resolution (vector where available), zoom by resizing the image so SVGs re-render crisply.
  function openViewer(sheets, start, opener, itemName = 'sheet') {
    let i = start;
    let zoom = 1; // 1 = fit
    const box = el('div', 'viewer');
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    const bar = el('div', 'viewer__bar');
    const cap = el('p', 'viewer__caption');
    const btn = (label, text, fn) => {
      const b = el('button', 'viewer__btn', text);
      b.type = 'button';
      b.setAttribute('aria-label', label);
      b.addEventListener('click', fn);
      return b;
    };
    const zoomLabel = el('span', 'viewer__zoom', 'Fit');
    const controls = el('div', 'viewer__controls');
    controls.append(
      btn(`Previous ${itemName}`, '‹', () => go(-1)),
      btn(`Next ${itemName}`, '›', () => go(1)),
      btn('Zoom out', '−', () => setZoom(zoom / 1.6)),
      zoomLabel,
      btn('Zoom in', '+', () => setZoom(zoom * 1.6)),
      btn('Fit to screen', 'Fit', () => setZoom(1)),
      btn('Close viewer', 'Close', close)
    );
    bar.append(cap, controls);
    const stage = el('div', 'viewer__stage');
    const drawing = sheets.length === 1 && sheets[0].drawing;
    const pic = el(drawing ? 'div' : 'img', 'viewer__img');
    if (drawing) {
      pic.append(drawing.cloneNode(true));
      pic.style.padding = 'clamp(16px, 4vmin, 40px)';
    } else {
      pic.decoding = 'async';
    }
    stage.append(pic);
    box.append(bar, stage);

    let natural = { w: 1, h: 1 };
    function fitWidth() {
      const sw = stage.clientWidth - 48, sh = stage.clientHeight - 48;
      return Math.max(1, Math.min(sw, (sh * natural.w) / natural.h));
    }
    function setZoom(z, cx, cy) {
      const prev = zoom;
      zoom = Math.min(8, Math.max(1, z));
      const fx = cx == null ? stage.clientWidth / 2 : cx;
      const fy = cy == null ? stage.clientHeight / 2 : cy;
      const px = (stage.scrollLeft + fx) / (pic.offsetWidth || 1);
      const py = (stage.scrollTop + fy) / (pic.offsetHeight || 1);
      pic.style.width = `${Math.round(fitWidth() * zoom)}px`;
      stage.classList.toggle('is-zoomed', zoom > 1);
      zoomLabel.textContent = zoom === 1 ? 'Fit' : `${Math.round(zoom * 100)}%`;
      if (prev !== zoom) {
        stage.scrollLeft = px * pic.offsetWidth - fx;
        stage.scrollTop = py * pic.offsetHeight - fy;
      }
    }
    function show() {
      const s = sheets[i];
      cap.textContent = '';
      cap.append(el('span', 'case-sheet__label', s.label), document.createTextNode(s.title));
      if (drawing) {
        const { width, height } = drawing.viewBox.baseVal;
        natural = { w: width, h: height };
        setZoom(1);
        return;
      }
      pic.alt = s.alt || `${s.label}: ${s.title}`;
      zoom = 1;
      pic.style.width = '';
      pic.onload = () => {
        natural = { w: pic.naturalWidth || 1600, h: pic.naturalHeight || 1000 };
        setZoom(1);
      };
      const full = s.full || s.src;
      if (!PACKED.test(full)) {
        pic.src = full;
        return;
      }
      const use = (url) => { if (sheets[i] === s) pic.src = url; };
      unpack(full).then(use, () => use(s.src)); // the preview image if the drawing cannot be unpacked
    }
    function go(d) { i = (i + d + sheets.length) % sheets.length; show(); }
    function close() {
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onResize);
      box.remove();
      document.documentElement.classList.remove('viewer-open');
      if (opener) opener.focus();
    }
    function onKey(e) {
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowRight') go(1);
      else if (e.key === 'ArrowLeft') go(-1);
      else if (e.key === '+' || e.key === '=') setZoom(zoom * 1.6);
      else if (e.key === '-') setZoom(zoom / 1.6);
    }
    const onResize = () => setZoom(zoom);
    pic.addEventListener('dblclick', (e) => {
      const r = stage.getBoundingClientRect();
      setZoom(zoom > 1 ? 1 : 3, e.clientX - r.left, e.clientY - r.top);
    });
    stage.addEventListener('wheel', (e) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      e.preventDefault();
      const r = stage.getBoundingClientRect();
      setZoom(zoom * (e.deltaY < 0 ? 1.15 : 1 / 1.15), e.clientX - r.left, e.clientY - r.top);
    }, { passive: false });
    // Drag to pan when zoomed.
    let drag = null;
    stage.addEventListener('pointerdown', (e) => {
      if (zoom === 1 || e.pointerType !== 'mouse' || (drawing && e.target.closest('text'))) return;
      drag = { x: e.clientX, y: e.clientY, l: stage.scrollLeft, t: stage.scrollTop };
      stage.setPointerCapture(e.pointerId);
    });
    stage.addEventListener('pointermove', (e) => {
      if (!drag) return;
      stage.scrollLeft = drag.l - (e.clientX - drag.x);
      stage.scrollTop = drag.t - (e.clientY - drag.y);
    });
    stage.addEventListener('pointerup', () => { drag = null; });
    stage.addEventListener('click', (e) => { if (e.target === stage && zoom === 1) close(); });

    document.addEventListener('keydown', onKey);
    window.addEventListener('resize', onResize);
    document.documentElement.classList.add('viewer-open');
    document.body.append(box);
    show();
    controls.lastChild.focus();
  }
})();
