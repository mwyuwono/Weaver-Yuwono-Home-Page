/**
 * Projects hub: one list of window.WY_PROJECTS, in data order.
 * A card is a single image (card.src) or a stack of cutouts (card.layers) that drift gently.
 */
(function () {
  const items = window.WY_PROJECTS || [];
  const list = document.getElementById('hub-list');
  if (!list) return;

  const SVG = 'http://www.w3.org/2000/svg';
  // Seconds per bob and start offset for each layer, so the bags never move in step.
  const DRIFT = [[8.2, -1.4], [7.4, -4.6], [8.8, -2.9], [7.8, -6.1], [7.0, -0.5]];

  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };

  // A drawn arrow, the same on every device: a text arrow (↗) turns into an emoji tile on iOS.
  const arrow = () => {
    const s = document.createElementNS(SVG, 'svg');
    s.setAttribute('class', 'hub-item__arrow');
    s.setAttribute('viewBox', '0 0 16 16');
    s.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS(SVG, 'path');
    path.setAttribute('d', 'M2 8h12M9.5 3.5L14 8l-4.5 4.5');
    s.append(path);
    return s;
  };

  // Title with the arrow tied to its last word, so the arrow never wraps onto a line alone.
  const title = (text) => {
    const h = el('h2', 'hub-item__title');
    const cut = text.lastIndexOf(' ') + 1;
    const tail = el('span', 'hub-item__tail', text.slice(cut));
    tail.append(arrow());
    h.append(text.slice(0, cut), tail);
    return h;
  };

  const image = (card, eager) => {
    const im = el('img');
    // loading, sizes and srcset must be set before src, or the browser
    // starts fetching src immediately (ignoring lazy and the srcset choice).
    im.loading = eager ? 'eager' : 'lazy';
    im.decoding = 'async';
    im.sizes = '(max-width: 760px) 100vw, 560px';
    if (card.srcset) im.srcset = card.srcset;
    im.src = card.src;
    im.alt = card.alt || '';
    return im;
  };

  const layered = (card, eager) => {
    const stage = el('div', 'hub-layers');
    stage.setAttribute('role', 'img');
    stage.setAttribute('aria-label', card.alt || '');
    card.layers.forEach((l, i) => {
      const [dur, delay] = DRIFT[i % DRIFT.length];
      const g = el('div', 'hub-layer');
      g.style.setProperty('--i', i);
      g.style.setProperty('--dur', `${dur}s`);
      g.style.setProperty('--delay', `${delay}s`);
      const shadow = el('div', 'hub-layer__shadow');
      const w = l.width * 0.84;
      Object.assign(shadow.style, { left: `${l.left + (l.width - w) / 2}%`, top: `${l.bottom - 4.6}%`, width: `${w}%` });
      const im = el('img', 'hub-layer__img');
      im.loading = eager ? 'eager' : 'lazy';
      im.decoding = 'async';
      im.alt = '';
      im.src = l.src;
      Object.assign(im.style, { left: `${l.left}%`, top: `${l.top}%`, width: `${l.width}%` });
      g.append(shadow, im);
      stage.append(g);
    });
    return stage;
  };

  // The room stays fixed. Each transparent layer covers only the four drapes.
  const animateFabrics = (card, sources) => {
    card.id = 'fabric';
    card.style.position = 'relative';
    card.firstChild.style.transform = 'none';
    if (!('IntersectionObserver' in window)) return;
    const count = sources.length + 1;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    const layers = document.createElement('div');
    layers.style.cssText = 'position:absolute;inset:0;pointer-events:none';
    card.append(layers);
    let loaded, ready = false, near = false, visible = false, hover = false, played = false;
    let frame, step = 0, progress = 0, last, exit;

    function load() {
      if (loaded || reduce.matches) return;
      loaded = true;
      const images = sources.map(src => {
        const img = new Image();
        img.alt = '';
        img.style.cssText = 'position:absolute;inset:0;opacity:0;transform:none';
        img.src = src;
        layers.append(img);
        return img;
      });
      // Leave the original room visible if an overlay fails to load.
      Promise.all(images.map(img => img.decode()))
        .then(() => card.firstChild.decode())
        .then(() => {
          ready = true;
          sync();
        })
        .catch(() => layers.replaceChildren());
    }

    function reset() {
      cancelAnimationFrame(frame);
      frame = last = null;
      step = progress = 0;
      if (exit) exit.cancel();
      exit = null;
      for (const img of layers.children) img.style.opacity = 0;
    }

    function tick(t) {
      const hold = hover ? 3000 / count : 1000;
      const fade = hover ? 2000 / count : 800;
      const dt = last == null ? 0 : Math.min(250, t - last);
      last = t;
      // Count each hold and dissolve separately, preserving the blend on speed changes.
      progress += dt / (step % 2 ? fade : hold);
      if (progress >= 1) {
        const extra = (progress - 1) * (step % 2 ? fade : hold);
        progress = extra / (step % 2 ? hold : fade);
        step++;
        if (step === count * 2) {
          if (!hover) return reset();
          step = 0;
        }
      }
      const current = Math.floor(step / 2);
      const mix = step % 2 ? progress * progress * (3 - 2 * progress) : 0;
      for (let i = 0; i < sources.length; i++) {
        const opacity = i === current ? mix : i === current - 1 ? (current === sources.length ? 1 - mix : 1) : 0;
        layers.children[i].style.opacity = opacity;
      }
      frame = requestAnimationFrame(tick);
    }

    function sync() {
      if (reduce.matches || document.hidden) return reset();
      if (near || hover) load();
      if (!visible && !hover) return reset();
      if (!ready || frame || (played && !hover)) return;
      played = true;
      frame = requestAnimationFrame(tick);
    }

    new IntersectionObserver(([e]) => {
      near = e.isIntersecting;
      sync();
    }, { rootMargin: '300px' }).observe(card);
    new IntersectionObserver(([e]) => {
      visible = e.intersectionRatio >= 0.35;
      sync();
    }, { threshold: [0, 0.35] }).observe(card);

    card.addEventListener('pointerenter', e => {
      if (e.pointerType !== 'mouse') return;
      hover = true;
      if (exit) reset();
      sync();
    });
    card.addEventListener('pointerleave', () => {
      if (!hover) return;
      hover = false;
      if (!frame) return;
      cancelAnimationFrame(frame);
      exit = layers.animate([{opacity:1},{opacity:0}], {duration:400,easing:'ease-in-out'});
      exit.onfinish = reset;
    });
    reduce.addEventListener('change', sync);
    document.addEventListener('visibilitychange', sync);
  };

  items.forEach((p, i) => {
    const li = el('li', 'hub-item');
    const a = el('a', 'hub-item__link');
    a.href = p.href || `${p.slug}/`;
    if (p.href) a.rel = 'noopener';

    const media = el('div', p.card.layers ? 'hub-item__media hub-item__media--layers' : 'hub-item__media');
    media.append(p.card.layers ? layered(p.card, i < 2) : image(p.card, i < 2));

    if (p.card.fabrics) animateFabrics(media, p.card.fabrics);

    if (p.card.typing) {
      media.classList.add('hub-type');
      const scene = el('div', 'hub-type__scene');
      const still = media.firstChild;
      scene.append(still);
      // Reuse the same decoded artwork for each moving cutout.
      for (const part of ['code', 'answer', 'x', 'i', 'n', 't']) {
        const slice = still.cloneNode();
        slice.alt = '';
        slice.className = 'hub-type__' + part;
        scene.append(slice);
      }
      media.append(scene);
    }

    const text = el('div', 'hub-item__text');
    text.append(el('p', 'case-eyebrow', [p.location, p.year].filter(Boolean).join(' · ')));
    text.append(title(p.title));
    const headline = p.cardHeadline || p.headline;
    const type = p.cardType || p.type;
    if (headline) text.append(el('p', 'hub-item__headline', headline));
    if (type) text.append(el('p', 'hub-item__type', type));

    a.append(media, text);
    li.append(a);
    list.append(li);
  });
})();
