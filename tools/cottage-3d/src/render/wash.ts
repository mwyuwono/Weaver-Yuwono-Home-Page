/**
 * WashMaterial — replaces every PBR material with a watercolour "wash".
 *
 * It is a MeshLambertMaterial (so the sun's shadow map is available) whose fragment stage is rewritten:
 *  - colour is a pigment MULTIPLIER on the paper (1 = bare paper), mixed lit -> shade by a softly quantised sun term,
 *    with low-frequency pigment-density noise in WORLD space so it never swims while orbiting;
 *  - cast shadows lay a soft cool-grey veil over the wash (weighted per material), they are never drawn as CG shadow;
 *  - edges are NOT drawn here: geometry-derived vector linework (render/lines.ts) draws the ink in the same pass;
 *  - surface detail is anchored in world space and fine joints fade with distance.
 * Everything works in sRGB "painting space"; nothing is tone mapped. Explode
 * fades work through the regular material opacity (transparent during tweens).
 */
import * as THREE from 'three';
import { NOISE } from './glsl';

export type Detail = 'none' | 'clapboard' | 'cedar' | 'seams' | 'brick' | 'glass' | 'oak';

export interface WashSpec {
  /** Pigment multiplier where the surface faces the sun / turns away, hex sRGB. */
  lit: string;
  shade: string;
  /** Line-weight class 0..1 (>= 0.85 = primary architecture: heavier, darker outlines). Unique per material so ink separates materials. */
  ink: number;
  detail?: Detail;
  /** 0..1: how strongly the sun term darkens the surface (default 0.8). */
  shadeRange?: number;
  /** 0..1: how much of the cast-shadow veil the surface takes (default 0.3). */
  shadowWeight?: number;
  /** Pigment-density mottling amplitude (default 0.08). */
  mottle?: number;
  /** Section-cut darkening of upward faces (wall tops), as in a poché. */
  poche?: number;
  /** Period of the 'seams' detail, feet (along the horizontal axis across the fall line). */
  period?: number;
  /** False for glass: it never casts a shadow. */
  castShadow?: boolean;
}

/** Shadow strength (approved look B): x = cast-shadow veil multiplier on the model, y = shading-range multiplier. */
export const lookUniform = { value: new THREE.Vector2(2.4, 1.35) };

/** Direction towards the sun, shared by every wash (set by addLights). */
export const sunDirection = { value: new THREE.Vector3(0, 1, 0) };

const hex = (h: string): THREE.Vector3 => {
  const c = parseInt(h.slice(1), 16);
  return new THREE.Vector3((c >> 16) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255);
};

const DEFAULT: WashSpec = { lit: '#ffffff', shade: '#cccccc', ink: 0.5 };

/** Ground fade towards the paper (in pigment): [centre x, centre z, start, end] in scene feet. */
export type GroundFade = [number, number, number, number];

export class WashMaterial extends THREE.MeshLambertMaterial {
  spec: WashSpec;
  /** Set on the terrain only; fades it to bare paper with distance. */
  fade: GroundFade | null = null;

  constructor(spec: WashSpec = DEFAULT) {
    super({ color: 0xffffff });
    this.spec = spec;
    // Vector linework draws at the exact surface depth; bias faces back so
    // coplanar lines win the depth test (occluded lines still lose it).
    this.polygonOffset = true;
    this.polygonOffsetFactor = 1;
    this.polygonOffsetUnits = 1;
    this.onBeforeCompile = (shader) => this.compile(shader);
  }

  get castsShadow(): boolean {
    return this.spec.castShadow !== false;
  }

  override copy(source: this): this {
    super.copy(source);
    this.spec = source.spec;
    this.fade = source.fade;
    return this;
  }

  /** Programs differ by detail kind and ground fade only; every other parameter is a uniform. */
  override customProgramCacheKey(): string {
    return `wash-${this.spec.detail ?? 'none'}-${this.fade ? 'fade' : ''}`;
  }

  private compile(shader: THREE.WebGLProgramParametersWithUniforms): void {
    const s = this.spec;
    Object.assign(shader.uniforms, {
      uLit: { value: hex(s.lit) },
      uShade: { value: hex(s.shade) },
      uInk: { value: s.ink },
      uParams: { value: new THREE.Vector4(s.shadeRange ?? 0.8, s.shadowWeight ?? 0.3, s.mottle ?? 0.05, s.period ?? 1) },
      uPoche: { value: s.poche ?? 0 },
      uFade: { value: new THREE.Vector4(...(this.fade ?? [0, 0, 1e5, 1e5])) },
      uSunDir: sunDirection,
      uLook: lookUniform,
    });
    const defines = `#define DETAIL_${(s.detail ?? 'none').toUpperCase()}\n${this.fade ? '#define FADE\n' : ''}`;
    shader.vertexShader = defines + shader.vertexShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vWPos;\n#ifdef FADE\nattribute float aoBake;\nattribute float shadeBake;\nvarying float vAo;\nvarying float vSh;\n#endif`)
      .replace('#include <project_vertex>', '#include <project_vertex>\nvWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;\n#ifdef FADE\nvAo = aoBake;\nvSh = shadeBake;\n#endif');
    shader.fragmentShader = defines + shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${FRAGMENT_PARS}`)
      .replace('#include <opaque_fragment>', FRAGMENT_MAIN)
      // everything after the colour is ours: no tone mapping, colour-space conversion or fog
      .replace('#include <tonemapping_fragment>', '')
      .replace('#include <colorspace_fragment>', '')
      .replace('#include <fog_fragment>', '')
      .replace('#include <premultiplied_alpha_fragment>', '')
      .replace('#include <dithering_fragment>', '');
  }
}

const FRAGMENT_PARS = /* glsl */ `
varying vec3 vWPos;
#ifdef FADE
varying float vAo;
varying float vSh;
#endif
uniform vec3 uLit, uShade, uSunDir;
uniform vec2 uLook;
uniform float uInk, uPoche;
uniform vec4 uParams; // x shade range, y shadow weight, z mottle, w seam period (ft)
uniform vec4 uFade;   // ground fade: centre xz, start, end
${NOISE}
const vec3 TAUPE_REL = vec3(0.49, 0.48, 0.46); // neutral shadow / model base #f7f7f5
const vec3 INK_MUL = vec3(0.52, 0.53, 0.55); // a hairline darkens the wash towards graphite
const vec3 SHADOW_VEIL = vec3(0.82, 0.82, 0.825); // neutral full cast shadow, as a multiplier (scaled by the material's shadow weight)

/** Anti-aliased line through every integer of x, w = width as a fraction of the period. */
float stripe(float x, float w) {
  float fw = fwidth(x);
  float d = abs(fract(x + 0.5) - 0.5);
  return 1.0 - smoothstep(w * 0.5 - fw * 0.75, w * 0.5 + fw * 0.75, d);
}
/** 1 while the period of x is wide enough on screen to draw, fading out before it turns to moire. */
float legible(float x) { return smoothstep(2.4, 5.0, 1.0 / max(fwidth(x), 1e-5)); }

/** Coordinates in the plane of the face (dominant normal axis), feet. */
vec2 planeUV(vec3 p, vec3 n) {
  vec3 a = abs(n);
  return (a.x >= a.y && a.x >= a.z) ? p.zy : (a.z >= a.y ? p.xy : p.xz);
}

`;

const FRAGMENT_MAIN = /* glsl */ `
{
  vec3 wn = normalize(inverseTransformDirection(normal, viewMatrix));
  vec3 p = vWPos;
  float ndl = dot(wn, uSunDir);
  // The sun is a PI-intensity light on a white material, so directDiffuse is max(N.L, 0) * shadow.
  float shadow = ndl > 0.04 ? clamp(reflectedLight.directDiffuse.r / ndl, 0.0, 1.0) : 1.0;
  float facing = clamp(ndl, 0.0, 1.0);
  // Continuous sky fill and directional light separate the mouldings from the wall.
  float tone = clamp((1.0 - facing - 0.18 * wn.y) * uParams.x * uLook.y, 0.0, 1.0);
  // Cast shadow: a soft cool-grey veil laid over the wash (never a hard CG shadow), strongest where the surface is lit.
  float veil = (1.0 - shadow) * uParams.y * uLook.x;

  vec3 col = mix(uLit, uShade, tone) * mix(vec3(1.0), SHADOW_VEIL, veil);
  col = 1.0 - (1.0 - col) * (1.0 + (fbm(p * 0.3) - 0.5) * uParams.z * 2.0); // pigment density
  float line = 0.0; // hairline opacity

  #ifdef DETAIL_CLAPBOARD
  if (abs(wn.y) < 0.5) {
    // A narrow shadow below each lap and a glint at the exposed edge.
    float c = p.y / 0.375;
    float visible = smoothstep(1.8, 4.5, 1.0 / max(fwidth(c), 1e-5));
    col *= 1.0 + visible * (0.035 * stripe(c - 0.15, 0.17) - 0.22 * stripe(c, 0.12));
  }
  #endif

  #ifdef DETAIL_GLASS
  // Broad reflected light, with a little variation across the panes.
  float sky = smoothstep(-0.35, 0.6, reflect(-normalize(vViewPosition), normal).y);
  col += vec3(0.095, 0.11, 0.12) * sky + (fbm(p * 2.0) - 0.5) * 0.12;
  #endif

  #ifdef DETAIL_OAK
  vec2 grain = planeUV(p, wn) * vec2(22.0, 1.4);
  col *= 1.0 + (vnoise2(grain) - 0.5) * 0.17;
  #endif

  #ifdef DETAIL_CEDAR
  if (wn.y > 0.5 && abs(wn.z) > 0.05) {
    // Rome's six-foot module: twelve courses and ten variable-width shakes.
    // Project along the pitch so courses stay level on the gable and shed dormer.
    float row = 2.0 * dot(p.yz, vec2(abs(wn.z), -sign(wn.z) * wn.y));
    float x = p.x / 0.6;
    float r = floor(row);
    float u = x + mod(r, 2.0) * 0.5 + hash12(vec2(r, 1.0)) * 0.18;
    // Jitter shared boundaries, keeping neighbouring shakes flush.
    float k = floor(u + 0.5);
    float joint = k + (hash12(vec2(k, r)) - 0.5) * 0.54;
    float id = k - step(u, joint);
    float grain = hash12(vec2(id, r));
    float fw = max(fwidth(x), 0.001);
    float gap = 1.0 - smoothstep(0.0, max(0.045, fw), abs(u - joint));
    float courses = smoothstep(1.6, 3.4, 1.0 / max(fwidth(row), 1e-5));
    float visible = courses * legible(x);
    col *= 1.0 + visible * (grain - 0.5) * vec3(0.21, 0.23, 0.26);
    col *= 1.0 - visible * 0.29 * gap * min(1.0, 0.09 / fw);
    col *= 1.0 - courses * 0.36 * stripe(row, 0.12);
  }
  #endif

  #ifdef DETAIL_SEAMS
  if (wn.y > 0.78 && wn.y < 0.9995) {
    // Standing seams run down the fall line: t counts seam periods across it. Ridge caps and rake edges are steeper than this.
    vec2 h = normalize(wn.xz);
    float t = dot(p.xz, vec2(-h.y, h.x)) / uParams.w;
    float visible = smoothstep(4.0, 10.0, 1.0 / max(fwidth(t), 1e-5));
    col *= 1.0 + visible * 0.24 * stripe(t - 0.035, 0.022) + 0.06 * (vnoise2(vec2(t, p.y * 0.3)) - 0.5);
    line = stripe(t, 0.045) * visible * 0.67;
  }
  #endif

  #ifdef DETAIL_BRICK
  if (abs(wn.y) < 0.5) {
    // Tumbled Portland brick (A-202), modular: 2 2/3" courses, 8" units with 3/8" joints. In feet, as world space is.
    vec2 uv = planeUV(p, wn); // uv.x runs along the face, uv.y up
    float course = uv.y / (2.6667 / 12.0); // one integer per course
    float unit = uv.x / (8.0 / 12.0);      // one integer per brick length
    // Fade the staggered joints together when courses get too small to resolve.
    float visible = smoothstep(1.8, 4.0, 1.0 / max(fwidth(course), 1e-5));
    float shift = mod(floor(course), 2.0) * 0.5;
    float bed = stripe(course, 0.14) * visible;
    // Offset the distance, not its derivatives, across alternate rows.
    float head = mix(stripe(unit, 0.047), stripe(unit + 0.5, 0.047), shift * 2.0) * legible(unit) * visible;
    float variation = hash12(floor(vec2(unit + shift, course))) - 0.5;
    col *= 1.0 + 0.28 * variation * legible(unit) * visible;
    col = mix(col, vec3(0.84, 0.77, 0.68), max(bed, head) * 0.68);
  }
  #endif

  col = mix(col, col * INK_MUL, line);
  if (uPoche > 0.0 && wn.y > 0.85) { // wall cut by the section plane
    col = mix(col, vec3(0.62, 0.63, 0.64), uPoche);
  }

  float a = diffuseColor.a;
  #ifdef FADE
  {
    // Ground: the studio sweep itself is the ground. This opaque, depth-writing surface only lays a neutral-taupe cast
    // shadow (soft shadow map) plus a baked contact occlusion around the footprint, as premultiplied coverage.
    float mapSh = (1.0 - smoothstep(0.15, 0.85, shadow));
    float castSh = 1.0 - (1.0 - vSh * 0.62) * (1.0 - mapSh * 0.0);
    float bank = 0.4 * (1.0 - smoothstep(0.55, 0.9, wn.y)); // steep banks / skirt read a touch darker
    float cover = 1.0 - (1.0 - castSh) * (1.0 - vAo) * (1.0 - bank);
    cover *= 1.0 - smoothstep(uFade.z, uFade.w, distance(p.xz, uFade.xy));
    cover *= a; // the ground fades away as the scroll tour reaches the basement
    col = TAUPE_REL * cover; // #bfb8b0 over the model base, premultiplied
    a = cover;
  }
  #endif
  gl_FragColor = vec4(col, a);
}
`;
