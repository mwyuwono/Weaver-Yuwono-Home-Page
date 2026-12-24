/* The room behind Quick Text's race. The opening is a window: the view shifts as the page scrolls and the cursor moves, and sunlight falls through it.
   The picture is the room in even shade. Each point of it lies on a wall, the floor, the ceiling or the end wall, so its depth is known.
   Lengths are in the picture's own units (2000 across). s is how large things look at a given depth: BACK at the end wall, NEAR at the window. */
(function () {
  var W = 2000, H = 1542, VIEW = { x: 1006, foot: 1393, w: 1602, h: 1313 };      // the part of the picture the opening shows
  var VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  var FRAG = [
    '#extension GL_OES_standard_derivatives : enable',
    'precision highp float;',
    'uniform sampler2D pic; uniform vec2 at, eye, sun; uniform float k, tall;',
    'const vec2 VP = vec2(1031., 998.7); const float BACK = 231., NEAR = 706., LIFT = 35.7, FLOOR = .541, CEIL = -1.281, F = 1400.;',
    'float edge(float d) { return clamp(d / max(fwidth(d), 1e-5) + .5, 0., 1.); }',
    'float within(vec2 p, vec4 b) { return edge(p.x - b.x) * edge(b.z - p.x) * edge(p.y - b.y) * edge(b.w - p.y); }',
    'void main() {',
    '  vec2 q = at + vec2(gl_FragCoord.x, tall - gl_FragCoord.y) * k - VP, r = q - eye * NEAR;',
    '  float side = r.x < 0. ? -1. : 1., level = r.y < 0. ? CEIL : FLOOR;',
    '  float s = max(BACK, max(r.x / (side - eye.x), (r.y - LIFT * level) / (level - eye.y)));',          // the nearest surface along this line of sight
    '  vec2 at3 = (q - eye * (NEAR - s)) / vec2(s, s + LIFT);',
    '  vec2 px = VP + at3 * vec2(s, s + LIFT);',
    '  vec3 c = texture2D(pic, px / vec2(2000., 1542.)).rgb;',
    '  float deep = F / s - F / NEAR;',
    '  vec2 from = at3 - sun * deep;',                                                                    // back along the sunlight to the window
    '  float lit = edge(from.x + .93) * edge(1. - from.x) * edge(from.y + .98) * edge(.4 - from.y) * step(0., deep);',
    '  float dark = max(within(px, vec4(951., 795., 1113., 1131.)), within(px, vec4(1433., 697., 1498., 1230.)));',   // the rooms beyond stay in shade
    '  lit *= 1. - dark;',
    '  float half_ = edge(at3.x + .3 - sun.x * 1.15 * deep) * (1. - dark);',
    '  c *= mix(mix(vec3(1.), vec3(1.5, 1.25, 1.36), half_), vec3(2.2, 1.64, 1.82), lit);',
    '  gl_FragColor = vec4(c, 1.);',
    '}'].join('\n');

  function mount(el, src) {
    var c = document.createElement('canvas'), gl = c.getContext('webgl', { alpha: true, antialias: false }), light = [1, 1], eye = [0, 0], view = null, raf = 0, seen = false, ready = false, u = {};
    function size() {
      var w = el.clientWidth, h = el.clientHeight, d = Math.min(2, window.devicePixelRatio || 1), k = Math.min(VIEW.w / w, VIEW.h / h);
      if (!w || !h) return;
      view = { k: k, x: VIEW.x - w * k / 2, y: VIEW.foot - h * k, d: d };
      el.style.backgroundSize = W / k + 'px ' + H / k + 'px'; el.style.backgroundPosition = -view.x / k + 'px ' + -view.y / k + 'px';   // the still picture, for browsers without WebGL
      c.width = Math.round(w * d); c.height = Math.round(h * d); draw();
    }
    function draw(now) {
      if (!ready || !view) return;
      var r = el.getBoundingClientRect(), t = (now === undefined ? performance.now() : now) / 1000;
      var to = [(1 - light[0]) * 0.7, Math.max(-1, Math.min(1, (innerHeight / 2 - r.top - r.height / 2) / innerHeight)) * 0.3];
      eye[0] = to[0]; eye[1] += (to[1] - eye[1]) * (now === undefined ? 1 : 0.2);
      gl.viewport(0, 0, c.width, c.height);
      gl.uniform2f(u.at, view.x, view.y); gl.uniform2f(u.eye, eye[0], eye[1]); gl.uniform1f(u.k, view.k / view.d); gl.uniform1f(u.tall, c.height);
      gl.uniform2f(u.sun, 0.33 * light[0] + 0.1 * Math.sin(t / 4), 0.21 * light[1] + 0.035 * Math.sin(t / 7 + 1));                      // the sun wanders a little on its own
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    function loop(now) { raf = seen ? requestAnimationFrame(loop) : 0; draw(now); }
    function start() {
      var p = gl.createProgram(), b = gl.createBuffer();
      gl.getExtension('OES_standard_derivatives');
      [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]].forEach(function (s) { var o = gl.createShader(s[0]); gl.shaderSource(o, s[1]); gl.compileShader(o); gl.attachShader(p, o); });
      gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return false;
      gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      ['at', 'eye', 'sun', 'k', 'tall'].forEach(function (n) { u[n] = gl.getUniformLocation(p, n); });
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]].forEach(function (s) { gl.texParameteri(gl.TEXTURE_2D, s[0], s[1]); });
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
      return true;
    }
    var img = new Image();
    if (gl) {
      c.className = 'qt-room'; c.setAttribute('aria-hidden', 'true'); c.addEventListener('webglcontextlost', function () { ready = false; c.remove(); });
      img.onload = function () { if (start()) { ready = true; el.insertBefore(c, el.firstChild); size(); } };
      img.src = src;
      new IntersectionObserver(function (l) { seen = l[l.length - 1].isIntersecting; if (seen && !raf) raf = requestAnimationFrame(loop); }).observe(el);
    }
    return { size: size, light: function (x, y) { light = [x, y]; } };
  }
  window.QuickTextRoom = { mount: mount };
})();
