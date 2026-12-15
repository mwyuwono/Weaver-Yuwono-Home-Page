/**
 * DoorBuilder — doors in their local opening frame (see openingFrame.ts).
 *  - sym 'E' (front door): four-panel leaf (A-501 / A-201) with raised, bevelled
 *    panels, a flat-cornice entablature and side pilasters (trim Option 1), and
 *    the two wall lanterns drawn either side of it.
 *  - other exterior doors: glazed leaf (sage-grey sash with muntins).
 *  - interior doors: painted six-panel leaf with plain casing.
 */
import * as THREE from 'three';
import type { Level, Opening, Trim } from '../data/schema';
import type { Materials } from '../materials';
import { GeometryBatch, solidFromTriangles } from './geometry';
import { openingFrame } from './openingFrame';
import { addCasing, addSash } from './WindowBuilder';

/**
 * Panel layouts as stile/rail and panel sizes across and up the leaf (inches, bottom → top). FRONT_DOOR is measured
 * off the A-501 entry detail (1" = 1'-0", PDF vectors; A-201 agrees): a 36" x 84" leaf, 4" stiles and top rail,
 * a 6" lock rail and a 10" bottom rail; two 12" x 44.7" panels over two 12" x 19.3" panels. The six-panel layout
 * stays for the interior doors, which no sheet details.
 */
interface PanelLayout { across: number[]; up: number[] }
const FRONT_DOOR: PanelLayout = { across: [4, 12, 4, 12, 4], up: [10, 19.3, 6, 44.7, 4] };
const SIX_PANEL: PanelLayout = { across: [4.5, 1, 4.5, 1, 4.5], up: [5, 1, 5, 1, 5, 1, 5] };

/** Raised panel: a frustum standing `rise` proud of the field, its flat centre `bevel` in from every edge. */
function raisedPanel(cx: number, cy: number, w: number, h: number, z: number, face: 1 | -1, bevel: number, rise: number): THREE.BufferGeometry {
  const lo = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];
  const bw = Math.min(bevel, w / 3), bh = Math.min(bevel, h / 3);
  const hi = [[-w / 2 + bw, -h / 2 + bh], [w / 2 - bw, -h / 2 + bh], [w / 2 - bw, h / 2 - bh], [-w / 2 + bw, h / 2 - bh]];
  const P = (q: number[], d: number) => [cx + q[0], cy + q[1], z + face * d];
  const tris: number[] = [];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    tris.push(...P(lo[i], 0), ...P(lo[j], 0), ...P(hi[j], rise), ...P(lo[i], 0), ...P(hi[j], rise), ...P(hi[i], rise));
  }
  tris.push(...P(hi[0], rise), ...P(hi[1], rise), ...P(hi[2], rise), ...P(hi[0], rise), ...P(hi[2], rise), ...P(hi[3], rise));
  tris.push(...P(lo[0], 0), ...P(lo[2], 0), ...P(lo[1], 0), ...P(lo[0], 0), ...P(lo[3], 0), ...P(lo[2], 0));
  return solidFromTriangles(tris);
}

/**
 * A stile-and-rail leaf on both faces: the slab is the panel field; stiles and rails stand `frame` proud of it and each
 * opening holds a raised, bevelled panel. Odd entries of the layout are frame members, even ones are panels; the
 * panel sizes stretch to the leaf's actual width and height (the frame members keep their drawn sizes).
 */
function addPanelLeaf(b: GeometryBatch, mat: THREE.Material, w: number, h: number, thick: number, layout: PanelLayout, panelMat: THREE.Material = mat): void {
  const y0 = 0.75, lh = h - 2.75, frame = 0.375, bevel = 1.5, rise = 0.3;
  b.box(mat, [w, lh, thick], [0, y0 + lh / 2, 0]);
  const fit = (sizes: number[], total: number): number[] => {
    const fixed = sizes.filter((_, i) => i % 2 === 0).reduce((a, v) => a + v, 0);
    const free = sizes.filter((_, i) => i % 2 === 1).reduce((a, v) => a + v, 0);
    const k = (total - fixed) / free;
    return sizes.map((v, i) => (i % 2 === 1 ? v * k : v));
  };
  const xs = fit(layout.across, w), ys = fit(layout.up, lh);
  const starts = (sizes: number[], o: number): number[] => sizes.map((_, i) => o + sizes.slice(0, i).reduce((a, v) => a + v, 0));
  const x0s = starts(xs, -w / 2), ys0 = starts(ys, y0);
  for (const face of [-1, 1] as const) {
    const zf = face * thick / 2;
    // Frame: full-height stiles, rails between them.
    for (let i = 0; i < xs.length; i += 2) b.box(mat, [xs[i], lh, frame], [x0s[i] + xs[i] / 2, y0 + lh / 2, zf + face * frame / 2]);
    for (let j = 0; j < ys.length; j += 2) {
      for (let i = 1; i < xs.length; i += 2) b.box(mat, [xs[i], ys[j], frame], [x0s[i] + xs[i] / 2, ys0[j] + ys[j] / 2, zf + face * frame / 2]);
    }
    for (let i = 1; i < xs.length; i += 2) {
      for (let j = 1; j < ys.length; j += 2) {
        const g = raisedPanel(x0s[i] + xs[i] / 2, ys0[j] + ys[j] / 2, xs[i], ys[j], zf, face, bevel, rise);
        b.add(g, panelMat);
        g.dispose();
      }
    }
  }
}

/**
 * Wall lanterns either side of the front door (A-501, A-201: a 5.25" x 14" fixture centred 40.1" either side of the
 * door centreline and 67.3" above the threshold). Only the face is drawn: the 4" projection and the glazed body
 * inset in a frame are ESTIMATES.
 */
const LANTERN = { offset: 40.1, centreY: 67.3, w: 5.25, h: 14, depth: 4, frame: 0.75 };
function addLanterns(b: GeometryBatch, m: Materials, wallZ: number): void {
  const L = LANTERN;
  for (const side of [-1, 1]) {
    const x = side * L.offset, zc = wallZ + L.depth / 2;
    b.box(m.metal, [L.w + 1, 1, L.depth + 0.5], [x, L.centreY + L.h / 2 - 0.5, zc + 0.25]); // cap
    b.box(m.metal, [L.w, 1.25, L.depth], [x, L.centreY - L.h / 2 + 0.625, zc]); // base
    b.box(m.glass, [L.w - 2 * L.frame, L.h - 2.25, L.depth - 2 * L.frame], [x, L.centreY - 0.375, zc]); // glazing
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { // corner posts
      b.box(m.metal, [L.frame, L.h - 2.25, L.frame], [x + sx * (L.w - L.frame) / 2, L.centreY - 0.375, zc + sz * (L.depth - L.frame) / 2]);
    }
    b.box(m.metal, [2.5, 6, 0.5], [x, L.centreY, wallZ + 0.25]); // backplate
  }
}

/** Front door surround (measured): pilasters with base and capital, a head board and a two-step cornice, both sides mirrored. */
function addSurround(b: GeometryBatch, m: Materials, s: Trim['doorSurround'], half: number): void {
  const [px0, px1] = s.pilasterX, [py0, py1] = s.pilasterY, pw = px1 - px0, z = half;
  for (const side of [-1, 1]) {
    const x = side * (px0 + px1) / 2;
    b.box(m.trim, [pw, py1 - py0, s.proud], [x, (py0 + py1) / 2, z + s.proud / 2]);
    b.box(m.trim, [pw + 1.6, s.baseY[1] - s.baseY[0], s.proud + 0.8], [x, (s.baseY[0] + s.baseY[1]) / 2, z + (s.proud + 0.8) / 2]);
    b.box(m.trim, [pw + 1.6, s.capitalTopY - py1, s.proud + 0.8], [x, (py1 + s.capitalTopY) / 2, z + (s.proud + 0.8) / 2]);
  }
  const [h0, h1] = s.headY, [c0, c1] = s.corniceY, [w0, w1] = s.corniceHalfWidth, mid = (c0 + c1) / 2;
  b.box(m.trim, [2 * px1 + 1.6, h1 - h0, s.proud], [0, (h0 + h1) / 2, z + s.proud / 2]);
  b.box(m.trim, [2 * w0, mid - c0, s.proud + 2.2], [0, (c0 + mid) / 2, z + (s.proud + 2.2) / 2]);
  b.box(m.trim, [2 * w1, c1 - mid, s.proud + 3.4], [0, (mid + c1) / 2, z + (s.proud + 3.4) / 2]);
}

function buildTemplate(op: Opening, m: Materials, c: Trim['casing'], s: Trim['doorSurround']): GeometryBatch {
  const b = new GeometryBatch();
  const { width: w, depth: d, head } = op;
  const half = d / 2;
  const front = op.sym === 'E';

  // Jamb frame
  for (const side of [-1, 1]) b.box(m.trim, [2, head, 3.5], [side * (w / 2 - 1), head / 2, 0]);
  b.box(m.trim, [w - 4, 2, 3.5], [0, head - 1, 0]);
  b.box(m.trim, [w, 1, 6], [0, 0.5, 0]); // threshold

  if (front) {
    addPanelLeaf(b, m.door, w - 4, head, 1.75, FRONT_DOOR, m.doorRecess);
    addCasing(b, m, c, w, 0, head, half, 1, false);
    addSurround(b, m, s, half);
    addLanterns(b, m, half);
    addCasing(b, m, c, w, 0, head, -half, -1, false); // interior side
  } else if (op.exterior) {
    addSash(b, m, { cx: 0, y0: 1, w: w - 4, h: head - 3, z: 0, lites: op.lites ?? [2, 4], stile: 4, rail: 4 });
    addCasing(b, m, c, w, 0, head, half, 1, true);
    addCasing(b, m, c, w, 0, head, -half, -1, false);
  } else {
    addPanelLeaf(b, m.trim, w - 4, head, 1.75, SIX_PANEL);
    addCasing(b, m, c, w, 0, head, half, 1, false);
    addCasing(b, m, c, w, 0, head, -half, -1, false);
  }
  return b;
}

const templates = new Map<string, GeometryBatch>();

/** Build every door of a level into one merged group. */
export function buildDoors(level: Level, m: Materials, trim: Trim): THREE.Group {
  const out = new GeometryBatch();
  for (const op of level.openings) {
    if (op.kind !== 'door') continue;
    const key = JSON.stringify([op.sym, op.width, op.depth, op.head, op.lites, op.exterior]);
    let tpl = templates.get(key);
    if (!tpl) {
      tpl = buildTemplate(op, m, trim.casing, trim.doorSurround);
      templates.set(key, tpl);
    }
    out.addBatch(tpl, openingFrame(op, level));
  }
  return out.toGroup(`doors-${level.id}`);
}
