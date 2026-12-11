/**
 * SiteBuilder — the static structures that stand on the terrain: brick retaining walls with coping and the front
 * stoop (landing, steps and paneled plinths, sheet A-501), plus the fenced storage. They sink away with the terrain when the model
 * explodes (see House.site). The ground itself is in TerrainBuilder.ts.
 */
import * as THREE from 'three';
import type { HouseData, Site, Vec2 } from '../data/schema';
import type { Materials } from '../materials';
import { GeometryBatch, type PieceLineOpts, extrudeAlongZ, extrudeVertical, solidFromTriangles } from './geometry';
import { addFence } from './PorchBuilder';

function bbox(outline: Vec2[]) {
  const xs = outline.map((p) => p[0]), zs = outline.map((p) => p[1]);
  return { x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) };
}

export function buildSite(data: HouseData, m: Materials): THREE.Group {
  const b = new GeometryBatch();

  for (const w of data.site.retainingWalls) {
    const body = extrudeVertical(w.outline, undefined, w.baseY, w.topY);
    b.add(body, m.brick);
    body.dispose();
    const r = bbox(w.outline);
    b.box(m.concrete, [r.x1 - r.x0 + 2, 2, r.z1 - r.z0 + 2], [(r.x0 + r.x1) / 2, w.topY + 1, (r.z0 + r.z1) / 2]); // coping
  }

  if (data.site.stoop) addStoop(b, data.site.stoop, m);

  addFence(b, data, m);
  return b.toGroup('site');
}

type Stoop = NonNullable<Site['stoop']>;
type V3 = [number, number, number];

/** Axis-aligned box between two corners (inches). */
function boxAB(b: GeometryBatch, mat: THREE.Material, [x0, y0, z0]: V3, [x1, y1, z1]: V3, opts?: PieceLineOpts): void {
  const lo = [Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1)], hi = [Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1)];
  if (hi[0] - lo[0] < 1e-3 || hi[1] - lo[1] < 1e-3 || hi[2] - lo[2] < 1e-3) return;
  b.box(mat, [hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]], [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2], [0, 0, 0], opts);
}

/**
 * One face of a plinth carrying a recessed panel: the frame (face plane back to `depth`) around the panel opening and
 * the four bevels sloping from the opening's edge down to the recessed field. The face lies in the plane `axis = plane`,
 * facing `sign` along that axis; `u` runs along the other horizontal axis, `y` is up. The field itself is the face of
 * the core behind it, which the caller stops at `plane - sign * depth`.
 */
function panelFace(
  b: GeometryBatch, mat: THREE.Material, axis: 'x' | 'z', plane: number, sign: 1 | -1,
  [u0, u1]: [number, number], [y0, y1]: [number, number], [a0, a1]: [number, number], [p0, p1]: [number, number],
  bevel: number, depth: number,
): void {
  const P = (u: number, y: number, off: number): V3 => (axis === 'z' ? [u, y, plane - sign * off] : [plane - sign * off, y, u]);
  // frame: sides full height, rails between them
  boxAB(b, mat, P(u0, y0, 0), P(a0, y1, depth));
  boxAB(b, mat, P(a1, y0, 0), P(u1, y1, depth));
  boxAB(b, mat, P(a0, p1, 0), P(a1, y1, depth));
  boxAB(b, mat, P(a0, y0, 0), P(a1, p0, depth));
  // bevels: outer rectangle on the face plane to the inner rectangle on the field
  const o: [number, number][] = [[a0, p0], [a1, p0], [a1, p1], [a0, p1]];
  const i: [number, number][] = [[a0 + bevel, p0 + bevel], [a1 - bevel, p0 + bevel], [a1 - bevel, p1 - bevel], [a0 + bevel, p1 - bevel]];
  const tris: number[] = [];
  const out = axis === 'z' ? [0, 0, sign] : [sign, 0, 0];
  const tri = (pa: V3, pb: V3, pc: V3) => {
    const e1 = [pb[0] - pa[0], pb[1] - pa[1], pb[2] - pa[2]], e2 = [pc[0] - pa[0], pc[1] - pa[1], pc[2] - pa[2]];
    const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    const facing = n[0] * out[0] + n[1] * out[1] + n[2] * out[2];
    tris.push(...pa, ...(facing >= 0 ? pb : pc), ...(facing >= 0 ? pc : pb));
  };
  for (let k = 0; k < 4; k++) {
    const k1 = (k + 1) % 4;
    const A = P(o[k][0], o[k][1], 0), B = P(o[k1][0], o[k1][1], 0), C = P(i[k1][0], i[k1][1], depth), D = P(i[k][0], i[k][1], depth);
    tri(A, B, C);
    tri(A, C, D);
  }
  b.add(solidFromTriangles(tris, false), mat);
}

/**
 * Front stoop (sheet A-501): landing and two steps between paneled plinths that stand at the front ends of two cheek
 * walls, treads unpainted wood (door material), risers and plinths painted house-white (trim). Every dimension comes from data.site.stoop (see its note in meta.notes for the sources).
 */
function addStoop(b: GeometryBatch, st: Stoop, m: Materials): void {
  const mat = m.trim, tread = m.door, cx = st.centerX, t = st.treadThick, pl = st.plinth, cp = st.coping, ch = st.cheek;

  // Landing and steps: each tread runs back to the riser of the one above; a body fills under it down to the buried base.
  let backZ = 0;
  for (const tr of st.treads) {
    const riserZ = tr.frontZ - st.nosing;
    // A step wider than the plinths' clear opening sits in front of them, with a filler between them behind that.
    const clear = pl.innerX;
    const splitZ = tr.riserWidth / 2 > clear + 1e-3 ? Math.max(backZ, pl.frontZ) : backZ;
    if (splitZ > backZ) {
      boxAB(b, tread, [cx - clear, tr.topY - t, backZ], [cx + clear, tr.topY, splitZ]);
      boxAB(b, mat, [cx - clear, st.baseY, backZ], [cx + clear, tr.topY - t, splitZ]);
    }
    boxAB(b, tread, [cx - tr.width / 2, tr.topY - t, splitZ], [cx + tr.width / 2, tr.topY, tr.frontZ]);
    boxAB(b, mat, [cx - tr.riserWidth / 2, st.baseY, splitZ], [cx + tr.riserWidth / 2, tr.topY - t, riserZ]);
    backZ = riserZ;
  }

  for (const s of [-1, 1] as const) {
    const X = (d: number) => cx + s * d;
    const dp = pl.panelDepth;
    // Plinth core, stopping short of the two panelled faces (front +z, outer side ±x) by the panel depth.
    boxAB(b, mat, [X(pl.innerX), st.baseY, pl.backZ], [X(pl.outerX - dp), cp.bottomY, pl.frontZ - dp]);
    for (const pn of pl.panels) {
      const py: [number, number] = [pn.topY - pn.height, pn.topY];
      if (pn.face === 'front') {
        const uc = X((pl.innerX + pl.outerX) / 2);
        const us = [X(pl.innerX), X(pl.outerX)].sort((p, q) => p - q) as [number, number];
        panelFace(b, mat, 'z', pl.frontZ, 1, us, [st.baseY, cp.bottomY], [uc - pn.width / 2, uc + pn.width / 2], py, pl.bevel, dp);
      } else {
        const uc = (pl.backZ + pl.frontZ) / 2;
        panelFace(b, mat, 'x', X(pl.outerX), s, [pl.backZ, pl.frontZ - dp], [st.baseY, cp.bottomY], [uc - pn.width / 2, uc + pn.width / 2], py, pl.bevel, dp);
      }
    }
    // Cheek wall behind the plinth back to the house: core set back from the plinth face, boards proud of the core with
    // grooves at the drawn joints.
    const face = pl.outerX - ch.recess, core = face - ch.groove / 2;
    boxAB(b, mat, [X(pl.innerX), st.baseY, 0], [X(core), cp.bottomY, pl.backZ]);
    const edges = [cp.bottomY, ...ch.joints, st.baseY];
    for (let k = 0; k + 1 < edges.length; k++) {
      const hi = edges[k] - (k > 0 ? ch.groove / 2 : 0), lo = edges[k + 1] + (k + 2 < edges.length ? ch.groove / 2 : 0);
      boxAB(b, mat, [X(core), lo, 0], [X(face), hi, pl.backZ], { sizeIn: pl.backZ }); // joints read as long lines, like the siding
    }
    // Coping: a board over plinth and cheek wall with a low ridge running front to back (gable end showing at the front).
    const c0 = X(pl.innerX - cp.overhang), c1 = X(pl.outerX + cp.overhang), zf = pl.frontZ + cp.overhang;
    boxAB(b, mat, [c0, cp.bottomY, 0], [c1, cp.topY, zf]);
    const xa = Math.min(c0, c1), xb = Math.max(c0, c1);
    const ridge = extrudeAlongZ([[xa, cp.topY], [xb, cp.topY], [(xa + xb) / 2, cp.ridgeY]], 0, zf);
    b.add(ridge, mat);
    ridge.dispose();
  }
}
