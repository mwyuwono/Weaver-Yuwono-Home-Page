/**
 * Sweep pass: the model's flat colour is laid over a matte, untextured warm-greige studio sweep (a subtle vertical/radial gradient). No grain, mottling or vignette.
 *
 * Ink is NOT drawn here: geometry-derived vector linework (render/lines.ts)
 * already draws the outlines in the main pass, so this shader never does
 * edge detection, pigment pooling, sliver rejection or supersampled tent
 * filtering.
 */
import { NOISE } from './glsl';

export const PAPER_VERTEX = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

export const PAPER_FRAGMENT = /* glsl */ `
precision highp float;
uniform sampler2D tWash;
varying vec2 vUv;
${NOISE}

// Model base: a wash of 1.0 is this off-white (trim #f7f7f5); the model sits on the sweep, not multiplied by it.
const vec3 MODEL = vec3(0.969, 0.969, 0.961);
// Studio sweep: matte, untextured; #dad4cb near the upper centre easing to #eae5de toward the lower edges (mid = #e2ddd5).
const vec3 SWEEP_TOP = vec3(0.855, 0.831, 0.796);
const vec3 SWEEP_LOW = vec3(0.918, 0.898, 0.871);

void main() {
  vec4 w = texture2D(tWash, vUv); // premultiplied: rgb = pigment x coverage, a = coverage
  vec2 q = (vUv - vec2(0.5, 0.82)) * vec2(0.85, 1.0);
  vec3 sweep = mix(SWEEP_TOP, SWEEP_LOW, smoothstep(0.0, 1.0, length(q)));
  sweep += (hash12(gl_FragCoord.xy) - 0.5) / 255.0; // sub-LSB dither only, to keep the gradient from banding
  gl_FragColor = vec4(w.rgb * MODEL + sweep * (1.0 - w.a), 1.0);
}
`;
