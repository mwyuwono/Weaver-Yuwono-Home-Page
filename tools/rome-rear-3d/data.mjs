// Rome house, rear exterior: dimensions in FEET.
// Plan axes: x east, y north (toward the courtyard), z up. z = 0 is courtyard grade (A201 ground line).
// Plan origin: west face of the garage wing (x) and the A104 plan's y datum (101 south wall outer face ≈ 1.91).
//
// Sources (vector geometry read from the AutoCAD plot PDF of Jan 10 2022,
// sheets dated 10/04/2021; scales checked against the printed dimension strings):
//   A101 as-built plans (1/4"), A104 first floor (1/4"), A105 second floor (1/2"), A201 elevations (1/4"), V101 site.
//   CAD source: "Clocktower Cottage 2022 dxf.dxf" (exported Nov 2026 from "Clocktower Cottage 2022.dwg", the newest DWG),
//   Drive paths for all sources: sources.local.json (gitignored). Read with dxf.mjs (units: inches). Registration (DXF_TO_MODEL
//   in dxf.mjs) matches all 29 A104 wall faces used here within 0.03 ft; the A201 rear elevation in the DXF confirms the garage
//   eave 9.23/9.63, apex 15.25 and chimney cap 33.03.
//   Photos (Jul–Aug 2021, Drive "Back of house - existing structure"): IMG_0429, IMG_0430, IMG_5536, IMG_5841,
//   Image 38 / Image 40 (Matt's field measurements written on the photos).
// Tags: [A104] etc. = measured from that sheet; [photo] = estimated from photos; [field] = Matt's tape marks;
// [recon] = reconstructed, not shown on any sheet; [decision] = handoff decision (Nov 2026).

export const FF = 1.0; // first floor / porch floor above courtyard [A201 note "approx 12 in above ground"]

// ---------------------------------------------------------------- existing envelope
export const eastBlock = { // 108/208 two-storey block with the rear gable [A104, A105; heights: Matt's tape + porch-addition DXF, Dec 2026]
  x0: 34.77, x1: 52.47, y0: -1.69, y1: 33.01,
  // The roof sits just behind the rake trim (gableTrim): underside 0.35 ft below the trim's top line, top 0.25 ft above it.
  eaveOverhang: 0.3, rakeOverhang: 0.85, // the side roof edge sits on the boxed cornice; the rake fascia covers the roof end
};
// Rake reference line R: top of the rake trim, 22.9 at the corners (return top) to 30.72 at the peak [field, Dec 2026] ≈ 10.6/12.
// The porch-addition DXF (A2, "Clocktower Cottage back porch addition", Dec 2026) draws the same line at 10.8/12 from 22.75.
{ const half = (eastBlock.x1 - eastBlock.x0) / 2, pR = (30.72 - 22.9) / half;
  eastBlock.ridgeInner = 30.72 - 0.35; eastBlock.ridgeOuter = 30.72 + 0.25; eastBlock.wallTop = eastBlock.ridgeInner - pR * half; }
// Existing cornice and trim at the rear gable and eave, kept in the renovation [Matt's rear photo, Dec 2026; profile per A201 A2].
// Proportions are read from the photo against known widths (east block 17.7 ft, attic vents); heights tie to the windows below.
export const gableTrim = { // offsets are vertical, from the rake line R (top of the rake trim) [porch-addition DXF A2, Dec 2026; field]
  R: [22.9, 30.72],     // R at the corners and the peak [field: return top 22.9, peak 30'-8 19/32"]
  board: [-1.49, -1.0], // flat rake board on the gable face (DXF frieze line: 29.23 at the peak; it starts 1.65 ft in from each corner)
  soffit: [-1.0, 0], rakeProj: 0.9, // projecting rake cornice: underside at the peak 29.71 [field 29'-8 17/32"]
  crown: [-0.15, 0.1], crownProj: 1.0,
  outside: 0.67,        // the rake mouldings land on the returns up to 0.67 ft outside the wall line [DXF]
  ret: { z: [22.5, 22.9], out: 0.96, in: 2.45, proj: 1.0 }, // return slab: below / above [field]; 0.96 out, 2.45 in from the corner [DXF]
  cove: [22.28, 22.5],  // bed moulding under the return [DXF 22.28–22.53]
  block: { w: 1.83, z: [21.65, 22.28], band: [21.55, 21.65] }, // frieze block with its cap band, at each corner [DXF]
};
export const westEave = { // rear eave of the west block, level with the east returns [photo; field Dec 2026]
  frieze: [22.52, 23.4], // flat frieze board, bottom level with the gable returns' underside [field 22.5]; the existing chimney stops under it
  fascia: [22.4, 22.85], gutter: [22.5, 22.95],
};
export const westBlock = { // 101/203/201 block; E–W ridge, asymmetric west gable to the side street [owner photo album 257/258/090, Nov 2026]
  x0: 10.04, x1: 34.77, y0: 1.91, y1: 29.86,
  // ridge ~38% of the depth from the rear wall (10.56 ft) [album 257/258; was 21.8, i.e. 8.06 ft, from equal pitches]
  // ridge height: rear slope at the east gable's pitch (≈10.6/12) gives 32.83; through the solved cameras this fits the roof band in both
  // the 2021 photo IMG_0429 (ridge out of frame) and the Dec 2026 before photo (ridge top ≈ z 33.5) [was 29.45, i.e. 6.8/12, unsourced]
  ridgeY: 19.3, ridgeInner: 32.83,
  eaveN: 23.5,  // roof underside at the rear wall: gutter top 22.9 at the 0.9 ft overhang, level with the east returns [field, Dec 2026; was 22.2]. Rear rake stops at a bracketed return at the second-floor ceiling, like the east block [photo IMG_0429, album 257]
  eaveS: 11.55, // front rake runs past a mid-rake bracket down to just above the garage/porch hip roof [album 257/258]
  eaveOverhang: 0.9, rakeOverhang: 0.6, roofT: 0.7,
};
// derived west-block roof: pitches of the two slopes (rear ≈ 8.2/12, front ≈ 12.3/12), underside / top surface heights at plan y
export const westRoof = (() => {
  const w = westBlock, pN = (w.ridgeInner - w.eaveN) / (w.y1 - w.ridgeY), pS = (w.ridgeInner - w.eaveS) / (w.ridgeY - w.y0);
  const dzN = w.roofT * Math.hypot(1, pN), dzS = w.roofT * Math.hypot(1, pS);
  const under = (y) => Math.min(w.ridgeInner - pS * (w.ridgeY - y), w.ridgeInner - pN * (y - w.ridgeY));
  const top = (y) => Math.min(w.ridgeInner + dzS - pS * (w.ridgeY - y), w.ridgeInner + dzN - pN * (y - w.ridgeY));
  const ridgeTopY = w.ridgeY + (dzN - dzS) / (pN + pS);
  return { pN, pS, dzN, dzS, under, top, ridgeTopY, ridgeTopZ: top(ridgeTopY) };
})();
export const entry109 = { x0: 26.41, x1: 34.77, y0: 29.86, y1: 33.0 }; // rear entry, flush with 108 face [A101]
export const shedRoof = { // existing shed roof over 109 and the recess [A101 dashed eave line y 34.0; photos]
  x0: 20.53, xSplit: 26.41, x1: 34.77, yWall: 29.86, zWall: 11.6, yEave: 34.0, zEave: 9.4, t: 0.45,
};
export const garage = { // 111 garage + 110 storage wing [A101; field marks Image 38/40]
  x0: 0.29, x1: 20.53, y0: 29.5, y1: 40.62,
  wallTop: 9.23,      // soffit 9'-2 23/32" [field]
  eaveEdge: 9.63,     // roof edge 9'-7 1/2" [field]
  apex: 15.25,        // "15'3 roof height" [field; DXF A201 elevation]; pyramid hip [A201]
  overhang: 1.17,     // ~14" [field]
  frieze: 0.54,       // 6.5" [field]
};
export const oldChimney = { x0: 18.3, x1: 20.53, y0: 29.86, y1: 31.34, top: 22.47, extTop: 34.0 }; // existing brickwork stops under the eave frieze, which runs on past it [Matt, Dec 2026 photo]; extTop: proposed extension to the code minimum (2 ft above the roof within 10 ft) [decision Nov 2026; to confirm]. Existing brickwork [A104 poché]; top out of frame in the photos,
// set to the code minimum: 2 ft above the west-block ridge (within 10 ft) [decision Nov 2026]

// existing openings: s = along the wall (x for north faces, y for east/west faces); z = bottom/top of the opening
export const winExisting = [
  // garage north face y 40.62: openings 6.73–9.51, 16.49–19.25 [A101/A104]; heights [A201 + field 48.35"]
  { id: 'garage-N-west', face: 'N', at: 40.62, s0: 6.73, s1: 9.51, z0: 3.4, z1: 7.15, cols: 2, rows: 1 },
  { id: 'garage-N-east', face: 'N', at: 40.62, s0: 16.49, s1: 19.25, z0: 3.4, z1: 7.15, cols: 2, rows: 1 },
  // 101 window in the recess, y 29.86 [A101 22.09–24.94; A201 sill 1.6, head 8.8]
  { id: '101-N', face: 'N', at: 29.86, s0: 22.09, s1: 24.94, z0: 1.6, z1: 8.8, cols: 2, rows: 4 },
  // 109 face y 33.0: window / door / window [A101 x]. z [photo IMG_0429, Nov 2026]: frame corners unprojected through the solved
  // camera onto y = 33.0, corrected +0.2 ft by the wall foot (reads −0.1 to −0.35); frames 3.9–7.1 (was 4.1–7.6 from IMG_5841)
  { id: '109-N-west', face: 'N', at: 33.0, s0: 27.08, s1: 29.18, z0: 3.85, z1: 7.15, cols: 1, rows: 2, removed: true }, // replaced by the Dutch door [A201 A2]
  { id: '109-N-east', face: 'N', at: 33.0, s0: 32.49, s1: 34.6, z0: 3.85, z1: 7.15, cols: 1, rows: 2, removed: true },
  // 108 study, y 33.01 [A104 37.01–39.77, 47.51–50.25; A201 4.3–9.1]
  { id: '108-N-west', face: 'N', at: 33.01, s0: 37.01, s1: 39.77, z0: 4.4, z1: 9.0, cols: 2, rows: 2 },
  { id: '108-N-east', face: 'N', at: 33.01, s0: 47.51, s1: 50.25, z0: 4.4, z1: 9.0, cols: 2, rows: 2 },
  // second floor [A105 x; A201 z]
  { id: '208-N-west', face: 'N', at: 33.01, s0: 36.86, s1: 39.7, z0: 15.85, z1: 21.0, head: 0.5, casing: 0.55, flat: true, cols: 2, rows: 2 }, // flat casing 0.55 wide, head 0.5 [DXF A2]; head casing top 21.5 [field] (frame 5.15 tall per DXF)
  { id: '208-N-east', face: 'N', at: 33.01, s0: 47.57, s1: 50.41, z0: 15.85, z1: 21.0, head: 0.5, casing: 0.55, flat: true, cols: 2, rows: 2 },
  { id: '201-N-landing', face: 'N', at: 29.86, s0: 29.55, s1: 32.39, z0: 12.8, z1: 19.8, cols: 2, rows: 2 }, // A201 sill 12.6; top [photo]
  { id: '203-N', face: 'N', at: 29.86, s0: 22.37, s1: 25.12, z0: 15.85, z1: 21.0, head: 0.5, casing: 0.55, flat: true, cols: 2, rows: 2 }, // same as 208: its trim meets the frieze in the photo [photo; field 208, Dec 2026]
];
export const ventsExisting = [ // 208 attic vents: outer trim 1.66 × 2.33 ft at z 23.2–25.53 [porch-addition DXF A2]; trim 0.2 [photo]
  { id: '208-vent-west', at: 33.01, s0: 40.69, s1: 41.95, z0: 23.4, z1: 25.33, t: 0.2 },
  { id: '208-vent-east', at: 33.01, s0: 45.19, s1: 46.46, z0: 23.4, z1: 25.33, t: 0.2 },
];
export const doorsExisting = [
  // 109: x [A101]; z [photo IMG_0429, same method as the 109 windows]: threshold 0.6, head 7.4 (was 1.15–7.95, ~0.55 ft high)
  { id: '109-door', face: 'N', at: 33.0, s0: 29.56, s1: 32.16, z0: 0.6, z1: 7.4, glazed: true, removed: true }, // screen door: replaced [A201 A2]
  // 110 pair: widths [photo IMG_0430, Nov 2026]: leaf edges unprojected onto x = 20.53 (the 110/garage NE corner reads 40.76
  // for 40.62, so ±0.15 ft). Leaves ~3.4 ft wide; A101/A104 draw 2.4 / 2.7 ft openings. Heights [A101/A104] unchanged.
  { id: '110-door-north', face: 'E', at: 20.53, s0: 36.4, s1: 39.75, z0: 0.15, z1: 7.0 },          // kept [A104]
  { id: '110-door-south', face: 'E', at: 20.53, s0: 32.05, s1: 35.4, z0: 0.15, z1: 7.0, removed: true }, // infilled [A102/A104]
  { id: '111-garage-door', face: 'W', at: 0.29, s0: 30.6, s1: 38.6, z0: 0.0, z1: 7.2, garage: true }, // [A101 opening; IMG_5536]
];

// ---------------------------------------------------------------- site
export const site = {
  courtyard: [[0.5, 29.5], [0.5, 66.95], [55.9, 61.25], [55.9, 29.5]], // [A104/V101 walls]
  // Retaining walls to the owner's tape measurements [Matt field, photos 07/08/09, 2026-11-29] unless tagged [photo estimate].
  // Tops are height profiles (ft above courtyard paving), not flat: northWallTop(x), eastWall.prof, westWall.prof.
  northWall: { a: [0.96, 66.7], b: [56.74, 60.97], t: 0.75,                          // plan line [A104]; 54'10" between ends [Matt field, photo 07/08/09]
    h0: 9.0, h1: 14.0,                                                               // 9.0 ft at the west (gate) end, 14.0 ft at the east corner, top straight between [Matt field]
    fenceBoard: 5.0,                                                                 // neighbour's board fence on top, ~5 ft [photo estimate]
    fenceIron: 3.5, ironLen: 12 },                                                   // iron fence at the west end [photo]; its 3.5 ft height and 12 ft length are ASSUMED
  // east wall, d = distance south from the north-wall corner (y = y1 - d) toward the house; [d, top z] stations, a repeated d is a vertical step
  eastWall: { x0: 55.91, x1: 56.74, y0: 33.01, y1: 60.6,
    prof: [[0, 14.0], [3.92, 14.0],                                                  // full height [Matt field]
      [3.92, 10.5], [13.60, 10.5],                                                   // lower section ~10.5 ft [photo estimate: FLAG]
      [13.60, 4.62], [23.42, 2.58],                                                  // low wall sloping 4.62 -> 2.58 [Matt field]
      [23.42, 0.645], [24.46, 0.645], [24.46, 1.29], [25.5, 1.29], [25.5, 1.935], [26.54, 1.935], [26.54, 2.58], [27.58, 2.58]], // 4 steps, 4'2" wide, rising 2.58 to the side path at the house wall [Matt field; riser split and direction ASSUMED]
    steps: { x0: 52.57, x1: 55.91, d0: 23.42, d1: 27.58, rise: 2.58, n: 4 } },       // flight 4'2" wide ends at the porch east wall (x 52.47) [A104]
  westWall: { x0: 0.13, x1: 0.96, y0: 56.71, y1: 67.08,                              // angled return by the gate
    prof: [[67.08, 9.0], [56.71, 7.0]] },                                            // [y, top z]: 9 ft at the north corner [Matt field]; 7 ft at the gate pier [Matt field, outside of the pier]; slope between [photo estimate]
  gate: { x: 0.55, y0: 40.75, y1: 56.6, h: 6.0 },                                      // double iron gate [A104 gap; IMG_0430, Image 40]
  planter: { cx: 31.0, cy: 47.3, r: 2.65, wall: 0.36, h: 0.6 },                        // existing [photo, ±~1.5 ft]; removed in the renovation [Matt]
};

// ---------------------------------------------------------------- proposed (A104 / A201, plus Nov 2026 decisions)
export const porch = { // 113 rear porch addition [A104: 20' deep, x 34.77–52.47, y 33.01–53.01]
  x0: 34.77, x1: 52.47, y0: 33.01, y1: 53.01,
  steps: [{ x0: 32.77, x1: 33.77, top: 0.33 }, { x0: 33.77, x1: 34.77, top: 0.67 }], // west side, y 39.69–53.01 [A104 lines]
  stepY0: 39.69,
  columns: [ // 4 Doric wood columns; plinth centres [A104]
    { id: 'col-N-west', x: 37.705, y: 52.63 }, { id: 'col-N-east', x: 49.535, y: 52.63 },
    { id: 'col-W-south', x: 35.135, y: 41.885 }, { id: 'col-W-north', x: 35.135, y: 50.065 },
  ],
  plinth: 0.79, shaftR0: 0.33, shaftR1: 0.28,
  entabZ0: 8.8, entabZ1: 10.0, corniceZ1: 10.3, // [A201]
  piers: [ // [A104 poché]
    [34.77, 36.77, 52.26, 53.01], [34.77, 35.51, 51.01, 52.26], // NW corner
    [50.47, 52.47, 52.26, 53.01], [51.73, 52.47, 49.97, 52.26], // NE corner
    [34.77, 35.51, 39.69, 40.94],                                // west pier at the rear entry
    [51.73, 52.47, 33.01, 35.3], [51.73, 52.47, 38.64, 40.97], [51.73, 52.47, 44.3, 46.64], // east wall
  ],
  eastOpenings: [[35.3, 38.64], [40.97, 44.3], [46.64, 49.97]], // fixed louvred shutters, no glazing [A201 note, A3]
  eastSill: 2.4, eastHead: 8.6,
  roof: { ridgeX: 43.62, eaveZ: 10.3, ridgeZ: 14.9, x0: 34.4, x1: 52.84, yEnd: 53.45, t: 0.3 }, // standing seam [A201]
};
export const fireplace = { // [A104 box x 41.6–45.7 × y 33.0–34.7; A201 elevations; decision: all-brick, recessed opening]
  cl: 43.61,                       // shared centreline: existing study fireplace 41.56–45.66, A104 box, A201 breast
  surroundW: 5.4, depth: 1.7,      // brick in the porch zone [A201 e 7.0–12.4]
  surroundTop: 8.8,
  openingW: 3.0, openingZ1: 4.4, recess: 1.2,
  hearth: { depth: 2.0, t: 0.25 },
  breastW: 4.0, shoulderZ0: 21.4, shoulderZ1: 22.6, stackW: 2.0, stackTop: 33.03, // [A201; cap height from the DXF]
};
export const dutchDoor = { // new door in the 109 wall, seen through the rear-entry opening [A201 A2, read at 1/4" scale; Matt, Dec 2026].
  // A2 draws the door with a transom and no windows either side, so the 109 window / door / window wall is infilled in shakes.
  // East jamb x 30.74 (A2); the west half is hidden behind the rear-entry wall, so the width (3.0 ft) assumes a symmetric 3 × 3 light
  // upper leaf and two lower panels. Heights: floor 1.0, head 8.0, Dutch split 4.17, transom lights 8.32–9.33 [A2].
  at: 33.0, s0: 27.72, s1: 30.74, z0: 1.0, z1: 8.0, split: 4.17, glass: [4.43, 7.5], lites: [3, 3], transom: [8.15, 9.33], casing: 0.5,
};
export const rearEntry = { // 109 extension: open bay with Roman-lattice railing, flat roof, Greek-key parapet [A104, A201]
  x0: 26.41, x1: 34.77, y0: 33.0, y1: 39.69, wallT: 0.75,
  westOpening: [33.98, 37.98], westSill: 2.4, westHead: 8.5, // fixed shutters [A1]
  northOpening: [28.41, 33.51], railZ1: 3.8,                  // [A104, A201 A2]
  roof: { y0: 29.86, fasciaZ0: 9.46, z0: 10.08, z1: 10.38, cornice: 0.38 }, // fascia, cornice [DXF A2/A1]
  parapet: { // [DXF rear elevation A2 (x, z) and side elevation A1 (y); Nov 2026]
    peds: [[26.40, 28.40, 38.06, 39.69], [33.50, 35.50, 38.06, 39.69], // NW, NE: 2.0 ft over the A104 north-wall piers
      [26.40, 28.40, 29.86, 31.49]],                                   // SW: depth from A1; width assumed = NW (hidden in A2)
    pedTop: 11.48, capTop: 11.68, capOver: 0.09, pedPanel: { inset: 0.42, z0: 10.63, z1: 11.23 },
    panelTop: 11.35, panelT: 0.45, keyZ: [10.71, 11.23], keyUnit: 0.727,
  },
};
// inner (south) face of the north retaining wall at plan x [A104 wall line]
export const wallY = (x) => { const w = site.northWall; return w.a[1] + (w.b[1] - w.a[1]) * (x - w.a[0]) / (w.b[0] - w.a[0]) - w.t / 2; };
// north retaining wall top (z) at plan x: straight 9 -> 14 ft from the west end to the east corner [Matt field]
export const northWallTop = (x) => { const w = site.northWall, f = Math.min(1, Math.max(0, (x - w.a[0]) / (w.b[0] - w.a[0]))); return w.h0 + (w.h1 - w.h0) * f; };
// top of a [station, z] profile at station s (linear between stations)
export const profTop = (prof, s) => { for (let i = 0; i < prof.length - 1; i++) { const [s0, z0] = prof[i], [s1, z1] = prof[i + 1]; if (s1 !== s0 && (s - s0) * (s - s1) <= 0) return z0 + (z1 - z0) * (s - s0) / (s1 - s0); } return prof[prof.length - 1][1]; };
// Ground above the walls: APPROXIMATE grade from contours, not a survey (no sheet gives it). Ground meets the wall tops (9 -> 14 ft along the
// north wall), then rises gently: ~+11 ft over the next ~130 ft north [Google Earth 2 m contours: ~665 ft at the wall line, ~676 ft beyond
// the neighbouring house, 694 ft at the clock tower ~95 m away; Matt, Nov 2026]. Within the model's 40 ft depth that is ~3.4 ft.
export const upperGradeZ = (d, x) => northWallTop(x) + upperGrade.slope * Math.max(0, d);
export const upperGrade = { slope: 11 / 130, depth: 40, x0: 0.13, x1: 56.74 }; // z = northWallTop(x) + slope·d, d = ft north of the wall

export const garden = { // walled "secret garden" [Matt, Nov 2026: approved renderings rome-courtyard-proposed-v2, rome-gate-proposed;
  // loose, organic planting; zinc or terra cotta planters; walls parged a quiet neutral]
  // Redesign [Matt, 2026-11-29]: mostly softscape; hardscape is brick and flagstone only (no gravel court); planting and planters screen the inside
  // of the iron gate; greens with white or cream blooms only; piazza floor, base and steps are tumbled red brick like the chimneys.
  walk: { // tumbled red brick walk, 4 ft wide, gate south leaf -> 110 doors; the court in front of the 110 doors is paved in brick too [Matt, 2026-11-29]
    c: [[0.5, 44.5], [24.4, 44.5], [24.4, 37.5]], w: 4.0, // centreline used by the clearance check
    poly: [[0.5, 42.5], [20.53, 42.5], [20.53, 33.0], [26.41, 33.0], [26.41, 46.5], [0.5, 46.5]],
  },
  gateScreen: { x0: 0.5, x1: 4.5, opening: [42.5, 46.5] }, // bed 4 ft deep inside the gate line, full gate length except the walk opening [Matt, 2026-11-29]
  lawn: { poly: [[8.3, 49.0], [11.5, 48.5], [15.2, 48.8], [17.9, 50.2], [18.3, 53.0], [17.0, 55.2], [13.2, 55.7], [9.6, 55.1], [8.1, 52.3]] }, // ~10 x 7 ft lawn / moss panel [Matt, 2026-11-29]
  beds: [ // planting beds (plan polygons; edges drawn loose on purpose) [conceptual, after the approved renderings; extended to cover the old gravel court, Matt 2026-11-29]
    { id: 'courtyard-west', poly: [[0.8, 47.0], [3.0, 46.8], [4.6, 46.9], [8, 47.3], [12, 47.0], [16, 47.35], [19.4, 47.1], [19.6, 50.3], [21.5, 52.0], [24.2, 52.0], [27.0, 51.8], [29.8, 51.0],
      [32.3, 51.0], [32.4, 54.2], [35.5, 53.9], [38.6, 53.7], [41.7, 54.0], [41.8, 58.9], [40.5, 59.3], [40.5, 'wall'], [0.8, 'wall']] },
    { id: 'gate-south', poly: [[0.8, 40.95], [2.6, 41.0], [4.5, 41.05], [4.6, 42.1], [3.0, 42.4], [0.8, 42.3]] },
    { id: 'garage-edge', poly: [[5.4, 41.0], [10, 41.05], [15, 41.0], [19.8, 41.1], [19.7, 42.05], [15, 42.2], [10, 42.0], [5.4, 42.15]], low: true },
    { id: 'north-east', poly: [[45.4, 54.2], [47.6, 53.8], [50.4, 54.1], [52.6, 53.9], [52.65, 33.15], [55.85, 33.15], [55.85, 'wall'],
      [46.8, 'wall'], [46.8, 59.3], [45.5, 58.8]] },
    { id: 'rear-entry', poly: [[26.9, 39.85], [32.45, 39.85], [32.45, 45.0], [30.2, 45.5], [27.9, 45.3], [26.9, 44.6]] },
  ],
  paths: [ // irregular flagstones [Matt, 2026-11-29]
    { id: 'porch-steps-to-court', w: 2.6, pts: [[32.6, 47.6], [29.6, 48.1], [26.9, 49.0], [24.1, 49.4], [22.4, 47.2]] }, // brick walk -> piazza steps
    { id: 'porch-to-wall-bench', w: 2.4, pts: [[43.6, 53.7], [43.1, 56.4], [43.6, 59.0]] }, // on the fireplace / pediment axis
  ],
  landings: [ // flagstone landings [Matt, 2026-11-29]
    { id: 'piazza-steps', poly: [[30.1, 46.7], [32.6, 46.4], [32.7, 49.6], [30.5, 50.0], [29.7, 48.2]] }, // at the foot of the piazza steps
  ],
  landing: { x0: 40.6, x1: 46.6, y0: 59.0 }, // flagstone sitting place at the foot of the wall, replacing the gravel landing (to the wall face) [Matt, 2026-11-29]
  bench: { x0: 42.1, x1: 45.1, d: 1.6, seat: 1.5, back: 3.0 }, // stone bench against the wall [conceptual]
  planters: [ // [decision: classic weathered zinc or terra cotta only]
    { id: 'pot-110-door', mat: 'terracotta', x: 21.6, y: 34.9, r0: 0.75, r1: 0.95, h: 1.9, plant: 1.2 }, // on the brick court by the kept door
    { id: 'pot-110-door-2', mat: 'terracotta', x: 21.3, y: 33.55, r0: 0.5, r1: 0.65, h: 1.3, plant: 0.8 },  // (in front of the infilled door)
    { id: 'pot-porch-hearth', mat: 'terracotta', x: 39.4, y: 34.6, r0: 0.75, r1: 1.0, h: 2.0, z: 1.0, plant: 1.3 }, // on the porch floor
    { id: 'pot-porch-steps', mat: 'terracotta', x: 31.0, y: 50.2, r0: 0.6, r1: 0.8, h: 1.6, plant: 1.0 }, // on the edge of the flagstone landing
    { id: 'zinc-bench-west', mat: 'zinc', x: 41.25, y: 60.9, r0: 0.6, r1: 0.7, h: 1.8, plant: 1.0, square: true },
    { id: 'zinc-bench-east', mat: 'zinc', x: 45.95, y: 60.6, r0: 0.6, r1: 0.7, h: 1.8, plant: 1.0, square: true },
    // gate screen: large planters, ~2.7 ft tall, each with a shrub 3.5 ft above the rim, so the screen reads at 5.5-6 ft [Matt, 2026-11-29]
    { id: 'gate-pot-1', mat: 'zinc', x: 2.6, y: 41.5, r0: 0.65, r1: 0.8, h: 2.5, plant: 0.8, shrubH: 3.5, gate: true },
    { id: 'gate-pot-2', mat: 'terracotta', x: 2.7, y: 49.3, r0: 0.95, r1: 1.2, h: 2.7, plant: 1.6, shrubH: 3.6, gate: true },
    { id: 'gate-pot-3', mat: 'zinc', x: 2.6, y: 52.4, r0: 0.95, r1: 1.2, h: 2.7, plant: 1.6, shrubH: 3.7, gate: true },
    { id: 'gate-pot-4', mat: 'terracotta', x: 2.7, y: 55.2, r0: 0.95, r1: 1.2, h: 2.7, plant: 1.6, shrubH: 3.5, gate: true },
  ],
  climbers: [ // roses / hydrangea vine on the parged walls: [x0, x1] along the north wall, height
    { x0: 4.0, x1: 9.0, h: 6.8 }, { x0: 15.0, x1: 19.5, h: 6.2 }, { x0: 27.0, x1: 33.0, h: 7.0 }, { x0: 48.5, x1: 54.0, h: 6.5 },
  ],
  trees: [ // small multi-stem trees (e.g. dogwood) [conceptual]
    { x: 8.6, y: 61.6, h: 10.5, r: 3.0 }, { x: 51.6, y: 57.6, h: 11.0, r: 3.2 },
  ],
  plantSeed: 831, plantSpacing: 1.25, gateSpacing: 1.15, // scatter density for shrubs / perennials / ferns inside the beds (gate screen denser)
};
export const cameras = { garageSide: null }; // filled by build.mjs (sightline search)
