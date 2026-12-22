import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { TUBING_CARPET_X, TUBING_LANE_X, tubingRun } from './meshes/buildings/tubingPark';

/** What the view needs of one Snow Tubing Park: the real current occupancy of the attraction. */
export interface TubingView { id: number; users: number; open: boolean; h: number }

/** `perPark` tubes at most per park (3 lanes x 4), `total` for the map, `holdTicks` = how long the recent peak keeps its tubes on the slope (a session is 10 ticks; same lesson as the pool bathers), `cycle` = ticks for one lap (slide down + carpet back up), `slide` = the share of the lap spent sliding. */
export const TUBES = { perPark: 12, total: 36, holdTicks: 20, cycle: 3.4, slide: 0.62 } as const;
const TUBE_COLOURS = [0xd9453a, 0x4a90d9, 0xf2c14e, 0x5cb85c, 0xf06292, 0xf08a24] as const;
const RIDER_COLOURS = [0xe8b99a, 0xc98f6b, 0xd9453a, 0x4a90d9, 0xf2c14e, 0xffffff, 0xf06292, 0x5cb85c, 0x2a2a2e, 0xb5773f] as const;

/** The tubing views of the real sim (what main.ts hands the renderer): every attraction with the tubing spec; `h` is the footprint length along the lanes. */
export function tubingViews(attractions: { all(): ReadonlyArray<{ id: number; b: { type: string; active: boolean; w: number; h: number }; usersNow: number; open: boolean; spec: { tubing?: boolean } }> }): TubingView[] {
  return attractions.all().filter((a) => a.spec.tubing).map((a) => ({ id: a.id, users: a.usersNow, open: a.open && a.b.active, h: Math.max(a.b.w, a.b.h) }));
}

/** Pure: how many tubes a park shows. Follows the real occupancy, capped, zero when closed / empty. */
export function tubeCount(v: Pick<TubingView, 'users' | 'open'>, quality: 'low' | 'med' | 'high' = 'high'): number {
  if (!v.open || v.users <= 0) return 0;
  return Math.min(v.users, TUBES.perPark >> (quality === 'low' ? 1 : 0));
}

const hash = (n: number): number => { let h = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

/**
 * Pure, deterministic: building-local position of tube `i` of park `id` at (fractional) tick `t`. Each tube cycles: it accelerates down its lane (ease-in, the first `slide` of the lap), then rides the carpet
 * back to the top. Tubes are spread over the three lanes and staggered in time so the slope never looks synchronised. `h` = the footprint length (8).
 */
export function tubeSpot(id: number, i: number, t: number, h: number): { x: number; y: number; z: number; spin: number; belt: boolean; u: number } {
  const { top, bottom } = tubingRun(h), lane = i % 3, slot = Math.floor(i / 3);
  const phase = (((t / TUBES.cycle + slot / 4 + lane / 12 + hash(id * 7 + i) * 0.08) % 1) + 1) % 1;
  if (phase < TUBES.slide) {
    const u = phase / TUBES.slide, e = u * u * (0.35 + 0.65 * u); // eased: slow at the top, fast at the bottom
    const sway = Math.sin((u + hash(i) * 6) * 5) * 0.06;
    return { x: TUBING_LANE_X[lane]! + sway, y: 0.2, z: top + (bottom - top) * e, spin: (u + hash(id + i)) * 2.2, belt: false, u };
  }
  const u = (phase - TUBES.slide) / (1 - TUBES.slide);
  return { x: TUBING_CARPET_X, y: 0.24, z: bottom + 0.3 - (bottom + 0.3 - top) * u, spin: hash(id + i) * 6.28, belt: true, u };
}

/**
 * Cosmetic tubes and riders on the Snow Tubing Parks' lanes and carpet (view only, docs/snow-tubing.md): coloured rings with a seated rider that slide down a lane and ride the carpet back up.
 * The number follows the real occupancy (`tubeCount`). TWO InstancedMeshes (tubes, riders) = two draw calls for every park on the map; stock Lambert materials with instance colours, no noise, no time
 * term in a shader (flicker-safe). Reads the sim through `views()`, writes nothing.
 */
export class TubingTubes {
  readonly group = new THREE.Group();
  readonly tubes: THREE.InstancedMesh;
  readonly riders: THREE.InstancedMesh;
  far = false;
  quality: 'low' | 'med' | 'high' = 'high';
  private recent = new Map<number, { v: number; t: number }>();
  private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private qs = new THREE.Quaternion(); private p = new THREE.Vector3(); private s = new THREE.Vector3(1, 1, 1);
  private col = new THREE.Color(); private up = new THREE.Vector3(0, 1, 0); private gq = new THREE.Quaternion();

  constructor(private views: () => Iterable<TubingView>, private groupOf: (id: number) => THREE.Object3D | undefined) {
    this.group.name = 'tubingTubes';
    const ring = new THREE.TorusGeometry(0.17, 0.065, 6, 12); ring.rotateX(Math.PI / 2); ring.translate(0, 0.065, 0);
    this.tubes = new THREE.InstancedMesh(ring, new THREE.MeshLambertMaterial({ color: 0xffffff, name: 'tubingTubes' }), TUBES.total);
    const body = new THREE.CapsuleGeometry(0.06, 0.09, 2, 6); body.scale(1, 0.9, 0.9); body.translate(0, 0.17, 0);
    const head = new THREE.SphereGeometry(0.05, 7, 5); head.translate(0, 0.3, 0);
    const fig = mergeGeometries([body, head].map((g) => (g.index ? g.toNonIndexed() : g)))!;
    this.riders = new THREE.InstancedMesh(fig, new THREE.MeshLambertMaterial({ color: 0xffffff, name: 'tubingRiders' }), TUBES.total);
    for (const mesh of [this.tubes, this.riders]) {
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.frustumCulled = false; mesh.count = 0;
      mesh.setColorAt(0, this.col.set(0xffffff)); // allocates the colour buffer
      this.group.add(mesh);
    }
  }

  get count(): number { return this.tubes.count; }

  /** The occupancy the park shows: the peak of the last `holdTicks` (never less than the real occupancy). View only, nothing saved. */
  private held(id: number, users: number, tick: number): number {
    const e = this.recent.get(id);
    if (!e || users >= e.v || tick < e.t || tick - e.t >= TUBES.holdTicks) { this.recent.set(id, { v: users, t: tick }); return users; }
    return e.v;
  }

  update(tick: number): void {
    this.group.visible = !this.far;
    if (this.far) { this.tubes.count = 0; this.riders.count = 0; return; }
    let n = 0;
    for (const v0 of this.views()) {
      const v = { ...v0, users: this.held(v0.id, v0.users, tick) };
      const g = this.groupOf(v.id), k = tubeCount(v, this.quality);
      if (!g || k === 0) continue;
      g.updateMatrixWorld();
      g.getWorldQuaternion(this.gq);
      for (let i = 0; i < k && n < TUBES.total; i++, n++) {
        const sp = tubeSpot(v.id, i, tick, v.h);
        this.p.set(sp.x, sp.y, sp.z).applyMatrix4(g.matrixWorld);
        this.qs.setFromAxisAngle(this.up, sp.belt ? 0 : sp.spin * 0.6);
        this.q.copy(this.gq).multiply(this.qs);
        this.m.compose(this.p, this.q, this.s);
        this.tubes.setMatrixAt(n, this.m);
        this.tubes.setColorAt(n, this.col.set(TUBE_COLOURS[Math.floor(hash(v.id * 131 + i * 7) * TUBE_COLOURS.length)]!));
        this.riders.setMatrixAt(n, this.m);
        this.riders.setColorAt(n, this.col.set(RIDER_COLOURS[Math.floor(hash(v.id * 17 + i * 3) * RIDER_COLOURS.length)]!));
      }
    }
    this.tubes.count = n; this.riders.count = n;
    for (const mesh of [this.tubes, this.riders]) { mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true; }
  }
}
