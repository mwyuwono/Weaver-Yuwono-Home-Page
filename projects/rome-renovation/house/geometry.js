// Proposed exterior in plan coordinates. The renderer converts feet to metres and maps z to the vertical axis.
import * as D from './data.js';
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a) => Math.hypot(a[0], a[1], a[2]);
const nrm = (a) => mul(a, 1 / len(a));

class Geo {
  constructor() { this.pos = []; this.nor = [];  }
  tri(a, b, c, hint) {
    let n = cross(sub(b, a), sub(c, a));
    const L = len(n);
    if (L < 1e-10) return;
    n = mul(n, 1 / L);
    if (hint && dot(n, hint) < 0) { [b, c] = [c, b]; n = mul(n, -1); }
    for (const p of [a, b, c]) { this.pos.push(...p); this.nor.push(...n); }
  }
  quad(a, b, c, d, hint) { this.tri(a, b, c, hint); this.tri(a, c, d, hint); }
  get count() { return this.pos.length / 3; }
}

function box(g, x0, x1, y0, y1, z0, z1) {
  if (x1 < x0) [x0, x1] = [x1, x0]; if (y1 < y0) [y0, y1] = [y1, y0]; if (z1 < z0) [z0, z1] = [z1, z0];
  const P = (i, j, k) => [[x0, x1][i], [y0, y1][j], [z0, z1][k]];
  g.quad(P(0, 0, 0), P(0, 1, 0), P(0, 1, 1), P(0, 0, 1), [-1, 0, 0]);
  g.quad(P(1, 0, 0), P(1, 1, 0), P(1, 1, 1), P(1, 0, 1), [1, 0, 0]);
  g.quad(P(0, 0, 0), P(1, 0, 0), P(1, 0, 1), P(0, 0, 1), [0, -1, 0]);
  g.quad(P(0, 1, 0), P(1, 1, 0), P(1, 1, 1), P(0, 1, 1), [0, 1, 0]);
  g.quad(P(0, 0, 0), P(1, 0, 0), P(1, 1, 0), P(0, 1, 0), [0, 0, -1]);
  g.quad(P(0, 0, 1), P(1, 0, 1), P(1, 1, 1), P(0, 1, 1), [0, 0, 1]);
}

function area2(poly) { let a = 0; for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length]; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; }
function earcut(poly) {
  const idx = poly.map((_, i) => i), out = [];
  const inside = (p, a, b, c) => {
    const s = (u, v, w) => (v[0] - u[0]) * (w[1] - u[1]) - (v[1] - u[1]) * (w[0] - u[0]);
    return s(a, b, p) >= -1e-12 && s(b, c, p) >= -1e-12 && s(c, a, p) >= -1e-12;
  };
  let guard = 0;
  while (idx.length > 3 && guard++ < 10000) {
    let clipped = false;
    for (let i = 0; i < idx.length; i++) {
      const ia = idx[(i + idx.length - 1) % idx.length], ib = idx[i], ic = idx[(i + 1) % idx.length];
      const a = poly[ia], b = poly[ib], c = poly[ic];
      if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) <= 1e-12) continue;
      if (idx.some((j) => j !== ia && j !== ib && j !== ic && inside(poly[j], a, b, c))) continue;
      out.push([ia, ib, ic]); idx.splice(i, 1); clipped = true; break;
    }
    if (!clipped) break;
  }
  if (idx.length === 3) out.push([idx[0], idx[1], idx[2]]);
  return out;
}

function extrude(g, poly, w0, w1, map) {
  if (area2(poly) < 0) poly = poly.slice().reverse();
  const dW = sub(map(0, 0, 1), map(0, 0, 0));
  for (const [a, b, c] of earcut(poly)) {
    g.tri(map(...poly[a], w1), map(...poly[b], w1), map(...poly[c], w1), dW);
    g.tri(map(...poly[a], w0), map(...poly[b], w0), map(...poly[c], w0), mul(dW, -1));
  }
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i], q = poly[(i + 1) % poly.length];
    const du = q[0] - p[0], dv = q[1] - p[1];
    const hint = sub(map(p[0] + dv, p[1] - du, w0), map(p[0], p[1], w0));
    g.quad(map(...p, w0), map(...q, w0), map(...q, w1), map(...p, w1), hint);
  }
}
const alongY = (u, v, w) => [u, w, v];
const alongX = (u, v, w) => [w, u, v];
const alongZ = (u, v, w) => [u, v, w];

function beam(g, p0, p1, w, h) {
  const a = nrm(sub(p1, p0));
  const s = Math.abs(a[2]) > 0.999 ? [1, 0, 0] : nrm(cross(a, [0, 0, 1]));
  const u = cross(s, a);
  const c = [];
  for (const P of [p0, p1]) for (const i of [-1, 1]) for (const j of [-1, 1]) c.push(add(add(P, mul(s, i * w / 2)), mul(u, j * h / 2)));
  const F = (i, j, k, l, hint) => g.quad(c[i], c[j], c[k], c[l], hint);
  F(0, 1, 3, 2, mul(a, -1)); F(4, 5, 7, 6, a);
  F(0, 1, 5, 4, mul(s, -1)); F(2, 3, 7, 6, s);
  F(0, 2, 6, 4, mul(u, -1)); F(1, 3, 7, 5, u);
}
function cylinder(g, cx, cy, r0, r1, z0, z1, n = 20) {
  for (let i = 0; i < n; i++) {
    const t0 = (i / n) * 2 * Math.PI, t1 = ((i + 1) / n) * 2 * Math.PI;
    const c0 = [Math.cos(t0), Math.sin(t0)], c1 = [Math.cos(t1), Math.sin(t1)];
    const a = [cx + r0 * c0[0], cy + r0 * c0[1], z0], b = [cx + r0 * c1[0], cy + r0 * c1[1], z0];
    const c = [cx + r1 * c1[0], cy + r1 * c1[1], z1], d = [cx + r1 * c0[0], cy + r1 * c0[1], z1];
    const mid = (t0 + t1) / 2;
    g.quad(a, b, c, d, [Math.cos(mid), Math.sin(mid), 0]);
    g.tri([cx, cy, z1], d, c, [0, 0, 1]); g.tri([cx, cy, z0], a, b, [0, 0, -1]);
  }
}
function ring(g, cx, cy, r0, r1, z0, z1, n = 40) {
  for (let i = 0; i < n; i++) {
    const t0 = (i / n) * 2 * Math.PI, t1 = ((i + 1) / n) * 2 * Math.PI;
    const P = (r, t, z) => [cx + r * Math.cos(t), cy + r * Math.sin(t), z];
    const mid = (t0 + t1) / 2, out = [Math.cos(mid), Math.sin(mid), 0];
    g.quad(P(r1, t0, z0), P(r1, t1, z0), P(r1, t1, z1), P(r1, t0, z1), out);
    g.quad(P(r0, t0, z0), P(r0, t1, z0), P(r0, t1, z1), P(r0, t0, z1), mul(out, -1));
    g.quad(P(r0, t0, z1), P(r1, t0, z1), P(r1, t1, z1), P(r0, t1, z1), [0, 0, 1]);
  }
}
function blob(g, cx, cy, cz, rx, rz, seed = 1, nu = 10, nv = 7) {
  let s = seed * 9301 + 49297;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  const jitter = []; for (let i = 0; i <= nv; i++) { jitter.push([]); for (let j = 0; j < nu; j++) jitter[i].push(0.85 + 0.3 * rnd()); }
  const P = (i, j) => {
    const v = i / nv, th = (j % nu) / nu * 2 * Math.PI, ph = v * Math.PI;
    const k = (i === 0 || i === nv) ? 1 : jitter[i][j % nu];
    return [cx + rx * k * Math.sin(ph) * Math.cos(th), cy + rx * k * Math.sin(ph) * Math.sin(th), cz - rz * Math.cos(ph)];
  };
  for (let i = 0; i < nv; i++) for (let j = 0; j < nu; j++) {
    const a = P(i, j), b = P(i, j + 1), c = P(i + 1, j + 1), d = P(i + 1, j);
    const m = mul(add(add(a, b), add(c, d)), 0.25);
    g.quad(a, b, c, d, sub(m, [cx, cy, cz]));
  }
}

export const objects = [];
function obj(pathParts, name, mat, extras = {}) {
  const g = new Geo();
  objects.push({ path: pathParts, name, mat, g, extras });
  return g;
}
const EX = (cat) => ['Existing', cat];
const PR = (cat) => ['Proposed', cat];
const RM = (cat) => ['Removed', cat];

function faceBox(g, face, at, s0, s1, z0, z1, d0, d1) {
  if (face === 'N') box(g, s0, s1, at + d0, at + d1, z0, z1);
  else if (face === 'S') box(g, s0, s1, at - d1, at - d0, z0, z1);
  else if (face === 'E') box(g, at + d0, at + d1, s0, s1, z0, z1);
  else box(g, at - d1, at - d0, s0, s1, z0, z1);
}
function addWindow(phase, w) {
  const id = w.id, f = w.face, at = w.at, c = w.casing || 0.42;
  const trim = obj(phase, `Window ${id} trim`, 'trim');
  const glass = obj(phase, `Window ${id} glass`, 'glass');
  const hd = w.head || 0.6;
  if (w.flat) faceBox(trim, f, at, w.s0 - c, w.s1 + c, w.z1, w.z1 + hd, 0, 0.1);
  else {
    faceBox(trim, f, at, w.s0 - c, w.s1 + c, w.z1, w.z1 + hd - 0.1, 0, 0.1);
    faceBox(trim, f, at, w.s0 - c - 0.08, w.s1 + c + 0.08, w.z1 + hd - 0.1, w.z1 + hd, 0, 0.16);
  }
  faceBox(trim, f, at, w.s0 - c, w.s0, w.z0, w.z1, 0, 0.1);
  faceBox(trim, f, at, w.s1, w.s1 + c, w.z0, w.z1, 0, 0.1);
  faceBox(trim, f, at, w.s0 - c - 0.12, w.s1 + c + 0.12, w.z0 - 0.17, w.z0, 0, 0.24);
  faceBox(glass, f, at, w.s0, w.s1, w.z0, w.z1, 0, 0.03);

  faceBox(trim,f,at,w.s0-c*.88,w.s1+c*.88,w.z0-.34,w.z0-.17,.01,.095);
  faceBox(trim,f,at,w.s0-c-.06,w.s1+c+.06,w.z0-.065,w.z0+.005,.12,.30);
  for(const edge of [w.s0,w.s1]) faceBox(trim,f,at,edge-.036,edge+.036,w.z0,w.z1,.064,.144);
  const fr = 0.13, mt = 0.037;
  faceBox(trim, f, at, w.s0, w.s1, w.z0, w.z0 + fr, 0.03, 0.07);
  faceBox(trim, f, at, w.s0, w.s1, w.z1 - fr, w.z1, 0.03, 0.07);
  faceBox(trim, f, at, w.s0, w.s0 + fr, w.z0, w.z1, 0.03, 0.07);
  faceBox(trim, f, at, w.s1 - fr, w.s1, w.z0, w.z1, 0.03, 0.07);
  const rows = w.rows || 2, cols = w.cols || 2;
  for (let i = 1; i < cols; i++) { const s = w.s0 + (w.s1 - w.s0) * i / cols; faceBox(trim, f, at, s - mt, s + mt, w.z0, w.z1, 0.03, 0.065); }
  for (let j = 1; j < rows; j++) {
    const z = w.z0 + (w.z1 - w.z0) * j / rows, mid = j * 2 === rows;
    faceBox(trim, f, at, w.s0, w.s1, z - (mid ? 0.08 : mt), z + (mid ? 0.08 : mt), 0.03, mid ? 0.09 : 0.065);
  }
}
function addDoor(phase, d) {
  const c = 0.42, f = d.face, at = d.at;
  const trim = obj(phase, `Door ${d.id} trim`, 'trim');
  const leaf = obj(phase, `Door ${d.id} leaf`, d.garage ? 'garage_door' : 'door');
  faceBox(trim, f, at, d.s0 - c, d.s1 + c, d.z1, d.z1 + 0.45, 0, 0.1);
  faceBox(trim, f, at, d.s0 - c, d.s0, d.z0, d.z1, 0, 0.1);
  faceBox(trim, f, at, d.s1, d.s1 + c, d.z0, d.z1, 0, 0.1);
  faceBox(leaf, f, at, d.s0, d.s1, d.z0, d.z1, 0, 0.05);
  if (d.garage) {

    const mid=(d.s0+d.s1)/2;
    for(const a of [d.s0,mid-.15,d.s1-.3])faceBox(trim,f,at,a,a+.3,0,d.z1,.05,.18);
    for(let z=.31;z<d.z1;z+=.19)faceBox(trim,f,at,d.s0,d.s1,z-.055,z+.055,.05,.14);
    for(const z of [.15,3.52,7.04])faceBox(trim,f,at,d.s0,d.s1,z-.15,z+.15,.05,.185);
  } else if (d.glazed) {
    const glass = obj(phase, `Door ${d.id} glass`, 'glass');
    faceBox(glass, f, at, d.s0 + 0.35, d.s1 - 0.35, d.z0 + 3.4, d.z1 - 0.35, 0.05, 0.07);
  } else {
    for (const [a, b] of [[0.6, 2.7], [3.0, 5.3], [5.6, 6.5]]) {
      faceBox(trim, f, at, d.s0 + 0.3, (d.s0 + d.s1) / 2 - 0.12, d.z0 + a, d.z0 + b, 0.05, 0.08);
      faceBox(trim, f, at, (d.s0 + d.s1) / 2 + 0.12, d.s1 - 0.3, d.z0 + a, d.z0 + b, 0.05, 0.08);
    }
  }
}
function addShutters(phase, id, face, at, s0, s1, z0, z1) {
  const trim = obj(phase, `Shutters ${id} casing`, 'trim');
  const sh = obj(phase, `Shutters ${id} leaves`, 'shutter');
  const c = 0.38;
  faceBox(trim, face, at, s0 - c, s1 + c, z1, z1 + 0.45, 0, 0.1);
  faceBox(trim, face, at, s0 - c, s0, z0, z1, 0, 0.1);
  faceBox(trim, face, at, s1, s1 + c, z0, z1, 0, 0.1);
  faceBox(trim, face, at, s0 - c - 0.1, s1 + c + 0.1, z0 - 0.16, z0, 0, 0.22);
  const mid = (s0 + s1) / 2;
  for (const [a, b] of [[s0, mid - 0.02], [mid + 0.02, s1]]) {
    faceBox(sh, face, at, a, b, z0, z1, -0.02, 0.06);
    for(const edge of [a,b-.12])faceBox(sh,face,at,edge,edge+.12,z0,z1,.06,.16);
    for(const z of [z0,z1-.16])faceBox(sh,face,at,a+.12,b-.12,z,z+.16,.06,.16);
    const zr = z0 + (z1 - z0) * 0.62;
    faceBox(sh, face, at, a, b, zr - 0.08, zr + 0.08, 0.06, 0.1);
    for (let z = z0 + 0.25; z < z1 - 0.2; z += 0.22) {
      if (Math.abs(z - zr) < 0.15) continue;

      const side=face==='E'?1:-1;
      extrude(sh,[[.06,z+.11],[.16,z+.025],[.16,z-.018],[.06,z+.062]],a+.12,b-.12,(d,h,u)=>[at+side*d,u,h]);
    }
  }
}

const E = D.eastBlock, W = D.westBlock;
{
  const rc = (E.x0 + E.x1) / 2;
  const g = obj(EX('Envelope'), 'East block (108/208) walls', 'shake_wall');
  extrude(g, [[E.x0, 0], [E.x1, 0], [E.x1, E.wallTop], [rc, E.ridgeInner], [E.x0, E.wallTop]], E.y0, E.y1, alongY);
  const p = (E.ridgeInner - E.wallTop) / (rc - E.x0), dz = E.ridgeOuter - E.ridgeInner;
  const xe0 = E.x0 - E.eaveOverhang, xe1 = E.x1 + E.eaveOverhang;
  const zb = (x) => E.ridgeInner - p * Math.abs(x - rc);
  const r = obj(EX('Roofs'), 'East block roof (wood shake)', 'roof_shake');
  extrude(r, [[xe0, zb(xe0)], [rc, E.ridgeInner], [xe1, zb(xe1)], [xe1, zb(xe1) + dz], [rc, E.ridgeOuter], [xe0, zb(xe0) + dz]],
    E.y0 - E.rakeOverhang, E.y1 + E.rakeOverhang, alongY);

  const C = D.gableTrim, t = obj(EX('Envelope'), 'East block cornice, rakes and returns', 'trim');
  const pR = (C.R[1] - C.R[0]) / (rc - E.x0), Rz = (sIn) => C.R[0] + pR * sIn, zc = C.ret.z[1], y1 = E.y1;
  const rakeBand = (o0, o1, ya, yb) => {
    const sT = Math.max(-C.outside, (zc - C.R[0] - o1) / pR + 0.01), sB = (zc - C.R[0] - o0) / pR, L = (sIn) => E.x0 + sIn, Rx = (sIn) => E.x1 - sIn;
    const pts = [[L(sT), Math.max(zc, Rz(sT) + o1)], [rc, C.R[1] + o1], [Rx(sT), Math.max(zc, Rz(sT) + o1)]];
    if (sB > sT) pts.push([Rx(sT), zc], [Rx(sB), zc], [rc, C.R[1] + o0], [L(sB), zc], [L(sT), zc]);
    else pts.push([Rx(sT), Rz(sT) + o0], [rc, C.R[1] + o0], [L(sT), Rz(sT) + o0]);
    const clean = pts.filter((p, i) => { const q = pts[(i + pts.length - 1) % pts.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-3; });
    extrude(t, clean, ya, yb, alongY);
  };
  rakeBand(C.board[0], C.board[1], y1, y1 + 0.1);
  rakeBand(C.soffit[0], C.soffit[1], y1, y1 + C.rakeProj);
  rakeBand(C.crown[0], C.crown[1], y1, y1 + C.crownProj);
  const [r0, r1] = C.ret.z, [c0, c1] = C.cove, B = C.block;
  for (const side of [-1, 1]) {
    const xw = side < 0 ? E.x0 : E.x1, out = (d) => xw + side * d, ys = side < 0 ? W.y1 : E.y0 - E.rakeOverhang;
    box(t, out(-0.01), out(C.ret.out), ys, y1 + C.ret.proj, r0, r1);
    box(t, out(-0.01), out(C.ret.out - 0.12), ys, y1 + C.ret.proj - 0.12, c0, c1);
    box(t, out(-C.ret.in), out(C.ret.out), y1, y1 + C.ret.proj, r0, r1);
    box(t, out(-C.ret.in + 0.12), out(C.ret.out - 0.12), y1, y1 + C.ret.proj - 0.12, c0, c1);
    box(t, out(-B.w), out(0.12), y1 - 0.3, y1 + 0.12, B.z[0], B.z[1]);
    box(t, out(-B.w - 0.04), out(0.16), y1 - 0.3, y1 + 0.16, B.band[0], B.band[1]);
  }
  const fb = obj(EX('Envelope'), 'Foundation brick (north faces)', 'brick');
  box(fb, E.x0, E.x1, E.y1, E.y1 + 0.06, 0, D.FF);
  box(fb, D.entry109.x0, D.entry109.x1, D.entry109.y1, D.entry109.y1 + 0.06, 0, D.FF);
  box(fb, D.shedRoof.x0, D.entry109.x0, W.y1, W.y1 + 0.06, 0, 1.25);
}
{
  const WR = D.westRoof, zN = W.eaveN, zS = W.eaveS;
  const g = obj(EX('Envelope'), 'West block (101/201/203) walls', 'shake_wall');
  extrude(g, [[W.y0, 0], [W.y1, 0], [W.y1, zN], [W.ridgeY, W.ridgeInner], [W.y0, zS]], W.x0, W.x1, alongX);
  const ye0 = W.y0 - W.eaveOverhang, ye1 = W.y1 + W.eaveOverhang;
  const r = obj(EX('Roofs'), 'West block roof (wood shake) [from photos]', 'roof_shake');
  extrude(r, [[ye0, WR.under(ye0)], [W.ridgeY, W.ridgeInner], [ye1, WR.under(ye1)], [ye1, WR.top(ye1)], [WR.ridgeTopY, WR.ridgeTopZ], [ye0, WR.top(ye0)]],
    W.x0 - W.rakeOverhang, (E.x0+E.x1)/2, alongX);

  const F = D.westEave, t = obj(EX('Envelope'), 'West block rear eave: frieze, fascia, gutter', 'trim');
  const xw0 = W.x0 - W.rakeOverhang;
  box(t, W.x0, W.x1, W.y1, W.y1 + 0.09, F.frieze[0], F.frieze[1]);
  box(t, W.x0, W.x1, W.y1, W.y1 + 0.2, F.frieze[1] - 0.2, F.frieze[1]);
  box(t, W.x0, W.x1, W.y1, D.oldChimney.y1 + 0.02, F.frieze[0] - 0.05, F.frieze[0] + 0.07);
  box(t, W.x1 - 0.09, W.x1, W.y1, D.eastBlock.y1, F.frieze[0], F.frieze[1]);
  box(t, xw0, W.x1, ye1 - 0.1, ye1 + 0.02, F.fascia[0], F.fascia[1]);
  box(t, xw0, W.x1 - 0.2, ye1 + 0.02, ye1 + 0.36, F.gutter[0], F.gutter[1]);
}
{
  const s = D.shedRoof, en = D.entry109;
  const p = (s.zWall - s.zEave) / (s.yEave - s.yWall), dz = s.t * Math.sqrt(1 + p * p);
  const top = (y) => s.zWall - p * (y - s.yWall);
  const g = obj(EX('Envelope'), 'Rear entry 109 walls', 'shake_wall');
  extrude(g, [[en.y0, 0], [en.y1, 0], [en.y1, top(en.y1) - dz], [en.y0, top(en.y0) - dz]], en.x0, en.x1, alongX);
  const sec = [[s.yWall, s.zWall - dz], [s.yEave, s.zEave - dz], [s.yEave, s.zEave], [s.yWall, s.zWall]];
  extrude(obj(EX('Roofs'), 'Shed roof over the recess (kept)', 'roof_shake'), sec, s.x0, s.xSplit, alongX);
  extrude(obj(RM('Roofs'), 'Shed roof over 109 (replaced by flat roof)', 'roof_shake'), sec, s.xSplit, s.x1, alongX);
  const f = obj(EX('Envelope'), 'Shed roof fascia (kept)', 'trim');
  box(f, s.x0, s.xSplit, s.yEave, s.yEave + 0.08, s.zEave - 0.55, s.zEave);
  box(obj(RM('Roofs'), 'Shed roof fascia over 109', 'trim'), s.xSplit, s.x1, s.yEave, s.yEave + 0.08, s.zEave - 0.55, s.zEave);
}
{
  const G = D.garage, cx = (G.x0 + G.x1) / 2, cy = (G.y0 + G.y1) / 2, o = G.overhang;
  box(obj(EX('Envelope'), 'Garage wing (110/111) walls', 'shake_wall'), G.x0, G.x1, G.y0, G.y1, 0, G.wallTop);
  const t = obj(EX('Envelope'), 'Garage wing frieze, soffit, corner boards', 'trim');
  box(t, G.x0 - 0.06, G.x1 + 0.06, G.y0 - 0.06, G.y1 + 0.06, G.wallTop - G.frieze, G.wallTop);
  box(t, G.x0 - o, G.x1 + o, G.y0 - o, G.y1 + o, G.wallTop, G.eaveEdge - 0.08);
  for (const [x, y] of [[G.x1 - 0.5, G.y1 - 0.5], [G.x0, G.y1 - 0.5]]) box(t, x - 0.04, x + 0.54, y - 0.04, y + 0.54, 0, G.wallTop);
  const r = obj(EX('Roofs'), 'Garage wing hipped roof (wood shake)', 'roof_shake');
  const z = G.eaveEdge - 0.1, A = [cx, cy, G.apex];
  const c = [[G.x0 - o, G.y0 - o, z], [G.x1 + o, G.y0 - o, z], [G.x1 + o, G.y1 + o, z], [G.x0 - o, G.y1 + o, z]];
  for (let i = 0; i < 4; i++) {
    const a = c[i], b = c[(i + 1) % 4], m = mul(add(a, b), 0.5);
    r.tri(a, b, A, [m[0] - cx, m[1] - cy, 6]);
    r.quad(a, b, [b[0], b[1], z - 0.12], [a[0], a[1], z - 0.12], [m[0] - cx, m[1] - cy, 0]);
  }
}
{
  const C = D.oldChimney;
  const g = obj(EX('Envelope'), 'Existing chimney near the garage (kept): stops under the eave frieze', 'brick');
  box(g, C.x0, C.x1, C.y0, C.y1, 0, C.top);
}
for (const w of D.winExisting) addWindow(w.removed ? RM('Openings') : EX('Openings'), w);
for (const v of D.ventsExisting) {
  const g = obj(EX('Openings'), `Vent ${v.id}`, 'trim'), vt = v.t;
  faceBox(g, 'N', v.at, v.s0 - vt, v.s1 + vt, v.z1, v.z1 + vt, 0, 0.1); faceBox(g, 'N', v.at, v.s0 - vt, v.s1 + vt, v.z0 - vt, v.z0, 0, 0.1);
  faceBox(g, 'N', v.at, v.s0 - vt, v.s0, v.z0, v.z1, 0, 0.1); faceBox(g, 'N', v.at, v.s1, v.s1 + vt, v.z0, v.z1, 0, 0.1);
  for (let z = v.z0 + 0.12; z < v.z1 - 0.05; z += 0.24) faceBox(g, 'N', v.at, v.s0, v.s1, z, z + 0.09, 0.05, 0.12);
  faceBox(obj(EX('Openings'), `Vent ${v.id} shadow`, 'firebox'), 'N', v.at, v.s0, v.s1, v.z0, v.z1, 0, 0.04);
}
for (const d of D.doorsExisting) addDoor(d.removed ? RM('Openings') : EX('Openings'), d);

import { exterior } from './exterior.js';
exterior(D,{blob,obj,EX,PR,RM,box,extrude,alongX,alongY,beam,cylinder,addWindow,addDoor,faceBox});

{
  box(obj(EX('Site'), 'Context ground', 'ground'), -4, 57, 14, 68, -2.62, -0.05);
  {
    const U = D.upperGrade, g = obj(EX('Site'), 'Upper grade beyond the north wall (approximate, from contours)', 'ground_upper');
    const nx = 28, ny = 16, y0 = (x) => D.wallY(x) + D.site.northWall.t, P3 = (i, j) => { const x = U.x0 + (U.x1 - U.x0) * i / nx, d = U.depth * j / ny; return [x, y0(x) + d, D.upperGradeZ(d, x)]; };
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) g.quad(P3(i, j), P3(i + 1, j), P3(i + 1, j + 1), P3(i, j + 1), [0, 0, 1]);
    const dn = (p) => [p[0], p[1], 0];
    for (let j = 0; j < ny; j++) { const a = P3(0, j), b = P3(0, j + 1); g.quad(dn(a), dn(b), b, a, [-1, 0, 0]); const c = P3(nx, j), e = P3(nx, j + 1); g.quad(dn(c), dn(e), e, c, [1, 0, 0]); }
    for (let i = 0; i < nx; i++) { const a = P3(i, ny), b = P3(i + 1, ny); g.quad(dn(a), dn(b), b, a, [0, 1, 0]); }

    const ct = obj(EX('Site'), 'Upper grade contours, 1 ft (approximate)', 'contour');
    for (let z = Math.ceil(9 + 0.5); z < 14 + U.slope * U.depth; z += 1) {
      let run = null;
      const flush = () => { if (run && run.length > 1) beam(ct, run[0], run[run.length - 1], 0.14, 0.06); run = null; };
      for (let x = U.x0; x <= U.x1 + 1e-6; x += 0.25) {
        const d = (z - D.northWallTop(x)) / U.slope;
        if (d >= 0 && d <= U.depth) (run = run || []).push([x, y0(x) + d, z + 0.03]); else flush();
      }
      flush();
    }
  }
  extrude(obj(RM('Site'), 'Courtyard aggregate paving (replaced by garden)', 'paving_aggregate'), D.site.courtyard, -0.05, 0.0, alongZ);
  const S = D.site;
  const nw = S.northWall, dir = nrm(sub([...nw.b, 0], [...nw.a, 0])), pn = [-dir[1], dir[0]];
  const off = (p, k) => [p[0] + pn[0] * k, p[1] + pn[1] * k];
  const wallPoly = [off(nw.a, -nw.t / 2), off(nw.b, -nw.t / 2), off(nw.b, nw.t / 2), off(nw.a, nw.t / 2)];
  const walls = obj(EX('Site'), 'Courtyard retaining walls (painted)', 'site_wall');
  const nT = (x) => D.northWallTop(x);

  const profWall = (g, st, pn, t) => {
    const P = (s, k, z) => [s.p[0] + pn[0] * k * t / 2, s.p[1] + pn[1] * k * t / 2, z];
    for (let i = 0; i < st.length - 1; i++) {
      const a = st[i], c = st[i + 1], dir = nrm([c.p[0] - a.p[0], c.p[1] - a.p[1], 0]);
      if (Math.hypot(c.p[0] - a.p[0], c.p[1] - a.p[1]) < 1e-6) {
        const hi = Math.max(a.z, c.z), lo = Math.min(a.z, c.z), prev = st[i - 1];
        const fd = nrm([a.p[0] - prev.p[0], a.p[1] - prev.p[1], 0]), sg = a.z > c.z ? 1 : -1;
        g.quad(P(a, -1, lo), P(a, 1, lo), P(a, 1, hi), P(a, -1, hi), [fd[0] * sg, fd[1] * sg, 0]);
        continue;
      }
      g.quad(P(a, -1, a.z), P(c, -1, c.z), P(c, 1, c.z), P(a, 1, a.z), [0, 0, 1]);
      g.quad(P(a, -1, 0), P(c, -1, 0), P(c, -1, c.z), P(a, -1, a.z), [-pn[0], -pn[1], 0]);
      g.quad(P(a, 1, 0), P(c, 1, 0), P(c, 1, c.z), P(a, 1, a.z), [pn[0], pn[1], 0]);
      g.quad(P(a, -1, 0), P(c, -1, 0), P(c, 1, 0), P(a, 1, 0), [0, 0, -1]);
      if (i === 0) g.quad(P(a, -1, 0), P(a, 1, 0), P(a, 1, a.z), P(a, -1, a.z), [-dir[0], -dir[1], 0]);
      if (i === st.length - 2) g.quad(P(c, -1, 0), P(c, 1, 0), P(c, 1, c.z), P(c, -1, c.z), [dir[0], dir[1], 0]);
    }
  };
  profWall(walls, [{ p: nw.a, z: nw.h0 }, { p: nw.b, z: nw.h1 }], pn, nw.t);
  const ew = S.eastWall, exm = (ew.x0 + ew.x1) / 2;
  profWall(walls, ew.prof.map(([d, z]) => ({ p: [exm, ew.y1 - d], z })), [1, 0], ew.x1 - ew.x0);
  const ES = ew.steps, tread = (ES.d1 - ES.d0) / ES.n;
  for (let k = 1; k <= ES.n; k++) box(walls, ES.x0, ew.x0, ew.y1 - ES.d0 - tread * k, ew.y1 - ES.d0 - tread * (k - 1), 0, ES.rise * k / ES.n);
  const ww = S.westWall, wxm = (ww.x0 + ww.x1) / 2;
  profWall(walls, ww.prof.map(([y, z]) => ({ p: [wxm, y], z })), [1, 0], ww.x1 - ww.x0);

  const fence = obj(EX('Site'), 'Iron fence on the north wall (west end)', 'iron');
  const board = obj(EX('Site'), "Neighbour's board fence above the north wall", 'wood');
  const L = Math.hypot(nw.b[0] - nw.a[0], nw.b[1] - nw.a[1]), Li = nw.ironLen;
  const at = (k) => { const p = [nw.a[0] + dir[0] * k, nw.a[1] + dir[1] * k]; return [p[0], p[1], nT(p[0])]; };
  for (let k = 0; k <= Li; k += 0.5) { const [x, y, z] = at(k); box(fence, x - 0.03, x + 0.03, y - 0.03, y + 0.03, z, z + nw.fenceIron); }
  { const [ax, ay, az] = at(0), [bx, by, bz] = at(Li); beam(fence, [ax, ay, az + nw.fenceIron - 0.2], [bx, by, bz + nw.fenceIron - 0.2], 0.08, 0.08); beam(fence, [ax, ay, az + 0.25], [bx, by, bz + 0.25], 0.08, 0.08); }
  { const [ax, ay, az] = at(Li), [bx, by, bz] = at(L); beam(board, [ax, ay, az + nw.fenceBoard / 2], [bx, by, bz + nw.fenceBoard / 2], 0.12, nw.fenceBoard); }

  const fjoin=obj(EX('Site'),'Board fence posts and rails','wood');
  const intervals=Math.ceil((L-Li)/6);
  for(let i=0;i<=intervals;i++){
    const [x,y,z]=at(Li+(L-Li)*i/intervals);
    box(fjoin,x-.13,x+.13,y-.27,y+.01,z,z+nw.fenceBoard+.08);
  }
  for(const h of [.6,nw.fenceBoard-.6]){
    const [x,y,z]=at(Li),[u,v,w]=at(L);
    beam(fjoin,[x,y-.12,z+h],[u,v-.12,w+h],.11,.24);
  }

  const gt = S.gate, gate = obj(EX('Site'), 'Iron gate (double, kept)', 'iron');
  for (const y of [gt.y0, gt.y1]) box(gate, gt.x - 0.2, gt.x + 0.2, y - 0.2, y + 0.2, 0, gt.h + 0.4);
  const midY = (gt.y0 + gt.y1) / 2;
  for (const [a, b] of [[gt.y0 + 0.2, midY - 0.05], [midY + 0.05, gt.y1 - 0.2]]) {
    for (const z of [0.5, 1.4, gt.h - 0.5]) box(gate, gt.x - 0.04, gt.x + 0.04, a, b, z, z + 0.08);
    let i = 0;
    for (let y = a + 0.1; y < b; y += 0.42, i++) box(gate, gt.x - 0.025, gt.x + 0.025, y - 0.025, y + 0.025, 0.15, gt.h + (i % 2 ? 0.05 : 0.3));
    for (let y = a + 0.4; y < b - 0.4; y += 0.84) {
      beam(gate, [gt.x, y, 1.48], [gt.x, y + 0.84, 2.4], 0.04, 0.04);
      beam(gate, [gt.x, y + 0.84, 1.48], [gt.x, y, 2.4], 0.04, 0.04);
    }
  }
  const P = S.planter;
  ring(obj(RM('Site'), 'Circular brick planter (removed in the renovation)', 'brick'), P.cx, P.cy, P.r - P.wall, P.r, 0, P.h);
  cylinder(obj(RM('Site'), 'Planter soil', 'soil'), P.cx, P.cy, P.r - P.wall, P.r - P.wall, 0, P.h - 0.12, 40);
}

const PO = D.porch, FP = D.fireplace, RE = D.rearEntry;
{
  const base = obj(PR('Porch'), 'Porch brick foundation, floor and steps (tumbled red brick)', 'brick');
  box(base, PO.x0, PO.x1, PO.y0, PO.y1, 0, D.FF);
  box(base, RE.x0, RE.x1, RE.y0, RE.y1, 0, D.FF);
  for (const s of PO.steps) box(base, s.x0, s.x1, PO.stepY0, PO.y1, 0, s.top);

  const col = obj(PR('Porch'), 'Doric columns (4, wood)', 'trim');
  for (const c of PO.columns) {
    const h = PO.plinth / 2;
    box(col, c.x - h, c.x + h, c.y - h, c.y + h, D.FF, D.FF + 0.2);
    cylinder(col, c.x, c.y, 0.39, 0.37, D.FF + 0.2, D.FF + 0.36, 24);
    cylinder(col, c.x, c.y, PO.shaftR0, PO.shaftR1, D.FF + 0.36, 8.3, 24);
    cylinder(col, c.x, c.y, 0.31, 0.31, 8.3, 8.38, 24);
    cylinder(col, c.x, c.y, 0.36, 0.48, 8.38, 8.6, 24);
    box(col, c.x - 0.5625, c.x + 0.5625, c.y - 0.5625, c.y + 0.5625, 8.6, PO.entabZ0);
  }
  const piers = obj(PR('Porch'), 'Porch piers and east wall (shakes)', 'shake_wall');
  for (const [x0, x1, y0, y1] of PO.piers) box(piers, x0, x1, y0, y1, D.FF, PO.entabZ0);
  for (const [a, b] of PO.eastOpenings) {
    box(piers, 51.73, 52.47, a, b, D.FF, PO.eastSill);
    box(piers, 51.73, 52.47, a, b, PO.eastHead, PO.entabZ0);
  }
  PO.eastOpenings.forEach(([a, b], i) => addShutters(PR('Porch'), `porch-E-${i + 1}`, 'E', 52.47, a, b, PO.eastSill, PO.eastHead));
  const ent = obj(PR('Porch'), 'Porch entablature and cornices', 'trim');
  box(ent, PO.x0, PO.x1, 52.26, PO.y1, PO.entabZ0, PO.entabZ1);
  box(ent, PO.x0, 35.51, PO.y0, PO.y1, PO.entabZ0, PO.entabZ1);
  box(ent, 51.73, PO.x1, PO.y0, PO.y1, PO.entabZ0, PO.entabZ1);
  box(ent, PO.x0 - 0.05, PO.x1 + 0.05, PO.y1 - 0.02, PO.y1 + 0.05, PO.entabZ0 + 0.35, PO.entabZ0 + 0.45);
  const R = PO.roof, p = (R.ridgeZ - R.eaveZ) / (R.ridgeX - R.x0), dz = R.t * Math.sqrt(1 + p * p);
  const top = (x) => R.ridgeZ - p * Math.abs(x - R.ridgeX);
  box(ent, R.x0, R.x1, 52.2, R.yEnd - 0.1, PO.entabZ1 - 0.05, R.eaveZ);
  box(ent, R.x0, PO.x0, PO.y0, PO.y1, PO.entabZ1 - 0.05, R.eaveZ - 0.02);
  box(ent, PO.x1, R.x1, PO.y0, PO.y1, PO.entabZ1 - 0.05, R.eaveZ - 0.02);
  for (const xe of [R.x0, R.x1]) beam(ent, [xe, R.yEnd - 0.25, top(xe) - dz - 0.12], [R.ridgeX, R.yEnd - 0.25, R.ridgeZ - dz - 0.12], 0.5, 0.3);
  const roof = obj(PR('Porch'), 'Porch roof (standing-seam metal)', 'metal_roof');
  const ped=RE.parapet.peds[1];
  for (const [a,b,x] of [[PO.y0,ped[2],R.x0],[ped[2],ped[3],ped[1]],[ped[3],R.yEnd,R.x0]])
    extrude(roof, [[x,top(x)-dz],[R.ridgeX,R.ridgeZ-dz],[R.x1,top(R.x1)-dz],[R.x1,top(R.x1)],[R.ridgeX,R.ridgeZ],[x,top(x)]],a,b,alongY);

  const ribs=obj(PR('Porch'),'Piazza folded seams and ridge cap','metal_roof');
  for(let i=0;i<14;i++){
    const y=PO.y0+(i+.5)*(R.yEnd-PO.y0)/14;
    for(const side of [-1,1]){
      const x=side<0?(y>ped[2]&&y<ped[3]?ped[1]+.08:R.x0):R.x1;
      const end=R.ridgeX+side*(y<PO.y0+FP.depth?FP.breastW/2+.04:.22);
      beam(ribs,[x,y,top(x)+.048],[end,y,top(end)+.048],.045,.112);
    }
  }
  for(const side of [-1,1]){
    const x=R.ridgeX+side*.27;
    extrude(ribs,[[R.ridgeX,R.ridgeZ],[x,top(x)],[x,top(x)+.085],[R.ridgeX,R.ridgeZ+.085]],PO.y0+FP.depth,R.yEnd+.03,alongY);
  }
  const flashing=obj(PR('Porch'),'Pedestal abutment • schematic flashing','metal_roof');
  box(flashing,ped[1],ped[1]+.08,ped[2]-.09,ped[3]+.09,top(ped[1])-.1,top(ped[1])+.32);
  for(const y of [ped[2]-.04,ped[3]+.04])beam(flashing,[R.x0,y,R.eaveZ+.1],[ped[1],y,top(ped[1])+.1],.08,.28);
  const tym = obj(PR('Porch'), 'Pediment tympanum (clapboard)', 'clapboard');
  extrude(tym, [[PO.x0 + 0.3, R.eaveZ], [PO.x1 - 0.3, R.eaveZ], [R.ridgeX, R.ridgeZ - dz - 0.35]], 52.3, 52.62, alongY);

  const wood = obj(PR('Porch'), 'Exposed roof structure (rafters, ridge beam, boarding)', 'wood');
  const und = (x) => top(x) - dz;
  extrude(wood, [[PO.x0 + 0.74, und(PO.x0 + 0.74) - 0.05], [R.ridgeX, R.ridgeZ - dz - 0.05], [PO.x1 - 0.74, und(PO.x1 - 0.74) - 0.05],
    [PO.x1 - 0.74, und(PO.x1 - 0.74) - 0.1], [R.ridgeX, R.ridgeZ - dz - 0.1], [PO.x0 + 0.74, und(PO.x0 + 0.74) - 0.1]], PO.y0, 52.26, alongY);
  beam(wood, [R.ridgeX, PO.y0, R.ridgeZ - dz - 0.45], [R.ridgeX, 52.26, R.ridgeZ - dz - 0.45], 0.35, 0.7);
  for (let y = PO.y0 + 2.0; y < 52.0; y += 2.0) {
    if (y > 32.9 && y < 34.9) continue;
    for (const xe of [PO.x0 + 0.74, PO.x1 - 0.74]) beam(wood, [xe, y, und(xe) - 0.33], [R.ridgeX, y, R.ridgeZ - dz - 0.33], 0.16, 0.45);
  }
}
{
  const cl = FP.cl, y0 = PO.y0, y1 = y0 + FP.depth, sx0 = cl - FP.surroundW / 2, sx1 = cl + FP.surroundW / 2;
  const ox0 = cl - FP.openingW / 2, ox1 = cl + FP.openingW / 2, hz = D.FF + FP.hearth.t;
  const b = obj(PR('Fireplace'), 'Brick surround, breast and chimney stack', 'brick');
  box(b, sx0, ox0, y0, y1, D.FF, FP.surroundTop);
  box(b, ox1, sx1, y0, y1, D.FF, FP.surroundTop);
  box(b, ox0, ox1, y0, y1, FP.openingZ1, FP.surroundTop);
  box(b, ox0, ox1, y1 - FP.recess, y1, D.FF, hz);
  box(b, sx0 - 0.15, sx1 + 0.15, y0, y1 + 0.15, FP.surroundTop - 0.35, FP.surroundTop);
  const bx0 = cl - FP.breastW / 2, bx1 = cl + FP.breastW / 2;
  box(b, bx0, bx1, y0, y1, FP.surroundTop, FP.shoulderZ0);
  extrude(b, [[bx0, FP.shoulderZ0], [bx1, FP.shoulderZ0], [cl + FP.stackW / 2, FP.shoulderZ1], [cl - FP.stackW / 2, FP.shoulderZ1]], y0, y1, alongY);
  box(b, cl - FP.stackW / 2, cl + FP.stackW / 2, y0, y1, FP.shoulderZ1, FP.stackTop - 0.45);
  box(b, cl - FP.stackW / 2 - 0.2, cl + FP.stackW / 2 + 0.2, y0, y1 + 0.2, FP.stackTop - 0.45, FP.stackTop);
  const detail=obj(PR('Fireplace'),'Hearth rowlock, soldier lintel and stepped chimney cap','brick');
  for(let i=0;i<16;i++){
    const x=ox0-.32+i*(FP.openingW+.64)/16;
    box(detail,x+.008,x+(FP.openingW+.64)/16-.008,y1-.02,y1+.075,FP.openingZ1,FP.openingZ1+.63);
  }
  for(let i=0;i<24;i++){
    const x=sx0+i*FP.surroundW/24;
    box(detail,x+.009,x+FP.surroundW/24-.009,y1+FP.hearth.depth-.61,y1+FP.hearth.depth+.06,hz-.20,hz+.024);
  }
  box(detail,cl-1.105,cl+1.105,y0-.10,y1+.105,FP.stackTop-.66,FP.stackTop-.45);
  box(detail,cl-1.235,cl+1.235,y0-.23,y1+.23,FP.stackTop-.14,FP.stackTop);
  const fb = obj(PR('Fireplace'), 'Firebox (recessed opening)', 'firebox');
  box(fb, ox0, ox1, y0, y1 - FP.recess, hz, FP.openingZ1);
  box(fb, ox0, ox0 + 0.06, y1 - FP.recess, y1, hz, FP.openingZ1);
  box(fb, ox1 - 0.06, ox1, y1 - FP.recess, y1, hz, FP.openingZ1);
  box(fb, cl - 0.35, cl + 0.35, y0 + 0.4, y0 + 1.0, FP.stackTop, FP.stackTop + 0.45);
  box(obj(PR('Fireplace'), 'Brick hearth', 'brick'), sx0, sx1, y1, y1 + FP.hearth.depth, D.FF, hz);
}
{
  const DD = D.dutchDoor, f = 'N', at = DD.at, c = DD.casing, [g0, g1] = DD.glass, [t0, t1] = DD.transom;
  const infill = obj(PR('Rear entry'), '109 wall infill (shakes) where the windows and screen door were', 'shake_wall');
  faceBox(infill, f, at, 26.95, 35.0, 0.6, 9.0, 0, 0.04);
  const trim = obj(PR('Rear entry'), 'Dutch door casing, rails and transom', 'trim');
  const leaf = obj(PR('Rear entry'), 'Dutch door leaves', 'iron');
  const glass = obj(PR('Rear entry'), 'Dutch door and transom glass', 'glass');
  faceBox(trim, f, at, DD.s0 - c, DD.s0, DD.z0, t1 + 0.1, 0, 0.14);
  faceBox(trim, f, at, DD.s1, DD.s1 + c, DD.z0, t1 + 0.1, 0, 0.14);
  faceBox(trim, f, at, DD.s0 - c - 0.08, DD.s1 + c + 0.08, t1 + 0.1, t1 + 0.55, 0, 0.18);
  faceBox(trim, f, at, DD.s0, DD.s1, DD.z1, t0, 0.04, 0.12);
  faceBox(glass, f, at, DD.s0, DD.s1, t0, t1, 0, 0.05);
  for (let i = 0; i <= 3; i++) { const s = DD.s0 + (DD.s1 - DD.s0) * i / 3; faceBox(trim, f, at, s - 0.06, s + 0.06, t0, t1, 0.04, 0.1); }
  faceBox(trim, f, at, DD.s0, DD.s1, 9.010, t1 + 0.1, 0.04, 0.1);
  faceBox(trim,f,at,DD.s0,DD.s1,t0,7.979,.04,.1);
  faceBox(leaf,f,at,DD.s0,DD.s1,DD.z0,DD.split-.027,.04,.12);
  faceBox(leaf,f,at,DD.s0,DD.s1,DD.split+.027,DD.z1,.04,.12);
  faceBox(glass, f, at, DD.s0 + 0.4, DD.s1 - 0.4, g0, g1, 0.12, 0.13);
  const [nc, nr] = DD.lites;
  for (let i = 1; i < nc; i++) { const s = DD.s0 + 0.4 + (DD.s1 - DD.s0 - 0.8) * i / nc; faceBox(leaf, f, at, s - 0.04, s + 0.04, g0, g1, 0.12, 0.16); }
  for (let j = 1; j < nr; j++) { const z = g0 + (g1 - g0) * j / nr; faceBox(leaf, f, at, DD.s0 + 0.4, DD.s1 - 0.4, z - 0.04, z + 0.04, 0.12, 0.16); }
  faceBox(leaf, f, at, DD.s0, DD.s1, DD.split - 0.05, DD.split + 0.05, 0.12, 0.2);
  const m = (DD.s0 + DD.s1) / 2;
  for (const [a, b] of [[DD.s0 + 0.4, m - 0.15], [m + 0.15, DD.s1 - 0.4]]) faceBox(leaf, f, at, a, b, DD.z0 + 0.55, DD.split - 0.45, 0.12, 0.15);
  const hardware=obj(PR('Rear entry'),'Dutch door hardware','bronze');
  for(const [a,b] of [[DD.s0+.4,m-.15],[m+.15,DD.s1-.4]]){
    for(const x of [a,b])faceBox(leaf,f,at,x-.045,x+.045,1.52,DD.split-.42,.14,.205);
    for(const z of [1.55,DD.split-.45])faceBox(leaf,f,at,a,b,z-.045,z+.045,.14,.205);
  }
  faceBox(hardware,f,at,DD.s1-.32,DD.s1-.18,3.1,3.63,.12,.175);
  beam(hardware,[DD.s1-.25,at+.17,3.4],[DD.s1-.25,at+.315,3.4],.11,.11);
  beam(hardware,[DD.s1-.25,at+.315,3.4],[DD.s1-.58,at+.315,3.4],.069,.075);
}
{
  const w = obj(PR('Rear entry'), 'Rear entry walls (shakes)', 'shake_wall');
  const [wa, wb] = RE.westOpening, x0 = RE.x0, xt = RE.x0 + RE.wallT, rz = RE.roof.z0;
  box(w, x0, xt, RE.y0, wa, D.FF, rz); box(w, x0, xt, wb, RE.y1, D.FF, rz);
  box(w, x0, xt, wa, wb, D.FF, RE.westSill); box(w, x0, xt, wa, wb, RE.westHead, rz);
  const [na, nb] = RE.northOpening, yt = RE.y1 - RE.wallT;
  box(w, x0, na, yt, RE.y1, D.FF, rz); box(w, nb, 35.51, yt, RE.y1, D.FF, rz);
  box(w, na, nb, yt, RE.y1, 9.0, rz);
  addShutters(PR('Rear entry'), 'entry-W', 'W', RE.x0, wa, wb, RE.westSill, RE.westHead);
  const rail = obj(PR('Rear entry'), 'Roman-lattice railing', 'trim');
  const ry = RE.y1 - 0.35, z1 = RE.railZ1;
  box(rail, na, nb, ry - 0.2, ry + 0.2, z1 - 0.18, z1);
  box(rail, na, nb, ry - 0.12, ry + 0.12, D.FF + 0.15, D.FF + 0.32);
  const bays = 3, bw = (nb - na) / bays;
  for (let i = 0; i <= bays; i++) box(rail, na + i * bw - 0.1, na + i * bw + 0.1, ry - 0.12, ry + 0.12, D.FF, z1);
  for (let i = 0; i < bays; i++) {
    const a = na + i * bw + 0.1, c = na + (i + 1) * bw - 0.1, zl = D.FF + 0.32, zh = z1 - 0.18;
    beam(rail, [a, ry, zl], [c, ry, zh], 0.1, 0.1); beam(rail, [c, ry, zl], [a, ry, zh], 0.1, 0.1);
  }
  const RF = RE.roof, PP = RE.parapet, co = RF.cornice;
  const fr = obj(PR('Rear entry'), 'Flat roof, cornice and parapet', 'trim');
  box(fr, RE.x0, RE.x1, RF.y0, RE.y1, RF.fasciaZ0, RF.z0);
  box(fr, RE.x0 - co, RE.x1, RF.y0, RE.y1 + co, RF.z0, RF.z1);
  box(obj(PR('Rear entry'), 'Flat roof membrane', 'roof_flat'), RE.x0 + 0.5, RE.x1 - 0.2, RF.y0, RE.y1 - 0.5, RF.z1, RF.z1 + 0.02);
  const shade = obj(PR('Rear entry'), 'Parapet recessed fields', 'trim_shade');
  for (const [a, b2, c, d] of PP.peds) {
    box(fr, a, b2, c, d, RF.z1, PP.pedTop);
    box(fr, a - PP.capOver, b2 + PP.capOver, c - (c > RF.y0 + 0.01 ? PP.capOver : 0), d + PP.capOver, PP.pedTop, PP.capTop);
  }
  const pedPanel = (face, at, s0, s1) => {
    const { inset, z0, z1 } = PP.pedPanel;
    faceBox(shade, face, at, s0 + inset, s1 - inset, z0, z1, 0, 0.01);
    faceBox(fr, face, at, s0 + inset + 0.08, s1 - inset - 0.08, z0 + 0.08, z1 - 0.08, 0, 0.025);
  };
  const [NW, NE, SW] = PP.peds;
  pedPanel('N', NW[3], NW[0], NW[1]); pedPanel('W', NW[0], NW[2], NW[3]);
  pedPanel('N', NE[3], NE[0], NE[1]); pedPanel('W', SW[0], SW[2], SW[3]);
  box(fr, NW[1], NE[0], RE.y1 - PP.panelT, RE.y1, RF.z1, PP.panelTop);
  box(fr, NW[0], NW[0] + PP.panelT, SW[3], NW[2], RF.z1, PP.panelTop);

  faceBox(shade, 'N', RE.y1, NW[1], NE[0], PP.keyZ[0], PP.keyZ[1], 0, 0.01);
  faceBox(shade, 'W', NW[0], SW[3], NW[2], PP.keyZ[0], PP.keyZ[1], 0, 0.01);
  const key = obj(PR('Rear entry'), 'Greek-key relief', 'trim');
  const run = (face, at, s0, s1) => {
    const [zb, zt] = PP.keyZ, c = PP.keyUnit / 7, cz = (zt - zb) / 5, lw = 0.035;
    const seg = (sa, za, sb, zb2) => faceBox(key, face, at, Math.min(sa, sb) - lw, Math.max(sa, sb) + lw, Math.min(za, zb2) - lw, Math.max(za, zb2) + lw, 0, 0.05);
    const pts = [[0, 0.5], [5.5, 0.5], [5.5, 4.5], [1.5, 4.5], [1.5, 2], [3.5, 2], [3.5, 3]];
    for (let s = s0; s + PP.keyUnit <= s1 + 1e-6; s += PP.keyUnit) {
      for (let i = 0; i < pts.length - 1; i++) seg(s + pts[i][0] * c, zb + pts[i][1] * cz, s + pts[i + 1][0] * c, zb + pts[i + 1][1] * cz);
      if (s + 2 * PP.keyUnit <= s1 + 1e-6) seg(s + 5.5 * c, zb + 0.5 * cz, s + 7 * c, zb + 0.5 * cz);
    }
  };
  run('N', RE.y1, NW[1], NE[0]);
  run('W', NW[0], SW[3], NW[2]);
}
{
  const d = D.doorsExisting.find((x) => x.removed);
  faceBox(obj(PR('Envelope'), '110 door infill (shakes)', 'shake_wall'), 'E', d.at, d.s0 - 0.45, d.s1 + 0.45, 0, 7.5, 0, 0.02);
}

const P = D.site.planter;
const keepOut = [];
const GD = D.garden;
const inPoly = (pt, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a[1] > pt[1]) !== (b[1] > pt[1]) && pt[0] < (b[0] - a[0]) * (pt[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
const bedPoly = (bed) => bed.poly.map(([x, y]) => [x, y === 'wall' ? D.wallY(x) - 0.05 : y]);
const segDist = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy))); return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); };
const edgeDist = (p, poly) => Math.min(...poly.map((a, i) => segDist(p, a, poly[(i + 1) % poly.length])));
{

  extrude(obj(PR('Garden'), 'Courtyard ground (groundcover)', 'groundcover'), D.site.courtyard, -0.05, 0.0, alongZ);

  extrude(obj(PR('Garden'), 'Brick walk and 110 court (tumbled red brick)', 'brick'), GD.walk.poly, -0.04, 0.03, alongZ);

  const st = obj(PR('Garden'), 'Flagstone paths', 'stone');
  let sk = 3;
  const rnd = () => ((sk = (sk * 9301 + 49297) % 233280) / 233280);
  for (const path of GD.paths) {
    for (let i = 0; i + 1 < path.pts.length; i++) {
      const a = path.pts[i], b = path.pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L;
      for (let t = 0.9; t < L; t += 1.9) {
        const c = [a[0] + ux * t, a[1] + uy * t], half = path.w / 2, off = (rnd() - 0.5) * 0.5, wl = 1.3 + rnd() * 0.4;
        const ang = Math.atan2(uy, ux) + (rnd() - 0.5) * 0.25, ca = Math.cos(ang), sa = Math.sin(ang);
        const q = [[-wl / 2, -half + 0.15 + off], [wl / 2, -half + 0.1 + off], [wl / 2 - 0.1, half - 0.1 + off], [-wl / 2 + 0.1, half - 0.2 + off]]
          .map(([u, v]) => [c[0] + u * ca - v * sa, c[1] + u * sa + v * ca]);
        extrude(st, q, -0.02, 0.07, alongZ);
      }
    }
  }

  const ld = GD.landing, bn = GD.bench;
  const landings = [...GD.landings.map((l) => l.poly), [[ld.x0, ld.y0], [ld.x1, ld.y0], [ld.x1, D.wallY(ld.x1)], [ld.x0, D.wallY(ld.x0)]]];
  const lg = obj(PR('Garden'), 'Flagstone landings', 'stone');
  for (const poly of landings) extrude(lg, poly, -0.02, 0.05, alongZ);
  const bench = obj(PR('Garden'), 'Stone bench against the wall', 'stone');
  const yb = D.wallY((bn.x0 + bn.x1) / 2) - 0.02;
  box(bench, bn.x0, bn.x1, yb - bn.d, yb - 0.1, bn.seat - 0.25, bn.seat);
  for (const x of [bn.x0 + 0.15, bn.x1 - 0.65]) box(bench, x, x + 0.5, yb - bn.d + 0.15, yb - 0.2, 0, bn.seat - 0.25);

  const soil = obj(PR('Garden'), 'Planting beds', 'groundcover');
  const beds = GD.beds.map(bedPoly);
  for (const poly of beds) extrude(soil, poly, -0.02, 0.1, alongZ);
  extrude(obj(PR('Garden'), 'Lawn panel', 'lawn'), GD.lawn.poly, 0.0, 0.13, alongZ);

  const fol = ['foliage_a', 'foliage_b', 'foliage_c'];
  const shrubs = fol.map((m) => obj(PR('Garden'), `Shrubs (${m})`, m));
  const tall = fol.map((m) => obj(PR('Garden'), `Gate screen shrubs (${m})`, m));
  const low = obj(PR('Garden'), 'Ferns and hostas (planting)', 'foliage_b'), grass = obj(PR('Garden'), 'Grasses (planting)', 'foliage_c');
  const bl = obj(PR('Garden'), 'Flowering perennials (white and cream)', 'bloom_white');
  let gs = GD.plantSeed;
  const gr = () => ((gs = (gs * 9301 + 49297) % 233280) / 233280);
  const GZ = D.garden.gateScreen, inGateZone = (p) => p[0] < GZ.x1 + 0.1 && p[1] > D.site.gate.y0 - 0.1 && p[1] < D.site.gate.y1 + 0.3;
  const polyDist = (p, poly) => (inPoly(p, poly) ? 0 : edgeDist(p, poly));

  const blocked = (p, r) => GD.paths.some((pa) => pa.pts.some((q, i) => i + 1 < pa.pts.length && segDist(p, q, pa.pts[i + 1]) < pa.w / 2 + r * 1.2 + 0.3))
    || landings.some((l) => polyDist(p, l) < r * 1.2 + 0.3) || polyDist(p, GD.walk.poly) < r * 1.2 + 0.4 || polyDist(p, GD.lawn.poly) < r * 0.5
    || GD.planters.some((pt) => Math.hypot(p[0] - pt.x, p[1] - pt.y) < pt.r1 + r * 0.9);
  const lawnEdge = (p) => polyDist(p, GD.lawn.poly) < 1.4;
  let k = 0;
  for (const [bi, poly] of beds.entries()) {
    const low0 = GD.beds[bi].low;
    const xs = poly.map((p) => p[0]), ys = poly.map((p) => p[1]), sp = GD.gateSpacing;
    for (let x = Math.min(...xs) + sp / 2; x < Math.max(...xs); x += sp) for (let y = Math.min(...ys) + sp / 2; y < Math.max(...ys); y += sp) {
      const p = [x + (gr() - 0.5) * sp * 0.8, y + (gr() - 0.5) * sp * 0.8];
      const gz = inGateZone(p), roll = gr(), thin = gr();
      if (!inPoly(p, poly)) continue;
      if (!gz && thin > (sp / GD.plantSpacing) ** 2) continue;
      const e = edgeDist(p, poly), back = D.wallY(p[0]) - p[1] < 4.5 || p[0] > 52.6 || lawnEdge(p);
      if (e < (low0 ? 0.28 : 0.55)) continue;
      if (low0) { const r = 0.3 + gr() * 0.15; if (!blocked(p, r)) blob(low, p[0], p[1], r * 0.5, Math.min(r, e), r * 0.5, 13 + k, 8, 5); k++; continue; }
      if (gz && roll < 0.75 && e > 0.75) {
        const r = 1.0 + gr() * 0.4, rr = Math.min(r, e), h = r * 1.9; if (blocked(p, rr)) continue;
        blob(tall[k % 3], p[0], p[1], h, rr, h, 7 + k); k++; continue;
      }
      if (back && roll < 0.45 && e > 1.0) { const r = 1.0 + gr() * 0.5; if (blocked(p, Math.min(r, e))) continue; blob(shrubs[k % 3], p[0], p[1], r * 0.85, Math.min(r, e), r * 0.85, 7 + k); }
      else if (roll < 0.62) { const r = 0.55 + gr() * 0.3; if (blocked(p, Math.min(r, e))) continue; blob(low, p[0], p[1], r * 0.45, Math.min(r, e), r * 0.45, 13 + k, 8, 5); }
      else if (roll < 0.77) { const r = 0.45 + gr() * 0.2; if (blocked(p, r)) continue; blob(grass, p[0], p[1], r * 1.1, r, r * 1.1, 17 + k, 7, 5); }
      else if (roll < 0.9) { if (blocked(p, 0.5)) continue; blob(bl, p[0], p[1], 0.6, 0.45, 0.5, 11 + k, 8, 5); }
      else { if (blocked(p, 0.5)) continue; blob(bl, p[0], p[1], 1.6, 0.18, 1.5, 19 + k, 6, 5); blob(low, p[0], p[1], 0.3, 0.45, 0.3, 23 + k, 7, 4); }
      k++;
    }
  }

  const cl = obj(PR('Garden'), 'Climbing roses on the wall (planting)', 'foliage_a'), clb = obj(PR('Garden'), 'Climbing roses, blooms (white)', 'bloom_white');
  for (const c of GD.climbers) for (let x = c.x0; x < c.x1; x += 0.9) {
    const z = 1.2 + gr() * (c.h - 1.8), y = D.wallY(x) - 0.25;
    blob(cl, x, y, z, 0.8, 0.9, 29 + x * 3, 7, 5);
    if (gr() < 0.5) blob(clb, x + 0.3, y - 0.25, z + 0.3, 0.22, 0.2, 31 + x, 6, 4);
  }

  for (const pt of GD.planters) {
    const g = obj(PR('Garden'), `Planter ${pt.id} (${pt.mat})`, pt.mat), z0 = pt.z || 0;
    if (pt.square) { box(g, pt.x - pt.r1, pt.x + pt.r1, pt.y - pt.r1, pt.y + pt.r1, z0, z0 + pt.h); box(g, pt.x - pt.r1 - 0.06, pt.x + pt.r1 + 0.06, pt.y - pt.r1 - 0.06, pt.y + pt.r1 + 0.06, z0 + pt.h - 0.15, z0 + pt.h); }
    else { cylinder(g, pt.x, pt.y, pt.r0, pt.r1, z0, z0 + pt.h, 18); ring(g, pt.x, pt.y, pt.r1 - 0.05, pt.r1 + 0.08, z0 + pt.h - 0.18, z0 + pt.h, 18); }
    if (pt.shrubH) {
      const sg = obj(PR('Garden'), `Planter ${pt.id} shrub (potted)`, 'foliage_b'), rim = z0 + pt.h;
      blob(sg, pt.x, pt.y, rim + pt.shrubH * 0.5, pt.plant, pt.shrubH * 0.5, 37 + pt.x);
      blob(sg, pt.x + 0.5, pt.y + 0.3, rim + pt.shrubH * 0.62, pt.plant * 0.7, pt.shrubH * 0.4, 41 + pt.x);
      const sb = obj(PR('Garden'), `Planter ${pt.id} blooms (white)`, 'bloom_white');
      for (const [dx, dy, dz] of [[0.7, 0.4, 0.8], [-0.6, 0.6, 0.55], [0.1, -0.8, 0.7], [-0.4, -0.5, 0.35]]) blob(sb, pt.x + dx * pt.plant * 0.7, pt.y + dy * pt.plant * 0.7, rim + pt.shrubH * dz, 0.35, 0.3, 43 + pt.x + dx, 7, 5);
    } else blob(obj(PR('Garden'), `Planter ${pt.id} plant (potted)`, 'foliage_b'), pt.x, pt.y, z0 + pt.h + pt.plant * 0.5, pt.plant, pt.plant * 0.75, 37 + pt.x);
  }
  const trunk = obj(PR('Garden'), 'Tree trunks', 'trunk'), can = obj(PR('Garden'), 'Tree canopies', 'foliage_a');
  for (const t of GD.trees) {
    for (const [dx, dy] of [[0, 0], [0.5, 0.3], [-0.4, 0.35]]) cylinder(trunk, t.x + dx * 0.4, t.y + dy * 0.4, 0.16, 0.1, 0, t.h - t.r, 8);

    for(let j=0;j<8;j++){
      const a=j*2.4+t.x,dx=Math.cos(a)*t.r*.56,dy=Math.sin(a)*t.r*.56;
      const z=t.h-t.r*(.52+(j%3)*.24);
      beam(trunk,[t.x,t.y,t.h*.43],[t.x+dx,t.y+dy,z],.105,.115);
      blob(can,t.x+dx,t.y+dy,z,t.r*(.45+.055*(j%3)),t.r*.42,t.x+j,8,5);
    }
    blob(can,t.x,t.y,t.h-t.r*.3,t.r*.61,t.r*.38,t.y);
    blob(can, t.x + 0.8, t.y - 0.5, t.h - t.r * 0.9, t.r * 0.7, t.r * 0.5, t.x + 3);
  }
}
