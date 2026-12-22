/**
 * Projects hub: one list of window.WY_PROJECTS, in data order.
 * A card is a single image (card.src), a stack of cutouts (card.layers) that drift gently,
 * or a Bulfinch finding (card.finding), drawn in HTML and lit by the cursor.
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

  // Bulfinch: a finding on glass in front of an arch. Its mark comes from bulfinch/orb.js.
  const finding = (card) => {
    const f = card.finding;
    const stage = el('div', 'hub-bf');
    stage.setAttribute('role', 'img');
    stage.setAttribute('aria-label', card.alt);
    const cast = '<div class="hub-bf__cast"></div>';
    stage.innerHTML = `${cast}<div class="hub-bf__arch"><div class="hub-bf__shade"></div><div class="hub-bf__lit"></div>${cast}</div>
      <div class="hub-bf__glass"><div class="hub-bf__halo"><span><i></i></span><i></i></div>
      <div class="hub-bf__who"><span class="hub-bf__mark">${ORB.html('100%', null, { id: 'hub', crop: true, boost: 1.4 })}</span><b>Bulfinch</b><small></small></div>
      <p class="hub-bf__title"></p><span class="hub-bf__btn"></span></div>`;
    stage.querySelector('small').textContent = f.where;
    stage.querySelector('.hub-bf__btn').textContent = f.action;
    const title = stage.querySelector('.hub-bf__title');
    f.title.split(' ').forEach((w, i) => {
      const word = el('span', '', w);
      word.style.setProperty('--n', i);
      title.append(i ? ' ' : '', word);
    });
    return stage;
  };

  // The light sweeps in once when the card is first seen. After that the cursor is the sun: shadows fall away from it,
  // and the glass lifts while the project is under the cursor. Touch screens move the light as the page scrolls.
  const lightFinding = (link, stage) => {
    const REACH = 8.5; // shadow length at rest, in hundredths of the card's width
    const touch = matchMedia('(hover: none)');
    const glass = stage.querySelector('.hub-bf__glass');
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const now = { x: -REACH, y: REACH * 0.35, lift: 0 };
    const to = { x: REACH, y: REACH, lift: 0 };
    let raf = 0, seen = false, ease = 0.04;

    new ResizeObserver(() => stage.style.setProperty('--fh', `${glass.offsetHeight}px`)).observe(glass);
    const put = () => {
      stage.style.setProperty('--x', now.x.toFixed(3));
      stage.style.setProperty('--y', now.y.toFixed(3));
      stage.style.setProperty('--lift', now.lift.toFixed(3));
    };
    const step = () => {
      raf = 0;
      let go = false;
      for (const k in now) {
        now[k] += (to[k] - now[k]) * ease;
        if (Math.abs(to[k] - now[k]) > 0.01) go = true;
        else now[k] = to[k];
      }
      put();
      if (go) raf = requestAnimationFrame(step);
    };
    const wake = () => { if (seen && !raf) raf = requestAnimationFrame(step); };

    put();
    stage.classList.add('is-waiting');
    new IntersectionObserver(([e]) => {
      stage.classList.toggle('is-away', !e.isIntersecting);
      if (seen || e.intersectionRatio < 0.35) return;
      seen = true;
      stage.classList.remove('is-waiting');
      wake();
    }, { threshold: [0, 0.35] }).observe(stage);

    link.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      const r = stage.getBoundingClientRect(), g = glass.getBoundingClientRect();
      const cx = (e.clientX - r.left) / r.width * 2 - 1, cy = (e.clientY - r.top) / r.height * 2 - 1;
      to.x = -clamp(cx, -1.15, 1.15) * REACH * 1.15;
      to.y = clamp(0.85 - cy * 0.45, 0.4, 1.3) * REACH;
      to.lift = 1;
      ease = 0.085;
      glass.style.setProperty('--mx', `${e.clientX - g.left}px`);
      glass.style.setProperty('--my', `${e.clientY - g.top}px`);
      wake();
    }, { passive: true });
    const rest = () => { to.x = to.y = REACH; to.lift = 0; wake(); };
    link.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch') rest(); });
    link.addEventListener('focus', () => { if (link.matches(':focus-visible')) { to.lift = 1; wake(); } });
    link.addEventListener('blur', rest);
    addEventListener('scroll', () => {
      if (!touch.matches || !seen) return;
      const r = stage.getBoundingClientRect();
      to.x = (clamp((r.top + r.height / 2) / innerHeight, 0, 1) * 2 - 1) * REACH * 1.1;
      wake();
    }, { passive: true });
  };

  items.forEach((p, i) => {
    const li = el('li', 'hub-item');
    const a = el('a', 'hub-item__link');
    a.href = p.href || `${p.slug}/`;
    if (p.href) a.rel = 'noopener';

    const media = el('div', p.card.layers ? 'hub-item__media hub-item__media--layers' : 'hub-item__media');
    if (p.card.finding) {
      const stage = finding(p.card);
      media.classList.add('hub-item__media--finding');
      media.append(stage);
      lightFinding(a, stage);
    } else media.append(p.card.layers ? layered(p.card, i < 2) : image(p.card, i < 2));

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
