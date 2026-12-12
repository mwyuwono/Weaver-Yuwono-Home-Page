// Plan in feet, x east, y north, z above courtyard grade.


export const FF = 1.0;

export const eastBlock = {
  x0: 34.77, x1: 52.47, y0: -2.148, y1: 33.01,

  eaveOverhang: 0.3, rakeOverhang: 0.85,
};

{ const half = (eastBlock.x1 - eastBlock.x0) / 2, pR = (30.72 - 22.9) / half;
  eastBlock.ridgeInner = 30.72 - 0.35; eastBlock.ridgeOuter = 30.72 + 0.25; eastBlock.wallTop = eastBlock.ridgeInner - pR * half; }

export const gableTrim = {
  R: [22.9, 30.72],
  board: [-1.49, -1.0],
  soffit: [-1.0, 0], rakeProj: 0.9,
  crown: [-0.15, 0.1], crownProj: 1.0,
  outside: 0.67,
  ret: { z: [22.5, 22.9], out: 0.96, in: 2.45, proj: 1.0 },
  cove: [22.28, 22.5],
  block: { w: 1.83, z: [21.65, 22.28], band: [21.55, 21.65] },
};
export const westEave = {
  frieze: [22.52, 23.4],
  fascia: [22.4, 22.85], gutter: [22.5, 22.95],
};
export const westBlock = {
  x0: 10.04, x1: 34.77, y0: 1.91, y1: 29.86,

  ridgeY: 19.3, ridgeInner: eastBlock.ridgeInner,
  eaveN: 23.5,
  eaveS: 11.55,
  eaveOverhang: 0.9, rakeOverhang: 0.6, roofT: eastBlock.ridgeOuter - eastBlock.ridgeInner,
};
export const westRoof = (() => {
  const w=westBlock, pN=(w.ridgeInner-w.eaveN)/(w.y1-w.ridgeY), pS=(w.ridgeInner-w.eaveS)/(w.ridgeY-w.y0);
  const under=y=>w.ridgeInner-(y>w.ridgeY?pN*(y-w.ridgeY):pS*(w.ridgeY-y));
  const top=y=>under(y)+w.roofT;
  return {pN,pS,under,top,ridgeTopY:w.ridgeY,ridgeTopZ:eastBlock.ridgeOuter};
})();
export const entry109 = { x0: 26.41, x1: 34.77, y0: 29.86, y1: 33.0 };
export const shedRoof = {
  x0: 20.53, xSplit: 26.41, x1: 34.77, yWall: 29.86, zWall: 11.6, yEave: 34.0, zEave: 9.4, t: 0.45,
};
export const garage = {
  x0: 0.29, x1: 20.53, y0: 29.5, y1: 40.62,
  wallTop: 9.23,
  eaveEdge: 9.63,
  apex: 15.25,
  overhang: 1.17,
  frieze: 0.54,
};
export const oldChimney = { x0: 18.3, x1: 20.53, y0: 29.86, y1: 31.34, top: 22.47 };

export const winExisting = [

  { id: 'garage-N-west', face: 'N', at: 40.62, s0: 6.73, s1: 9.51, z0: 3.4, z1: 7.15, cols: 2, rows: 1 },
  { id: 'garage-N-east', face: 'N', at: 40.62, s0: 16.49, s1: 19.25, z0: 3.4, z1: 7.15, cols: 2, rows: 1 },

  { id: '101-N', face: 'N', at: 29.86, s0: 22.09, s1: 24.94, z0: 1.6, z1: 8.8, cols: 2, rows: 4 },

  { id: '109-N-west', face: 'N', at: 33.0, s0: 27.08, s1: 29.18, z0: 3.85, z1: 7.15, cols: 1, rows: 2, removed: true },
  { id: '109-N-east', face: 'N', at: 33.0, s0: 32.49, s1: 34.6, z0: 3.85, z1: 7.15, cols: 1, rows: 2, removed: true },

  { id: '108-N-west', face: 'N', at: 33.01, s0: 37.01, s1: 39.77, z0: 4.4, z1: 9.0, cols: 2, rows: 2 },
  { id: '108-N-east', face: 'N', at: 33.01, s0: 47.51, s1: 50.25, z0: 4.4, z1: 9.0, cols: 2, rows: 2 },

  { id: '208-N-west', face: 'N', at: 33.01, s0: 36.86, s1: 39.7, z0: 15.85, z1: 21.0, head: 0.5, casing: 0.55, flat: true, cols: 2, rows: 2 },
  { id: '208-N-east', face: 'N', at: 33.01, s0: 47.57, s1: 50.41, z0: 15.85, z1: 21.0, head: 0.5, casing: 0.55, flat: true, cols: 2, rows: 2 },
  { id: '201-N-landing', face: 'N', at: 29.86, s0: 29.55, s1: 32.39, z0: 12.8, z1: 19.8, cols: 2, rows: 2 },
  { id: '203-N', face: 'N', at: 29.86, s0: 22.37, s1: 25.12, z0: 15.85, z1: 21.0, head: 0.5, casing: 0.55, flat: true, cols: 2, rows: 2 },
];
export const ventsExisting = [
  { id: '208-vent-west', at: 33.01, s0: 40.735, s1: 41.995, z0: 23.429, z1: 25.357, t: 0.2 },
  { id: '208-vent-east', at: 33.01, s0: 45.244, s1: 46.504, z0: 23.429, z1: 25.357, t: 0.2 },
];
export const doorsExisting = [

  { id: '109-door', face: 'N', at: 33.0, s0: 29.56, s1: 32.16, z0: 0.6, z1: 7.4, glazed: true, removed: true },

  { id: '110-door-north', face: 'E', at: 20.53, s0: 36.4, s1: 39.75, z0: 0.15, z1: 7.0 },
  { id: '110-door-south', face: 'E', at: 20.53, s0: 32.05, s1: 35.4, z0: 0.15, z1: 7.0, removed: true },
  { id: '111-garage-door', face: 'W', at: 0.29, s0: 30.477, s1: 39.001, z0: 0.0, z1: 7.2, garage: true },
];

export const site = {
  courtyard: [[0.5, 29.5], [0.5, 66.95], [55.9, 61.25], [55.9, 29.5]],

  northWall: { a: [0.96, 66.7], b: [56.74, 60.97], t: 0.75,
    h0: 9.0, h1: 14.0,
    fenceBoard: 5.0,
    fenceIron: 3.5, ironLen: 12 },

  eastWall: { x0: 55.91, x1: 56.74, y0: 33.01, y1: 60.6,
    prof: [[0, 14.0], [3.92, 14.0],
      [3.92, 10.5], [13.60, 10.5],
      [13.60, 4.62], [23.42, 2.58],
      [23.42, 0.645], [24.46, 0.645], [24.46, 1.29], [25.5, 1.29], [25.5, 1.935], [26.54, 1.935], [26.54, 2.58], [27.58, 2.58]],
    steps: { x0: 52.57, x1: 55.91, d0: 23.42, d1: 27.58, rise: 2.58, n: 4 } },
  westWall: { x0: 0.13, x1: 0.96, y0: 56.71, y1: 67.08,
    prof: [[67.08, 9.0], [56.71, 7.0]] },
  gate: { x: 0.55, y0: 40.75, y1: 56.6, h: 6.0 },
  planter: { cx: 31.0, cy: 47.3, r: 2.65, wall: 0.36, h: 0.6 },
};

export const porch = {
  x0: 34.77, x1: 52.47, y0: 33.01, y1: 53.01,
  steps: [{ x0: 32.77, x1: 33.77, top: 0.33 }, { x0: 33.77, x1: 34.77, top: 0.67 }],
  stepY0: 39.69,
  columns: [
    { id: 'col-N-west', x: 37.705, y: 52.63 }, { id: 'col-N-east', x: 49.535, y: 52.63 },
    { id: 'col-W-south', x: 35.135, y: 41.885 }, { id: 'col-W-north', x: 35.135, y: 50.065 },
  ],
  plinth: 0.79, shaftR0: 0.39583, shaftR1: 0.338,
  entabZ0: 9.043, entabZ1: 10.0, corniceZ1: 10.377,
  piers: [
    [34.77, 36.77, 52.26, 53.01], [34.77, 35.51, 51.01, 52.26],
    [50.47, 52.47, 52.26, 53.01], [51.73, 52.47, 49.97, 52.26],
    [34.77, 35.51, 39.69, 40.94],
    [51.73, 52.47, 33.01, 35.3], [51.73, 52.47, 38.64, 40.97], [51.73, 52.47, 44.3, 46.64],
  ],
  eastOpenings: [[35.3, 38.64], [40.97, 44.3], [46.64, 49.97]],
  eastSill: 2.4, eastHead: 8.6,
  roof: { ridgeX: 43.62, eaveZ: 10.377, ridgeZ: 14.790, x0: 34.4, x1: 52.84, yEnd: 53.45, t: 0.3 },
};
export const fireplace = {
  cl: 43.61,
  surroundW: 5.4, depth: 1.7,
  surroundTop: 8.8,
  openingW: 3.0, openingZ1: 4.4, recess: 1.2,
  hearth: { depth: 2.0, t: 0.25 },
  breastW: 4.0, shoulderZ0: 21.4, shoulderZ1: 22.6, stackW: 2.0, stackTop: 33.026,
};
export const dutchDoor = {

  at:33, s0:27.743, s1:30.747, z0:1, z1:7.667, split:3.828, glass:[4.093,7.180], lites:[3,3], transom:[7.833,9.156], casing:.5,
};
export const rearEntry = {
  x0: 26.41, x1: 34.77, y0: 33.0, y1: 39.69, wallT: 0.75,
  westOpening: [33.98, 37.98], westSill: 2.4, westHead: 8.5,
  northOpening: [28.41, 33.51], railZ1: 3.8,
  roof: { y0: 29.86, fasciaZ0: 9.46, z0: 10.08, z1: 10.38, cornice: 0.38 },
  parapet: {
    peds: [[26.40, 28.40, 38.06, 39.69], [33.50, 35.50, 38.06, 39.69],
      [26.40, 28.40, 29.86, 31.49]],
    pedTop: 11.48, capTop: 11.68, capOver: 0.09, pedPanel: { inset: 0.42, z0: 10.63, z1: 11.23 },
    panelTop: 11.35, panelT: 0.45, keyZ: [10.71, 11.23], keyUnit: 0.727,
  },
};

export const wallY = (x) => { const w = site.northWall; return w.a[1] + (w.b[1] - w.a[1]) * (x - w.a[0]) / (w.b[0] - w.a[0]) - w.t / 2; };

export const northWallTop = (x) => { const w = site.northWall, f = Math.min(1, Math.max(0, (x - w.a[0]) / (w.b[0] - w.a[0]))); return w.h0 + (w.h1 - w.h0) * f; };

export const profTop = (prof, s) => { for (let i = 0; i < prof.length - 1; i++) { const [s0, z0] = prof[i], [s1, z1] = prof[i + 1]; if (s1 !== s0 && (s - s0) * (s - s1) <= 0) return z0 + (z1 - z0) * (s - s0) / (s1 - s0); } return prof[prof.length - 1][1]; };

export const upperGradeZ = (d, x) => northWallTop(x) + upperGrade.slope * Math.max(0, d);
export const upperGrade = { slope: 11 / 130, depth: 40, x0: 0.13, x1: 56.74 };

export const garden = {

  walk: {
    c: [[0.5, 44.5], [24.4, 44.5], [24.4, 37.5]], w: 4.0,
    poly: [[0.5, 42.5], [20.53, 42.5], [20.53, 33.0], [26.41, 33.0], [26.41, 46.5], [0.5, 46.5]],
  },
  gateScreen: { x0: 0.5, x1: 4.5, opening: [42.5, 46.5] },
  lawn: { poly: [[8.3, 49.0], [11.5, 48.5], [15.2, 48.8], [17.9, 50.2], [18.3, 53.0], [17.0, 55.2], [13.2, 55.7], [9.6, 55.1], [8.1, 52.3]] },
  beds: [
    { id: 'courtyard-west', poly: [[0.8, 47.0], [3.0, 46.8], [4.6, 46.9], [8, 47.3], [12, 47.0], [16, 47.35], [19.4, 47.1], [19.6, 50.3], [21.5, 52.0], [24.2, 52.0], [27.0, 51.8], [29.8, 51.0],
      [32.3, 51.0], [32.4, 54.2], [35.5, 53.9], [38.6, 53.7], [41.7, 54.0], [41.8, 58.9], [40.5, 59.3], [40.5, 'wall'], [0.8, 'wall']] },
    { id: 'gate-south', poly: [[0.8, 40.95], [2.6, 41.0], [4.5, 41.05], [4.6, 42.1], [3.0, 42.4], [0.8, 42.3]] },
    { id: 'garage-edge', poly: [[5.4, 41.0], [10, 41.05], [15, 41.0], [19.8, 41.1], [19.7, 42.05], [15, 42.2], [10, 42.0], [5.4, 42.15]], low: true },
    { id: 'north-east', poly: [[45.4, 54.2], [47.6, 53.8], [50.4, 54.1], [52.6, 53.9], [52.65, 33.15], [55.85, 33.15], [55.85, 'wall'],
      [46.8, 'wall'], [46.8, 59.3], [45.5, 58.8]] },
    { id: 'rear-entry', poly: [[26.9, 39.85], [32.45, 39.85], [32.45, 45.0], [30.2, 45.5], [27.9, 45.3], [26.9, 44.6]] },
  ],
  paths: [
    { id: 'porch-steps-to-court', w: 2.6, pts: [[32.6, 47.6], [29.6, 48.1], [26.9, 49.0], [24.1, 49.4], [22.4, 47.2]] },
    { id: 'porch-to-wall-bench', w: 2.4, pts: [[43.6, 53.7], [43.1, 56.4], [43.6, 59.0]] },
  ],
  landings: [
    { id: 'piazza-steps', poly: [[30.1, 46.7], [32.6, 46.4], [32.7, 49.6], [30.5, 50.0], [29.7, 48.2]] },
  ],
  landing: { x0: 40.6, x1: 46.6, y0: 59.0 },
  bench: { x0: 42.1, x1: 45.1, d: 1.6, seat: 1.5, back: 3.0 },
  planters: [
    { id: 'pot-110-door', mat: 'terracotta', x: 21.6, y: 34.9, r0: 0.75, r1: 0.95, h: 1.9, plant: 1.2 },
    { id: 'pot-110-door-2', mat: 'terracotta', x: 21.3, y: 33.55, r0: 0.5, r1: 0.65, h: 1.3, plant: 0.8 },
    { id: 'pot-porch-hearth', mat: 'terracotta', x: 39.4, y: 34.6, r0: 0.75, r1: 1.0, h: 2.0, z: 1.0, plant: 1.3 },
    { id: 'pot-porch-steps', mat: 'terracotta', x: 31.0, y: 50.2, r0: 0.6, r1: 0.8, h: 1.6, plant: 1.0 },
    { id: 'zinc-bench-west', mat: 'zinc', x: 41.25, y: 60.9, r0: 0.6, r1: 0.7, h: 1.8, plant: 1.0, square: true },
    { id: 'zinc-bench-east', mat: 'zinc', x: 45.95, y: 60.6, r0: 0.6, r1: 0.7, h: 1.8, plant: 1.0, square: true },

    { id: 'gate-pot-1', mat: 'zinc', x: 2.6, y: 41.5, r0: 0.65, r1: 0.8, h: 2.5, plant: 0.8, shrubH: 3.5, gate: true },
    { id: 'gate-pot-2', mat: 'terracotta', x: 2.7, y: 49.3, r0: 0.95, r1: 1.2, h: 2.7, plant: 1.6, shrubH: 3.6, gate: true },
    { id: 'gate-pot-3', mat: 'zinc', x: 2.6, y: 52.4, r0: 0.95, r1: 1.2, h: 2.7, plant: 1.6, shrubH: 3.7, gate: true },
    { id: 'gate-pot-4', mat: 'terracotta', x: 2.7, y: 55.2, r0: 0.95, r1: 1.2, h: 2.7, plant: 1.6, shrubH: 3.5, gate: true },
  ],
  climbers: [
    { x0: 4.0, x1: 9.0, h: 6.8 }, { x0: 15.0, x1: 19.5, h: 6.2 }, { x0: 27.0, x1: 33.0, h: 7.0 }, { x0: 48.5, x1: 54.0, h: 6.5 },
  ],
  trees: [
    { x: 8.6, y: 61.6, h: 10.5, r: 3.0 }, { x: 51.6, y: 57.6, h: 11.0, r: 3.2 },
  ],
  plantSeed: 831, plantSpacing: 1.25, gateSpacing: 1.15,
};
export const cameras = { garageSide: null };

export const street={
 entry:{cx:30.7585,r:2.5575,spring:6.43,left:26.41,right:34.77},
 posts:[[.834,12.67,false],[.834,20.871,false],[.834,16.77,true],[5.634,12.67,true]],
 dormers:[[15.58,19.69,3.43,19.55,.30],[23.31,34.77,1.91,22.92,.28]],
 windows:[
  ...[[15.38,18.192],[18.713,21.526]].map(w=>['S',westBlock.y0,...w,2.06,9.16,4]),
  ...[[40.859,43.401],[43.922,46.463]].map(w=>['S',eastBlock.y0,...w,2.06,9.16,4]),
  ...[[40.779,43.279],[43.863,46.363]].map(w=>['S',eastBlock.y0,...w,15.4,20.91,4]),
  ['S',3.43,16.238,19.029,14.95,18.27,2],
  ['S',1.91,24.521,27.313,16.97,20.57,2],['S',1.91,30.675,33.508,16.97,20.57,2],
  ['W',westBlock.x0,5.626,8.334,2.06,9.16,4],
  ...[[17.152,19.902],[22.235,24.985]].map(w=>['W',westBlock.x0,...w,15.45,20.78,4]),
  ...[[3.292,6.042],[12.386,15.136],[17.726,20.508],[24.967,27.758]].map((w,i)=>['E',eastBlock.x1,...w,i===2?4.9:2.12,9.08,i===2?2:4]),
  ...[[3.3,6.133],[21.341,24.133]].map(w=>['E',eastBlock.x1,...w,15.45,20.78,4])
 ]
};
