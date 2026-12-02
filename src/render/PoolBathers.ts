import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { SPA_BASIN } from './meshes/buildings/spa';
import { POOL_BASIN } from './meshes/hotelLuxury';

/** What the view needs of one heated pool (a Thermal Spa or a Luxury Hotel): the real current occupancy of the attraction. */
export interface PoolView { id: number; type: 'spa' | 'luxuryHotel'; users: number; open: boolean }

/** Bathers drawn per pool at most (`holdTicks` = how long, in sim ticks of 6 game minutes, the recent peak keeps its bathers in the water: a visit is only 13 ticks and a real resort rarely has a spa full, so the instantaneous occupancy is 0 most frames) (spa / hotel) and over the whole map; `low` quality halves the cap. */
export const BATHERS = { perSpa: 8, perHotel: 6, total: 48, sitters: 2, holdTicks: 20 } as const;
const PALETTE = [0xe8b99a, 0xc98f6b, 0x8d5a3a, 0xf1d2b8, 0xd9453a, 0x4a90d9, 0xf2c14e, 0xffffff, 0xf06292, 0x5cb85c, 0x2a2a2e, 0xb5773f] as const;

/** The pool views of the real sim (what main.ts hands the renderer): a spa's own users, a hotel's pool users beyond its room slots. */
export function poolViews(attractions: { all(): ReadonlyArray<{ id: number; b: { type: string; active: boolean }; usersNow: number; open: boolean; capacity(): number; spec: { slots?: number } }> }): PoolView[] {
  return attractions.all().filter((a) => a.b.type === 'spa' || a.b.type === 'luxuryHotel')
    .map((a) => ({ id: a.id, type: a.b.type as 'spa' | 'luxuryHotel', users: a.b.type === 'spa' ? a.usersNow : Math.min(a.usersNow, Math.max(0, a.capacity() - (a.spec.slots ?? 0))), open: a.open && a.b.active }));
}

type Basin = { x0: number; x1: number; z0: number; z1: number; deck: number; water: number };
const BASINS: Record<PoolView['type'], Basin> = { spa: SPA_BASIN, luxuryHotel: POOL_BASIN };

/** Pure: how many bathers a pool shows. Follows the real occupancy, capped, zero when closed / empty. */
export function batherCount(v: Pick<PoolView, 'type' | 'users' | 'open'>, quality: 'low' | 'med' | 'high' = 'high'): number {
  if (!v.open || v.users <= 0) return 0;
  const cap = (v.type === 'spa' ? BATHERS.perSpa : BATHERS.perHotel) >> (quality === 'low' ? 1 : 0);
  return Math.min(v.users, cap);
}

const hash = (n: number): number => { let h = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

/** Pure, deterministic: building-local position of bather `i` of pool `id`: a jittered 4 x 2 lattice inset in the basin; in summer the first `sitters` bathers sit on the coping at the near edge. */
export function batherSpot(id: number, i: number, type: PoolView['type'], summer: boolean): { x: number; z: number; y: number; sit: boolean } {
  const b = BASINS[type], sit = summer && i < BATHERS.sitters;
  const inset = 0.22, w = b.x1 - b.x0 - 2 * inset, d = b.z1 - b.z0 - 2 * inset;
  if (sit) { const u = (i + 0.5) / BATHERS.sitters; return { x: b.x0 + inset + w * (0.2 + 0.6 * u), z: b.z1 + 0.1, y: b.deck, sit: true }; }
  const k = i - (summer ? BATHERS.sitters : 0), cx = k % 4, cz = Math.floor(k / 4) % 2, rot = Math.floor(hash(id) * 8);
  const col = (cx + rot) % 4;
  return { x: b.x0 + inset + w * ((col + 0.5 + (hash(id * 31 + i) - 0.5) * 0.5) / 4), z: b.z0 + inset + d * ((cz + 0.5 + (hash(id * 17 + i) - 0.5) * 0.5) / 2), y: b.water, sit: false };
}

/** Slow bob (world units) of bather `i`: pure in the tick. */
export const bob = (tick: number, seed: number): number => 0.012 * Math.sin((tick + seed * 37) / 22);

/**
 * Cosmetic bathers in the heated pools (view only, docs/spa.md): head + shoulders in the water, varied swim cap / hair / skin tones, a slow bob, two sitting on the pool edge
 * in summer. Their number follows the real occupancy of each pool (`batherCount`). ONE InstancedMesh = one draw call for every pool on the map, ~70 triangles each; a stock
 * Lambert material (instance colours), no noise, no time term in a shader. Reads the sim through `views()`, writes nothing.
 */
export class PoolBathers {
  readonly group = new THREE.Group();
  readonly mesh: THREE.InstancedMesh;
  far = false;
  summer = false;
  quality: 'low' | 'med' | 'high' = 'high';
  private recent = new Map<number, { v: number; t: number }>();
  private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private p = new THREE.Vector3(); private s = new THREE.Vector3(1, 1, 1);
  private col = new THREE.Color(); private up = new THREE.Vector3(0, 1, 0); private e = new THREE.Vector3();

  constructor(private views: () => Iterable<PoolView>, private groupOf: (id: number) => THREE.Object3D | undefined) {
    this.group.name = 'poolBathers';
    const shoulders = new THREE.CapsuleGeometry(0.05, 0.1, 2, 6); shoulders.rotateZ(Math.PI / 2); shoulders.scale(1, 0.8, 0.9); shoulders.translate(0, 0.04, 0);
    const head = new THREE.SphereGeometry(0.05, 7, 5); head.translate(0, 0.12, 0);
    const fig = mergeGeometries([shoulders, head].map((g) => (g.index ? g.toNonIndexed() : g)))!;
    this.mesh = new THREE.InstancedMesh(fig, new THREE.MeshLambertMaterial({ color: 0xffffff, name: 'poolBathers' }), BATHERS.total);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.mesh.frustumCulled = false; this.mesh.count = 0;
    this.mesh.setColorAt(0, this.col.set(PALETTE[0]!)); // allocates the colour buffer
    this.group.add(this.mesh);
  }

  get count(): number { return this.mesh.count; }

  /** The occupancy the pool shows: the peak of the last `holdTicks` (never less than the real occupancy). View only, nothing saved. */
  private held(id: number, users: number, tick: number): number {
    const e = this.recent.get(id);
    if (!e || users >= e.v || tick < e.t || tick - e.t >= BATHERS.holdTicks) { this.recent.set(id, { v: users, t: tick }); return users; }
    return e.v;
  }

  update(tick: number): void {
    this.group.visible = !this.far;
    if (this.far) { this.mesh.count = 0; return; }
    let n = 0;
    for (const v0 of this.views()) {
      const v = { ...v0, users: this.held(v0.id, v0.users, tick) };
      const g = this.groupOf(v.id), k = batherCount(v, this.quality);
      if (!g || k === 0) continue;
      const ry = g.rotation.y, c = Math.cos(ry), sn = Math.sin(ry);
      for (let i = 0; i < k && n < BATHERS.total; i++, n++) {
        const sp = batherSpot(v.id, i, v.type, this.summer);
        // building-local (x, z) -> world: the group is rotated about +y by `ry` (three: x' = x cos + z sin, z' = -x sin + z cos)
        const wx = g.position.x + sp.x * c + sp.z * sn, wz = g.position.z - sp.x * sn + sp.z * c;
        this.p.set(wx, g.position.y + sp.y + (sp.sit ? 0.0 : -0.045 + bob(tick, v.id + i)), wz);
        this.e.set(0, ry + (hash(v.id * 5 + i) - 0.5) * 1.2 + (sp.sit ? Math.PI : 0), 0);
        this.q.setFromAxisAngle(this.up, this.e.y);
        this.s.set(1.6, sp.sit ? 2.4 : 1.6, 1.6); // a little larger than life so heads read at the default zoom
        this.m.compose(this.p, this.q, this.s);
        this.mesh.setMatrixAt(n, this.m);
        this.mesh.setColorAt(n, this.col.set(PALETTE[Math.floor(hash(v.id * 131 + i * 7) * PALETTE.length)]!));
      }
    }
    this.mesh.count = n;
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }
}
