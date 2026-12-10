import * as THREE from 'three';
import { entranceStart } from './entrance';
import { backgroundFragmentShader, cutoutFragmentShader, midgroundFragmentShader, vertexShader } from './shaders';

export interface HeroParallaxOptions {
  container: HTMLElement;
  canvas: HTMLCanvasElement;
  assets: { bg: string; bgBlur: string; mid: string; fg: string };
  onReady?: () => void;
  onLost?: () => void;
}

interface Layer {
  mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  z: number;
}

const FOV = 36;
const CAM_Z = 5;
const OVERSCAN = 1.075; // must match the fallback img's CSS scale
const ENTRANCE_SECONDS = 1.35;
const GRAIN = 0.016;
// The photo is 2560 px wide, so a larger canvas costs GPU time (jerky scroll on 5K screens) and adds no detail.
const MAX_CANVAS_WIDTH = 3200;

// Scroll zoom: the camera moves toward the hands (UV of the photo, y from the bottom) while the
// background sinks back, blurs and dims. No rotation and no pointer input, so nothing skews.
const FOCUS = { u: 0.47, v: 0.25 };
const ZOOM_TRAVEL = 0.62; // how far the camera moves in: about 1.14x on the subject
const BG_Z = -2.1;
const BG_RETREAT = 0.4;
const BG_DIM = 0.15;
// The lamp swings up on its gooseneck and leans toward the viewer as the page scrolls. The pivot is where the
// arm leaves the left side of the photo, so the cut end of the arm never comes into view.
const LAMP_PIVOT = { u: 0, v: 0.35 };
const LAMP_SWING = THREE.MathUtils.degToRad(6);
const LAMP_GROW = 0.07;
// The grey peg shares the lamp's image but stands on the table: below this height (UV) it stays with the table.
const PEG_TOP = 0.28;

const easeOut = (t: number) => 1 - Math.pow(1 - THREE.MathUtils.clamp(t, 0, 1), 3);

export class HeroParallaxRig {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(FOV, 2, 0.1, 30);
  private bg?: Layer;
  private mid?: Layer;
  private peg?: Layer;
  private lamp?: Layer;
  private textures: THREE.Texture[] = [];
  private imageAspect = 2;

  private rafId: number | null = null;
  private visible = true;
  private ready = false;
  private destroyed = false;
  private lastTime = 0;
  private time = 0;
  private entranceTime = 0;
  /** Frames drawn so far; read by QA to confirm the loop stops off screen. */
  frames = 0;

  private focus = new THREE.Vector2();
  private scrollTarget = 0;
  private scroll = 0;

  private resizeObserver: ResizeObserver;
  private intersectionObserver: IntersectionObserver;

  constructor(private options: HeroParallaxOptions) {
    const { container, canvas } = options;
    this.camera.position.z = CAM_Z;

    this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.NoToneMapping;

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(container);
    this.intersectionObserver = new IntersectionObserver((entries) => {
      this.visible = entries[entries.length - 1].isIntersecting;
      if (this.visible) this.start();
      else this.stop();
    });
    this.intersectionObserver.observe(container);

    window.addEventListener('scroll', this.onScroll, { passive: true });
    document.addEventListener('visibilitychange', this.onVisibility);
    canvas.addEventListener('webglcontextlost', this.onContextLost);

    void this.load();
  }

  private async load(): Promise<void> {
    const loader = new THREE.TextureLoader();
    const texture = async (url: string) => {
      const t = await loader.loadAsync(url);
      t.colorSpace = THREE.SRGBColorSpace;
      t.minFilter = THREE.LinearFilter;
      t.generateMipmaps = false;
      this.textures.push(t);
      if (this.destroyed) t.dispose();
      return t;
    };

    try {
      const { assets } = this.options;
      const [bg, bgBlur, mid, fg] = await Promise.all(
        [assets.bg, assets.bgBlur, assets.mid, assets.fg].map(texture),
      );
      if (this.destroyed) return;

      const image = bg.image as HTMLImageElement;
      this.imageAspect = image.width / image.height;

      const shared = (map: THREE.Texture) => ({
        uMap: { value: map },
        uResolution: { value: new THREE.Vector2(1, 1) },
        uBlur: { value: 0 },
        uTime: { value: 0 },
        uGrainAmount: { value: GRAIN },
      });

      const band = (min: number, max: number) => ({ ...shared(fg), uBand: { value: new THREE.Vector2(min, max) } });
      this.bg = this.addLayer(BG_Z, 0, backgroundFragmentShader, {
        ...shared(bg),
        uBlurMap: { value: bgBlur },
        uDim: { value: 0 },
      });
      this.mid = this.addLayer(0, 1, midgroundFragmentShader, shared(mid));
      this.peg = this.addLayer(0, 2, cutoutFragmentShader, band(0, PEG_TOP));
      this.lamp = this.addLayer(0, 3, cutoutFragmentShader, band(PEG_TOP, 1));

      this.onScroll();
      this.scroll = this.scrollTarget;
      this.entranceTime =
        ENTRANCE_SECONDS *
        THREE.MathUtils.clamp(entranceStart({ waitedMs: performance.now(), scrollProgress: this.scroll }), 0, 1);

      this.ready = true;
      this.resize();
      this.render(0);
      this.options.onReady?.();
      this.start();
    } catch (error) {
      // The static photo underneath stays on screen.
      console.error('[hero] could not start parallax:', error);
    }
  }

  private addLayer(
    z: number,
    order: number,
    fragmentShader: string,
    uniforms: THREE.ShaderMaterial['uniforms'],
  ): Layer {
    const material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms,
      transparent: order > 0,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material);
    mesh.position.z = z;
    mesh.renderOrder = order;
    this.scene.add(mesh);
    return { mesh, z };
  }

  private get layers(): Layer[] {
    return [this.bg, this.mid, this.peg, this.lamp].filter((l): l is Layer => Boolean(l));
  }

  private resize(): void {
    const { clientWidth: width, clientHeight: height } = this.options.container;
    if (!width || !height) return;

    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2, Math.max(1, MAX_CANVAS_WIDTH / width)));
    this.renderer.setSize(width, height, false);
    const aspect = width / height;
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();

    // Cover-fit the photo to the view at z = 0, then size each plane for its own distance,
    // so all three line up exactly when the camera is at rest.
    const visibleH = 2 * Math.tan(THREE.MathUtils.degToRad(FOV) / 2) * CAM_Z;
    const visibleW = visibleH * aspect;
    const w = aspect > this.imageAspect ? visibleW : visibleH * this.imageAspect;
    const h = w / this.imageAspect;

    for (const { mesh, z } of this.layers) {
      const k = ((CAM_Z - z) / CAM_Z) * OVERSCAN;
      mesh.scale.set(w * k, h * k, 1);
      mesh.material.uniforms.uResolution.value.set(width, height);
    }
    this.focus.set((FOCUS.u - 0.5) * w * OVERSCAN, (FOCUS.v - 0.5) * h * OVERSCAN);
    // Resizing clears the canvas; redraw now in case the loop is paused.
    if (this.ready) this.render(0);
  }

  // 0 until the hero is well into view, 1 when a bit over half of it has scrolled past the top,
  // so the whole zoom happens while the photo is on screen.
  private onScroll = (): void => {
    const { top, height } = this.options.container.getBoundingClientRect();
    const pageTop = top + window.scrollY;
    const start = Math.max(0, pageTop - window.innerHeight * 0.5);
    const end = pageTop + height * 0.6;
    this.scrollTarget = THREE.MathUtils.clamp((window.scrollY - start) / Math.max(end - start, 1), 0, 1);
  };

  private onVisibility = (): void => {
    if (document.hidden) this.stop();
    else this.start();
  };

  private onContextLost = (): void => {
    this.stop();
    this.ready = false;
    this.options.onLost?.();
  };

  private start(): void {
    if (this.rafId !== null || !this.ready || !this.visible || document.hidden) return;
    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  private stop(): void {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    this.rafId = null;
  }

  private loop = (now: number): void => {
    const dt = THREE.MathUtils.clamp((now - this.lastTime) / 1000, 0, 0.05);
    this.lastTime = now;
    this.render(dt);
    this.rafId = requestAnimationFrame(this.loop);
  };

  private render(dt: number): void {
    this.time += dt;
    this.entranceTime += dt;
    const entrance = easeOut(this.entranceTime / ENTRANCE_SECONDS);
    const remaining = 1 - entrance;

    // Exponential damping: the same feel at 60 Hz and 120 Hz.
    this.scroll += (this.scrollTarget - this.scroll) * (1 - Math.exp(-6.5 * dt));
    const zoom = this.scroll;

    // Moving along the line from the rest position to the focus point keeps the hands fixed on screen.
    const travel = zoom * ZOOM_TRAVEL;
    const toward = travel / CAM_Z;
    // The entrance pull-back fades out as the zoom starts; stacked together they would expose plane edges.
    const dolly = remaining * Math.max(0, 1 - zoom * 4);
    this.camera.position.set(
      this.focus.x * toward,
      this.focus.y * toward - dolly * 0.05,
      CAM_Z - travel + dolly * 0.2,
    );

    for (const { mesh } of this.layers) mesh.material.uniforms.uTime.value = this.time;
    if (this.bg) {
      this.bg.mesh.position.z = BG_Z - zoom * BG_RETREAT;
      this.bg.mesh.material.uniforms.uBlur.value = zoom;
      this.bg.mesh.material.uniforms.uDim.value = zoom * BG_DIM;
    }
    if (this.mid) this.mid.mesh.material.uniforms.uBlur.value = remaining * 2.6;
    this.swingLamp(zoom);

    this.renderer.render(this.scene, this.camera);
    this.frames++;
  }

  /** Rotates and enlarges the lamp's plane about the pivot; at zoom 0 it lines up with the photo. */
  private swingLamp(zoom: number): void {
    if (!this.lamp) return;
    const { mesh } = this.lamp;
    const px = (LAMP_PIVOT.u - 0.5) * mesh.scale.x;
    const py = (LAMP_PIVOT.v - 0.5) * mesh.scale.y;
    const angle = zoom * LAMP_SWING;
    const grow = 1 + zoom * LAMP_GROW;
    const cos = Math.cos(angle) * grow;
    const sin = Math.sin(angle) * grow;
    // The mesh's own scale is non-uniform (2:1), so rotate in world units with a matrix instead of mesh.rotation.
    mesh.matrixAutoUpdate = false;
    mesh.matrix
      .set(cos, -sin, 0, px - cos * px + sin * py, sin, cos, 0, py - sin * px - cos * py, 0, 0, 1, 0, 0, 0, 0, 1)
      .multiply(new THREE.Matrix4().makeScale(mesh.scale.x, mesh.scale.y, 1));
    mesh.matrixWorldNeedsUpdate = true;
  }

  destroy(): void {
    this.destroyed = true;
    this.ready = false;
    this.stop();
    this.resizeObserver.disconnect();
    this.intersectionObserver.disconnect();
    window.removeEventListener('scroll', this.onScroll);
    document.removeEventListener('visibilitychange', this.onVisibility);
    this.options.canvas.removeEventListener('webglcontextlost', this.onContextLost);
    for (const { mesh } of this.layers) {
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
    this.textures.forEach((t) => t.dispose());
    this.renderer.dispose();
  }
}
