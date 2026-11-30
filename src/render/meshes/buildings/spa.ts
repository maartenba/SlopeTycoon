import * as THREE from 'three';
import { C, PartBuilder, domeCap, frameWin, lampPost, railing, wallSlab } from '../common';

/** The spa basin, building-local (3 x 4 footprint, origin at the centre): x -1.0 .. 1.0, z 0.1 .. 1.6. Steam (BuildingDef.steam) rises from its centre. */
export const SPA_BASIN = { x0: -1.0, x1: 1.0, z0: 0.1, z1: 1.6, floor: 0.03, water: 0.065, deck: 0.1 } as const;

/** Rounded pool boulder (a low stone dome). */
function rock(b: PartBuilder, x: number, z: number, r: number, y0 = SPA_BASIN.deck): void { domeCap(b, x, y0, z, r, r * 0.8, C.grey, 'wood', 7, 3); }
/** Timber lounger with a towel (long axis along x). */
function lounger(b: PartBuilder, x: number, z: number, towel: number, ry = 0): void {
  b.box(x, SPA_BASIN.deck, z, 0.46, 0.05, 0.18, C.wood, 'wood', { ry });
  b.box(x + Math.cos(ry) * 0.1, SPA_BASIN.deck + 0.05, z - Math.sin(ry) * 0.1, 0.3, 0.02, 0.16, towel, 'roof', { ry });
}

/**
 * Thermal Spa (3 x 4, docs/spa.md): a timber bath house with a stone base, a glazed front and a gabled roof at the back (-z), and in front (+z, the door side) the
 * steaming POOL DECK: a stone deck round a recessed basin with boulders, loungers with towels, a timber privacy screen and lanterns (glass bulbs glow at night).
 * The water is a separate flat quad (`spaWaterGeometry`, added by BuildingMeshes) between the basin floor and the deck top, so no faces are coplanar. Under 2,500 triangles.
 */
export function spa(b: PartBuilder, w: number, h: number): void {
  const bw = 2.8, bd = 1.35, cz = -1.3, wallH = 0.86, fz = cz + bd / 2; // bath house z -1.975 .. -0.625
  b.box(0, 0, cz, bw, wallH, bd, C.wood);
  b.box(0, 0, cz, bw + 0.08, 0.16, bd + 0.08, C.stone, 'wood'); // stone base
  b.gable(0, wallH, cz, bd + 0.3, bw + 0.3, 0.46, C.roofBrown, true);
  b.box(0, wallH + 0.44, cz, bw + 0.34, 0.04, 0.05, C.dark, 'roof'); // ridge beam
  for (const sx of [-1, 1]) b.box(sx * bw / 2, 0.16, cz - bd / 2, 0.1, wallH - 0.16, 0.1, C.dark, 'wood'); // back corner posts
  // glazed front: three tall panes between timber posts, a door in the middle
  for (const x of [-0.95, 0.95]) { wallSlab(b, x, 0.28, fz, 's', 0.5, 0.52, 0.05, 0.015, C.glass); wallSlab(b, x, 0.28, fz, 's', 0.03, 0.52, 0.06, 0.03, C.white); }
  for (const x of [-0.5, 0.5, -1.4, 1.4]) wallSlab(b, x, 0.16, fz, 's', 0.08, 0.7, 0.07, 0.02, C.dark);
  b.box(0, 0, fz + 0.02, 0.4, 0.58, 0.05, C.cream); b.box(0, 0, fz + 0.045, 0.32, 0.52, 0.04, C.dark); b.box(0, 0, fz + 0.16, 0.5, 0.05, 0.22, C.grey); b.box(0.09, 0.24, fz + 0.07, 0.04, 0.04, 0.03, C.yellow); // door, step, handle
  b.sign('SPA', 0, 0.64, fz + 0.03, 0.62, 0.2, 0, '#2f5f4f', '#f6efd0');
  for (const z of [cz - 0.3, cz + 0.3]) { frameWin(b, -bw / 2, 0.36, z, 'w', 0.17, 0, C.white); frameWin(b, bw / 2, 0.36, z, 'e', 0.17, 0, C.white); }
  for (const x of [-0.8, 0.8]) wallSlab(b, x, 0.4, cz - bd / 2, 'n', 0.22, 0.26, 0.05, 0.015, C.glass); // back panes
  // chimney / vent stack for the boiler
  b.box(0.95, wallH + 0.2, cz - 0.1, 0.18, 0.5, 0.18, C.stone, 'wood'); b.box(0.95, wallH + 0.7, cz - 0.1, 0.24, 0.05, 0.24, C.dark, 'roof');
  // ---- pool deck: stone strips round the basin, basin floor, coping ----
  const P = SPA_BASIN, cx = (P.x0 + P.x1) / 2, pzc = (P.z0 + P.z1) / 2, dx0 = -1.42, dx1 = 1.42, dz0 = -0.56, dz1 = 1.92, dh = P.deck, deck = 0xd3cdbf;
  b.box(0, 0, (dz0 + P.z0) / 2, dx1 - dx0, dh, P.z0 - dz0, deck, 'wood'); // strip along the bath house
  b.box(0, 0, (P.z1 + dz1) / 2, dx1 - dx0, dh, dz1 - P.z1, deck, 'wood'); // front strip
  b.box((dx0 + P.x0) / 2, 0, pzc, P.x0 - dx0, dh, P.z1 - P.z0, deck, 'wood'); // west
  b.box((P.x1 + dx1) / 2, 0, pzc, dx1 - P.x1, dh, P.z1 - P.z0, deck, 'wood'); // east
  b.box(cx, 0, pzc, P.x1 - P.x0, P.floor, P.z1 - P.z0, 0x9fd3c9, 'wood'); // basin floor (pale green tiles)
  b.box(cx, dh, P.z0 - 0.04, P.x1 - P.x0 + 0.16, 0.025, 0.08, C.white, 'wood'); b.box(cx, dh, P.z1 + 0.04, P.x1 - P.x0 + 0.16, 0.025, 0.08, C.white, 'wood');
  b.box(P.x0 - 0.04, dh, pzc, 0.08, 0.025, P.z1 - P.z0, C.white, 'wood'); b.box(P.x1 + 0.04, dh, pzc, 0.08, 0.025, P.z1 - P.z0, C.white, 'wood');
  // boulders on the far rim and in the corners (the natural hot-spring look), loungers, a screen of timber slats on the east edge
  rock(b, -0.55, P.z0 - 0.12, 0.14); rock(b, -0.2, P.z0 - 0.1, 0.1); rock(b, 0.62, P.z0 - 0.12, 0.16); rock(b, 1.18, 0.55, 0.12); rock(b, -1.2, 1.4, 0.13);
  lounger(b, -0.6, 1.76, C.blue, Math.PI); lounger(b, 0.15, 1.76, C.red, Math.PI); lounger(b, 1.2, 1.1, C.blue, Math.PI / 2);
  for (let i = 0; i < 6; i++) b.box(1.38, dh, 0.1 + i * 0.28, 0.05, 0.42 + (i % 2) * 0.06, 0.16, C.dark, 'wood'); // privacy screen slats
  railing(b, dx0 + 0.04, dz1 - 0.04, dx1 - 0.2, dz1 - 0.04, dh, 0.16, C.dark, 7);
  for (const [x, z] of [[P.x0 - 0.06, P.z1 + 0.06], [P.x1 + 0.06, P.z1 + 0.06]] as const) lampPost(b, x, z, 0.4 + dh); // lanterns
  b.box(-1.2, dh, -0.2, 0.3, 0.12, 0.22, C.dark, 'wood'); // stack of towels on a bench
  b.box(-1.2, dh + 0.12, -0.2, 0.26, 0.05, 0.18, C.white, 'roof');
  void w; void h;
}

/**
 * The spa water: a flat grid at `SPA_BASIN.water`, lighter in the middle and deeper at the rim (static vertex colours: no noise, no time term, flicker-safe).
 * `mineral` = the Hot Spring Spa (a spring within reach): a milky turquoise-green with a warm ochre rim instead of the clear blue.
 */
export function spaWaterGeometry(mineral = false): THREE.BufferGeometry {
  const P = SPA_BASIN, nx = 8, nz = 4, pos: number[] = [], col: number[] = [];
  const vtx = (i: number, j: number): void => {
    const u = i / nx, v = j / nz, x = P.x0 + (P.x1 - P.x0) * u, z = P.z0 + (P.z1 - P.z0) * v;
    const e = Math.min(Math.min(u, 1 - u) * (P.x1 - P.x0), Math.min(v, 1 - v) * (P.z1 - P.z0)), k = Math.min(1, e / 0.4);
    pos.push(x, P.water, z);
    if (mineral) col.push(0.36 + 0.2 * k, 0.62 + 0.22 * k, 0.5 + 0.22 * k); else col.push(0.13 + 0.3 * k, 0.55 + 0.32 * k, 0.74 + 0.2 * k);
  };
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { vtx(i, j); vtx(i, j + 1); vtx(i + 1, j); vtx(i + 1, j); vtx(i, j + 1); vtx(i + 1, j + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}
