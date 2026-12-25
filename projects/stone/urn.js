/* The urn on the Projects page. Written by tools/stone-models/build.mjs from models.js, which explains it. Edit that file, not this one. */
(function () {
  var PI = Math.PI, sin = Math.sin, cos = Math.cos;
  var add = function (a, b, k) { return [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]; };
  var sub = function (a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; };
  var cross = function (a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; };
  var dot = function (a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; };
  var unit = function (a) { var l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var mix = function (a, b, t) { return a + (b - a) * t; };

  /* ---------- building ---------- */
  // Everything is a patch: a function from (u, w) in 0..1 to a point. Its normal is the cross product of its two directions.
  function Mesh() { this.v = []; this.ix = []; this.ln = []; this.ax = []; this.mat = 0; }
  Mesh.prototype.patch = function (f, nu, nw, edges) {
    var v = this.v, base = v.length / 7, e = 1e-3, i, j, self = this;
    for (j = 0; j <= nw; j++) for (i = 0; i <= nu; i++) {
      var u = i / nu, w = j / nw, p = f(u, w), k = w < 0.5 ? w + 0.02 : w - 0.02, a = Math.max(0, u - e), b = Math.min(1, u + e), c = Math.max(0, w - e), d = Math.min(1, w + e);
      var n = cross(sub(f(b, w), f(a, w)), sub(f(u, d), f(u, c)));
      if (dot(n, n) < 1e-18) n = cross(sub(f(b, k), f(a, k)), sub(f(u, d), f(u, c)));
      n = unit(n); p = p.map(function (x) { return Math.round(x * 1e5) / 1e5; });                       // neighbors share their edges exactly
      v.push(p[0], p[1], p[2], n[0], n[1], n[2], this.mat);
      if (i < nu && j < nw) { var q = base + j * (nu + 1) + i, r = q + nu + 1; this.ix.push(q, q + 1, r, q + 1, r + 1, r); }
    }
    if (edges) edges.split('').forEach(function (s) {
      var along = s === 'b' || s === 't', n_ = along ? nu : nw, g = function (t) { return s === 'b' ? f(t, 0) : s === 't' ? f(t, 1) : s === 'l' ? f(0, t) : f(1, t); };
      for (var m = 0; m < n_; m++) self.ln.push.apply(self.ln, g(m / n_).concat(g((m + 1) / n_)));
    });
  };
  var steps = function (len, cell) { return clamp(Math.ceil(Math.abs(len) / cell), 1, 60); };
  // a box, or any shape a box can be bent into by map
  Mesh.prototype.box = function (a, b, map, cell, edges) {
    var M = map || function (p) { return p; }, s = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], self = this;
    [[0, 1, 2], [1, 2, 0], [2, 0, 1]].forEach(function (k) {
      [0, 1].forEach(function (far) {
        var i = far ? k[0] : k[1], j = far ? k[1] : k[0];
        self.patch(function (u, w) { var p = [0, 0, 0]; p[i] = a[i] + s[i] * u; p[j] = a[j] + s[j] * w; p[k[2]] = far ? b[k[2]] : a[k[2]]; return M(p); }, steps(s[i], cell || 9), steps(s[j], cell || 9), edges === false ? '' : 'btlr');
      });
    });
  };
  // a profile [radius, height] spun around an axis. rad may cut flutes into it.
  Mesh.prototype.lathe = function (c, profile, n, rows, rad, edges, from, to) {
    var f0 = from || 0, f1 = to === undefined ? 1 : to;
    this.patch(function (u, w) {
      var t = 2 * PI * mix(f0, f1, u), k = w * (profile.length - 1), i = Math.min(profile.length - 2, Math.floor(k)), a = profile[i], b = profile[i + 1], y = mix(a[1], b[1], k - i), r = mix(a[0], b[0], k - i);
      if (rad) r = rad(r, y, mix(f0, f1, u), w);
      return [c[0] + r * sin(t), c[1] + y, c[2] + r * cos(t)];
    }, n, rows || profile.length - 1, edges === undefined ? 'bt' : edges);
  };
  function smooth(p, k) {                                                                       // a curve through the points
    for (var o = [], i = 0; i < p.length - 1; i++) for (var a = p[Math.max(i - 1, 0)], b = p[i], c = p[i + 1], d = p[Math.min(i + 2, p.length - 1)], s = 0; s < (k || 6); s++) {
      var t = s / (k || 6); o.push([0, 1].map(function (q) { return 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t); }));
    }
    return o.concat([p[p.length - 1]]);
  }

  var MODELS = {};

  /* The urn from the parapet of the Projects page, turned in the round, with flutes. Its shade falls on the page itself. */
  MODELS.urn = function (o) {
    var m = new Mesh(), W = 0.303, inv = function (p) { return p.map(function (q) { return [q[0] * W, 1 - q[1]]; }).reverse(); }, N = 24, k;
    var plain = function (p, ed) { m.lathe([0, 0, 0], inv(p), 72, 0, null, ed === undefined ? 'bt' : ed); };
    plain(smooth([[0.001, 0], [0.11, 0.022], [0.15, 0.055], [0.1, 0.09], [0.06, 0.11]], 5)); plain([[0.06, 0.11], [0.14, 0.116]], '');
    plain(smooth([[0.14, 0.116], [0.42, 0.132], [0.7, 0.168], [0.86, 0.212], [0.95, 0.24]], 5)); plain([[0.95, 0.24], [1, 0.25]]); plain([[1, 0.25], [1, 0.285]]); plain([[1, 0.285], [0.9, 0.3]]); plain([[0.9, 0.3], [0.85, 0.31]], '');
    // the body, fluted: each flute is rounded at both ends
    var body = inv(smooth([[0.85, 0.31], [0.75, 0.41], [0.71, 0.51], [0.74, 0.575]], 9)), bowl = inv(smooth([[0.79, 0.59], [0.72, 0.665], [0.48, 0.745], [0.2, 0.785]], 8));
    var y0 = body[0][1], y1 = body[body.length - 1][1];
    var R = function (y) { for (var n = 0; n < body.length - 2 && body[n + 1][1] < y; n++); return mix(body[n][0], body[n + 1][0], (y - body[n][1]) / (body[n + 1][1] - body[n][1])); };
    var F = 0.82, lo = y0 + 0.014, hi = y1 - 0.02, H = PI * R((lo + hi) / 2) / N * F, ends = function (w) { return mix(lo + H, hi - H, w); };
    for (k = 0; k < N; k++) {
var at = function (x, y, d) { var t = PI / N * (2 * k + 1 + x * F), q = R(y) - d; return [q * sin(t), y, q * cos(t)]; }, bow = function (x) { return H * Math.sqrt(Math.max(0, 1 - x * x)); };
      // the hollow follows its own rounded outline, so its edge is a clean curve; plain stone fills in around it
      m.patch(function (u, w) {
        var x = -cos(PI * u), b = bow(x), y = mix(lo + H - b, hi - H + b, w - 0.13 * sin(2 * PI * w)), h = Math.min(1, Math.min(y - lo, hi - y) / H), q = x * x + (1 - h) * (1 - h);
        return at(x, y, 0.6 * H * Math.sqrt(Math.max(0, 1 - q)));
      }, 20, 44);
      m.patch(function (u, w) { var x = -cos(PI * u); return at(x, mix(y0, lo + H - bow(x), w), 0); }, 20, 3);
      m.patch(function (u, w) { var x = -cos(PI * u); return at(x, mix(hi - H + bow(x), y1, w), 0); }, 20, 3);
      [-1, 1].forEach(function (e) {
        var x = function (u) { return e < 0 ? mix(-1 / F, -1, u) : mix(1, 1 / F, u); };
        m.patch(function (u, w) { return at(x(u), mix(y0, lo + H, w), 0); }, 2, 3);
        m.patch(function (u, w) { return at(x(u), ends(w - 0.13 * sin(2 * PI * w)), 0); }, 2, 44);
        m.patch(function (u, w) { return at(x(u), mix(hi - H, y1, w), 0); }, 2, 3);
      });
      m.lathe([0, 0, 0], bowl, 7, 14, function (r, y, f, w) { var u = (f * N - k) * 2 - 1; return r + 0.42 * PI * r / N * (Math.sqrt(Math.max(0, 1 - u * u * 0.96)) - 0.2) * Math.min(1, (1 - w) * 7 + 0.05); }, 'l', k / N, (k + 1) / N);
    }
    plain([[0.74, 0.575], [0.8, 0.578]], ''); plain(smooth([[0.8, 0.578], [0.825, 0.584], [0.8, 0.59]], 3), ''); plain([[0.2, 0.785], [0.16, 0.8]], '');
    plain(smooth([[0.16, 0.8], [0.15, 0.835], [0.24, 0.862]], 5)); plain([[0.24, 0.862], [0.36, 0.87]], ''); plain(smooth([[0.36, 0.87], [0.42, 0.89], [0.52, 0.915]], 4)); plain([[0.52, 0.915], [0.6, 0.92]], '');
    m.box([-0.6 * W, 0, -0.6 * W], [0.6 * W, 0.08, 0.6 * W], null, 0.06);
    if (!o.bare) { m.box([-0.27, -0.03, -0.27], [0.27, 0, 0.27], null, 0.07); m.box([-0.245, -1.1, -0.245], [0.245, -0.03, 0.245], null, 0.07); }
    var wall = new Mesh(); wall.patch(function (u, w) { return [mix(-3, 3, u), mix(-3, 3, w), -0.36]; }, 1, 1);
    return { mesh: m, wall: o.wall === false ? null : wall, near: o.view && 55, turns: o.turns !== false, fit: o.view ? { c: [0, o.bare ? 0.5 : 0.2, 0], r: o.bare ? 0.62 : 1, deep: 4 } : { c: [0.12, 0.15, -0.1], r: 1.15, deep: 4 }, sun: 1, start: { x: -0.9, y: 0.7 },
      cam: function (st, asp) { if (o.view) return { eye: [0, o.view.y, 60], dir: [0, 0, -1], f: 120 / o.view.h, shift: [0, 0] }; return { eye: [0.14, 0.5, 7], dir: unit([0, -0.012, -1]), f: asp > 1 ? 9.6 : 7.6, shift: [0, 0] }; } };
  };

  /* ---------- drawing ---------- */
  var HEAD = '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2DShadow;\n';
  var SHADOW = 'uniform sampler2DShadow shadowMap;uniform mat4 S;uniform float texel,push;' +
    'float seen(vec3 w,vec3 n,float beyond){vec3 c=(S*vec4(w+n*push,1.)).xyz*.5+.5;if(any(lessThan(c,vec3(0.)))||any(greaterThan(c,vec3(1.))))return beyond;float r=0.;for(int i=-1;i<2;i++)for(int j=-1;j<2;j++)r+=texture(shadowMap,vec3(c.xy+vec2(i,j)*texel,c.z-.0004));return r/9.;}';
  var ATTR = 'layout(location=0) in vec3 p;layout(location=1) in vec3 n;layout(location=2) in float m;uniform mat4 M;';
  var SH = {
    depth: [ATTR + 'uniform mat4 S;void main(){gl_Position=S*M*vec4(p,1.);}', 'void main(){}'],
    // how much of the sky each point of the model can see: worked out once, in one small texture
    sky: [ATTR + SHADOW + 'uniform vec3 sun;uniform vec2 size;out float v;void main(){int i=gl_VertexID,w=int(size.x);gl_Position=vec4((vec2(i%w,i/w)+.5)/size*2.-1.,0.,1.);gl_PointSize=1.;v=max(dot(n,sun),0.)*seen(p,n,1.);}', 'in float v;out vec4 o;uniform float part;void main(){o=vec4(v*part);}'],
    main: [ATTR + 'uniform mat4 VP;uniform sampler2D sky;uniform float hull;uniform vec2 px;out vec3 w,q,g,gq;out float mat,ao;void main(){vec4 a=M*vec4(p,1.);w=a.xyz;q=p;g=mat3(M)*n;gq=n;mat=m;int i=gl_VertexID,W=textureSize(sky,0).x;ao=texelFetch(sky,ivec2(i%W,i/W),0).r;' +
      'gl_Position=VP*a;if(hull>0.){vec2 d=(VP*vec4(g,0.)).xy;gl_Position.xy+=normalize(d+1e-6)*px*hull*gl_Position.w;}}',
      SHADOW + 'in vec3 w,q,g,gq;in float mat,ao;out vec4 o;uniform vec3 sun,eye,paper;uniform float wipe,hull,dpr,dome,well,catcher,alpha,high;uniform vec2 fog;uniform vec3 pool;uniform vec4 hole;' +
      'const vec3 HI=vec3(246,243,234)/255.,MID=vec3(213,210,194)/255.,LO=vec3(128,130,110)/255.,SHADE=vec3(18,41,31)/255.,INK=vec3(20,24,15)/255.;' +
      'float ruled(float s,float t,float gap){float px=max(length(vec2(dFdx(s),dFdy(s))),1e-6),l=log2(gap*px),f=fract(l),P=exp2(floor(l)),k=s/P,i=floor(k+.5),d=abs(k-i)*P/px,odd=mod(abs(i),2.);float wd=t*gap*mix(1.,mix(1.5,0.,odd),f);return clamp(wd*.5+.5-d,0.,1.)*clamp(wd*2.,0.,1.);}' +
      'void main(){vec3 N=normalize(g);if(!gl_FrontFacing)N=-N;bool ink=gl_FragCoord.x<wipe;if(hull>0.){if(!ink)discard;o=vec4(INK,1.);return;}' +
      'float ndl=dot(N,sun),raw=seen(w,N,dome>0.?0.:1.),e;if(dome>0.){vec3 c=w;if(w.y>0.){vec3 v=normalize(w-eye);float k=dot(eye,v);c=eye+v*(sqrt(k*k-dot(eye,eye)+1.)-k);}float a=hole.x-length((c+sun*(hole.y-c.y)/sun.y).xz),b=hole.x-length((c+sun*(hole.y-.05-c.y)/sun.y).xz),d=min(a,b);raw*=clamp(d/max(fwidth(d),1e-5)+.5,0.,1.)*step(w.y,hole.y-.055);}e=max(fwidth(raw)*.75,.03);float lit=smoothstep(.5-e,.5+e,raw)*smoothstep(0.,max(fwidth(ndl)*1.5,.03),ndl);' +
      'if(catcher>0.){float a=1.-lit;o=vec4(SHADE*a,a);return;}' +
      'vec3 stone=mix(LO,MID,smoothstep(-.05,.3,ndl));stone=mix(stone,HI,smoothstep(high,1.02,ndl));vec3 dark;' +
      'if(dome>0.){vec3 a=pool-w,b=vec3(0.,hole.y,0.)-w,c=vec3(0.,-.95,0.)-w;float la=dot(a,a),lb=dot(b,b),k=max(dot(N,a)/sqrt(la+1e-4),0.)/(la*4.+.3)*.7+max(dot(N,b)/sqrt(lb),0.)/(lb+.25)*.34+max(dot(N,normalize(c)),0.)*.3;dark=mix(SHADE*.5,vec3(116,158,134)/255.,clamp(k*k*.7+k*.42,0.,1.));stone=mix(MID,HI,smoothstep(.1,.8,ndl))*vec3(1.02,1.01,.99);}' +
      'else if(well>0.){float up=N.y*.5+.5,in_=max(-dot(N.xz,w.xz)/max(length(w.xz),.01),0.),k=(pow(up,3.)*.85+in_*.26+.05)*exp(min(w.y,0.)*.16);dark=mix(SHADE*.55,vec3(120,160,137)/255.,clamp(k,0.,1.));}else{float back=max(dot(N,normalize(vec3(-sun.x,.35,-sun.z))),0.);dark=mix(SHADE*.72,vec3(58,92,75)/255.,clamp(ao*(.45+.35*N.y+.45*back),0.,1.));stone*=mix(.84,1.,smoothstep(.05,.5,ao));}' +
      'if(mat>.5&&mat<1.5){stone=mix(SHADE,vec3(70,104,86)/255.,smoothstep(.3,1.,ndl));dark=mix(SHADE*.45,SHADE*1.5,N.y*.5+.5);}' +
      'vec3 c=mix(dark,stone,lit);if(mat>1.5)c=HI;' +
      'if(fog.y<fog.x&&mat<1.5)c*=mix(vec3(1.),vec3(.12,.22,.17),smoothstep(fog.x,fog.y,w.y));' +
      'if(ink){bool flat_=abs(gq.y)>.9;float s=flat_?q.x-q.z:q.y,t=lit>.5?clamp((.62-ndl)*.55,0.,.34):mix(.66,.42,clamp(ao*1.5,0.,1.));float k=ruled(s,t,3.1*dpr);if(lit<.5)k=max(k,ruled((flat_?q.x+q.z:q.y+(q.x-q.z)*1.15),.2*(1.-smoothstep(.1,.45,ao)),3.1*dpr));c=mix(paper,INK,k);}' +
      'o=vec4(c,1.)*alpha;}'],
    line: ['layout(location=0) in vec3 p;uniform mat4 VP;uniform float near_;void main(){gl_Position=VP*vec4(p,1.);gl_Position.z-=near_*gl_Position.w;}', 'uniform float wipe,strength;out vec4 o;void main(){if(gl_FragCoord.x>=wipe)discard;o=vec4(vec3(20,24,15)/255.*strength,strength);}'],
    // the light in the air of the dome: one flat, hard-edged shaft
    shaft: ['uniform mat4 VP;uniform vec3 sun;uniform vec4 hole;uniform float len;void main(){int i=gl_VertexID;float t=float(i/2)/72.*6.2831853;vec3 a=vec3(hole.x*sin(t),hole.y,hole.x*cos(t));gl_Position=VP*vec4(i%2==0?a:a-sun*len,1.);}', 'out vec4 o;uniform float strength;void main(){o=vec4(vec3(246,243,234)/255.*strength,strength);}']
  };

  var mul = function (a, b) { var o = new Float32Array(16); for (var i = 0; i < 4; i++) for (var j = 0; j < 4; j++) for (var k = 0; k < 4; k++) o[j * 4 + i] += a[k * 4 + i] * b[j * 4 + k]; return o; };
  function look(eye, dir, up) { var z = unit([-dir[0], -dir[1], -dir[2]]), x = unit(cross(up, z)), y = cross(z, x); return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1]); }
  function lens(f, asp, shift, n, r) { var s = asp > 1 ? asp : 1; return new Float32Array([f / asp, 0, 0, 0, 0, f, 0, 0, shift[0], shift[1] * -1, (r + n) / (n - r), -1, 0, 0, 2 * r * n / (n - r), 0]); }
  function ortho(r, near, far) { return new Float32Array([1 / r, 0, 0, 0, 0, 1 / r, 0, 0, 0, 0, -2 / (far - near), 0, 0, 0, -(far + near) / (far - near), 1]); }
  function around(t) { var c = cos(t), s = sin(t); return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]); }

  function mount(el, options) {
    var T0 = performance.now(), d = MODELS[options.model](options), c = document.createElement('canvas'), gl = c.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'low-power' });
    if (!gl) return null;                                                                     // the still picture behind stays
    c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block'; c.setAttribute('aria-hidden', 'true'); el.appendChild(c);
    var prog = {}, tris = d.mesh.ix.length / 3, count = d.mesh.v.length / 7;
    Object.keys(SH).forEach(function (k) {
      if ((k === 'line' && !d.wipe) || (k === 'shaft' && !d.dome)) return;
      var p = gl.createProgram(), u = {};
      SH[k].forEach(function (s, i) { var o = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER); gl.shaderSource(o, HEAD + s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(k + ': ' + gl.getShaderInfoLog(o)); gl.attachShader(p, o); });
      gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(k + ': ' + gl.getProgramInfoLog(p));
      for (var i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { var a = gl.getActiveUniform(p, i); u[a.name] = [gl.getUniformLocation(p, a.name), a.type]; }
      prog[k] = { p: p, u: u };
    });
    var now_;
    function use(k, vals) { now_ = prog[k]; gl.useProgram(now_.p); set(vals); }
    function set(vals) { for (var k in vals) { var u = now_.u[k], v = vals[k]; if (!u) continue; if (u[1] === gl.FLOAT_MAT4) gl.uniformMatrix4fv(u[0], false, v); else if (u[1] === gl.FLOAT) gl.uniform1f(u[0], v); else if (u[1] === gl.FLOAT_VEC2) gl.uniform2fv(u[0], v); else if (u[1] === gl.FLOAT_VEC3) gl.uniform3fv(u[0], v); else if (u[1] === gl.FLOAT_VEC4) gl.uniform4fv(u[0], v); else gl.uniform1i(u[0], v); } }
    function vao(data, index, parts) {
      var a = gl.createVertexArray(), stride = parts.reduce(function (x, y) { return x + y; }, 0) * 4, off = 0; gl.bindVertexArray(a);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
      parts.forEach(function (n, i) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, stride, off); off += n * 4; });
      if (index) { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(index), gl.STATIC_DRAW); }
      gl.bindVertexArray(null); return { a: a, n: index ? index.length : data.length / parts[0] };
    }
    var body = vao(d.mesh.v, d.mesh.ix, [3, 3, 1]), wall = d.wall && vao(d.wall.v, d.wall.ix, [3, 3, 1]), lines = d.wipe && vao(d.mesh.ln, null, [3]), axes = d.wipe && vao(d.mesh.ax, null, [3]), empty = gl.createVertexArray();
    var hasWall = !!d.wall; d.mesh = d.wall = null;
    var solid = function (x, n) { gl.bindVertexArray(x.a); gl.drawElements(gl.TRIANGLES, n || x.n, gl.UNSIGNED_INT, 0); };

    // the shadow map
    var MAP = options.map || d.map || 2048, tex = gl.createTexture(), fb = gl.createFramebuffer();
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, MAP, MAP);
    [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]].forEach(function (s) { gl.texParameteri(gl.TEXTURE_2D, s[0], s[1]); });
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, tex, 0); gl.drawBuffers([gl.NONE]);
    gl.enable(gl.DEPTH_TEST);
    function cast(sun, fit, M) {
      var S = mul(ortho(fit.r, 0, fit.deep * 2), look(add(fit.c, sun, fit.deep), [-sun[0], -sun[1], -sun[2]], Math.abs(sun[1]) > 0.98 ? [0, 0, 1] : [0, 1, 0]));
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, MAP, MAP); gl.clear(gl.DEPTH_BUFFER_BIT); use('depth', { S: S, M: M });
      solid(body, d.casts); return S;
    }
    // the sky, once
    var SW = 512, SHt = Math.ceil(count / SW), sky = gl.createTexture(), id = around(0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, sky); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, SW, SHt); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    if (!d.dome) {
      var sf = gl.createFramebuffer(), RAYS = 96; gl.bindFramebuffer(gl.FRAMEBUFFER, sf); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, sky, 0); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      for (var i = 0; i < RAYS; i++) {
        var y = 1 - 2 * (i + 0.5) / RAYS, r = Math.sqrt(1 - y * y), a = i * 2.39996, s = [r * cos(a), y, r * sin(a)], S0 = cast(s, d.fit, id);
        gl.bindFramebuffer(gl.FRAMEBUFFER, sf); gl.viewport(0, 0, SW, SHt); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
        use('sky', { S: S0, M: id, sun: s, size: [SW, SHt], shadowMap: 0, texel: 1 / MAP, push: d.fit.r * 0.004, part: 4 / RAYS }); gl.bindVertexArray(body.a); gl.drawArrays(gl.POINTS, 0, count); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST);
      }
    }

    var st = { lx: d.start.x, ly: d.start.y, wipe: d.wipe ? 1.02 : 0, spin: 0 }, goal = { lx: 1, ly: 1, wipe: d.wipe ? (options.wipe || 0.46) : 0, spin: options.spin || 0 }, ease = 0.035, raf = 0, on = false, frames = 0, info = { model: options.model, triangles: tris, setup: 0, frames: 0 };
    function draw() {
      var w = c.width, h = c.height, asp = w / h, dpr = c.width / el.clientWidth, sun = d.dir ? d.dir(st.lx, st.ly) : unit([-(1 + (st.lx - 1) * d.sun), 1 + (st.ly - 1) * d.sun, 1]);
      var M = around(d.spin || d.turns ? st.spin : 0), fit = d.fit, pool = [0, 0, 0], hole = [0, 0, 0, 0], k = d.cam(st, asp);
      if (d.dome) {                                                                           // only the light through the eye matters, so the whole map is spent on it
        hole = [d.eye[0], d.eye[1], 0, 0]; var o = [0, d.eye[1], 0], b = dot(o, sun), t = b + Math.sqrt(b * b - dot(o, o) + 1); pool = add(o, sun, -t); if (pool[1] < 0) pool = add(o, sun, -Math.min(t, (o[1] + 1) / sun[1])); fit = { c: o, r: d.eye[0] * 1.06, deep: 2.4 };
      }
      var S = cast(sun, fit, M);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h);
      var wp = Math.round(st.wipe * w), g = d.sky || d.ground, bg = function (q, al) { gl.clearColor(q[0] / 255, q[1] / 255, q[2] / 255, al); };
      if (g) bg(g, 1); else gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      if (d.wipe && wp > 0) { gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, wp, h); bg(d.paper, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.disable(gl.SCISSOR_TEST); }
      var VP = mul(lens(k.f, asp, k.shift, d.near || (d.wipe ? 2 : hasWall ? 4 : 0.02), d.near ? 65 : d.wipe ? 40 : hasWall ? 12 : 14), look(k.eye, k.dir, k.up || [0, 1, 0]));
      var all = { VP: VP, M: M, S: S, sun: sun, eye: k.eye, shadowMap: 0, sky: 1, texel: 1 / MAP, push: fit.r * (d.dome ? 0.016 : 0.0022), px: [2 / w, 2 / h], dpr: dpr, wipe: wp, hull: 0, dome: d.dome ? 1 : 0, well: d.well ? 1 : 0, catcher: 0, alpha: 1, high: options.match ? 0.577 : 0.28, paper: (d.paper || [0, 0, 0]).map(function (x) { return x / 255; }), fog: d.fog || [0, 1], pool: pool, hole: hole };
      use('main', all);
      if (wall) { set({ catcher: 1 }); gl.depthMask(false); solid(wall); gl.depthMask(true); set({ catcher: 0 }); }
      if (d.wipe && wp > 0) { set({ hull: 1.1 * dpr }); gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT); solid(body); gl.disable(gl.CULL_FACE); set({ hull: 0 }); }
      solid(body);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
      if (d.wipe && wp > 0) { use('line', { VP: VP, near_: 0.0007, wipe: wp, strength: 0.85 }); gl.bindVertexArray(lines.a); gl.drawArrays(gl.LINES, 0, lines.n); gl.disable(gl.DEPTH_TEST); set({ strength: 0.3 }); gl.bindVertexArray(axes.a); gl.drawArrays(gl.LINES, 0, axes.n); gl.enable(gl.DEPTH_TEST); }
      if (d.dome) { gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); use('shaft', { VP: VP, sun: sun, hole: hole, len: 2.6, strength: 0.07 }); gl.bindVertexArray(empty); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 146); gl.disable(gl.CULL_FACE); }
      gl.depthMask(true); gl.disable(gl.BLEND); info.frames = ++frames; if (options.after) options.after(c);
    }
    var last = 0;
    function step(now) {
      raf = 0; if (!on) return; var far = 0, beats = clamp((now - last) / 16.7, 0.2, 3); last = now;       // the same pace on any screen, however often it refreshes
      for (var k in goal) { var e = 1 - Math.pow(1 - (k === 'spin' ? ease * 0.55 : ease), beats), x = goal[k] - st[k]; if (Math.abs(x) < 0.0006) st[k] = goal[k]; else { st[k] += x * e; far = 1; } }
      ease += (0.085 - ease) * 0.004 * beats; draw(); if (far) wake(); else last = 0;
    }
    function wake() { if (!raf && on) raf = requestAnimationFrame(step); }
    function size() { var r = Math.min(2, window.devicePixelRatio || 1), w = Math.round(el.clientWidth * r), h = Math.round(el.clientHeight * r); if (!w || !h || (c.width === w && c.height === h)) return; c.width = w; c.height = h; if (on) draw(); }
    // the cursor is the sun; on the drawing it also carries the edge of the sheet, on the stair it goes down, and it turns the urn
    function move(e) {
      if (e.pointerType === 'touch' && e.type === 'pointermove' && !e.isPrimary) return;
      var r = el.getBoundingClientRect(), x = clamp((e.clientX - r.left) / r.width, 0, 1), y = clamp((e.clientY - r.top) / r.height, 0, 1); ease = Math.max(ease, 0.07);
      goal.lx = hasWall ? clamp((0.5 - x) * 2.6, -1.3, 1.3) : 1 + (0.5 - x) * 1.7; goal.ly = clamp(0.85 - (y - 0.5) * 0.9, 0.4, 1.3);
      if (d.wipe) goal.wipe = clamp(x, 0.0, 1); if (d.turns) goal.spin = (options.spin || 0) + (x - 0.5) * 1.1; if (d.spin) goal.spin = (options.spin || 0) + (y - 0.5) * 2 * PI + (x - 0.5) * 0.6; wake();
    }
    function rest() { goal.lx = goal.ly = 1; goal.wipe = d.wipe ? (options.wipe || 0.46) : 0; if (!d.spin) goal.spin = options.spin || 0; wake(); }
    if (d.spin) st.spin = goal.spin - 2 * PI; if (d.turns) st.spin = goal.spin - 1.4;
    size(); gl.finish(); info.setup = Math.round(performance.now() - T0);
    if (options.follow === false) Object.assign(st, goal); else { el.addEventListener('pointermove', move, { passive: true }); el.addEventListener('pointerleave', rest); }
    if (options.lost) c.addEventListener('webglcontextlost', options.lost);
    var ro_ = new ResizeObserver(size); ro_.observe(el);
    var io = new IntersectionObserver(function (l) { on = l[l.length - 1].isIntersecting; if (on) { size(); wake(); } }); io.observe(el);
    var api = { info: info, canvas: c, size: size, light: function (x, y) { goal.lx = x; goal.ly = y; wake(); }, wipe: function (x) { goal.wipe = x; wake(); }, spin: function (x) { goal.spin = x; wake(); },
      still: function (over) { for (var k in goal) st[k] = goal[k]; Object.assign(st, over || {}); draw(); },
      stop: function () { on = false; if (options.lost) c.removeEventListener('webglcontextlost', options.lost); cancelAnimationFrame(raf); io.disconnect(); ro_.disconnect(); el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', rest); c.remove(); var x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } };
    return api;
  }
  window.StoneModels = { mount: mount, names: Object.keys(MODELS) };
})();
