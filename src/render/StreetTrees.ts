import * as THREE from 'three';
import { autumnPhase } from './FallingLeaves';

/**
 * Autumn village street trees (0.12.2, render only): a few deciduous trees beside the village's roads and footpaths, in autumn colours, shown only while the leaves are turning.
 * Decor: no sim state, no occupancy (a building placed on the spot simply makes the tree skip it at the next rebuild), deterministic (a hash of the tile). ONE merged mesh = 1 draw call.
 */
export interface StreetTreeEnv {
  size: number;
  /** NetKind per tile (1 path, 2 road, 3 rail). */
  kind: ArrayLike<number>;
  /** Tile is taken by anything (a building, a network, a piste layer). */
  blocked: (i: number) => boolean;
  isWater: (i: number) => boolean;
  /** Surface height at a world position. */
  height: (x: number, z: number) => number;
}
export interface StreetTree { x: number; z: number; scale: number; hue: number }

export const STREET_TREES = { radius: 16, max: 22, spacing: 3.2, chance: 0.34 } as const;
const h2 = (a: number, b: number): number => { let h = Math.imul(a, 73856093) ^ Math.imul(b, 19349663); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

/** Pure layout: the road / path tiles within `radius` of (cx, cz) pick a free side tile with a stable hash; trees keep `spacing` apart; at most `max`, nearest the village first. */
export function layoutStreetTrees(env: StreetTreeEnv, cx: number, cz: number, radius: number = STREET_TREES.radius): StreetTree[] {
  const N = env.size, out: StreetTree[] = [];
  const x0 = Math.max(1, Math.floor(cx - radius)), x1 = Math.min(N - 2, Math.ceil(cx + radius)), y0 = Math.max(1, Math.floor(cz - radius)), y1 = Math.min(N - 2, Math.ceil(cz + radius));
  const cands: Array<{ x: number; z: number; d: number; r: number }> = [];
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const k = env.kind[y * N + x]!;
    if (k !== 1 && k !== 2) continue;
    if (h2(x, y) > STREET_TREES.chance) continue;
    const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cz);
    if (d > radius) continue;
    const side = Math.floor(h2(y, x) * 4);
    for (let s = 0; s < 4; s++) {
      const [dx, dy] = ([[1, 0], [0, 1], [-1, 0], [0, -1]] as const)[(side + s) % 4]!;
      const tx = x + dx, ty = y + dy, ti = ty * N + tx;
      if (tx < 1 || ty < 1 || tx >= N - 1 || ty >= N - 1 || env.blocked(ti) || env.isWater(ti)) continue;
      // keep the tree's own tile clear of every neighbour road too (a tree between two parallel roads would block both): the other three neighbours of the TREE tile must not be a network tile
      let nets = 0; for (const [ex, ey] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) if ((env.kind[(ty + ey) * N + tx + ex] ?? 0) !== 0) nets++;
      if (nets > 1) continue;
      cands.push({ x: tx + 0.5 + (h2(tx, ty + 3) - 0.5) * 0.3, z: ty + 0.5 + (h2(tx + 5, ty) - 0.5) * 0.3, d, r: h2(tx + 11, ty + 17) });
      break;
    }
  }
  cands.sort((a, b) => a.d - b.d || a.x - b.x || a.z - b.z);
  for (const c of cands) {
    if (out.length >= STREET_TREES.max) break;
    if (out.some((o) => Math.hypot(o.x - c.x, o.z - c.z) < STREET_TREES.spacing)) continue;
    out.push({ x: c.x, z: c.z, scale: 0.85 + c.r * 0.35, hue: Math.floor(c.r * 3) });
  }
  return out;
}

const PALETTE = [0xe0a21f, 0xd2691e, 0xb8401c].map((h) => new THREE.Color(h));
const TRUNK = new THREE.Color(0x5b4030);

function treeParts(t: StreetTree, y: number): THREE.BufferGeometry[] {
  const trunk = new THREE.CylinderGeometry(0.035 * t.scale, 0.055 * t.scale, 0.55 * t.scale, 5, 1).toNonIndexed();
  trunk.translate(t.x, y + 0.275 * t.scale, t.z);
  const crown = new THREE.IcosahedronGeometry(0.34 * t.scale, 1);
  crown.scale(1, 0.9, 1); crown.rotateY(t.x * 7.3); crown.translate(t.x, y + 0.78 * t.scale, t.z);
  const out: THREE.BufferGeometry[] = [];
  for (const [g, c] of [[trunk, TRUNK], [crown, PALETTE[t.hue % 3]!]] as const) {
    g.deleteAttribute('uv');
    const n = g.getAttribute('position').count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); out.push(g);
  }
  return out;
}

/** The view: one mesh, rebuilt when the key changes (network / building version), shown from early October to mid-November (`autumnPhase`). */
export class StreetTreesView {
  readonly group = new THREE.Group();
  private mesh: THREE.Mesh;
  private key = '';
  tris = 0;
  count = 0;
  constructor(private env: StreetTreeEnv) {
    this.mesh = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshLambertMaterial({ vertexColors: true, name: 'streetTrees' }));
    this.mesh.frustumCulled = false; this.mesh.userData.noShadow = false; this.mesh.castShadow = true;
    this.group.add(this.mesh); this.group.name = 'street-trees'; this.group.visible = false;
  }
  /** `key` changes when the roads, paths or buildings change; (cx, cz) = the village centre. `seasonT` = year position 0..1. Call every ~1.5 s (cheap when the key is unchanged). */
  update(key: string, cx: number, cz: number, seasonT: number, enabled = true): void {
    const ph = autumnPhase(seasonT), on = enabled && ph >= 0.05 && ph <= 0.55; // 1 Oct .. mid-November: the leaves are turning, the first snow has not covered them
    this.group.visible = on && this.count > 0;
    if (!on) return;
    if (key === this.key) return;
    this.key = key;
    const trees = layoutStreetTrees(this.env, cx, cz);
    this.count = trees.length;
    const parts: THREE.BufferGeometry[] = [];
    for (const t of trees) { const y = this.env.height(t.x, t.z); for (const g of treeParts(t, y)) parts.push(g); }
    this.mesh.geometry.dispose();
    this.mesh.geometry = parts.length ? merge(parts) : new THREE.BufferGeometry();
    for (const p of parts) p.dispose();
    this.tris = parts.reduce((s, g) => s + g.getAttribute('position').count / 3, 0);
    this.group.visible = this.count > 0;
  }
  dispose(): void { this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}

function merge(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  let n = 0; for (const p of parts) n += p.getAttribute('position').count;
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3); let o = 0;
  for (const p of parts) { pos.set(p.getAttribute('position').array as Float32Array, o * 3); col.set(p.getAttribute('color').array as Float32Array, o * 3); o += p.getAttribute('position').count; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  return g;
}
