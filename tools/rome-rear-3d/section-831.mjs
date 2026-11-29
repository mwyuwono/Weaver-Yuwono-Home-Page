// Presentation section (v4): north–south cut through the side-gable wing (west block, E–W ridge) at plan x = XC, looking east,
// drawn as a true projection: north (the retaining wall, the hill, the tower) on the LEFT, the street on the RIGHT, as seen from
// the side street. MAIN_AS_V3=1 draws the main section in v3's reversed orientation (street left) for comparison.
// The cut shows the wing's pitched roof, the rear-wall windows, the kept shed roof over the recess, the courtyard and the north
// retaining wall; beyond it, in elevation: the rear entry (Greek-key parapet, shutters), the piazza's west colonnade (Doric columns,
// entablature, standing-seam roof, brick base and steps), the porch chimney clearing the main roof, and the main block's flank.
// Why here: the main block, the porch roof, the fireplace and the chimney all share the N–S axis x = 43.61, so any N–S cut through
// them runs parallel to both ridges and the roofs read flat. The wing is the only N–S cut with a pitched profile that still looks
// at the piazza. x = XC lies in the stretch of the wing's long front slope between the garage eave (x <= 21.7) and the two-storey
// front bay (x ≈ 23.0–34.8, owner album 066), and passes through both rear-wall windows (101, 203). The small front dormer
// (x ≈ 15–21, album 066) and the garage/porch hip roof (x <= 21.7) lie behind the cut plane, so they are not in this view.
// Below: a small site key section, street -> house -> courtyard wall -> neighbouring house -> clock tower (owner's figures and
// Google Earth 2 m contours; approximate; true scale).
// All building dimensions come from data.mjs. Schematic (no sheet gives them): second floor 11.8–12.6, ceiling 21.4–21.75,
// footings and crawl space, front grade, the key's courtyard level (652 ft, not labelled) and the neighbouring house's size.
// Usage: node section-831.mjs [out.svg]   (default ../../.claude/preview/rome-831/work/section-v4.svg)
//   rsvg-convert -w 2000 out.svg -o a.png && magick a.png -strip -quality 90 rome-831-a-courtyard-section-v3-2000.webp
import fs from 'node:fs';
import path from 'node:path';
import * as D from './data.mjs';

const OUT = process.argv[2] || '../../.claude/preview/rome-831/work/section-v4.svg';
const FLIP = !process.env.MAIN_AS_V3;               // true projection looking east: north on the left
const WB = D.westBlock, E = D.eastBlock, PO = D.porch, FP = D.fireplace, RE = D.rearEntry, NW = D.site.northWall, G = D.garden, SR = D.shedRoof;
const XC = 22.5;                                       // cut plane (plan x)
const WR = D.westRoof;                                 // wing roof: rear 8.2/12, front 12.4/12 (data.mjs)
const yWall = D.wallY(XC), yWallB = yWall + NW.t;      // north retaining wall faces at the cut
const HW = D.northWallTop(XC), FB = NW.fenceBoard;     // wall top at the cut (11'-0") and the board fence above it
const yEnd = D.wallY(NW.b[0]);                         // inner face of the north wall at its east end (60.6)

// ---------------------------------------------------------------- sheet
const W = 2000, ML = 70, MR = 70;
const Y0 = -11, Y1 = 77, Z0 = -4.5, Z1 = 35.2;       // main drawing extents (ft): horizontal = plan y (street left), vertical = z
const S = (W - ML - MR) / (Y1 - Y0);                   // ≈ 21.1 px per ft
const PADT = 46, mainBottom = PADT + (Z1 - Z0) * S;
const X = (y) => +(ML + (FLIP ? Y1 - y : y - Y0) * S).toFixed(1), Y = (z) => +(PADT + (Z1 - z) * S).toFixed(1);
const SIDE = FLIP ? -1 : 1;                            // screen direction of +y (north)
const toN = SIDE > 0 ? 'start' : 'end';                // text anchor that runs toward +y

// key section frame
const K = 3.3, dK0 = -46, dK1 = 392, eTop = 800, eBot = 628;
const kTop = Math.round(mainBottom + 150), kL = ML;
const KX = (d) => +(kL + (dK1 - d) * K).toFixed(1), KY = (e) => +(kTop + (eTop - e) * K).toFixed(1); // mirrored: tower left, street right
const kBottom = KY(eBot);
const H = Math.round(kBottom + 150);

const C = {
  paper: '#f8f7f3', ink: '#1a1b12', soft: '#5a5d55', label: '#34362f', note: '#55584f',
  interior: '#f0ece4', crawl: '#e2ddd2',
  earth: '#ebe5d8', hatch: '#bdb4a3', beyondGround: '#e3e1d3',
  shake: '#e6e0d4', shakeLn: '#d3cbbb', wallLn: '#77746a',
  roof: '#d2c9bb', roofLn: '#bcb1a0', bay: '#efeae0', bayRoof: '#c4b9a7',
  metal: '#bcc4bd', seam: '#8e9890',
  trim: '#fbfaf6', trimLn: '#6c6a62', shadow: '#e3e0d8',
  brick: '#cfa797', brickLn: '#a98270',
  shutter: '#ddd7ca', louvre: '#958d7f', shade: '#cfc8ba',
  glass: '#dde4e5', parge: '#e3dccf', pargeLn: '#8a857a', fence: '#ece4d4', fenceLn: '#a89c84', board: '#cbbfa8', post: '#8b7f69',
  plant: '#c9d2b6', plantLn: '#76845f', plantCut: '#b7c39f', plantFar: '#d6dcc8', plantFarLn: '#98a28a',
  terracotta: '#c99a7f',
};

const out = [];
const P = (a) => a.map(([y, z]) => `${X(y)},${Y(z)}`).join(' ');
const poly = (a, at) => out.push(`<polygon points="${P(a)}" ${at}/>`);
const rect = (y0, y1, z0, z1, at) => poly([[y0, z0], [y1, z0], [y1, z1], [y0, z1]], at);
const line = (a, at) => out.push(`<polyline points="${P(a)}" fill="none" ${at}/>`);
const seg = (y0, z0, y1, z1, at) => out.push(`<line x1="${X(y0)}" y1="${Y(z0)}" x2="${X(y1)}" y2="${Y(z1)}" ${at}/>`);
const fillLn = (f, s, w = 1.2) => `fill="${f}" stroke="${s}" stroke-width="${w}" stroke-linejoin="round"`;
const CUT = `fill="${C.ink}" stroke="${C.ink}" stroke-width="1.2" stroke-linejoin="round"`;
const FINE = (c, w = 0.8) => `stroke="${c}" stroke-width="${w}"`;

let rs = 11; const rnd = () => ((rs = (rs * 9301 + 49297) % 233280) / 233280);
function bush(yc, zb, w, h, at, n = 9) {
  const a = [];
  for (let i = 0; i <= n; i++) { const t = Math.PI * i / n, k = i === 0 || i === n ? 1 : 0.82 + rnd() * 0.3; a.push([yc - Math.cos(t) * w / 2 * k, zb + Math.sin(t) * h * k]); }
  poly(a, at);
}
function hcourses(y0, y1, z0, z1, step, c, w = 0.7) { for (let z = z0 + step; z < z1 - 0.05; z += step) seg(y0, z, y1, z, FINE(c, w)); }
function shutterPair(y0, y1, z0, z1) { // fixed louvred shutters (no glazing) [A201 note]
  const m = (y0 + y1) / 2;
  for (const [a, b] of [[y0, m], [m, y1]]) {
    rect(a, b, z0, z1, fillLn(C.shutter, C.trimLn, 1.0));
    rect(a + 0.22, b - 0.22, z0 + 0.3, z1 - 0.3, `fill="none" ${FINE(C.louvre, 0.7)}`);
    const zm = (z0 + z1) / 2; seg(a + 0.22, zm, b - 0.22, zm, FINE(C.louvre, 0.9));
    for (let z = z0 + 0.48; z < z1 - 0.32; z += 0.2) if (Math.abs(z - zm) > 0.1) seg(a + 0.24, z, b - 0.24, z, FINE(C.louvre, 0.55));
  }
}
function column(yc) { // Doric wood column, profile from build.mjs (plinth, torus, tapered shaft, astragal, echinus, abacus)
  const f = D.FF, pr = [[0.395, f], [0.395, f + 0.2], [0.39, f + 0.2], [0.37, f + 0.36], [PO.shaftR0, f + 0.36], [PO.shaftR1, 8.3], [0.31, 8.3], [0.31, 8.38], [0.3, 8.38], [0.38, 8.6], [0.41, 8.6], [0.41, PO.entabZ0]];
  const a = [...pr.map(([r, z]) => [yc - r, z]), ...pr.slice().reverse().map(([r, z]) => [yc + r, z])];
  poly(a, fillLn(C.trim, C.trimLn, 1.1));
  poly([[yc + 0.1, f + 0.36], [yc + PO.shaftR0, f + 0.36], [yc + PO.shaftR1, 8.3], [yc + 0.08, 8.3]], `fill="${C.shadow}" stroke="none"`);
  for (const z of [f + 0.2, f + 0.36, 8.3, 8.38, 8.6]) { const r = z < 2 ? 0.39 : 0.4; seg(yc - r, z, yc + r, z, FINE(C.trimLn, 0.7)); }
}
function brickCourses(y0, y1, z0, z1) { hcourses(y0, y1, z0, z1, 0.25, C.brickLn, 0.5); }

// ---------------------------------------------------------------- grades (schematic outside the courtyard)
const frontZ = (y) => -0.9 + 0.25 * (y - WB.y0);                       // terrace in front of the house, falling toward the street
const hillZ = (y) => HW + D.upperGrade.slope * Math.max(0, y - yWallB);  // ground above the wall at the cut [data.mjs upperGrade]
const farHillZ = (y) => NW.h1 + D.upperGrade.slope * Math.max(0, y - (yEnd + NW.t)); // ground behind the east end of the wall

// ================================================================ BEYOND (east of the cut), far to near
// ground behind the north wall to the east, seen beyond the cut
poly([[yEnd + NW.t, NW.h1], [Y1, farHillZ(Y1)], [Y1, 8], [yEnd + NW.t, 8]], `fill="${C.beyondGround}" stroke="none"`);
line([[yEnd + NW.t, NW.h1], [Y1, farHillZ(Y1)]], FINE('#a7a894', 1.1));
// north wall, receding east from the cut (9 -> 14 ft), and the neighbour's board fence on it [data.mjs site.northWall]
poly([[yWall, 0], [yEnd, 0], [yEnd, NW.h1], [yWall, HW]], fillLn(C.parge, C.pargeLn, 1.1));
const fy0 = yWall + NW.t / 2, fy1 = yEnd + NW.t / 2;
{ // board fence on the wall top, receding east and rising with the wall to the 14 ft corner: boards, two rails, posts 8 ft apart
  const at = (s) => [fy0 + (fy1 - fy0) * s, HW + (NW.h1 - HW) * s];
  poly([[fy0, HW], [fy0, HW + FB], [fy1, NW.h1 + FB], [fy1, NW.h1]], `fill="${C.fence}" stroke="none"`);
  for (let s = 0.012; s < 1; s += 0.3 / Math.abs(fy1 - fy0)) { const [y, z] = at(s); seg(y, z, y, z + FB - 0.05, FINE(C.board, 0.7)); }
  for (const r of [0.9, 4.1]) seg(fy0, HW + r, fy1, NW.h1 + r, FINE(C.fenceLn, 1.1));
  for (let s = 0; s <= 1.0001; s += 8 / 55.8) { const [y, z] = at(s); seg(y, z, y, z + FB + 0.25, `stroke="${C.post}" stroke-width="2.4"`); }
  seg(fy0, HW + FB, fy1, NW.h1 + FB, FINE(C.wallLn, 1.2)); seg(fy1, NW.h1, fy1, NW.h1 + FB + 0.25, `stroke="${C.post}" stroke-width="2.4"`);
}
seg(yWall, HW, yEnd, NW.h1, FINE(C.wallLn, 1.2));                                     // wall coping, rising to the east corner
for (const [x0, x1, h] of G.climbers.filter((c) => c.x0 > XC).map((c) => [c.x0, c.x1, c.h])) {   // climbers on the parged wall
  const ya = D.wallY(x0), yb = D.wallY(x1), yc = (ya + yb) / 2;
  bush(yc, 0.2, Math.max(0.9, ya - yb + 0.6), h, fillLn(C.plantFar, C.plantFarLn, 0.9), 11);
}
// east retaining wall, inner face (x 55.91): 14 ft at the corner, then 10.5 ft [data.mjs eastWall.prof]
{ const ew = D.site.eastWall, a = ew.prof, y = (d) => ew.y1 - d;
  poly([[y(0), 0], [y(0), a[0][1]], [y(a[2][0]), a[1][1]], [y(a[2][0]), a[2][1]], [y(a[3][0]), a[3][1]], [y(a[4][0]), a[4][1]], [y(a[5][0]), a[5][1]], [y(a[5][0]), 0]], fillLn(C.parge, C.pargeLn, 1.1)); }

// main block (east block) flank, x = 34.77: shake wall, trim, roof (9.8/12) with both rakes and cornice returns [data.mjs eastBlock]
{
  const xe = E.x0 - E.eaveOverhang, rc = (E.x0 + E.x1) / 2, p = (E.ridgeInner - E.wallTop) / (rc - E.x0);
  const zEave = E.ridgeInner - p * (rc - xe), dzR = E.roofT * Math.sqrt(1 + p * p);
  rect(E.y0, E.y1, frontZ(E.y0), E.wallTop, fillLn(C.shake, C.wallLn, 1.2));
  hcourses(E.y0, E.y1, D.FF, E.wallTop - 0.7, 0.85, C.shakeLn);
  rect(E.y0, E.y1, frontZ(E.y0), D.FF, fillLn(C.brick, C.wallLn, 1.0));
  for (const y of [E.y0, E.y1 - 0.55]) rect(y, y + 0.55, D.FF, E.wallTop, fillLn(C.trim, C.trimLn, 0.9));
  rect(E.y0, E.y1, E.wallTop - 0.7, E.wallTop, fillLn(C.trim, C.trimLn, 0.9));                           // frieze
  // chimney stack on the north gable (behind the rake), drawn before the roof: y 33.01–34.71, cap and flue [build.mjs fireplace]
  const sy0 = PO.y0, sy1 = PO.y0 + FP.depth;
  rect(sy0, sy1, PO.roof.ridgeZ - 0.4, FP.stackTop - 0.45, fillLn(C.brick, C.brickLn, 1.2));
  brickCourses(sy0, sy1, PO.roof.ridgeZ - 0.4, FP.stackTop - 0.45);
  rect(sy0, sy1 + 0.2, FP.stackTop - 0.45, FP.stackTop, fillLn(C.brick, C.wallLn, 1.2));
  rect(sy0 + 0.4, sy0 + 1.0, FP.stackTop, FP.stackTop + 0.45, fillLn('#8b8478', C.wallLn, 1.0));
  // roof plane beyond, eave to ridge, with shake coursing
  rect(E.y0 - E.rakeOverhang, E.y1 + E.rakeOverhang, zEave, E.ridgeOuter, fillLn(C.roof, C.wallLn, 1.3));
  hcourses(E.y0 - E.rakeOverhang, E.y1 + E.rakeOverhang, zEave + dzR, E.ridgeOuter, 0.62, C.roofLn, 0.75);
  rect(E.y0 - E.rakeOverhang, E.y1 + E.rakeOverhang, zEave, zEave + dzR, fillLn(C.trim, C.trimLn, 0.9)); // fascia
  for (const y of [E.y0 - E.rakeOverhang, E.y1 + E.rakeOverhang - 0.35]) rect(y, y + 0.35, zEave, E.ridgeOuter, fillLn(C.trim, C.trimLn, 0.9)); // rake boards
  for (const [a, b] of [[E.y0 - 0.7, E.y0], [E.y1, E.y1 + 0.7]]) rect(a, b, E.wallTop - 0.55, E.wallTop + 0.35, fillLn(C.trim, C.trimLn, 0.9)); // cornice returns
}

// two-storey front bay, x ≈ 23.0–34.8, seen beyond the cut above the wing's front slope [owner album 066/250; photo estimate]:
// front wall flush with the wing, eave ~21.4 ft, low hipped roof (~0.3) dying into the wing roof
{ const eB = 21.4, yM = WR.ridgeTopY - (WR.ridgeTopZ - eB) / WR.pS, y0 = WB.y0, yo = y0 - 0.9;
  const topS = (y) => WR.ridgeTopZ - WR.pS * (WR.ridgeTopY - y), pb = 0.3, yR = (WR.ridgeTopZ - WR.pS * WR.ridgeTopY - (eB + 0.25 - pb * yo)) / (pb - WR.pS), zR = eB + 0.25 + pb * (yR - yo);
  const wallPts = [[y0, topS(y0)], [y0, eB - 0.5], [yM - 0.5 / WR.pS, eB - 0.5]];
  poly(wallPts, fillLn(C.bay, C.ink, 1.3));
  for (let z = topS(y0) + 0.85; z < eB - 0.6; z += 0.85) seg(y0, z, Math.min(yM, y0 + (z - topS(y0)) / WR.pS), z, FINE(C.shakeLn, 0.7));
  poly([[yo, eB - 0.5], [yM - 0.5 / WR.pS, eB - 0.5], [yM, eB], [yo, eB]], fillLn(C.trim, C.ink, 1.1));      // frieze and eave
  poly([[yo, eB], [yM, eB], [yR, zR], [yo, eB + 0.25]], fillLn(C.bayRoof, C.ink, 1.3));                      // hip end of the bay roof
  for (let z = eB + 0.6; z < zR - 0.2; z += 0.62) { const ya = yo + (z - eB - 0.25) / 0.3, yb = yM + (z - eB) / WR.pS; if (ya < yb) seg(Math.max(yo, Math.min(ya, yR)), z, Math.min(yb, yR), z, FINE(C.roofLn, 0.7)); }
  rect(y0 - 0.06, y0 + 0.5, topS(y0) - 0.2, eB - 0.5, fillLn(C.trim, C.trimLn, 0.8)); }                     // corner board

// courtyard tree (north-east bed) and the far planting
{ const t = G.trees.find((q) => q.x > XC), zc = t.h - t.r * 0.85;
  for (const dy of [-0.5, 0.1, 0.6]) line([[t.y + dy * 0.6, 0], [t.y + dy, zc - 1.2]], `stroke="#8d9479" stroke-width="2.2" stroke-linecap="round"`);
  const a = []; for (let i = 0; i < 26; i++) { const th = 2 * Math.PI * i / 26, k = 0.86 + rnd() * 0.18; a.push([t.y + Math.cos(th) * t.r * k, zc + Math.sin(th) * t.r * 0.78 * k]); }
  poly(a, `fill="${C.plantFar}" fill-opacity="0.9" stroke="${C.plantFarLn}" stroke-width="1.1" stroke-linejoin="round"`); }
for (let y = PO.roof.yEnd + 0.2; y < yEnd - 0.6; y += 1.4) bush(y, 0, 1.6 + rnd(), 1.6 + rnd() * 1.8, fillLn(C.plantFar, C.plantFarLn, 1.0));

// ---------------------------------------------------------------- piazza (new rear porch), west side in elevation [A201 A1, A104]
// interior east wall seen through the colonnade (in shade) with its three fixed louvred shutters
rect(PO.y0, PO.y1, D.FF, PO.entabZ0, fillLn(C.shade, C.wallLn, 1.0));
for (const [a, b] of PO.eastOpenings) shutterPair(a, b, PO.eastSill, PO.eastHead);
// standing-seam roof: west slope seen from the side, eave 10.3 to ridge 14.9 (6/12) [A201]
{ const R = PO.roof, zE = R.ridgeZ - (R.ridgeZ - R.eaveZ) / (R.ridgeX - R.x0) * (R.ridgeX - R.x0);
  rect(PO.y0, R.yEnd, zE, R.ridgeZ, fillLn(C.metal, C.wallLn, 1.3));
  for (let y = PO.y0 + 1.33; y < R.yEnd - 0.3; y += 1.33) seg(y, zE + 0.1, y, R.ridgeZ - 0.06, FINE(C.seam, 0.8));
  rect(R.yEnd - 0.32, R.yEnd, zE, R.ridgeZ, fillLn(C.trim, C.trimLn, 0.9));                              // raking cornice, end-on
  rect(PO.y0, R.yEnd, PO.entabZ1 - 0.05, zE, fillLn(C.trim, C.trimLn, 1.0)); }                           // cornice
// entablature over the columns: architrave, fillet, frieze
rect(PO.y0, PO.y1, PO.entabZ0, PO.entabZ1, fillLn(C.trim, C.trimLn, 1.0));
seg(PO.y0, PO.entabZ0 + 0.45, PO.y1, PO.entabZ0 + 0.45, FINE(C.trimLn, 0.8));
seg(PO.y0, PO.entabZ0 + 0.55, PO.y1, PO.entabZ0 + 0.55, FINE(C.trimLn, 0.6));
// piers (west pier at the rear entry, north-west corner) and the two west columns
for (const [a, b] of [[39.69, 40.94], [51.01, 53.01]]) {
  rect(a, b, D.FF, PO.entabZ0, fillLn(C.shake, C.wallLn, 1.1)); hcourses(a, b, D.FF, PO.entabZ0 - 0.4, 0.85, C.shakeLn);
  rect(a - 0.06, b + 0.06, PO.entabZ0 - 0.4, PO.entabZ0, fillLn(C.trim, C.trimLn, 0.9));
}
for (const c of PO.columns.filter((q) => q.x < 36)) column(c.y);
// brick base and the two west steps (tops 0.67, 0.33) [A104]
rect(PO.stepY0, PO.y1, 0, D.FF, fillLn(C.brick, C.brickLn, 1.0)); brickCourses(PO.stepY0, PO.y1, 0, D.FF);
for (const s of PO.steps.slice().reverse()) { rect(PO.stepY0, PO.y1, 0, s.top, fillLn(C.brick, C.brickLn, 1.0)); seg(PO.stepY0, s.top, PO.y1, s.top, FINE(C.wallLn, 1.0)); }
// terracotta pot at the porch steps
{ const p = G.planters.find((q) => q.id === 'pot-porch-steps');
  poly([[p.y - p.r0, 0], [p.y + p.r0, 0], [p.y + p.r1, p.h], [p.y - p.r1, p.h]], fillLn(C.terracotta, '#8a634f', 1.0));
  bush(p.y, p.h, p.plant * 2.1, p.plant * 1.1, fillLn(C.plant, C.plantLn, 1.0)); }
// north-west bed, east of the cut (in front of the porch's north end and the walls)
for (let y = 51.2; y < yWall - 0.5; y += 1.15) bush(y, 0, 1.4 + rnd() * 0.9, 1.0 + rnd() * 1.7, fillLn(C.plant, C.plantLn, 1.0));

// ---------------------------------------------------------------- rear entry, west face x = 26.41 [A201 A1; DXF A1/A2; data.mjs rearEntry]
{
  const y0 = SR.yWall, y1 = RE.y1, RF = RE.roof, PP = RE.parapet;
  rect(y0, y1, 0, D.FF, fillLn(C.brick, C.brickLn, 1.0)); brickCourses(y0, y1, 0, D.FF);
  rect(y0, y1, D.FF, RF.fasciaZ0, fillLn(C.shake, C.wallLn, 1.2)); hcourses(y0, y1, D.FF, RF.fasciaZ0, 0.85, C.shakeLn);
  rect(y1 - 0.5, y1, D.FF, RF.fasciaZ0, fillLn(C.trim, C.trimLn, 0.9));                                   // corner board
  const [wa, wb] = RE.westOpening;
  rect(wa - 0.3, wb + 0.3, RE.westSill - 0.15, RE.westHead + 0.3, fillLn(C.trim, C.trimLn, 1.0));         // casing and sill
  shutterPair(wa, wb, RE.westSill, RE.westHead);
  rect(y0, y1, RF.fasciaZ0, RF.z0, fillLn(C.trim, C.trimLn, 1.0));                                         // fascia
  rect(y0, y1 + RF.cornice, RF.z0, RF.z1, fillLn(C.trim, C.trimLn, 1.0));                                  // cornice
  const [NWp, , SWp] = PP.peds;
  rect(SWp[3], NWp[2], RF.z1, PP.panelTop, fillLn(C.trim, C.trimLn, 1.0));                                 // west key panel
  rect(SWp[3], NWp[2], PP.keyZ[0], PP.keyZ[1], `fill="${C.shadow}" stroke="none"`);
  { const [zb, zt] = PP.keyZ, c = PP.keyUnit / 7, cz = (zt - zb) / 5, pts = [[0, 0.5], [5.5, 0.5], [5.5, 4.5], [1.5, 4.5], [1.5, 2], [3.5, 2], [3.5, 3]];
    for (let s = SWp[3] + 0.08; s + PP.keyUnit <= NWp[2] + 1e-6; s += PP.keyUnit) {
      line(pts.map(([a, b]) => [s + a * c, zb + b * cz]), FINE(C.trimLn, 0.9));
      if (s + 2 * PP.keyUnit <= NWp[2] + 1e-6) seg(s + 5.5 * c, zb + 0.5 * cz, s + 7 * c, zb + 0.5 * cz, FINE(C.trimLn, 0.9));
    } }
  for (const pd of [SWp, NWp]) {                                                                             // pedestals with recessed fields and caps
    const a = pd[2], b = pd[3], north = b > RF.y0 + 5;
    rect(a, b, RF.z1, PP.pedTop, fillLn(C.trim, C.trimLn, 1.0));
    rect(a + PP.pedPanel.inset, b - PP.pedPanel.inset, PP.pedPanel.z0, PP.pedPanel.z1, fillLn(C.shadow, C.trimLn, 0.7));
    rect(a - (north ? PP.capOver : 0), b + PP.capOver, PP.pedTop, PP.capTop, fillLn(C.trim, C.trimLn, 1.0));
  }
}
// rear-entry bed (in front of the rear entry's north end and the porch steps)
for (let y = 40.2; y < 46.2; y += 1.05) bush(y, 0, 1.2 + rnd() * 0.8, 0.9 + rnd() * 1.2, fillLn(C.plant, C.plantLn, 1.0));

// ================================================================ CUT
out.push(`<defs><pattern id="hatch" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="12" height="12" fill="${C.earth}"/><line x1="0" y1="0" x2="0" y2="12" stroke="${C.hatch}" stroke-width="1"/></pattern></defs>`);
const EARTH = `fill="url(#hatch)" stroke="none"`;
const front = []; for (let y = Y0; y <= WB.y0 + 1e-6; y += 0.5) front.push([y, frontZ(y)]);
const hill = []; for (let y = yWallB; y <= Y1 + 1e-6; y += 0.5) hill.push([y, hillZ(y)]);
const crawl = (y) => -1.3 + 0.3 * (y - WB.y0) / (WB.y1 - WB.y0);
poly([[Y0, Z0], ...front, [WB.y0, crawl(WB.y0)], [WB.y1, crawl(WB.y1)], [WB.y1, 0], [yWall, 0], [yWall, HW], ...hill, [Y1, Z0]], EARTH);
poly([[WB.y0, crawl(WB.y0)], [WB.y1, crawl(WB.y1)], [WB.y1, 0.25], [WB.y0, 0.25]], `fill="${C.crawl}" stroke="none"`); // crawl space
line([...front], `stroke="${C.ink}" stroke-width="3"`);
line([[WB.y1, 0], [yWall, 0]], `stroke="${C.ink}" stroke-width="3"`);
line(hill, `stroke="${C.ink}" stroke-width="3"`);
line([[WB.y0, crawl(WB.y0)], [WB.y1, crawl(WB.y1)]], FINE(C.soft, 1.1));

// ---------------------------------------------------------------- side-gable wing (west block) cut at x = XC
{
  const zb = WR.under, zt = WR.top;
  const t = 0.55, yS = WB.y0, yN = WB.y1, ye0 = yS - WB.eaveOverhang, ye1 = yN + WB.eaveOverhang;
  const F2 = [11.8, 12.6], CEIL = [21.4, 21.75];                              // second floor and ceiling [schematic]
  // rooms (interior, in section)
  poly([[yS + t, D.FF], [yN - t, D.FF], [yN - t, zb(yN - t)], [WB.ridgeY, WB.ridgeInner], [yS + t, zb(yS + t)]], `fill="${C.interior}" stroke="none"`);
  // roof: shake on boards over rafters, cut across the E–W ridge; boxed eaves
  poly([[ye0, zb(ye0)], [WB.ridgeY, WB.ridgeInner], [ye1, zb(ye1)], [ye1, zt(ye1)], [WR.ridgeTopY, WR.ridgeTopZ], [ye0, zt(ye0)]], CUT);
  poly([[ye0, zb(ye0) - 0.45], [yS, zb(ye0) - 0.45], [yS, zb(yS)], [ye0, zb(ye0)]], CUT);
  poly([[yN, zb(ye1) - 0.45], [ye1, zb(ye1) - 0.45], [ye1, zb(ye1)], [yN, zb(yN)]], CUT);
  // walls: south (front) solid; north (rear) with the 101 and 203 windows [A101/A201; data.mjs winExisting]
  poly([[yS, -2.6], [yS + t, -2.6], [yS + t, zb(yS + t)], [yS, zb(yS)]], CUT);
  const w101 = D.winExisting.find((w) => w.id === '101-N'), w203 = D.winExisting.find((w) => w.id === '203-N');
  const ws = [[-2.0, w101.z0], [w101.z1, w203.z0]];
  for (const [a, b] of ws) rect(yN - t, yN, a, b, CUT);
  poly([[yN - t, w203.z1], [yN, w203.z1], [yN, zb(yN)], [yN - t, zb(yN - t)]], CUT);
  for (const w of [w101, w203]) {                                              // window in section: frame, glass, meeting rail, sills, casing
    const zm = (w.z0 + w.z1) / 2;
    rect(yN - t, yN, w.z0, w.z1, fillLn(C.trim, C.ink, 1.0));
    seg(yN - t / 2, w.z0 + 0.15, yN - t / 2, w.z1 - 0.15, FINE(C.ink, 1.0));
    rect(yN - t + 0.08, yN - 0.08, zm - 0.09, zm + 0.09, CUT);
    rect(yN - t + 0.08, yN - 0.08, w.z1 - 0.2, w.z1, CUT);
    poly([[yN - 0.1, w.z0 - 0.18], [yN + 0.38, w.z0 - 0.24], [yN + 0.38, w.z0 - 0.06], [yN - 0.1, w.z0 + 0.06]], CUT); // sloped sill
    rect(yN - t - 0.14, yN - t + 0.08, w.z0 - 0.1, w.z0 + 0.06, CUT);           // stool
    rect(yN, yN + 0.12, w.z1, w.z1 + 0.4, CUT);                                  // head casing
  }
  for (const y of [yS + t / 2, yN - t / 2]) rect(y - 0.65, y + 0.65, -3.2, -2.6 + (y > 10 ? 0.6 : 0), CUT); // footings [schematic]
  // floors: first floor FF 1.0 [A201], second floor, ceiling [schematic]
  rect(yS + t, yN - t, D.FF - 0.75, D.FF, CUT);
  rect(yS + t, yN - t, F2[0], F2[1], CUT);
  const yc0 = WB.ridgeY - (WB.ridgeInner - CEIL[1]) / WR.pS;
  poly([[yc0 + 0.35 / WR.pS, CEIL[0]], [yN - t, CEIL[0]], [yN - t, CEIL[1]], [yc0, CEIL[1]]], CUT);
}
// kept shed roof over the recess (cut), with its fascia [A101 dashed eave; IMG_0429]
{ const p = (SR.zWall - SR.zEave) / (SR.yEave - SR.yWall), dz = SR.t * Math.sqrt(1 + p * p);
  poly([[SR.yWall, SR.zWall - dz], [SR.yEave, SR.zEave - dz], [SR.yEave, SR.zEave], [SR.yWall, SR.zWall]], CUT);
  rect(SR.yEave - 0.1, SR.yEave, SR.zEave - 0.6, SR.zEave, CUT); }
// north retaining wall at the cut, coping, footing [schematic], neighbour's board fence [photo estimate]
rect(yWall, yWallB, -2.4, HW, CUT);
rect(yWall - 0.1, yWallB + 0.1, HW, HW + 0.22, CUT);
rect(yWall - 0.6, yWallB + 1.6, -3.0, -2.4, CUT);
rect(fy0 - 0.07, fy0 + 0.07, HW + 0.22, HW + FB, CUT);
// planting in the north-west bed, at the cut
{ const yb = 57.1; for (let y = yb + 0.5; y < yWall - 0.4; y += 1.0) bush(y, 0, 1.3 + rnd() * 0.7, 1.4 + rnd() * 1.6, fillLn(C.plantCut, C.ink, 1.1)); }
// person for scale on the gravel court
{ const y = 47.1, z = 0, h = 5.75, s = h / 5.75, Pt = (dy, dz) => [y + dy * s, z + dz * s];
  out.push(`<circle cx="${X(y + 0.05)}" cy="${Y(z + 5.32 * s)}" r="${(0.38 * s * S).toFixed(1)}" fill="${C.paper}" stroke="${C.ink}" stroke-width="1.5"/>`);
  poly([Pt(-0.45, 4.85), Pt(0.5, 4.85), Pt(0.62, 3.0), Pt(0.42, 2.95), Pt(0.36, 0.05), Pt(0.08, 0.05), Pt(0.04, 2.75), Pt(-0.08, 2.75), Pt(-0.18, 0.05), Pt(-0.46, 0.05), Pt(-0.44, 3.0), Pt(-0.62, 3.0)],
    `fill="${C.paper}" stroke="${C.ink}" stroke-width="1.5" stroke-linejoin="round"`); }

// ================================================================ ANNOTATION (sentence case; Georgia ≈ the site's text serif, Bodoni 72 ≈ its display face)
const TXT = `font-family="Georgia, 'Noto Serif', serif" paint-order="stroke" stroke="${C.paper}" stroke-width="7" stroke-linejoin="round"`;
const LBL = `${TXT} fill="${C.label}" font-size="40"`, NOTE = `${TXT} fill="${C.note}" font-size="30" font-style="italic"`;
const TITLE = `font-family="'Bodoni 72', Didot, Georgia, serif" fill="${C.ink}" font-size="52"`;
const text = (y, z, s, at, anchor = 'middle') => out.push(`<text x="${X(y)}" y="${Y(z)}" text-anchor="${anchor}" ${at}>${s}</text>`);
const leader = (pts) => line(pts, `stroke="${C.label}" stroke-width="1.3"`);
const dot = (y, z) => out.push(`<circle cx="${X(y)}" cy="${Y(z)}" r="4" fill="${C.label}"/>`);

text(15.2, 6.4, 'Existing house', LBL);
text(15.2, 4.6, 'side wing cut, main block beyond', NOTE);
text(44.9, 18.9, 'Piazza', LBL);
text(44.9, 17.1, 'new rear porch and rear entry', NOTE);
text(55.5, 22.6, 'Courtyard', LBL);
text(55.5, 20.85, 'garden', LBL);
// retaining wall
leader([[yWallB + 0.15, HW + FB + 0.3], [yWallB + 1.1, 19.6], [yWallB + 1.9, 19.6]]);
{ const xr = SIDE > 0 ? W - 28 : 28, an = SIDE > 0 ? 'end' : 'start';
  out.push(`<text x="${xr}" y="${Y(19.3)}" text-anchor="${an}" ${LBL}>Retaining wall</text>`);
  out.push(`<text x="${xr}" y="${Y(17.7)}" text-anchor="${an}" ${NOTE}>9 to 14 ft high;</text>`);
  out.push(`<text x="${xr}" y="${Y(16.25)}" text-anchor="${an}" ${NOTE}>board fence above</text>`); }
// wall height (at the cut) and fence
{ const dy = yWall - 0.8, tick = (z) => seg(dy - 0.3, z - 0.3, dy + 0.3, z + 0.3, FINE(C.ink, 1.6));
  seg(dy, 0, dy, HW, FINE(C.ink, 1.1)); tick(0); tick(HW);
  out.push(`<line x1="${X(dy)}" y1="${Y(HW)}" x2="${X(dy)}" y2="${Y(HW + FB)}" ${FINE(C.ink, 1.1)} stroke-dasharray="5 4"/>`); tick(HW + FB);
  const ftin = (v) => { const i = Math.round(v * 12); return `${Math.floor(i / 12)}′-${i % 12}″`; };
  const tx = SIDE > 0 ? X(dy) - 11 : X(dy) + 32;
  out.push(`<text transform="translate(${tx},${Y(HW / 2)}) rotate(-90)" text-anchor="middle" ${TXT} fill="${C.label}" font-size="29">${ftin(HW)}</text>`);
  out.push(`<text transform="translate(${tx},${Y(HW + FB / 2)}) rotate(-90)" text-anchor="middle" ${TXT} fill="${C.label}" font-size="27">${ftin(FB)}</text>`); }
// floor levels, at the front
for (const [z, s] of [[12.6, 'Second floor'], [D.FF, 'First floor']]) {
  out.push(`<line x1="${X(Y0 + 0.2)}" y1="${Y(z)}" x2="${X(WB.y0 - 0.2)}" y2="${Y(z)}" stroke="${C.soft}" stroke-width="1" stroke-dasharray="6 5"/>`);
  text(Y0 + 0.2, z + 0.45, s, NOTE, toN);
}
// title and scale
const tY = mainBottom + 80;
out.push(`<text x="${ML}" y="${tY}" ${TITLE}>Section through the house, piazza and courtyard</text>`);
function barScale(x0, yb, pxPerFt, marks, unitLabel) {
  const last = marks[marks.length - 1];
  out.push(`<g stroke="${C.ink}" stroke-width="1.3">` + marks.slice(0, -1).map((m, i) => `<rect x="${(x0 + m * pxPerFt).toFixed(1)}" y="${yb - 10}" width="${((marks[i + 1] - m) * pxPerFt).toFixed(1)}" height="9" fill="${i % 2 ? C.paper : C.ink}"/>`).join('') + '</g>');
  for (const m of marks) out.push(`<text x="${(x0 + m * pxPerFt).toFixed(1)}" y="${yb + 24}" text-anchor="middle" font-family="Georgia, serif" font-size="28" fill="${C.label}">${m}${m === last ? ` ${unitLabel}` : ''}</text>`);
}
barScale(W - MR - 20 * S - 40, tY - 10, S, [0, 5, 10, 20], 'ft');

// ================================================================ KEY: site section to the clock tower (true scale)
const kp = (a) => a.map(([d, e]) => `${KX(d)},${KY(e)}`).join(' ');
const kpoly = (a, at) => out.push(`<polygon points="${kp(a)}" ${at}/>`);
const krect = (d0, d1, e0, e1, at) => kpoly([[d0, e0], [d1, e0], [d1, e1], [d0, e1]], at);
const ktext = (d, e, s, at, anchor = 'middle') => out.push(`<text x="${KX(d)}" y="${KY(e)}" text-anchor="${anchor}" ${at}>${s}</text>`);
const dH = 39 - E.y0, eC = 652;                         // house placement: main-block front 39 ft from the street-front lot edge; courtyard level (assumed, not labelled)
const yW43 = D.wallY(FP.cl), hW43 = D.northWallTop(FP.cl);   // wall on the line toward the tower (12'-10")
// ground: street 634 ft [owner]; bank, terrace; courtyard; above the wall ~665 [owner]; contours 204–212 (669–696 ft); tower ground 694 ft [owner]
const gnd = [[dK0, 634], [-7, 634], [-7, 634.5], [0, 634.6], [0, 637.6], [1.3, 637.6], [9, 639.6], [23, 643], [33, 648.4], [37, 650.4], [dH + E.y0, 651.1],
  [dH + D.westBlock.y1, eC], [dH + yW43, eC], [dH + yW43, eC + hW43], [dH + yW43 + NW.t, eC + hW43], [141, 669], [164, 676], [187, 682], [220, 689], [243, 693],
  [262, 694.3], [335, 694.5], [dK1, 693.6]];
kpoly([[dK0, eBot], ...gnd, [dK1, eBot]], `fill="${C.earth}" stroke="none"`);
out.push(`<polyline points="${kp(gnd)}" fill="none" stroke="${C.ink}" stroke-width="2.2" stroke-linejoin="round"/>`);
// neighbouring house uphill: light simple silhouette (ground ~663–676 ft) [contour view, owner]; size schematic
kpoly([[112, 665.6], [112, 693], [133, 706], [154, 693], [154, 674.5], [141, 669], [124, 667]], `fill="#e2ded6" stroke="#b5b0a5" stroke-width="1.1" stroke-linejoin="round"`);
// the house, solid (outline of the main drawing), wall and fence
{ const k = (y) => dH + y, e = (z) => eC + z, DK = `fill="${C.ink}" stroke="${C.ink}" stroke-width="0.8" stroke-linejoin="round"`;
  const GR = `fill="#6a6b63" stroke="#6a6b63" stroke-width="0.8" stroke-linejoin="round"`, ye0 = WB.y0 - 0.9, ye1 = WB.y1 + 0.9;
  krect(k(E.y0), k(E.y1), e(-0.9), e(E.wallTop), GR);                                              // main block flank, beyond the wing
  krect(k(E.y0 - 0.6), k(E.y1 + 0.6), e(21.5), e(E.ridgeOuter), GR);
  const wing = [[k(ye0), e(WR.top(ye0))], [k(WR.ridgeTopY), e(WR.ridgeTopZ)], [k(ye1), e(WR.top(ye1))]];
  kpoly([...wing, [k(ye1), e(0)], [k(ye0), e(0)]], DK);                                             // side-gable wing, nearest the side street
  out.push(`<polyline points="${kp(wing)}" fill="none" stroke="${C.paper}" stroke-width="1.6" stroke-linejoin="round"/>`);
  krect(k(D.oldChimney.y0), k(D.oldChimney.y1), e(20), e(D.oldChimney.top), DK);                  // existing chimney behind the wing
  krect(k(PO.y0), k(PO.y0 + 1.9), e(14), e(FP.stackTop), DK);
  krect(k(SR.yWall), k(RE.y1), e(0), e(RE.parapet.capTop), DK);
  krect(k(PO.y0), k(PO.roof.yEnd), e(PO.entabZ0), e(PO.roof.ridgeZ), DK);
  krect(k(PO.y0), k(PO.y1), e(0), e(D.FF), DK);
  for (const [a, b] of [[39.69, 40.94], [41.5, 42.27], [49.68, 50.45], [51.01, 53.01]]) krect(k(a), k(b), e(D.FF), e(PO.entabZ0), DK);
  krect(k(yW43), k(yW43 + NW.t), e(-2), e(hW43), DK);
  out.push(`<line x1="${KX(k(yW43 + 0.37))}" y1="${KY(e(hW43))}" x2="${KX(k(yW43 + 0.37))}" y2="${KY(e(hW43 + FB))}" stroke="${C.ink}" stroke-width="1.4"/>`); }
// clock tower: ten-sided brick tower, 33 ft across, 63 ft tall, under a 41 ft wooden superstructure with clock faces (104 ft) [owner]
{ const dc = 310, e0 = 694.4, eB = e0 + 63, r = 16.5, TW = `fill="#f6f4ee" stroke="#77746a" stroke-width="1.1" stroke-linejoin="round"`;
  krect(dc - r, dc + r, e0, eB - 2.5, `fill="#d9bfb2" stroke="#8c7466" stroke-width="1.1"`);
  for (const f of [-0.81, -0.31, 0.31, 0.81]) out.push(`<line x1="${KX(dc + f * r)}" y1="${KY(e0)}" x2="${KX(dc + f * r)}" y2="${KY(eB - 2.5)}" stroke="#b8998a" stroke-width="0.8"/>`);
  krect(dc - r - 0.8, dc + r + 0.8, eB - 2.5, eB, `fill="#d9bfb2" stroke="#8c7466" stroke-width="1.1"`);
  krect(dc - 9.75, dc + 9.75, eB, eB + 17, TW);
  out.push(`<circle cx="${KX(dc)}" cy="${KY(eB + 8.7)}" r="${(4.6 * K).toFixed(1)}" fill="#fbfaf6" stroke="#55534c" stroke-width="1.1"/>`);
  krect(dc - 10.6, dc + 10.6, eB + 17, eB + 18.6, TW);
  krect(dc - 7.5, dc + 7.5, eB + 18.6, eB + 32, TW);
  for (const a of [-4.2, 1.2]) krect(dc + a, dc + a + 3, eB + 21, eB + 29.5, `fill="#dcd8cf" stroke="#77746a" stroke-width="0.8"`);
  krect(dc - 8.6, dc + 8.6, eB + 32, eB + 35.4, TW);
  kpoly([[dc - 6, eB + 35.4], [dc + 6, eB + 35.4], [dc + 1.2, eB + 40.2], [dc - 1.2, eB + 40.2]], TW);
  out.push(`<line x1="${KX(dc)}" y1="${KY(eB + 40.2)}" x2="${KX(dc)}" y2="${KY(eB + 41)}" stroke="#77746a" stroke-width="1.4"/>`); }
// labels and levels (confirmed figures only)
const KL = `${TXT} fill="${C.label}" font-size="38"`, KN = `${TXT} fill="${C.note}" font-size="29" font-style="italic"`;
ktext(-25, 648, 'Street', KL);
ktext(-25, 640.3, '634 ft', KN);
ktext(dH + 16, 691, 'House', KL);
ktext(133, 711.5, 'Neighbouring house', KL);
ktext(310 - 16.5 - 3, 778, 'Clock tower', KL, 'start');
ktext(310 - 16.5 - 3, 698, '694 ft', KN, 'start');
// rise: datum at street level carried to the tower, vertical dimension beside it
out.push(`<line x1="${KX(0)}" y1="${KY(634)}" x2="${KX(346)}" y2="${KY(634)}" stroke="${C.soft}" stroke-width="1" stroke-dasharray="6 5"/>`);
out.push(`<line x1="${KX(326.5)}" y1="${KY(694.4)}" x2="${KX(346)}" y2="${KY(694.4)}" stroke="${C.soft}" stroke-width="1" stroke-dasharray="6 5"/>`);
{ const dd = 342, t = (e) => out.push(`<line x1="${KX(dd) - 6}" y1="${KY(e) + 6}" x2="${KX(dd) + 6}" y2="${KY(e) - 6}" stroke="${C.ink}" stroke-width="1.5"/>`);
  out.push(`<line x1="${KX(dd)}" y1="${KY(634)}" x2="${KX(dd)}" y2="${KY(694.4)}" stroke="${C.ink}" stroke-width="1.1"/>`); t(634); t(694.4);
  out.push(`<text x="${KX(dd) - 14}" y="${KY(666.5)}" text-anchor="end" ${KN}>about</text>`);
  out.push(`<text x="${KX(dd) - 14}" y="${KY(666.5) + 34}" text-anchor="end" ${KN}>60 ft rise</text>`); }
// where the main drawing sits
{ const a = dH + Y0, b = dH + Y1;
  out.push(`<rect x="${Math.min(KX(a), KX(b))}" y="${KY(689)}" width="${Math.abs(KX(b) - KX(a)).toFixed(1)}" height="${(KY(645) - KY(689)).toFixed(1)}" fill="none" stroke="${C.soft}" stroke-width="1" stroke-dasharray="4 4"/>`); }
// key title, note, scale
out.push(`<text x="${kL}" y="${kBottom + 78}" ${TITLE}>Site section to the clock tower</text>`);
out.push(`<text x="${kL}" y="${kBottom + 122}" font-family="Georgia, serif" font-style="italic" font-size="29" fill="${C.note}">True scale; ground approximate, from contours. Seen from the side street. Dashed box: the section above${FLIP ? '' : ', seen from the other side'}.</text>`);
barScale(KX(dK0) - 100 * K, kBottom + 68, K, [0, 25, 50, 100], 'ft');

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">` +
  `<rect width="100%" height="100%" fill="${C.paper}"/>` + out.join('\n') + '</svg>';
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, svg);
console.log(OUT, `${W}x${H}`, `cut x = ${XC}`, `wall at cut: face y ${yWall.toFixed(2)}, top ${HW.toFixed(2)} ft`, `S ${S.toFixed(2)} px/ft`);
