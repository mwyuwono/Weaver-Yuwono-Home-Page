// Entry point for the Andover Trask hero. Three.js is only downloaded when the parallax will actually run;
// phones, portrait screens and reduced-motion visitors keep the static photo.
import type { HeroParallaxRig } from './rig';

declare global {
  interface Window {
    atHero?: HeroParallaxRig;
  }
}

// Keep in step with the media query in andover-trask.css.
const enhance = window.matchMedia(
  '(min-width: 768px) and (min-aspect-ratio: 17/20) and (prefers-reduced-motion: no-preference)',
);

const figure = document.querySelector<HTMLElement>('[data-project="andover-trask"] .case-hero');
const photo = figure?.querySelector('img');

if (figure && photo) {
  const stage = document.createElement('div');
  stage.className = 'at-hero-stage';
  photo.replaceWith(stage);
  stage.append(photo);

  let teardown: (() => void) | null = null;
  let run = 0;

  const update = async () => {
    const current = ++run;
    teardown?.();
    teardown = null;
    if (!enhance.matches) return;

    const { HeroParallaxRig } = await import('./rig');
    if (current !== run) return;

    const canvas = document.createElement('canvas');
    canvas.className = 'at-hero-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    stage.append(canvas);

    const size = stage.clientWidth * Math.min(window.devicePixelRatio, 2) > 1600 ? 2560 : 1600;
    const layer = (name: string) => `../assets/images/andover-trask-hero-${name}-${size}.webp`;
    try {
      const rig = new HeroParallaxRig({
        container: stage,
        canvas,
        assets: {
          bg: layer('bg'),
          bgBlur: '../assets/images/andover-trask-hero-bg-blur.webp',
          mid: layer('mid'),
          fg: layer('fg'),
        },
        onReady: () => canvas.classList.add('is-ready'),
        onLost: () => canvas.classList.remove('is-ready'),
      });
      window.atHero = rig;
      teardown = () => {
        rig.destroy();
        canvas.remove();
        delete window.atHero;
      };
    } catch (error) {
      console.error('[hero] WebGL unavailable:', error);
      canvas.remove();
    }
  };

  enhance.addEventListener('change', update);
  void update();
}
