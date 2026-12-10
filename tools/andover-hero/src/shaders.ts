export const vertexShader = /* glsl */ `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

// Premultiplied-alpha 9-tap blur (no dark or white halos on cutouts) and screen-space film grain
// shared by all layers so they read as one photograph.
const helpers = /* glsl */ `
  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  vec4 samplePremultBokeh(sampler2D tex, vec2 uv, float blurPx, vec2 resolution) {
    vec4 center = texture2D(tex, uv);
    if (blurPx < 0.05) return center;

    vec2 texel = blurPx / resolution;
    vec3 rgbAcc = center.rgb * center.a * 2.0;
    float aAcc = center.a * 2.0;

    for (int i = 0; i < 8; i++) {
      float angle = float(i) * 0.7853981634;
      vec2 offset = vec2(cos(angle), sin(angle)) * texel;
      vec4 s = texture2D(tex, clamp(uv + offset, vec2(0.001), vec2(0.999)));
      rgbAcc += s.rgb * s.a;
      aAcc += s.a;
    }

    vec3 rgb = aAcc > 0.0001 ? rgbAcc / aAcc : center.rgb;
    return vec4(rgb, aAcc / 10.0);
  }

  vec3 applyFilmGrain(vec3 color, vec2 fragCoord, float time, float amount) {
    float n = hash12(fragCoord + fract(time * 0.37) * 500.0) - 0.5;
    return color + n * amount;
  }
`;

// Grain is added after the sRGB conversion, so it is equally faint in shadows and highlights.
const output = /* glsl */ `
  gl_FragColor = color;
  #include <colorspace_fragment>
  gl_FragColor.rgb = applyFilmGrain(gl_FragColor.rgb, gl_FragCoord.xy, uTime, uGrainAmount);
`;

// The blur is a small pre-blurred copy of the background (export-layers.sh) crossfaded in by uBlur (0 to 1):
// two texture reads per pixel, where a live blur needed ten.
export const backgroundFragmentShader = /* glsl */ `
  uniform sampler2D uMap;
  uniform sampler2D uBlurMap;
  uniform float uBlur;
  uniform float uTime;
  uniform float uGrainAmount;
  uniform float uDim;
  varying vec2 vUv;

  ${helpers}

  void main() {
    vec4 color = mix(texture2D(uMap, vUv), texture2D(uBlurMap, vUv), uBlur);
    color.rgb *= 1.0 - uDim;
    ${output}
  }
`;

// Draws the part of a cutout image between two heights (uBand, in UV).
export const cutoutFragmentShader = /* glsl */ `
  uniform sampler2D uMap;
  uniform vec2 uBand;
  uniform float uTime;
  uniform float uGrainAmount;
  varying vec2 vUv;

  ${helpers}

  void main() {
    vec4 color = texture2D(uMap, vUv);
    if (color.a < 0.004 || vUv.y < uBand.x || vUv.y >= uBand.y) discard;
    ${output}
  }
`;

export const midgroundFragmentShader = /* glsl */ `
  uniform sampler2D uMap;
  uniform vec2 uResolution;
  uniform float uBlur;
  uniform float uTime;
  uniform float uGrainAmount;
  varying vec2 vUv;

  ${helpers}

  void main() {
    vec4 color = samplePremultBokeh(uMap, vUv, uBlur, uResolution);
    if (color.a < 0.004) discard;

    // Warm task-lamp pool over the presser foot and bag. export-layers.sh bakes the same pool into the fallback.
    vec2 d = (vUv - vec2(0.35, 0.25)) * vec2(1.85, 1.0);
    color.rgb += vec3(1.0, 0.93, 0.80) * exp(-dot(d, d) * 14.0) * 0.045;
    ${output}
  }
`;
