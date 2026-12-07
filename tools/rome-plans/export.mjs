// Rome floor plans: DXF -> one layered SVG per floor for the case page (projects/assets/plans/rome-first-floor-v6.svg and
// rome-second-floor-v3.svg).
//   node tools/rome-plans/export.mjs [first|second|all]   (default all; needs rsvg-convert, magick and autotrace from Homebrew)
// Source: the DXF read by ../rome-rear-3d/dxf.mjs (path in its gitignored sources.local.json). First floor: the copy near
// DXF y 4090–5034, the one with the rear porch that matches the plotted A102/A104 sheets (see the note in dxf.mjs); its
// rear retaining wall (L-SITE-WALL) is drawn too. Second floor: the single plan at DXF x 1030–1535, y 501–922 (A105).
// Output groups: .rp-base (stays), .rp-demo (removed), .rp-new (new construction), .rp-labels (room names from the DXF's
// room schedule), .rp-scale, .rp-north. Only model-space plan geometry and room names are written: no title block, site text or paths.
// Walls are drawn as two face lines in the CAD; the solid fill (poché) is found by flood-filling a raster of those lines
// from the rooms and the outside, then traced back to vectors with autotrace.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync as run } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { readPairs, parse, toPolylines } from '../rome-rear-3d/dxf.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const LAYERS = {
  base: { wall: 'A-WALL', line: ['A-DOOR', 'A-GLAZ'], fine: ['A-CASE', 'A-FLOR'], head: ['A-WALL-HEAD'], swing: ['A-DOOR~sw'] },
  demo: { wall: 'A-WALL-DEMO', line: ['A-DOOR-DEMO'], fine: ['A-CASE-DEMO', 'P-FIXT-DEMO', 'A-FLOR-DEMO'], head: ['A-WALL-HEAD-DEMO'], swing: ['A-DOOR-DEMO~sw'] },
  new: { wall: 'A-WALL-NEWW', line: ['A-DOOR-NEWW', 'A-GLAZ-NEWW'], fine: ['A-CASE-NEWW', 'P-FIXT-NEWW', 'A-FLOR-NEWW', 'A-FLOR-APPL-NEWW-1'], swing: ['A-DOOR-NEWW~sw'] },
};
// North arrow, degrees clockwise from plan-up to the direction the arrow points (true north). Per the sheet title-block
// compass, confirmed by the owner 2026-11-29: true north is 45 degrees counter-clockwise of plan north (plan-up).
const NORTH_DEG = -45;
// Door swings are drawn faded (class rp-swing) and only this fraction open: the dynamic door blocks hold a 90 degree swing.
const DOOR_OPEN = 0.5;
// Per-floor settings. BOX: DXF inches; VIEW: plan feet (y down, origin at the BOX's west/north-most corner).
// Display names come from the DXF room schedule, sentence case; SHORT shortens one where the full name crowds the room (\n = break).
// OPENINGS: cased openings on the new-wall layer, [x0, x1, y0, y1] in plan feet, left unfilled with dashed faces.
// RENAMED: rooms whose tagged name is the proposed use (hidden in Existing and Changes). EXTRA: labels without a CAD tag
// ('new' = Proposed only, 'old' = Existing and Changes only). SKIP: tags left out. NEW_ROOMS: only in the proposed plan.
// MINOR: hidden on narrow screens. NUDGE: label offsets, feet. SEEDS: extra flood seeds, plan feet. WEST: drop lines west of x.
const FLOORS = {
  first: {
    out: 'rome-first-floor-v6.svg', title: 'First-floor plan, proposed',
    box: [322, 1002, 4067, 5067], // first floor with porch and courtyard
    view: { x: -0.5, y: 4.5, w: 57.5, h: 78.5 }, // up to the retaining wall (north) and the front steps (south)
    short: { 113: 'Piazza', 105: 'Powder\nroom' },
    openings: [[12.94, 16.231, 52.165, 52.999]], // side entry to kitchen (no door)
    renamed: new Set(['101', '104', '106', '108']),
    extra: [{ id: 'laundry', name: 'Laundry', when: 'new', at: [23.1, 50.6] },
      { id: '106', name: 'Pantry', when: 'old', tag: '106' }, // the proposed bar was a pantry
      { id: '108', name: 'Kitchen', when: 'old', tag: '108' }, // the original kitchen, at its room tag
      { id: '101', name: 'Parlor', when: 'old', tag: '101' }, // probable earlier use of the front-left room
      { id: '104', name: 'Dining room', when: 'old', tag: '104' }, // probable earlier use of the front-right room
      { id: 'wall', name: 'Retaining wall', at: [28.9, 12], minor: true }],
    skip: new Set(['103', '110']), // front stoop (tag sits on the door swings); garage storage (about 4 ft wide)
    newRooms: new Set(['113']),
    minor: new Set(['105', '106', '107', '109', '112']),
    nudge: { 105: [0.4, 0.2], 112: [0.9, 0] },
    seeds: Array.from({ length: 30 }, (_, k) => [30.9, 73.5 + k * 0.3]), // front steps: treads are closed rectangles
    // CLOSEBASE: face-line gaps in existing walls ([x, y] pairs, plan feet), closed for the fill only: a 0.17 ft gap at the end of the
    // wall between the parlor and the stair hall, and the powder-room walls, whose ends open into the window span of the east wall.
    closeBase: [[[26.60, 49.58], [26.77, 49.58]], [[52.15, 47.82], [52.52, 47.82]], [[52.15, 52.28], [52.52, 52.28]], [[52.15, 55.07], [52.52, 55.07]]],
    dashed: [[20.5, 27.3, 38.7, 38.95], [26.4, 26.55, 38.7, 39.9]], // roof overhang between the garage storage and the rear entry
    // Side porch: no walls between the columns (nothing at all in the existing state; the proposed rails are drawn as double lines).
    unfill: [[-3, 1.6, 52.4, 59.65, 'all'], [-3, 0.45, 51.6, 52.2, 'all'], [1.5, 5.2, 59.6, 60.8, 'all'], [6.15, 10.05, 59.6, 60.8, 'all'], [5.2, 6.15, 59.6, 60.8, 'base']],
    tint: true, untint: [[-3, 10.0, 43.4, 61], [20.7, 26.3, 38.9, 42.8], [26.2, 34.8, 72.6, 84]],
    west: 0.3, // short lines running west off the side porch read as strays at this scale; the porch edge is at 0.34
    siteWall: { layer: 'L-SITE-WALL', minLen: 400, x: [324, 1003] }, // rear retaining wall: the long sloped face lines, between the side walls
  },
  second: {
    out: 'rome-second-floor-v3.svg', title: 'Second-floor plan, proposed',
    box: [1015, 1550, 485, 940],
    view: { x: 0, y: 0, w: 44.5, h: 40 },
    short: { 206: 'Primary bedroom', 207: 'Primary\ncloset', 208: 'Primary\nbath' }, // the page says "primary"
    openings: [],
    renamed: new Set(['208']), // the proposed master bath fills the old upper-right room (no tag in 2021)
    extra: [], // 203 stays a bedroom: the 2022 plan replaces the partition and small rooms with a closet wall
    // Stale or ill-placed 2022 tags: 209 Laundry sits on a wall stub (A105's laundry is gone); 210 Hallway closet sits in the hallway, 5 ft from the closet.
    skip: new Set(['207', '209', '210']), // 207 "Master closet" sits in the 2022 shower; the closets are the two by the fireplace
    newRooms: new Set(['207']), // tagged on the new-wall layer
    minor: new Set(['201', '205']),
    nudge: {},
    // The two 2.2 ft deep built-ins on the new-wall layer (tub or vanity decks?) and the master closet: kept open, not filled as wall.
    seeds: [[29.2, 8.3], [39.6, 8.3], [39.8, 16],
      // ... and the shower door swing, which straddles the wall: a seed grid either side of the wall band (y 13.57-14.14)
      ...[[12.45, 13.5], [14.2, 15.1]].flatMap(([a, b]) => Array.from({ length: 200 }, (_, k) => [38.3 + (k % 20) * 0.1, a + Math.floor(k / 20) * (b - a) / 9]))],
    // The closet wall's two faces (y 19.28 and 19.69) stop at x 1.63 with no face line against the west wall, so the fill leaked:
    // closing segments, plan feet, used only to close regions for the poche (not drawn).
    close: [[[1.63, 19.28], [1.63, 19.69]], [[5.29, 20.65], [6.38, 20.65]]],
    tint: true,
    west: -1e9,
  },
};

const d = parse(readPairs());
const g = (e, c, def = 0) => { const f = e.g.find(([k]) => k === c); return f ? +f[1] : def; };
const gs = (e, c) => e.g.filter(([k]) => k === c).map(([, v]) => +v);

function polys(e) {
  if (e.type === 'POLYRAW') return [e.pts];
  if (e.type === 'ELLIPSE') {
    const cx = g(e, 10), cy = g(e, 20), mx = g(e, 11), my = g(e, 21), ra = g(e, 40, 1);
    let t0 = g(e, 41, 0), t1 = g(e, 42, 2 * Math.PI);
    if (t1 < t0) t1 += 2 * Math.PI;
    const n = Math.max(8, Math.ceil((t1 - t0) / 0.2)), pts = [];
    for (let k = 0; k <= n; k++) {
      const t = t0 + (t1 - t0) * k / n, c = Math.cos(t), s = Math.sin(t);
      pts.push([cx + mx * c - my * ra * s, cy + my * c + mx * ra * s]);
    }
    return [pts];
  }
  if (e.type === 'SPLINE') { // fit points when present, else the control polygon (fine at plan scale)
    const fit = gs(e, 11).length > 1;
    const xs = gs(e, fit ? 11 : 10), ys = gs(e, fit ? 21 : 20);
    return [xs.map((x, i) => [x, ys[i]])];
  }
  return toPolylines(e);
}

// INSERT expansion. Door blocks are dynamic: every swing angle sits in one block, so keep the widest arc and the leaf that
// ends on it, away from the jamb ticks (the open leaf).
function blockEntities(b) {
  let ents = b.ents || [];
  const arcs = ents.filter((c) => c.type === 'ARC');
  if (arcs.length >= 3) {
    const sweep = (c) => { let a = g(c, 51) - g(c, 50); if (a <= 0) a += 360; return a; };
    const arc = arcs.reduce((m, c) => (sweep(c) > sweep(m) ? c : m));
    const cx = g(arc, 10), cy = g(arc, 20), r = g(arc, 40);
    const ends = [g(arc, 50), g(arc, 51)].map((a) => [cx + r * Math.cos(a * Math.PI / 180), cy + r * Math.sin(a * Math.PI / 180)]);
    const jambs = ents.filter((c) => c.type === 'LINE').flatMap((c) => [[g(c, 10), g(c, 20)], [g(c, 11), g(c, 21)]]);
    const leaves = ents.filter((c) => c.type === 'LWPOLYLINE').map((c) => ({ c, far: [gs(c, 10)[1], gs(c, 20)[1]] }))
      .filter(({ far }) => ends.some((p) => Math.hypot(p[0] - far[0], p[1] - far[1]) < r * 0.05));
    const clear = ({ far }) => Math.min(1e9, ...jambs.map((p) => Math.hypot(p[0] - far[0], p[1] - far[1])));
    const leaf = leaves.sort((m, n) => clear(n) - clear(m))[0];
    ents = ents.filter((c) => (c.type !== 'ARC' && c.type !== 'LWPOLYLINE') || c === arc || (leaf && c === leaf.c));
    if (leaf && DOOR_OPEN < 1) { // swing the leaf back toward its closed position and shorten the arc to match
      const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
      const openAtEnd = dist(leaf.far, ends[1]) <= dist(leaf.far, ends[0]); // leaf rests on the arc's end angle (51) or start angle (50)
      const full = sweep(arc), part = full * DOOR_OPEN, rot = (openAtEnd ? -1 : 1) * (full - part) * Math.PI / 180;
      const cs = Math.cos(rot), sn = Math.sin(rot);
      const pts = polys(leaf.c)[0].map(([x, y]) => [cx + (x - cx) * cs - (y - cy) * sn, cy + (x - cx) * sn + (y - cy) * cs]);
      const own = leaf.c.g.find(([k]) => k === 8);
      const garc = arc.g.map(([k, v]) => (openAtEnd && k === 51 ? [k, String(g(arc, 50) + part)] : !openAtEnd && k === 50 ? [k, String(g(arc, 51) - part)] : [k, v]));
      ents = ents.map((c) => (c === arc ? { ...arc, g: garc, sw: true } : leaf && c === leaf.c ? { type: 'POLYRAW', g: own ? [own] : [], pts, sw: true } : c));
    } else ents = ents.map((c) => (c === arc || (leaf && c === leaf.c) ? { ...c, sw: true } : c));
  }
  return ents;
}
function expand(e, xf, layer, depth = 0) {
  const own = (e.g.find(([k]) => k === 8) || [])[1];
  const L0 = !own || own === '0' ? layer : own;
  const L = L0;
  const Ls = e.sw || (e.type === 'ARC' && /^A-DOOR/.test(L0)) ? `${L0}~sw` : L0;
  if (e.type === 'INSERT') {
    const b = d.blocks[(e.g.find(([c]) => c === 2) || [])[1]];
    if (!b || depth > 4) return [];
    const bx = g(b, 10), by = g(b, 20), ix = g(e, 10), iy = g(e, 20), sx = g(e, 41, 1), sy = g(e, 42, 1), r = g(e, 50) * Math.PI / 180;
    const inner = ([x, y]) => { const u = (x - bx) * sx, v = (y - by) * sy; return xf([ix + u * Math.cos(r) - v * Math.sin(r), iy + u * Math.sin(r) + v * Math.cos(r)]); };
    // Fixture blocks are dynamic too: unused views are flagged invisible (group 60), and their arcs are not door swings.
    const ents = L.startsWith('P-FIXT') ? (b.ents || []).filter((c) => g(c, 60) !== 1) : blockEntities(b);
    return ents.flatMap((c) => expand(c, inner, L, depth + 1));
  }
  return polys(e).map((p) => ({ layer: Ls, pts: p.map(xf) }));
}


function build(key) {
const cfg = FLOORS[key];
const { box: BOX, view: VIEW, short: SHORT, openings: OPENINGS, renamed: RENAMED, extra: EXTRA, skip: SKIP, newRooms: NEW_ROOMS, minor: MINOR, nudge: NUDGE } = cfg;
const OUT = path.join(HERE, '../../projects/assets/plans', cfg.out);
const [x0, x1, y0, y1] = BOX;
const toFt = ([x, y]) => [(x - x0) / 12, (y1 - y) / 12];
const inBox = ([x, y]) => x > x0 && x < x1 && y > y0 && y < y1;
const byLayer = {};
for (const e of d.entities) {
  if (e.space !== 'model') continue;
  for (const { layer, pts } of expand(e, (p) => p, e.layer)) {
    if (pts.length > 1 && pts.some(inBox)) (byLayer[layer] ||= []).push(pts.map(toFt));
  }
}
// Floor-specific stray filter (first floor: short lines west of the side porch), applied to the lines and the fill.
const WEST = cfg.west;
// DASHED: boxes [x0, x1, y0, y1] around wall-layer lines that are really overhang or roof edges: drawn dashed, never filled.
const inDashed = (p) => (cfg.dashed || []).some(([a, b, c, e]) => p.every(([x, y]) => x >= a && x <= b && y >= c && y <= e));
const lay = (names) => [].concat(names).flatMap((n) => byLayer[n] || []).filter((p) => p.every(([x]) => x >= WEST) && !inDashed(p));
const dashedOf = (layer) => (byLayer[layer] || []).filter(inDashed);

// Room names from the room schedule table, tags from A-FLOR-ID.
const names = {};
for (const e of d.entities.filter((x) => x.type === 'ACAD_TABLE')) {
  const cells = e.g.filter(([c]) => c === 1 || c === 3 || c === 302).map(([, v]) => v.replace(/\\[A-Za-z][^;]*;|[{}]/g, '').trim()).filter(Boolean);
  cells.forEach((c, i) => { if (/^\d{3}$/.test(c) && cells[i + 1] === c && cells[i + 2]) names[c] = cells[i + 2][0] + cells[i + 2].slice(1).toLowerCase(); });
}
const allTags = d.entities
  .filter((e) => e.space === 'model' && /^A-FLOR-ID/.test(e.layer) && e.type === 'MTEXT' && inBox([g(e, 10), g(e, 20)]))
  .map((e) => ({ id: e.g.filter(([c]) => c === 1 || c === 3).map(([, v]) => v).join('').replace(/\\[A-Za-z][^;]*;|[{}]|\\P/g, ' ').trim(), at: toFt([g(e, 10), g(e, 20)]), h: g(e, 40) / 12 }))
  .filter((t) => names[t.id]);
const tags = allTags.filter((t) => !SKIP.has(t.id));

// Poché. Rasterise the wall face lines (40 px/ft), flood from outside, the room tags, glazing (a closed region holding a
// window is an opening) and the front steps; what stays enclosed is wall. Each enclosed region goes to the layer whose
// lines bound most of its edge, so a remaining wall closed off by a removed partition still reads as remaining.
// Computed for the existing condition (A-WALL + DEMO) and the proposed one (A-WALL + NEWW); remaining wall is the union.
const S = 40, W = Math.ceil((x1 - x0) / 12 * S), H = Math.ceil((y1 - y0) / 12 * S), N = W * H;
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'rome-plan-'));
function raster(layers, name) { // 1 where a line of these layers is drawn (the floor's closing segments count as wall lines)
  const lines = lay(layers).concat(name === 'nw' ? cfg.close || [] : name === 'w' ? cfg.closeBase || [] : []).map((p) => `<polyline points="${p.map(([x, y]) => `${(x * S).toFixed(1)},${(y * S).toFixed(1)}`).join(' ')}"/>`).join('');
  const svgf = path.join(tmp, `${name}.svg`), pgm = path.join(tmp, `${name}.pgm`);
  fs.writeFileSync(svgf, `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="100%" height="100%" fill="#fff"/><g fill="none" stroke="#000" stroke-width="2">${lines}</g></svg>`);
  run('rsvg-convert', [svgf, '-o', path.join(tmp, `${name}.png`)]);
  run('magick', [path.join(tmp, `${name}.png`), '-colorspace', 'Gray', '-depth', '8', pgm]);
  const buf = fs.readFileSync(pgm), hdr = buf.toString('latin1', 0, 64).match(/^P5\s+(\d+)\s+(\d+)\s+(\d+)\s/);
  const px = buf.subarray(hdr[0].length), out = new Uint8Array(N);
  for (let i = 0; i < N; i++) out[i] = px[i] < 150 ? 1 : 0;
  return out;
}
const ptSeeds = [[0, 0], [W - 1, 0], [0, H - 1], [W - 1, H - 1], ...tags.map((t) => [t.at[0] * S, (t.at[1] + t.h * 0.5) * S]),
  ...cfg.seeds.map(([x, y]) => [x * S, y * S])];
const glaz = (layers) => lay(layers).flatMap((p) => p.slice(1).map((q, i) => [(q[0] + p[i][0]) / 2 * S, (q[1] + p[i][1]) / 2 * S]));
function regions(lineSets, seeds) { // lineSets: [{key, px}] -> {key: Uint8Array mask}
  const bar = new Uint8Array(N), owner = new Int8Array(N).fill(-1);
  lineSets.forEach(({ px }, k) => { for (let i = 0; i < N; i++) if (px[i]) { bar[i] = 1; if (owner[i] < 0) owner[i] = k; } });
  const seen = new Uint8Array(N), q = new Int32Array(N);
  let h = 0, t = 0;
  for (const [sx, sy] of seeds) { const i = Math.round(sy) * W + Math.round(sx); if (i >= 0 && i < N && !bar[i] && !seen[i]) { seen[i] = 1; q[t++] = i; } }
  const nb = (i, f) => { const x = i % W; if (x > 0) f(i - 1); if (x < W - 1) f(i + 1); if (i >= W) f(i - W); if (i < N - W) f(i + W); };
  while (h < t) nb(q[h++], (j) => { if (!seen[j] && !bar[j]) { seen[j] = 1; q[t++] = j; } });
  const out = Object.fromEntries(lineSets.map(({ key }) => [key, new Uint8Array(N)]));
  for (let s0 = 0; s0 < N; s0++) {
    if (seen[s0] || bar[s0]) continue;
    h = t = 0; seen[s0] = 1; q[t++] = s0;
    const votes = new Array(lineSets.length).fill(0);
    while (h < t) nb(q[h++], (j) => { if (bar[j]) votes[owner[j]]++; else if (!seen[j]) { seen[j] = 1; q[t++] = j; } });
    const edge = votes.reduce((x, y) => x + y, 0);
    if (2 * t / Math.max(1, edge) < 4) continue; // under ~1.2 in thick: window sills, rails, not wall
    const win = lineSets[votes.indexOf(Math.max(...votes))].key, m = out[win];
    for (let k = 0; k < t; k++) { // the region plus the 2 px of face line around it
      const i = q[k], x = i % W;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
        const j = i + dy * W + dx;
        if (j >= 0 && j < N && x + dx >= 0 && x + dx < W && (dx === 0 && dy === 0 || bar[j])) m[j] = 1;
      }
    }
  }
  return out;
}
function trace(m, name, w = W, h = H, sc = S, blackOnly = false) {
  const pbm = path.join(tmp, `${name}.pbm`), rowBytes = Math.ceil(w / 8), body = Buffer.alloc(rowBytes * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (m[y * w + x]) body[y * rowBytes + (x >> 3)] |= 0x80 >> (x & 7);
  fs.writeFileSync(pbm, Buffer.concat([Buffer.from(`P4\n${w} ${h}\n`), body]));
  const svg = run('autotrace', ['-output-format', 'svg', '-color-count', '2', '-corner-threshold', '70', '-line-threshold', '2', '-error-threshold', '0.9', pbm], { maxBuffer: 1 << 26 }).toString();
  // first shape is the white background; the rest (black regions and the white holes inside them) combine even-odd
  const shapes = blackOnly ? [...svg.matchAll(/<path[^>]*fill:#0[^>]* d="([^"]+)"/g)] : [...svg.matchAll(/ d="([^"]+)"/g)].slice(1);
  return shapes.map((mm) => mm[1]).join(' ')
    .replace(/-?\d+(\.\d+)?/g, (n) => String(+(+n / sc).toFixed(2)));
}
const px = { base: raster('A-WALL', 'w'), demo: raster('A-WALL-DEMO', 'dm'), new: raster('A-WALL-NEWW', 'nw') };
const existing = regions([{ key: 'base', px: px.base }, { key: 'demo', px: px.demo }], ptSeeds.concat(glaz('A-GLAZ')));
const openSeeds = OPENINGS.map(([a, b, c, e]) => [(a + b) / 2 * S, (c + e) / 2 * S]);
const proposed = regions([{ key: 'base', px: px.base }, { key: 'new', px: px.new }], ptSeeds.concat(glaz(['A-GLAZ', 'A-GLAZ-NEWW']), openSeeds));
const baseMask = existing.base.map((v, i) => v | proposed.base[i]);
// UNFILL: boxes [x0, x1, y0, y1, which] cleared from the fill (base, new or all): open porch edges drawn as lines, not walls.
for (const [a, b, c, e, which] of cfg.unfill || []) {
  const targets = which === 'new' ? [proposed.new] : which === 'base' ? [baseMask, existing.demo] : [baseMask, existing.demo, proposed.new];
  for (let y = Math.max(0, Math.floor(c * S)); y <= Math.min(H - 1, Math.ceil(e * S)); y++) for (let x = Math.max(0, Math.floor(a * S)); x <= Math.min(W - 1, Math.ceil(b * S)); x++) for (const m of targets) m[y * W + x] = 0;
}
// House footprint tint: the existing wall lines closed over doorways (square dilation, 2 ft), flooded from outside, eroded back.
let tint = '';
if (cfg.tint) {
  const FS = 10, R = 20, PAD = R + 2, fw = Math.ceil(W / 4) + 2 * PAD, fh = Math.ceil(H / 4) + 2 * PAD, fn = fw * fh, on = new Uint8Array(fn); // PAD: room to flood around walls near the box edge
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (px.base[y * W + x] | px.demo[y * W + x]) on[((y >> 2) + PAD) * fw + (x >> 2) + PAD] = 1;
  const grow = (m) => { // square dilation by R cells, separable
    const t = new Uint8Array(fn), o = new Uint8Array(fn);
    for (let y = 0; y < fh; y++) { let last = -1e9; for (let x = 0; x < fw; x++) { if (m[y * fw + x]) last = x; if (x - last <= R) t[y * fw + x] = 1; } last = 1e9; for (let x = fw - 1; x >= 0; x--) { if (m[y * fw + x]) last = x; if (last - x <= R) t[y * fw + x] = 1; } }
    for (let x = 0; x < fw; x++) { let last = -1e9; for (let y = 0; y < fh; y++) { if (t[y * fw + x]) last = y; if (y - last <= R) o[y * fw + x] = 1; } last = 1e9; for (let y = fh - 1; y >= 0; y--) { if (t[y * fw + x]) last = y; if (last - y <= R) o[y * fw + x] = 1; } }
    return o;
  };
  const D = grow(on), out = new Uint8Array(fn), q = new Int32Array(fn);
  let h = 0, tl = 0;
  for (let i = 0; i < fn; i++) { const x = i % fw, y = (i / fw) | 0; if ((x === 0 || y === 0 || x === fw - 1 || y === fh - 1) && !D[i] && !out[i]) { out[i] = 1; q[tl++] = i; } }
  while (h < tl) { const i = q[h++], x = i % fw; for (const j of [x > 0 ? i - 1 : -1, x < fw - 1 ? i + 1 : -1, i >= fw ? i - fw : -1, i < fn - fw ? i + fw : -1]) if (j >= 0 && !D[j] && !out[j]) { out[j] = 1; q[tl++] = j; } }
  const away = grow(out), fp = new Uint8Array(fn);
  for (let i = 0; i < fn; i++) fp[i] = away[i] ? 0 : 1;
  for (const [a, b, c, e] of cfg.untint || []) for (let y = Math.max(0, Math.floor(c * FS) + PAD); y <= Math.min(fh - 1, Math.ceil(e * FS) + PAD); y++) for (let x = Math.max(0, Math.floor(a * FS) + PAD); x <= Math.min(fw - 1, Math.ceil(b * FS) + PAD); x++) fp[y * fw + x] = 0;
  tint = trace(fp, 'tint', fw, fh, FS, true).replace(/-?\d+(\.\d+)?/g, (n) => String(+(+n - PAD / FS).toFixed(2))); // back to plan feet
}
const poche = { base: trace(baseMask, 'base'), demo: trace(existing.demo, 'demo'), new: trace(proposed.new, 'new') };
fs.rmSync(tmp, { recursive: true, force: true });
// Compact path data: absolute start, relative steps, 2 decimals (0.24 in).
const f2 = (v) => { const s = (Math.round(v * 100) / 100).toFixed(2).replace(/\.?0+$/, ''); return s === '-0' ? '0' : s; };
function pathData(list) {
  let out = '';
  for (const p of list) {
    const q = p.map(([x, y]) => [Math.round(x * 100), Math.round(y * 100)]).filter((v, i, a) => !i || v[0] !== a[i - 1][0] || v[1] !== a[i - 1][1]);
    if (q.length < 2) continue;
    out += `M${f2(q[0][0] / 100)} ${f2(q[0][1] / 100)}l` + q.slice(1).map((v, i) => `${f2((v[0] - q[i][0]) / 100)} ${f2((v[1] - q[i][1]) / 100)}`).join(' ').replace(/ -/g, '-');
  }
  return out;
}
const el = (cls, list) => { const dd = pathData(list); return dd ? `<path class="${cls}" d="${dd}"/>` : ''; };
// Splits horizontal wall faces at each opening: [solid runs, header runs].
function splitOpenings(list) {
  const solid = [], head = [], near = (u, v) => Math.abs(u - v) < 0.01;
  for (const p of list) for (let i = 1; i < p.length; i++) {
    const a = p[i - 1], b = p[i], lo = Math.min(a[0], b[0]), hi = Math.max(a[0], b[0]);
    const o = OPENINGS.find(([x0, x1, y0, y1]) => near(a[1], b[1]) && (near(a[1], y0) || near(a[1], y1)) && hi > x0 + 0.01 && lo < x1 - 0.01);
    if (!o) { solid.push([a, b]); continue; }
    const y = a[1];
    if (lo < o[0] - 0.01) solid.push([[lo, y], [o[0], y]]);
    if (hi > o[1] + 0.01) solid.push([[o[1], y], [hi, y]]);
    head.push([[Math.max(lo, o[0]), y], [Math.min(hi, o[1]), y]]);
  }
  return [solid, head];
}
// Existing site wall (first floor: the rear retaining wall). Two long sloped face lines on cfg.siteWall.layer, clipped to the
// side walls and closed into one solid polygon, appended to the base poché.
let siteWall = '';
if (cfg.siteWall) {
  const { layer, minLen, x: [cx0, cx1] } = cfg.siteWall;
  const faces = d.entities.filter((e) => e.space === 'model' && e.layer === layer && e.type === 'LINE').map((e) => polys(e)[0].map(toFt)).filter((p) => p.length === 2 && p.every(([, y]) => y > -5 && y < (y1 - y0) / 12 + 5) && Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]) * 12 > minLen && Math.abs(p[1][0] - p[0][0]) > 5 * Math.abs(p[1][1] - p[0][1]))
    .map((p) => (p[0][0] < p[1][0] ? p : [p[1], p[0]]));
  if (faces.length !== 2) throw new Error(`site wall: expected 2 face lines, found ${faces.length}`);
  faces.sort((a, b) => a[0][1] - b[0][1]); // north face first (smaller y)
  const at = (p, xin) => { const X = (xin - x0) / 12; return [X, p[0][1] + (X - p[0][0]) * (p[1][1] - p[0][1]) / (p[1][0] - p[0][0])]; };
  const [n, so] = faces, xe = cx1 - 10; // the south face stops at the east side wall's inner face
  siteWall = pathData([[at(n, cx0), at(n, cx1), at(so, xe), at(so, cx0), at(n, cx0)]]) + 'z';
}

function group(k) {
  const L = LAYERS[k];
  const [walls, openings] = k === 'new' ? splitOpenings(lay(L.wall)) : [lay(L.wall), []];
  return `<g class="rp-${k}">` +
    el('rp-fine', lay(L.fine)) + el('rp-head', (L.head ? lay(L.head) : []).concat(dashedOf(L.wall))) + el('rp-line', lay(L.line)) + el('rp-swing', lay(L.swing)) +
    ((poche[k] || (k === 'base' && siteWall)) ? `<path class="rp-poche" fill-rule="evenodd" d="${(poche[k] || '') + (k === 'base' ? siteWall : '')}"/>` : '') + el('rp-wall', walls) + el('rp-head', openings) + '</g>';
}
const label = (t) => {
  const [dx, dy] = NUDGE[t.id] || [0, 0];
  const cls = ['rp-label', MINOR.has(t.id) ? 'is-minor' : '', NEW_ROOMS.has(t.id) || RENAMED.has(t.id) ? 'is-new' : ''].filter(Boolean).join(' ');
  const x = f2(t.at[0] + dx), lines = (SHORT[t.id] || names[t.id]).split('\n');
  const body = lines.length < 2 ? lines[0] : lines.map((s, i) => `<tspan x="${x}" dy="${i ? 1.15 : -0.575 * (lines.length - 1)}">${s}</tspan>`).join('');
  const base = t.at[1] + t.h * 0.5 + dy; // data-cy: visual centre, for the page's HTML labels
  return `<text class="${cls}" data-room="${t.id}" data-cy="${f2(base - 0.33)}" x="${x}" y="${f2(base)}">${body}</text>`;
};
const sx = VIEW.x + 1.5, sy = VIEW.y + VIEW.h - 1.6; // scale bar, 10 ft, bottom left
const scale = `<g class="rp-scale"><path class="rp-line" d="M${sx} ${sy}h10M${sx} ${sy - 0.35}v0.7M${sx + 5} ${sy - 0.25}v0.5M${sx + 10} ${sy - 0.35}v0.7"/>` +
  [[0, '0'], [5, '5'], [10, '10 ft']].map(([o, s]) => `<text class="rp-scale-label" x="${sx + o}" y="${f2(sy + 1.25)}">${s}</text>`).join('') + '</g>';
// North arrow, its own group (not inside .rp-scale, which the page hides on desktop). Drawn at the origin, about 3 ft tall plus the
// letter N (a path, so the page's text-to-label conversion leaves it alone), rotated NORTH_DEG about its centre.
const nx = sx + 16, ny = sy - 0.4;
const nr = NORTH_DEG * Math.PI / 180, nl = [nx + 3.05 * Math.sin(nr), ny - 3.05 * Math.cos(nr)]; // the N, upright, beyond the tip
const north = `<g class="rp-north"><g transform="translate(${f2(nx)} ${f2(ny)})${NORTH_DEG ? ` rotate(${NORTH_DEG})` : ''}">` +
  '<path class="rp-line" d="M1.2 0a1.2 1.2 0 1 0-2.4 0a1.2 1.2 0 1 0 2.4 0M0-1.9L-.7 1.1 0 .55"/><path class="rp-poche" d="M0-1.9L.7 1.1 0 .55z"/></g>' +
  `<path class="rp-line" d="M${f2(nl[0] - 0.4)} ${f2(nl[1] + 0.6)}v-1.2l.8 1.2v-1.2"/></g>`; // circle, half-filled arrow, N

const css = `.rp-tint{fill:var(--case-paper,#f8f7f3)}.rp-poche{fill:#1a1b12}.rp-wall,.rp-line,.rp-swing,.rp-fine,.rp-head{fill:none;stroke:#1a1b12;stroke-linecap:round;stroke-linejoin:round;vector-effect:non-scaling-stroke}` +
  `.rp-wall{stroke-width:.8px}.rp-line,.rp-swing{stroke-width:.8px}.rp-swing{opacity:.2}.rp-fine{stroke:#5a5d55;stroke-width:.55px}.rp-head{stroke:#5a5d55;stroke-width:.55px;stroke-dasharray:4 3}` +
  `.rp-demo,.rp-label.is-old{display:none}.rp-new .rp-poche{fill:#5f8a5c}.rp-new .rp-wall,.rp-new .rp-line,.rp-new .rp-swing,.rp-new .rp-fine,.rp-new .rp-head{stroke:#3f6a45}` +
  `.rp-label,.rp-scale-label{font-family:"Noto Sans",Arial,sans-serif;font-size:.95px;letter-spacing:.04px;fill:#5a5d55;text-anchor:middle}`;
const extra = EXTRA.map((r) => {
  const t = allTags.find((v) => v.id === r.tag);
  const [x, y] = t ? [+f2(t.at[0]), +f2(t.at[1] + t.h * 0.5)] : r.at;
  const cls = ['rp-label', r.when ? `is-${r.when}` : '', r.minor ? 'is-minor' : ''].filter(Boolean).join(' ');
  return `<text class="${cls}" data-room="${r.id}" data-cy="${f2(y - 0.33)}" x="${x}" y="${y}">${r.name}</text>`;
}).join('');
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}" width="${VIEW.w * 16}" height="${VIEW.h * 16}" class="rome-plan">` +
  `<title>${cfg.title}</title><style>${css}</style>` + (tint ? `<path class="rp-tint" fill-rule="evenodd" d="${tint}"/>` : '') +
  group('base') + group('demo') + group('new') + `<g class="rp-labels">${tags.map(label).join('')}${extra}</g>` + scale + north + '</svg>\n';
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, svg);
const kb = (s) => `${(s.length / 1024).toFixed(0)} KB`;
console.log(path.relative(process.cwd(), OUT), kb(svg), '| poché', Object.entries(poche).map(([k, v]) => `${k} ${kb(v)}`).join(', '),
  '| rooms', tags.map((t) => t.id).join(' '));
}

const which = process.argv[2] || 'all';
for (const k of Object.keys(FLOORS)) if (which === 'all' || which === k) build(k);
