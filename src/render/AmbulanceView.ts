import * as THREE from 'three';
import { buildAmbulance } from './meshes/VehicleModels';
import { CROSS, CROSS_GLOW_GLSL } from './meshes';

/** What the view needs of one safety building (a Patrol Hub or a Medical Centre): is a responder out on a call or treating a patient right now. */
export interface AmbulanceSite { id: number; type: 'patrolHub' | 'medicalCentre'; calling: boolean }

/** Building-local parking spots (tiles, +z = the front of the building) and the yaw of the van (0 = nose to +z). Where the boxy ambulances of the 0.12.1 meshes used to stand. */
export const AMBULANCE_SPOTS: Record<AmbulanceSite['type'], ReadonlyArray<{ x: number; z: number; yaw: number }>> = {
  patrolHub: [{ x: 1.0, z: 1.35, yaw: Math.PI / 2 }],
  medicalCentre: [{ x: -1.45, z: 1.45, yaw: Math.PI / 2 }, { x: 1.45, z: 1.45, yaw: -Math.PI / 2 }],
};
export const AMBULANCE_MAX = 24;
/** Pure: is the blue light lit at this sim tick? A slow, symmetric 2-tick on / 2-tick off pulse (about 1.2 s a phase at 1x); steady on while fast-forwarding (10x would strobe); never when the player prefers reduced motion. */
export function flashOn(tick: number, o: { calling: boolean; fast?: boolean; reduced?: boolean }): boolean {
  if (!o.calling || o.reduced) return false;
  if (o.fast) return true;
  return Math.floor(tick / 2) % 2 === 0;
}
/** Pure: the sites that show a call: any non-idle responder of the building (sled / medic that is out, treating or carrying). */
export function sitesFrom(buildings: ReadonlyArray<{ id: number; type: string; active: boolean }>, agents: ReadonlyArray<{ homeId: number; state: string }>): AmbulanceSite[] {
  const busy = new Set<number>();
  for (const a of agents) if (a.state === 'out' || a.state === 'treat' || a.state === 'carry') busy.add(a.homeId);
  return buildings.filter((b) => b.active && (b.type === 'patrolHub' || b.type === 'medicalCentre')).map((b) => ({ id: b.id, type: b.type as AmbulanceSite['type'], calling: busy.has(b.id) }));
}

/**
 * Parked ambulances beside Patrol Hubs and Medical Centres (view only): the rounded van model of the 0.10.1 vehicles (lofted body and cabin, wheel arches), ONE InstancedMesh for every ambulance on the map
 * (1 draw call, about 700 triangles each) plus ONE small glow InstancedMesh of the two blue lenses that is only drawn (visible) while some responder is out (0-1 draw call). The pulse is a slow
 * on / off of a flat blue (no noise, no time term in a shader), a pure function of the sim tick (`flashOn`); reduced motion keeps the lenses dark. Reads the sim through `sites()`, writes nothing.
 */
export class AmbulanceView {
  readonly group = new THREE.Group();
  readonly body: THREE.InstancedMesh;
  readonly glow: THREE.InstancedMesh;
  far = false;
  /** 0..1 night factor (Lighting.nightUniform): the crosses glow. */
  private nightU = { value: 0 };
  setNight(n: number): void { this.nightU.value = n; }
  fast = false;
  reduced = false;
  private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private p = new THREE.Vector3(); private s = new THREE.Vector3(1.1, 1.1, 1.1); private up = new THREE.Vector3(0, 1, 0);

  constructor(private sites: () => Iterable<AmbulanceSite>, private groupOf: (id: number) => THREE.Object3D | undefined) {
    this.group.name = 'ambulances';
    const { parts, lens } = buildAmbulance();
    const bodyMat = new THREE.MeshLambertMaterial({ vertexColors: true, name: 'ambulance' });
    bodyMat.onBeforeCompile = (sh): void => { // 0.12.2: the cross plates glow softly at night (same sentinel colour as the buildings' crosses)
      sh.uniforms.uNight = this.nightU; sh.uniforms.uCross = { value: new THREE.Vector3(CROSS.r, CROSS.g, CROSS.b) };
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNight;\nuniform vec3 uCross;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n#ifdef USE_COLOR\n' + CROSS_GLOW_GLSL + '\n#endif');
    };
    bodyMat.customProgramCacheKey = (): string => 'ambulanceCross';
    this.body = new THREE.InstancedMesh(parts.body, bodyMat, AMBULANCE_MAX);
    this.glow = new THREE.InstancedMesh(lens, new THREE.MeshBasicMaterial({ color: 0x66a8ff, toneMapped: false, name: 'ambulanceGlow' }), AMBULANCE_MAX);
    for (const m of [this.body, this.glow]) { m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.count = 0; }
    for (const m of [this.body, this.glow]) { m.userData.noShadow = true; m.castShadow = false; } // small parked vans: no shadow-map casters (keeps the cost at 1 main-pass draw call)
    this.glow.visible = false;
    this.group.add(this.body, this.glow);
  }

  get count(): number { return this.body.count; }
  get flashing(): number { return this.glow.visible ? this.glow.count : 0; }

  update(tick: number): void {
    this.group.visible = !this.far;
    if (this.far) { this.body.count = 0; this.glow.count = 0; this.glow.visible = false; return; }
    let n = 0, f = 0;
    for (const st of this.sites()) {
      const g = this.groupOf(st.id);
      if (!g) continue;
      const ry = g.rotation.y, c = Math.cos(ry), sn = Math.sin(ry), on = flashOn(tick, { calling: st.calling, fast: this.fast, reduced: this.reduced });
      for (const sp of AMBULANCE_SPOTS[st.type]) {
        if (n >= AMBULANCE_MAX) break;
        const wx = g.position.x + sp.x * c + sp.z * sn, wz = g.position.z - sp.x * sn + sp.z * c; // building-local -> world (group rotated about +y by ry)
        this.p.set(wx, g.position.y + 0.04, wz);
        this.q.setFromAxisAngle(this.up, ry + sp.yaw);
        this.m.compose(this.p, this.q, this.s);
        this.body.setMatrixAt(n++, this.m);
        if (on) this.glow.setMatrixAt(f++, this.m);
      }
    }
    this.body.count = n; this.body.instanceMatrix.needsUpdate = true;
    this.glow.count = f; this.glow.visible = f > 0; if (f) this.glow.instanceMatrix.needsUpdate = true;
  }
}
