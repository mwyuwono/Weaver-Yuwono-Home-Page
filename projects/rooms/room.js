/* A room seen through an opening. The opening is a window: the view shifts as the page scrolls and the cursor moves, and sunlight falls through it.
     var room = BulfinchRoom.mount(element, { room: 'panelled', src: 'picture.webp' });   // room: a name from ROOMS, or the same numbers for a new one
     room.light(x, y);   // the page's light, 1, 1 at rest       room.size();   // after the element changes size       room.stop();
     Give follow: function () { return [x, y]; } instead of calling light() if the page's light has to be read.
   The picture is the room in even shade, drawn in one-point perspective. Each point of it lies on a wall, the floor, the ceiling or the end wall, so its
   depth is known. Used by the Projects page and by the Bulfinch design system, whose build copies this file. New rooms: the system's Rooms guideline. */
(function () {
  /* Lengths are in the picture's own units, `size` across and down.
     vanish: the vanishing point.  back: half the end wall's width.  near: half the room's width at the window.
     floor, ceil: their distance below and above eye level, in half-widths.  lift: 0, unless a drawing's heights shrink more slowly than its widths.
     view: the part an opening shows (x its middle, foot its bottom edge, w and h its size).  sun: the opening the light comes through, in half-widths (left, right, top, bottom).
     shade: places that take no sunlight, such as doorways: [surface, from, to, top, bottom]. On 'end', from and to run across in half-widths; on 'left' and 'right' they
     are the wall's half-width in the picture at each edge. Top and bottom are in half-widths from eye level.
     tone: how much sunlight brightens red, green and blue: first the half light, then the sun. */
  var ROOMS = {
    panelled: { size: [2000, 1542], vanish: [1031, 998.7], back: 231, near: 706, floor: 0.541, ceil: -1.281, lift: 35.7, view: { x: 1006, foot: 1393, w: 1602, h: 1313 }, sun: [-0.93, 1, -0.98, 0.4],
      shade: [['end', -0.346, 0.355, -0.764, 0.496], ['right', 402, 467, -0.64, 0.49], ['left', 398, 465, -0.66, 0.5]], tone: [[1.5, 1.25, 1.36], [2.2, 1.64, 1.82]] },
    gallery: { size: [2000, 1500], vanish: [1006, 1252], back: 161, near: 790, floor: 0.298, ceil: -2.124, lift: 0, view: { x: 1006, foot: 1487, w: 1580, h: 1487 }, sun: [-0.95, 0.95, -1.3, 0.22],
      shade: [['end', -0.22, 0.2, -0.5, 0.298], ['right', 184, 206, -1.1, 0.298], ['right', 232, 256, -1.1, 0.298], ['right', 425, 540, -0.9, 0.298]], tone: [[1.3, 1.16, 1.22], [1.75, 1.42, 1.52]] },
    library: { size: [2000, 1470], vanish: [1000, 1042], back: 204.9, near: 740, floor: 0.42, ceil: -1.38, lift: 0, view: { x: 1000, foot: 1353, w: 1480, h: 1353 }, sun: [-0.95, 0.95, -1.02, 0.31],
      shade: [['end', -0.215, 0.215, -0.62, 0.06], ['end', -0.172, 0.172, -0.775, -0.62]], tone: [[1.42, 1.2, 1.3], [2, 1.55, 1.7]] },
    garden: { size: [2000, 1584], vanish: [1000, 1156], back: 203.1, near: 740, floor: 0.42, ceil: -1.532, lift: 0, view: { x: 1000, foot: 1467, w: 1480, h: 1467 }, sun: [-0.95, 0.95, -1.1, 0.31],
      shade: [['left', 251.1, 286.2, -0.777, 0.42], ['left', 253.2, 283.4, -0.928, -0.777], ['left', 305.9, 359.7, -0.777, 0.42], ['left', 309.2, 355.3, -0.928, -0.777], ['left', 391.5, 484.1, -0.777, 0.42], ['left', 396.8, 476.2, -0.928, -0.777], ['left', 543.5, 740, -0.777, 0.42], ['left', 553.8, 721.7, -0.928, -0.777], ['end', -0.342, 0.342, -0.777, 0.42], ['end', -0.274, 0.274, -0.928, -0.777]], tone: [[1.42, 1.2, 1.3], [2, 1.55, 1.7]] },
    parlor: { size: [2000, 1454], vanish: [1000, 944], back: 249.5, near: 740, floor: 0.5, ceil: -1.25, lift: 0, view: { x: 1000, foot: 1314, w: 1480, h: 1314 }, sun: [-0.95, 0.95, -0.98, 0.37],
      shade: [['left', 267.6, 294.6, -0.87, 0.1], ['left', 350.7, 398.6, -0.87, 0.1], ['left', 508.7, 616.2, -0.87, 0.1], ['right', 353.4, 397.5, 0.12, 0.5]], tone: [[1.42, 1.2, 1.3], [2, 1.55, 1.7]] }
  };
  var MAX = 12, SURFACE = { end: 0, left: -1, right: 1 };
  var VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  var FRAG = [
    '#extension GL_OES_standard_derivatives : enable',
    'precision highp float;',
    'uniform sampler2D pic; uniform vec2 at, eye, sun, VP, size; uniform float k, tall, BACK, NEAR, LIFT, FLOOR, CEIL; uniform vec4 hole, dark[' + MAX + ']; uniform float face[' + MAX + ']; uniform vec3 tone[2];',
    'const float F = 1400.;',
    'float edge(float d) { return clamp(d / max(fwidth(d), 1e-5) + .5, 0., 1.); }',
    'float within(vec2 p, vec4 b) { return edge(p.x - b.x) * edge(b.z - p.x) * edge(p.y - b.y) * edge(b.w - p.y); }',
    'void main() {',
    '  vec2 q = at + vec2(gl_FragCoord.x, tall - gl_FragCoord.y) * k - VP, r = q - eye * NEAR;',
    '  float side = r.x < 0. ? -1. : 1., level = r.y < 0. ? CEIL : FLOOR;',
    '  float s = max(BACK, max(r.x / (side - eye.x), (r.y - LIFT * level) / (level - eye.y)));',          // the nearest surface along this line of sight
    '  vec2 at3 = (q - eye * (NEAR - s)) / vec2(s, s + LIFT);',
    '  vec2 px = VP + at3 * vec2(s, s + LIFT);',
    '  vec3 c = texture2D(pic, px / size, -.7).rgb;',
    '  float deep = F / s - F / NEAR;',
    '  vec2 from = at3 - sun * deep;',                                                                    // back along the sunlight to the window
    '  float lit = within(from, hole.xzyw) * step(0., deep);',
    '  float shut = 0., wall = s > BACK + .01 && abs(at3.x) > .999 ? side : s > BACK + .01 ? 9. : 0.;',                 // which surface this is; 9 for the floor and ceiling
    '  for (int i = 0; i < ' + MAX + '; i++) if (face[i] == wall) shut = max(shut, within(vec2(wall == 0. ? at3.x : s, at3.y), dark[i]));',
    '  lit *= 1. - shut;',
    '  float half_ = edge(at3.x + .3 - sun.x * 1.15 * deep) * (1. - shut);',
    '  c *= mix(mix(vec3(1.), tone[0], half_), tone[1], lit);',
    '  gl_FragColor = vec4(c, 1.);',
    '}'].join('\n');

  function mount(el, options) {
    var g = typeof options.room === 'object' ? options.room : ROOMS[options.room || 'panelled'], W = g.size[0], H = g.size[1], VIEW = g.view, eyeOn = null;
    var c = document.createElement('canvas'), gl = c.getContext('webgl', { alpha: true, antialias: false }), light = [1, 1], eye = [0, 0], view = null, raf = 0, seen = false, ready = false, stopped = false;
    function size() {
      var w = el.clientWidth, h = el.clientHeight, d = Math.min(2, window.devicePixelRatio || 1), k = Math.min(VIEW.w / w, VIEW.h / h);
      if (!w || !h) return;
      view = { k: k, x: VIEW.x - w * k / 2, y: VIEW.foot - h * k, d: d };
      el.style.backgroundSize = W / k + 'px ' + H / k + 'px'; el.style.backgroundPosition = -view.x / k + 'px ' + -view.y / k + 'px';   // the still picture, for browsers without WebGL
      c.width = Math.round(w * d); c.height = Math.round(h * d); draw();
    }
    function draw(now) {
      if (!ready || !view) return;
      if (options.follow) light = options.follow();
      var r = el.getBoundingClientRect(), t = (now === undefined ? performance.now() : now) / 1000;
      var to = [(1 - light[0]) * 0.7, Math.max(-1, Math.min(1, (innerHeight / 2 - r.top - r.height / 2) / innerHeight)) * 0.3];
      eye[0] = to[0]; eye[1] += (to[1] - eye[1]) * (now === undefined ? 1 : 0.2);
      gl.viewport(0, 0, c.width, c.height);
      gl.uniform2f(U('at'), view.x, view.y); gl.uniform2f(U('eye'), eye[0], eye[1]); gl.uniform1f(U('k'), view.k / view.d); gl.uniform1f(U('tall'), c.height);
      gl.uniform2f(U('sun'), 0.33 * light[0] + 0.1 * Math.sin(t / 4), 0.21 * light[1] + 0.035 * Math.sin(t / 7 + 1));                      // the sun wanders a little on its own
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    var place = {}, prog; function U(n) { return n in place ? place[n] : place[n] = gl.getUniformLocation(prog, n); }
    function loop(now) { raf = seen ? requestAnimationFrame(loop) : 0; draw(now); }
    function start() {
      var p = gl.createProgram(), b = gl.createBuffer();
      gl.getExtension('OES_standard_derivatives');
      [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]].forEach(function (s) { var o = gl.createShader(s[0]); gl.shaderSource(o, s[1]); gl.compileShader(o); gl.attachShader(p, o); });
      gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return false;
      prog = p; gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      [['BACK', g.back], ['NEAR', g.near], ['LIFT', g.lift || 0], ['FLOOR', g.floor], ['CEIL', g.ceil]].forEach(function (n) { gl.uniform1f(U(n[0]), n[1]); });
      gl.uniform2f(U('VP'), g.vanish[0], g.vanish[1]); gl.uniform2f(U('size'), W, H); gl.uniform4fv(U('hole'), g.sun); gl.uniform3fv(U('tone'), g.tone[0].concat(g.tone[1]));
      var face = [], dark = []; for (var i = 0; i < MAX; i++) { var s = (g.shade || [])[i]; face.push(s ? SURFACE[s[0]] : 5); dark = dark.concat(s ? [s[1], s[3], s[2], s[4]] : [0, 0, 0, 0]); }
      gl.uniform1fv(U('face'), face); gl.uniform4fv(U('dark'), dark);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]].forEach(function (s) { gl.texParameteri(gl.TEXTURE_2D, s[0], s[1]); });
      var square = document.createElement('canvas'), n = Math.min(2048, gl.getParameter(gl.MAX_TEXTURE_SIZE)); square.width = square.height = n;       // square, so smaller copies can be made: they keep fine lines whole in a small opening
      square.getContext('2d').drawImage(img, 0, 0, n, n); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, square); gl.generateMipmap(gl.TEXTURE_2D);
      return true;
    }
    var img = new Image();
    if (gl) {
      c.className = 'bf-room-view'; c.setAttribute('aria-hidden', 'true'); c.addEventListener('webglcontextlost', function () { ready = false; c.remove(); });
      img.onload = function () { if (stopped) return; try { ready = start(); } catch (e) { return; } if (ready) { el.insertBefore(c, el.firstChild); size(); } };   // a picture from another site can't be lit, so the still one stays
      img.src = options.src;
      eyeOn = new IntersectionObserver(function (l) { seen = l[l.length - 1].isIntersecting; if (seen && !raf) raf = requestAnimationFrame(loop); }); eyeOn.observe(el);
    }
    return { size: size, light: function (x, y) { light = [x, y]; }, stop: function () { seen = ready = false; stopped = true; cancelAnimationFrame(raf); if (eyeOn) eyeOn.disconnect(); c.remove(); var end = gl && gl.getExtension('WEBGL_lose_context'); if (end) end.loseContext(); } };
  }
  window.BulfinchRoom = { ROOMS: ROOMS, mount: mount };
})();
