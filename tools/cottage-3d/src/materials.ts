/**
 * Shared material palette — created once, reused by every builder.
 *
 * Every material is a watercolour wash (see render/wash.ts): an abstract near-white neutral set,
 * given as multipliers on the paper (1 = bare paper), plus an ink-weight class that drives the outline hierarchy.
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
  wingRoof: WashMaterial;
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
  metal: WashMaterial;
}

/** The pass lays washes over a model base of #f7f7f5 (render/composite.ts); this turns a target sRGB colour into the wash that yields it. */
const MODEL_BASE = [0xf7, 0xf7, 0xf5];
const abs = (hex: string): string => {
  const c = parseInt(hex.slice(1), 16);
  const ch = [c >> 16, (c >> 8) & 255, c & 255].map((v, i) => Math.min(255, Math.round((v / MODEL_BASE[i]) * 255)));
  return '#' + ch.map((v) => v.toString(16).padStart(2, '0')).join('');
};

// Neutral daylight keeps the painted wood white even on the shaded elevations.
const paint = (hex: string): Pick<WashSpec, 'lit' | 'shade'> => {
  const c = parseInt(hex.slice(1), 16);
  const shade = [c >> 16, (c >> 8) & 255, c & 255]
    .map(v => Math.round(v * 0.82).toString(16).padStart(2, '0')).join('');
  return { lit: abs(hex), shade: abs('#' + shade) };
};

const SPECS: Record<keyof Materials, WashSpec> = {
  // Exterior colours follow the four rendered elevations.
  siding: { ...paint('#f5f3ef'), ink: 1.0, shadeRange: 0.85, detail: 'clapboard', shadowWeight: 0.7, poche: 0.5 },
  roof: { ...paint('#a89d94'), ink: 0.98, shadowWeight: 0.45, mottle: 0, detail: 'cedar' },
  wingRoof: { ...paint('#555655'), ink: 0.98, shadowWeight: 0.45, mottle: 0, detail: 'seams', period: 31.25 / 12 },
  concrete: { ...paint('#a09384'), ink: 0.93, poche: 0.2 },
  brick: { ...paint('#ad624b'), ink: 0.91, shadowWeight: 0.55, mottle: 0, detail: 'brick' },
  // Secondary detail: finer, lighter lines.
  trim: { ...paint('#f7f7f5'), ink: 0.56, shadowWeight: 0.7, shadeRange: 0.85 },
  railing: { lit: '#ffffff', shade: '#d3d2cf', ink: 0.54, shadowWeight: 0.5 },
  sash: { ...paint('#f7f7f5'), ink: 0.52, shadeRange: 0.85 },
  door: { ...paint('#b67540'), detail: 'oak', ink: 0.6, shadeRange: 0.7, shadowWeight: 0.25, mottle: 0 },
  doorRecess: { ...paint('#93562e'), detail: 'oak', ink: 0.6, shadeRange: 0.7, shadowWeight: 0.25, mottle: 0 },
  // Wall lanterns: dark painted metal, as in the front rendering.
  metal: { ...paint('#3b3a37'), ink: 0.62, shadeRange: 0.5, shadowWeight: 0.3, mottle: 0 },
  glass: { ...paint('#393c36'), detail: 'glass', ink: 0.42, shadeRange: 0.25, shadowWeight: 0, mottle: 0, castShadow: false },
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

function createMaterials(): Materials {
  const out = {} as Materials;
  for (const key of Object.keys(SPECS) as (keyof Materials)[]) {
    const m = new WashMaterial(SPECS[key]);
    m.name = key;
    if (key === 'roof' || key === 'wingRoof') m.side = DoubleSide; // the roof slabs are thin shells
    out[key] = m;
  }
  return out;
}

/** The one palette instance. */
export const materials: Materials = createMaterials();
