/**
 * Shared material palette — created once, reused by every builder.
 *
 * Every material is a watercolour wash (see render/wash.ts): an abstract near-white neutral set,
 * given as multipliers on the paper (1 = bare paper), plus an ink-weight class that drives the outline hierarchy.
 * Material distinctions come from value and the ink hierarchy, not from realistic surfaces or hatch textures.
 */
import { DoubleSide } from 'three';
import { WashMaterial, type WashSpec } from './render/wash';

export interface Materials {
  siding: WashMaterial;
  trim: WashMaterial;
  sash: WashMaterial;
  glass: WashMaterial;
  door: WashMaterial;
  doorRecess: WashMaterial;
  brick: WashMaterial;
  roof: WashMaterial;
  interior: WashMaterial;
  floor: WashMaterial;
  concrete: WashMaterial;
  cabinet: WashMaterial;
  soapstone: WashMaterial;
  porcelain: WashMaterial;
  appliance: WashMaterial;
  wood: WashMaterial;
  ground: WashMaterial;
  railing: WashMaterial;
}

/** The pass lays washes over a model base of #f7f7f5 (render/composite.ts); this turns a target sRGB colour into the wash that yields it. */
const MODEL_BASE = [0xf7, 0xf7, 0xf5];
const abs = (hex: string): string => {
  const c = parseInt(hex.slice(1), 16);
  const ch = [c >> 16, (c >> 8) & 255, c & 255].map((v, i) => Math.min(255, Math.round((v / MODEL_BASE[i]) * 255)));
  return '#' + ch.map((v) => v.toString(16).padStart(2, '0')).join('');
};

const SPECS: Record<keyof Materials, WashSpec> = {
  // Abstract presentation palette: the model reads as a sophisticated white study model, not a picture of surface materials.
  // Warm near-white neutrals (to sit on the case page's warm paper) separated by value only; one sage-grey tint for
  // glass and door; contrast comes from the graphite line.
  // Primary architecture (ink >= 0.85): heavier outlines.
  siding: { lit: abs('#fdfdfb'), shade: abs('#d6d4d0'), ink: 1.0, shadeRange: 0.55, detail: 'clapboard', shadowWeight: 0.7, poche: 0.5 },
  roof: { lit: abs('#58595d'), shade: abs('#404145'), ink: 0.98, shadowWeight: 0.45, mottle: 0, detail: 'seams', period: 31.25 / 12 },
  concrete: { lit: abs('#d2d3d5'), shade: abs('#b4b5b8'), ink: 0.93, poche: 0.2 },
  brick: { lit: abs('#c3c6c9'), shade: abs('#a6a9ad'), ink: 0.91, shadowWeight: 0.55, mottle: 0 },
  // Secondary detail: finer, lighter lines.
  trim: { lit: abs('#ffffff'), shade: abs('#e6e6e4'), ink: 0.56, shadowWeight: 0.7 },
  railing: { lit: '#ffffff', shade: '#ebe8e2', ink: 0.54, shadowWeight: 0.5 },
  sash: { lit: abs('#ffffff'), shade: abs('#e4e4e2'), ink: 0.52 },
  // Front door: unpainted basswood, flat and matte (no grain, no gloss): #d8b894 on lit faces, #c2a07b in the recessed panel fields and shade.
  door: { lit: abs('#d8b894'), shade: abs('#c2a07b'), ink: 0.6, shadeRange: 0.7, shadowWeight: 0.25, mottle: 0 },
  doorRecess: { lit: abs('#c2a07b'), shade: abs('#b39470'), ink: 0.6, shadeRange: 0.7, shadowWeight: 0.25, mottle: 0 },
  // Glass: a single soft sage-grey tint (the case page's green accent, much diluted), no strokes.
  glass: { lit: abs('#6f7375'), shade: abs('#5d6163'), ink: 0.42, shadeRange: 0.25, shadowWeight: 0, mottle: 0, castShadow: false },
  // Interiors (seen when the model is exploded or isolated).
  interior: { lit: '#fefbf5', shade: '#e8e6df', ink: 0.46, shadowWeight: 0.2, poche: 0.9 },
  floor: { lit: '#eceae3', shade: '#d8d6cf', ink: 0.47, shadowWeight: 0.2, mottle: 0.03 },
  wood: { lit: '#e3e1da', shade: '#cccac3', ink: 0.48 },
  cabinet: { lit: '#eeebe5', shade: '#d5d3cc', ink: 0.44 },
  soapstone: { lit: '#b0aea7', shade: '#9c9a93', ink: 0.43, shadeRange: 0.4 },
  porcelain: { lit: '#fffdf7', shade: '#eeebe5', ink: 0.41 },
  appliance: { lit: '#efede6', shade: '#d8d6cf', ink: 0.4 },
  // Pale wash that fades to bare paper (the terrain adds its own fade).
  ground: { lit: '#f4f2eb', shade: '#e2e0d9', ink: 0.3, shadeRange: 0, shadowWeight: 0.7, mottle: 0.06 },
};

// White paint (approved look B): a lower white point, a clear value step from siding up to trim, and stronger shading.
Object.assign(SPECS.siding, { lit: abs('#e2e2df'), shade: abs('#c4c4c1'), shadeRange: 0.85 });
Object.assign(SPECS.trim, { lit: abs('#f6f6f3'), shade: abs('#d4d4d0'), shadeRange: 0.85 });
Object.assign(SPECS.sash, { lit: abs('#f6f6f3'), shade: abs('#d4d4d0'), shadeRange: 0.85 });

function createMaterials(): Materials {
  const out = {} as Materials;
  for (const key of Object.keys(SPECS) as (keyof Materials)[]) {
    const m = new WashMaterial(SPECS[key]);
    m.name = key;
    if (key === 'roof') m.side = DoubleSide; // the roof slabs are thin shells
    out[key] = m;
  }
  return out;
}

/** The one palette instance. */
export const materials: Materials = createMaterials();
