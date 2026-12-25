/**
 * Paper pass: the model's flat colour is laid over the page's own paper color. No gradient, grain or vignette.
 *
 * Ink is NOT drawn here: geometry-derived vector linework (render/lines.ts)
 * already draws the outlines in the main pass, so this shader never does
 * edge detection, pigment pooling, sliver rejection or supersampled tent
 * filtering.
 */
export const PAPER_VERTEX = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

export const PAPER_FRAGMENT = /* glsl */ `
precision highp float;
uniform sampler2D tWash;
varying vec2 vUv;

// Model base: a wash of 1.0 is this off-white (trim #f7f7f5); the model sits on the paper, not multiplied by it.
const vec3 MODEL = vec3(0.969, 0.969, 0.961);
// The case page's panel color (#f3f1ea), so the model sits on the page with no edge.
const vec3 PAPER = vec3(0.953, 0.945, 0.918);

void main() {
  vec4 w = texture2D(tWash, vUv); // premultiplied: rgb = pigment x coverage, a = coverage
  gl_FragColor = vec4(w.rgb * MODEL + PAPER * (1.0 - w.a), 1.0);
}
`;
