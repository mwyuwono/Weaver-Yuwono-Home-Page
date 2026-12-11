/**
 * House — assembles all builders into one THREE.Group per level plus the
 * static site. Each level group is then flattened: every mesh in it is merged
 * per material and given its OWN clone of each material, so the explode
 * controller can fade one level without touching the others (only the cheap material objects are duplicated).
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { HouseData, Level, LevelId } from '../data/schema';
import { materials as m } from '../materials';
import { LINES_ENABLED, buildTierLines, dedupeTierSegments, type LineTierName, type TierSegments } from '../render/lines';
import { classifyEdge, lineExtraction, PlaneIndex, type LineData } from '../render/edgeClassify';
import type { BakedTier, LineSets } from '../render/bakedLines';
import { IN } from '../units';
import { WashMaterial } from '../render/wash';
import { planToScene } from '../units';
import { buildChimneySlice } from '../builders/ChimneyBuilder';
import { buildDoors } from '../builders/DoorBuilder';
import { buildFixtures } from '../builders/FixtureBuilder';
import { buildFloor } from '../builders/FloorBuilder';
import { buildGableInfill, buildMainRoof, buildWingRoof } from '../builders/RoofBuilder';
import { buildPorch } from '../builders/PorchBuilder';
import { buildSite } from '../builders/SiteBuilder';
import { buildTerrain, type Grade } from '../builders/TerrainBuilder';
import { buildCornerPilasters, buildDormerTrim, buildEntablature, buildWaterTable, buildWingCornice } from '../builders/TrimBuilder';
import { buildStairs, soffitY, stairwellHole } from '../builders/StairBuilder';
import { dormerProfile, roofProfile } from '../builders/roofProfile';
import { buildWalls, type TopFn } from '../builders/WallBuilder';
import { buildWindows } from '../builders/WindowBuilder';

export type LevelKey = LevelId | 'roof';


/**
 * Merge all meshes under `parts` by material into a fresh group with
 * per-group material clones. Vector linework (LineSegments2, a Mesh
 * subclass) is carried over untouched with its own per-group material clone,
 * so the explode controller fades lines together with their level.
 */
function flatten(name: string, parts: (THREE.Object3D | null)[]): THREE.Group {
  const byMaterial = new Map<THREE.Material, THREE.BufferGeometry[]>();
  const lineData: LineData = { candidates: [], tris: [] };
  for (const part of parts) {
    part?.traverse((o) => {
      const ld = o.userData.lineData as LineData | undefined;
      if (ld) {
        for (const c of ld.candidates) lineData.candidates.push(c);
        for (const v of ld.tris) lineData.tris.push(v);
      }
      if (!(o instanceof THREE.Mesh)) return;
      const list = byMaterial.get(o.material) ?? [];
      list.push(o.geometry);
      byMaterial.set(o.material, list);
    });
  }
  const group = new THREE.Group();
  group.name = name;
  for (const [mat, geos] of byMaterial) {
    const merged = mergeGeometries(geos, false);
    geos.forEach((g) => g.dispose());
    if (!merged) continue;
    const mesh = new THREE.Mesh(merged, mat.clone());
    mesh.castShadow = !(mat instanceof WashMaterial) || mat.castsShadow;
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  group.userData.lineData = lineData;
  return group;
}

/**
 * Turn every group's candidate edges into drawing lines (see render/edgeClassify): joints covered flush by the same
 * group are dropped, joints covered only by another group become join lines (shown once floors separate).
 * Returns the merged segments per group and tier; this is the work that is baked at build time.
 */
function classifyLinework(groups: THREE.Group[]): LineSets {
  const own = groups.map((g) => (g.userData.lineData as LineData | undefined) ?? { candidates: [], tris: [] });
  const indices = own.map((ld) => new PlaneIndex([ld.tris]));
  const sets: LineSets = {};
  groups.forEach((group, gi) => {
    const tiers: Record<LineTierName, TierSegments> = {
      primary: { positions: [], sizes: [], joins: [] },
      secondary: { positions: [], sizes: [], joins: [] },
      hairline: { positions: [], sizes: [], joins: [] },
    };
    const others = indices.filter((_, j) => j !== gi);
    const at = (c: { a: number[]; b: number[] }, t: number, k: number): number => (c.a[k] + (c.b[k] - c.a[k]) * t) * IN;
    for (const c of own[gi].candidates) {
      for (const [t0, t1, state] of classifyEdge(c, indices[gi], others)) {
        if (state === 0 || t1 - t0 < 1e-3) continue;
        const seg = tiers[c.tier];
        seg.positions.push(at(c, t0, 0), at(c, t0, 1), at(c, t0, 2), at(c, t1, 0), at(c, t1, 1), at(c, t1, 2));
        seg.sizes.push(c.sizeIn);
        seg.joins.push(state === 1 ? 1 : 0);
      }
    }
    sets[group.name] = {};
    for (const tier of Object.keys(tiers) as LineTierName[]) {
      dedupeTierSegments(tiers[tier]);
      if (tiers[tier].sizes.length > 0) sets[group.name][tier] = tiers[tier];
    }
    delete group.userData.lineData;
  });
  return sets;
}

/** Add a fat-line object per tier to each group; returns the segment total. */
function attachLinework(groups: THREE.Group[], sets: LineSets): number {
  let total = 0;
  if (!LINES_ENABLED) return total;
  for (const group of groups) {
    for (const [tier, seg] of Object.entries(sets[group.name] ?? {}) as [LineTierName, BakedTier][]) {
      const lines = buildTierLines(seg, tier);
      if (!lines) continue;
      lines.castShadow = false;
      lines.receiveShadow = false;
      group.add(lines);
      total += seg.sizes.length;
    }
  }
  return total;
}

export interface HouseOptions {
  /** Line sets baked at build time. When given, edge extraction and classification are skipped entirely. */
  baked?: LineSets;
  /** Receives the freshly classified line sets (runtime classification only); used by the build-time bake. */
  onLineSets?: (sets: LineSets) => void;
}

export class House {
  /** Parent of everything; add this to the scene. */
  readonly root = new THREE.Group();
  /** Independently movable groups: basement, first, second, roof. */
  readonly levels = new Map<LevelKey, THREE.Group>();
  /** Terrain, retaining walls, steps, fence — static while assembled; the explode controller sinks it away. */
  readonly site: THREE.Group;
  /** Grade height function (inches) used by the terrain and by the camera ground clamp. */
  readonly grade: Grade;
  /** Assembled-position bounds per level group (scene feet). */
  readonly bounds = new Map<LevelKey, THREE.Box3>();
  /** Total vector-linework segments across every level group. */
  readonly lineSegments: number;

  constructor(data: HouseData, options: HouseOptions = {}) {
    lineExtraction.enabled = !options.baked; // baked lines: builders skip edge extraction
    const byId = new Map<LevelId, Level>(data.levels.map((l) => [l.id, l]));
    const first = byId.get('first');
    const second = byId.get('second');
    const secondTop = second ? second.floorY + second.ceilingHeight : Infinity;
    const chimney = data.chimney;

    // Second-floor ceiling: the roof's top surface less the rafter depth, flat at the ceiling height. Inside the dormer's
    // width the dormer roof takes over behind its join with the main slope.
    const rm = data.roof.main, rd = rm.rearDormer;
    const main = roofProfile(rm), dormer = dormerProfile(rm);
    const ceilingAt = (level: Level) => (x: number, z: number): number => {
      const flat = level.floorY + level.ceilingHeight;
      if (level.id !== 'second') return flat;
      const inDormer = dormer && rd && z < rd.zJoin && x > rd.xMin && x < rd.xMax;
      return Math.min(flat, (inDormer ? Math.max(dormer.top(z), main.top(z)) : main.top(z)) - rm.ceilingDrop);
    };

    const flights = data.levels.flatMap((l) => l.stairs);

    for (const level of data.levels) {
      // A flight arriving at this floor opens a stairwell hole in it.
      const holes = flights.filter((s) => Math.abs(s.topY - level.floorY) < 1).map(stairwellHole);
      const ceiling = ceilingAt(level);
      // Partition tops: the ceiling, or the soffit of the flight a piece stands under.
      const topAt: TopFn = (x, z, wall) => (wall?.under === 'stair' ? Math.min(ceiling(x, z), ...level.stairs.map((s) => soffitY(s, x, z) - 0.5)) : ceiling(x, z));
      const parts: (THREE.Object3D | null)[] = [
        buildFloor(level, m, holes), buildWalls(level, m, topAt), buildWindows(level, m, data.trim.casing), buildDoors(level, m, data.trim),
        buildStairs(level, m, flights), buildFixtures(level, m),
      ];
      if (level.id !== 'basement') parts.push(buildCornerPilasters(data, level, m));
      if (level.id === 'first') parts.push(buildWaterTable(data, m), buildPorch(data, m));
      if (level.id === 'second') parts.push(buildEntablature(data, m), buildGableInfill(data, m));
      // Chimney slice that passes through this level, from its slab up to the next level's slab.
      const top = level.id === 'basement' ? (first?.floorY ?? 0) : level.id === 'first' ? (second?.floorY ?? secondTop) : secondTop;
      const bottom = level.id === 'basement' ? -Infinity : level.floorY;
      parts.push(buildChimneySlice(chimney, bottom, top, m));
      this.levels.set(level.id, flatten(level.id, parts));
    }

    this.levels.set('roof', flatten('roof', [
      buildMainRoof(data, m),
      buildDormerTrim(data, m),
      // The wing's hip roof and its cornice lift off with the main roof, so the kitchen under it can be seen.
      buildWingRoof(data, m), buildWingCornice(data, m),
      buildChimneySlice(chimney, secondTop, Infinity, m),
    ]));

    const siteStructures = flatten('site-structures', [buildSite(data, m)]);
    const lineGroups = [...this.levels.values(), siteStructures];
    const sets = options.baked ?? classifyLinework(lineGroups);
    if (!options.baked) options.onLineSets?.(sets);
    lineExtraction.enabled = true;
    this.lineSegments = attachLinework(lineGroups, sets);
    for (const [key, group] of this.levels) {
      this.root.add(group);
      this.bounds.set(key, new THREE.Box3().setFromObject(group));
    }
    const terrain = buildTerrain(data, m, planToScene([(data.roof.main.xMin + data.roof.main.xMax) / 2, (data.roof.main.zFront + data.roof.main.zRear) / 2]));
    this.grade = terrain.grade;
    this.site = new THREE.Group();
    this.site.name = 'site';
    this.site.add(terrain.mesh, siteStructures);
    this.root.add(this.site);
    const r = data.roof.main;
    this.center = planToScene([(r.xMin + r.xMax) / 2, (r.zFront + r.zRear) / 2]);
  }

  /** Plan centre of the main block at Y = 0, in scene feet (light and camera anchor). */
  readonly center: THREE.Vector3;
}
