/**
 * Clay view (dev tool, loaded only for `?clay=<camera>`): the Rome-rear review look. Every wash becomes an off-white
 * PBR clay (grey glazing, dark lanterns, brick a shade darker than the siding), with soft sun shadows, a hemisphere and
 * room environment fill, ACES tone mapping and thin ink edges. Cameras are named (CAMERAS, house inches) so every
 * review round renders the same views; qa/clay.mjs renders them all, writes a contact sheet and the review PDF, and
 * calls window.__cottageGlb() to export the clay model as a GLB (metres) for rendering references.
 */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import type { House } from '../model/House';
import { IN } from '../units';

type V3 = [number, number, number];
/** A named review camera. Positions and targets are house inches (x right along the front, y up from the first subfloor, z toward the street). */
export interface ClayCamera {
  title: string;
  pos: V3;
  target: V3;
  /** Perspective vertical field of view (degrees); omitted for orthographic elevations. */
  fov?: number;
  /** Orthographic: the view looks along this horizontal direction, framed to the house. */
  ortho?: 'front' | 'rear' | 'left' | 'right';
}

/** Grade at the front door is Y = -23.5"; eye height 5'-3" above it is Y ≈ 40. */
const EYE = 40;
export const CAMERAS: Record<string, ClayCamera> = {
  'front-elevation': { title: 'Front elevation (orthographic; A-201)', pos: [0, 0, 0], target: [0, 0, 0], ortho: 'front' },
  'left-elevation': { title: 'Left side elevation, chimney (orthographic; A-202)', pos: [0, 0, 0], target: [0, 0, 0], ortho: 'left' },
  'rear-elevation': { title: 'Rear elevation (orthographic; A-202)', pos: [0, 0, 0], target: [0, 0, 0], ortho: 'rear' },
  'right-elevation': { title: 'Right side elevation (orthographic; A-201)', pos: [0, 0, 0], target: [0, 0, 0], ortho: 'right' },
  'approach': { title: 'Approach from the front left, eye level', pos: [-290, EYE, 560], target: [204, 105, -140], fov: 38 },
  'street-right': { title: 'From the street, front right, eye level', pos: [700, EYE, 470], target: [204, 105, -150], fov: 38 },
  'entry': { title: 'Front entry: four-panel door, surround and lanterns (A-501)', pos: [204, 52, 250], target: [204, 58, 0], fov: 35 },
  'chimney-gable': { title: 'Chimney and left gable: breast, shoulders, returns', pos: [-360, 70, 120], target: [-12, 160, -157], fov: 40 },
  'corner-cornice': { title: 'Front left corner: pilaster capital, entablature and gable return', pos: [-190, 215, 230], target: [30, 160, -30], fov: 30 },
  'rear-left': { title: 'Rear left: wing, porch and stair, shed dormer', pos: [-330, 70, -830], target: [180, 70, -330], fov: 40 },
  'rear-right': { title: 'Rear right: walk-out, fenced storage, retaining wall', pos: [760, 40, -820], target: [230, 40, -330], fov: 40 },
  'aerial': { title: 'Aerial from the front left', pos: [-560, 820, 760], target: [204, 60, -200], fov: 20 },
};

const ORTHO_DIR: Record<NonNullable<ClayCamera['ortho']>, V3> = { front: [0, 0, 1], rear: [0, 0, -1], left: [-1, 0, 0], right: [1, 0, 0] };

/** Clay colours by wash material name (sRGB). Anything unlisted is the base clay. */
const CLAY: Record<string, { color: string; roughness?: number; metalness?: number }> = {
  glass: { color: '#5d6266', roughness: 0.15, metalness: 0.2 },
  metal: { color: '#3a3936', roughness: 0.5, metalness: 0.4 },
  brick: { color: '#d9d1c7' },
  roof: { color: '#cfcfcb' },
  wingRoof: { color: '#cfcfcb' },
  concrete: { color: '#d6d4cf' },
  door: { color: '#e4dccf' },
  doorRecess: { color: '#ddd4c6' },
  ground: { color: '#f1f0ec', roughness: 1 },
};
const BASE_CLAY = '#efede8';

function clayMaterials(house: House): void {
  const cache = new Map<string, THREE.MeshStandardMaterial>();
  const pick = (name: string): THREE.MeshStandardMaterial => {
    let m = cache.get(name);
    if (!m) {
      const c = CLAY[name] ?? { color: BASE_CLAY };
      m = new THREE.MeshStandardMaterial({ color: c.color, roughness: c.roughness ?? 0.85, metalness: c.metalness ?? 0, side: name === 'roof' || name === 'wingRoof' ? THREE.DoubleSide : THREE.FrontSide });
      m.name = `clay-${name}`;
      cache.set(name, m);
    }
    return m;
  };
  house.root.traverse((o) => {
    if ((o as { isLineSegments2?: boolean }).isLineSegments2 === true) { o.visible = false; return; }
    if (!(o instanceof THREE.Mesh)) return;
    const name = (Array.isArray(o.material) ? o.material[0] : o.material)?.name ?? '';
    o.material = pick(name);
    o.castShadow = name !== 'glass' && name !== 'ground';
    o.receiveShadow = true;
  });
}

/**
 * Thin ink edges on creases, as in the Rome clay renders. Not on the siding (its wall pieces butt at every opening and
 * floor line, which a clapboard wall does not show; its corners and edges are covered by pilasters, casings and trim),
 * nor on interiors, glass or ground.
 */
function addEdges(house: House): void {
  const ink = new THREE.LineBasicMaterial({ color: 0x4a4844, transparent: true, opacity: 0.45 });
  const meshes: THREE.Mesh[] = [];
  house.root.traverse((o) => { if (o instanceof THREE.Mesh && !/glass|ground|siding|interior|floor/.test((o.material as THREE.Material).name)) meshes.push(o); });
  for (const m of meshes) {
    const e = new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry, 25), ink);
    e.name = 'clay-edges';
    m.add(e);
  }
}

function lights(scene: THREE.Scene, renderer: THREE.WebGLRenderer, centre: THREE.Vector3): void {
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.35;
  scene.add(new THREE.HemisphereLight('#eef3f8', '#8a8478', 1.15));
  const sun = new THREE.DirectionalLight('#fff4e2', 2.4);
  sun.position.copy(centre).add(new THREE.Vector3(38, 60, 52)); // high on the front left, so the front reads lit and the chimney side models
  sun.target.position.copy(centre);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  const c = sun.shadow.camera;
  c.left = c.bottom = -50; c.right = c.top = 50; c.near = 10; c.far = 240;
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  scene.add(sun, sun.target);
}

/** Box of the house without the site (terrain, walls, stoop): what an elevation frames. */
function buildingBox(house: House): THREE.Box3 {
  const box = new THREE.Box3();
  for (const child of house.root.children) if (child !== house.site) box.expandByObject(child);
  return box;
}

/** Set up the clay scene and return the camera for `name` (null if unknown). */
export function applyClayView(scene: THREE.Scene, renderer: THREE.WebGLRenderer, house: House, name: string, size: { w: number; h: number }): THREE.Camera | null {
  const spec = CAMERAS[name];
  if (!spec) return null;
  document.body.classList.add('qa'); // style.css hides the page chrome
  scene.background = new THREE.Color('#ffffff');
  scene.fog = null;
  scene.children.filter((c) => c instanceof THREE.Light).forEach((l) => scene.remove(l)); // drop the wash sun
  renderer.setClearColor(0xffffff, 1);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  clayMaterials(house);
  const box = buildingBox(house);
  const centre = box.getCenter(new THREE.Vector3());
  lights(scene, renderer, centre);
  addEdges(house);

  const aspect = size.w / Math.max(size.h, 1);
  if (spec.ortho) {
    const d = new THREE.Vector3(...ORTHO_DIR[spec.ortho]);
    const across = Math.abs(d.x) > 0 ? box.max.z - box.min.z : box.max.x - box.min.x;
    const up = box.max.y - box.min.y;
    const half = Math.max(up / 2, across / 2 / aspect) * 1.08;
    const cam = new THREE.OrthographicCamera(-half * aspect, half * aspect, half, -half, 1, 600);
    cam.position.copy(centre).addScaledVector(d, 200);
    cam.lookAt(centre);
    cam.updateProjectionMatrix();
    return cam;
  }
  const cam = new THREE.PerspectiveCamera(spec.fov ?? 40, aspect, 0.5, 2000);
  cam.position.set(spec.pos[0] * IN, spec.pos[1] * IN, spec.pos[2] * IN);
  cam.lookAt(spec.target[0] * IN, spec.target[1] * IN, spec.target[2] * IN);
  cam.updateProjectionMatrix();
  return cam;
}

/** The clay model as a binary glTF in metres (edges left out), base64 for the headless harness. */
export async function exportClayGlb(house: House): Promise<string> {
  const edges: THREE.Object3D[] = [];
  house.root.traverse((o) => { if (o.name === 'clay-edges') edges.push(o); });
  edges.forEach((e) => { e.visible = false; });
  const wrap = new THREE.Group();
  wrap.name = 'FridayCottage';
  wrap.scale.setScalar(0.3048); // scene feet → metres
  const parent = house.root.parent;
  wrap.add(house.root);
  const buf = await new GLTFExporter().parseAsync(wrap, { binary: true, onlyVisible: true }) as ArrayBuffer;
  parent?.add(house.root);
  edges.forEach((e) => { e.visible = true; });
  let s = '';
  const bytes = new Uint8Array(buf);
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}
