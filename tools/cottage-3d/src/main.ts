/**
 * Entry point: loads the house data, builds the model, wires scene, animation
 * and UI together, and mounts everything into #cottage-root.
 */
import './style.css';
import * as THREE from 'three';
import { loadHouseData } from './data';
import { loadBakedLines } from './data/lines';
import { House } from './model/House';
import { createRenderer } from './scene/createRenderer';
import { Pipeline } from './render/Pipeline';
import { createCamera, createControls } from './scene/createCamera';
import { addLights } from './scene/lights';
import { RenderLoop } from './scene/RenderLoop';
import { ExplodeController } from './anim/ExplodeController';
import { TweenSet } from './anim/tween';
import { Controls } from './ui/Controls';
import type { QaFace } from './scene/qaView';
import { IN } from './units';
import type { LevelId } from './data/schema';

/** Camera stays this far above the terrain (feet). */
const GROUND_CLEARANCE_FT = 1.5;

/**
 * `?embed=1`: the model runs inside an iframe at the top of the case page, which drives it: `cottage:tour` sets the point
 * in the scroll tour, and `cottage:mode` = 'full' hands the model to the visitor, with the control bar, orbit and zoom.
 */
const EMBED = new URLSearchParams(location.search).get('embed') === '1';

function toParent(type: string): void {
  if (EMBED && window.parent !== window) window.parent.postMessage({ type }, location.origin);
}

function webglAvailable(): boolean {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

async function start(root: HTMLElement): Promise<void> {
  const loading = document.getElementById('cottage-loading');
  if (EMBED) document.body.classList.add('embed');
  if (!webglAvailable()) {
    loading?.setAttribute('hidden', '');
    document.getElementById('cottage-fallback')?.removeAttribute('hidden');
    toParent('cottage:unavailable');
    return;
  }

  const [data, baked] = await Promise.all([loadHouseData(), loadBakedLines()]);
  const qa = new URLSearchParams(location.search).get('qa');
  const qaFace = (['front', 'rear', 'left', 'right'].includes(qa ?? '') ? qa : null) as QaFace | null;
  const renderer = createRenderer(root, qaFace !== null || new URLSearchParams(location.search).has('clay'));
  const scene = new THREE.Scene();
  const camera = createCamera();
  const house = new House(data, { baked });
  let explode: ExplodeController | null = null;
  const controls = createControls(camera, renderer.domElement, (x, z) => (explode?.groundActive === false ? -Infinity : (house.grade.y(x / IN, z / IN) * IN) + GROUND_CLEARANCE_FT));
  scene.add(house.root);
  addLights(scene, house.center);

  if (qaFace) {
    // Dev-only straight-on elevation for qa/overlay.mjs; no UI, no animation.
    const { applyQaView } = await import('./scene/qaView');
    const { clientWidth: w, clientHeight: h } = root;
    renderer.setSize(w, h, false);
    const ortho = applyQaView(scene, renderer, house, data, qaFace, house.center, { w, h });
    renderer.render(scene, ortho);
    loading?.classList.add('done');
    document.body.dataset.qaReady = '1';
    return;
  }

  const clayName = new URLSearchParams(location.search).get('clay');
  if (clayName) {
    // Dev-only clay review render for qa/clay.mjs (Rome-rear look, named cameras); window.__cottageGlb exports the GLB.
    const { applyClayView, exportClayGlb } = await import('./scene/clayView');
    const { clientWidth: w, clientHeight: h } = root;
    renderer.setSize(w, h, false);
    const cam = applyClayView(scene, renderer, house, clayName, { w, h });
    if (!cam) throw new Error(`unknown clay camera ${clayName}`);
    renderer.render(scene, cam);
    (window as unknown as { __cottageGlb: () => Promise<string> }).__cottageGlb = () => exportClayGlb(house);
    loading?.classList.add('done');
    document.body.dataset.clayReady = '1';
    return;
  }

  const tweens = new TweenSet();
  const pipeline = new Pipeline(renderer);
  const loop = new RenderLoop(pipeline, scene, camera, controls, tweens);
  explode = new ExplodeController(house, camera, controls, tweens);
  const ex = explode;

  let reframe = false; // set when the embed opens full screen: re-fit the model once the new size lands
  let onResize: (() => void) | null = null;
  const resize = () => {
    const { clientWidth: w, clientHeight: h } = root;
    pipeline.setSize(w, h);
    camera.aspect = w / Math.max(h, 1);
    camera.updateProjectionMatrix();
    onResize?.();
    loop.invalidate();
  };
  resize();
  ex.snapCamera();
  // QA: `?cam=px,py,pz,tx,ty,tz` (house inches) places the camera for close-up screenshots (qa/shots.mjs cam).
  // `?state=exploded|basement|first|second` starts in that view state.
  const st = new URLSearchParams(location.search).get('state');
  if (st === 'exploded') ex.explode();
  else if (data.levels.some((l) => l.id === st)) ex.isolate(st as LevelId);
  const cam = new URLSearchParams(location.search).get('cam')?.split(',').map(Number);
  if (cam?.length === 6 && cam.every(Number.isFinite)) {
    tweens.cancel('camera');
    camera.position.set(cam[0] * IN, cam[1] * IN, cam[2] * IN);
    controls.target.set(cam[3] * IN, cam[4] * IN, cam[5] * IN);
    controls.update();
  }
  new ResizeObserver(resize).observe(root);

  const ui = new Controls(root, {
    assemble: () => ex.assemble(),
    explode: () => ex.explode(),
    isolate: (id) => ex.isolate(id),
    resetView: () => ex.resetView(),
    plate: (id) => ex.plate(id),
  }, data.levels.map((l) => l.id));
  ex.onState = (s) => ui.setState(s);
  ui.setState(ex.state);
  ex.insets = () => { // header at the top, control bar at the bottom (plus a little air); hidden ones take no room
    const rect = root.getBoundingClientRect();
    const shown = (sel: string) => { const n = document.querySelector(sel); return n && n.getClientRects().length ? n.getBoundingClientRect() : null; };
    const header = shown('.site-header')?.bottom ?? rect.top;
    const bar = shown('.ctl-bar')?.top ?? rect.bottom;
    return { top: Math.max(0, header - rect.top) + 8, bottom: Math.max(0, rect.bottom - bar) + 8, height: rect.height };
  };

  if (EMBED) {
    const at = { p: 0, turn: 0 };
    let full = false;
    const showTour = () => { if (!full) { ex.tour(at.p, at.turn); loop.invalidate(); } };
    onResize = () => { if (full && reframe) ex.resetView(); else showTour(); reframe = false; };
    const setMode = (on: boolean, explode: boolean) => {
      full = on;
      document.body.classList.toggle('full', on);
      controls.enabled = on;
      reframe = on;
      if (!on) showTour();
      else if (explode) ex.explode();
      else ex.assemble();
      window.setTimeout(() => { if (reframe) onResize?.(); }, 300); // in case the size did not change
    };
    ex.tour(0.75); // drawn once unseen, while the ground is fading: the graphics card prepares it now, not mid-scroll
    pipeline.render(scene, camera);
    setMode(false, false);
    window.addEventListener('message', (e) => {
      if (e.origin !== location.origin) return;
      if (e.data?.type === 'cottage:tour') { at.p = e.data.p; at.turn = e.data.turn; showTour(); }
      if (e.data?.type === 'cottage:mode') setMode(e.data.mode === 'full', !!e.data.explode);
    });
    window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && full) toParent('cottage:close'); });
  }

  loop.onFirstFrame = () => {
    console.info(`[cottage-3d] draw calls (first frame, all passes): ${pipeline.stats.calls}, triangles: ${pipeline.stats.triangles}, segments: ${house.lineSegments}`);
    root.setAttribute('aria-busy', 'false');
    loading?.classList.add('done');
    toParent('cottage:ready');
  };
  loop.invalidate();
}

const root = document.getElementById('cottage-root');
if (root) {
  start(root).catch((err) => {
    console.error(err);
    const note = document.getElementById('cottage-loading');
    if (note) note.textContent = 'Sorry, the model could not be loaded.';
  });
}
