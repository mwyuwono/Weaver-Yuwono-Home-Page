import * as THREE from 'three';
import { entranceStart } from './entrance';
import { layerFragmentShader, midgroundFragmentShader, vertexShader } from './shaders';

export interface HeroParallaxOptions {
  container: HTMLElement;
  canvas: HTMLCanvasElement;
  assets: { bg: string; mid: string; fg: string };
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

// Scroll zoom: the camera moves toward the hands (UV of the photo, y from the bottom) while the
// background sinks back, blurs and dims. No rotation and no pointer input, so nothing skews.
const FOCUS = { u: 0.47, v: 0.25 };
const ZOOM_TRAVEL = 1.1; // how far the camera moves in: about 1.28x on the subject
const BG_Z = -2.1;
const BG_RETREAT = 0.7;
const BG_BLUR_PX = 8;
const BG_DIM = 0.25;
// The lamp is bolted to the table, so its plane sits almost flush; more depth makes it slide across the machine.
const FG_Z = 0.12;

const easeOut = (t: number) => 1 - Math.pow(1 - THREE.MathUtils.clamp(t, 0, 1), 3);

export class HeroParallaxRig {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(FOV, 2, 0.1, 30);
  private bg?: Layer;
  private mid?: Layer;
  private fg?: Layer;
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

    this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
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
      const [bg, mid, fg] = await Promise.all([texture(assets.bg), texture(assets.mid), texture(assets.fg)]);
      if (this.destroyed) return;

      const image = bg.image as HTMLImageElement;
      this.imageAspect = image.width / image.height;

      const shared = (map: THREE.Texture, blur: number) => ({
        uMap: { value: map },
        uResolution: { value: new THREE.Vector2(1, 1) },
        uBlur: { value: blur },
        uTime: { value: 0 },
        uGrainAmount: { value: GRAIN },
      });

      this.bg = this.addLayer(BG_Z, 0, layerFragmentShader, { ...shared(bg, 0), uDim: { value: 0 } });
      this.mid = this.addLayer(0, 1, midgroundFragmentShader, shared(mid, 0));
      this.fg = this.addLayer(FG_Z, 2, layerFragmentShader, { ...shared(fg, 0), uDim: { value: 0 } });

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
    return [this.bg, this.mid, this.fg].filter((l): l is Layer => Boolean(l));
  }

  private resize(): void {
    const { clientWidth: width, clientHeight: height } = this.options.container;
    if (!width || !height) return;

    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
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
      this.bg.mesh.material.uniforms.uBlur.value = zoom * BG_BLUR_PX;
      this.bg.mesh.material.uniforms.uDim.value = zoom * BG_DIM;
    }
    if (this.mid) this.mid.mesh.material.uniforms.uBlur.value = remaining * 2.6;
    if (this.fg) this.fg.mesh.material.uniforms.uBlur.value = entrance * 0.55;

    this.renderer.render(this.scene, this.camera);
    this.frames++;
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
