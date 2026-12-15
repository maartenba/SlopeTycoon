/** 0.12.1: the parked ambulances (rounded van, one InstancedMesh) and their slow blue pulse: pure functions of the sim tick, dark under reduced motion. */
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { AMBULANCE_MAX, AMBULANCE_SPOTS, AmbulanceView, flashOn, sitesFrom } from '../../src/render/AmbulanceView';
import { buildAmbulance } from '../../src/render/meshes/VehicleModels';
import { buildParts } from '../../src/render/meshes';

const tris = (g: THREE.BufferGeometry): number => (g.index ? g.index.count : g.attributes.position!.count) / 3;

describe('ambulance model', () => {
  it('is a rounded van within a small triangle budget, with a separate lens glow of 24 triangles', () => {
    const a = buildAmbulance();
    expect(tris(a.parts.body)).toBeGreaterThan(300);
    expect(tris(a.parts.body)).toBeLessThan(1500);
    expect(tris(a.lens)).toBe(24);
    for (const g of [a.parts.body, a.lens]) { const pos = g.getAttribute('position'); expect(pos.count).toBeGreaterThan(0); for (let i = 0; i < pos.count * 3; i++) expect(Number.isFinite((pos.array as Float32Array)[i])).toBe(true); }
  });
  it('the safety building meshes no longer carry boxy ambulances (they got lighter) and stay in budget', () => {
    for (const id of ['patrolHub', 'medicalCentre']) {
      const p = buildParts(id, id === 'patrolHub' ? 3 : 4, id === 'patrolHub' ? 2 : 3);
      let t = 0; for (const g of [p.wood, p.stone, p.roof, p.glass]) if (g) t += tris(g);
      expect(t, id).toBeLessThan(id === 'patrolHub' ? 3000 : 9000);
    }
  });
});

describe('flashOn', () => {
  it('is a slow 2-tick on / 2-tick off pulse while a responder is out, steady when fast-forwarding, never when idle or under reduced motion', () => {
    const seq = [0, 1, 2, 3, 4, 5, 6, 7].map((t) => flashOn(t, { calling: true }));
    expect(seq).toEqual([true, true, false, false, true, true, false, false]);
    expect(flashOn(2, { calling: true, fast: true })).toBe(true);
    expect(flashOn(0, { calling: false })).toBe(false);
    for (let t = 0; t < 20; t++) expect(flashOn(t, { calling: true, reduced: true })).toBe(false);
  });
  it('is deterministic: the same tick gives the same answer', () => { expect(flashOn(123, { calling: true })).toBe(flashOn(123, { calling: true })); });
});

describe('sitesFrom + AmbulanceView', () => {
  const blds = [{ id: 1, type: 'patrolHub', active: true }, { id: 2, type: 'medicalCentre', active: true }, { id: 3, type: 'cafe', active: true }, { id: 4, type: 'medicalCentre', active: false }];
  it('lists the active hubs / centres and marks the ones with a responder out, treating or carrying', () => {
    const s = sitesFrom(blds, [{ homeId: 2, state: 'out' }, { homeId: 1, state: 'idle' }, { homeId: 1, state: 'back' }]);
    expect(s).toEqual([{ id: 1, type: 'patrolHub', calling: false }, { id: 2, type: 'medicalCentre', calling: true }]);
  });
  it('one body instance per parked van (1 + 2), the glow mesh is drawn only while some site flashes, and reduced motion / far hide it', () => {
    const groups = new Map<number, THREE.Object3D>([[1, new THREE.Group()], [2, new THREE.Group()]]);
    groups.get(2)!.position.set(10, 3, 20); groups.get(2)!.rotation.y = Math.PI / 2;
    let sites = sitesFrom(blds, [{ homeId: 2, state: 'out' }]);
    const v = new AmbulanceView(() => sites, (id) => groups.get(id));
    v.update(0);
    expect(v.count).toBe(AMBULANCE_SPOTS.patrolHub.length + AMBULANCE_SPOTS.medicalCentre.length);
    expect(v.glow.visible).toBe(true);
    expect(v.flashing).toBe(2); // both vans of the centre pulse together
    v.update(2); expect(v.glow.visible).toBe(false); expect(v.flashing).toBe(0); // the off phase: no draw call for the glow
    v.update(4); expect(v.glow.visible).toBe(true);
    v.reduced = true; v.update(4); expect(v.glow.visible).toBe(false); expect(v.count).toBe(3); // still parked, never flashing
    v.reduced = false; sites = sitesFrom(blds, []); v.update(0); expect(v.glow.visible).toBe(false);
    v.far = true; v.update(0); expect(v.count).toBe(0);
    expect(AMBULANCE_MAX).toBeGreaterThanOrEqual(24);
  });
  it('places the vans relative to the (rotated) building group', () => {
    const g = new THREE.Group(); g.position.set(10, 2, 20);
    const v = new AmbulanceView(() => [{ id: 1, type: 'patrolHub', calling: false }], () => g);
    v.update(0);
    const m = new THREE.Matrix4(), p = new THREE.Vector3();
    v.body.getMatrixAt(0, m); p.setFromMatrixPosition(m);
    expect(p.x).toBeCloseTo(10 + AMBULANCE_SPOTS.patrolHub[0]!.x, 5); expect(p.z).toBeCloseTo(20 + AMBULANCE_SPOTS.patrolHub[0]!.z, 5); expect(p.y).toBeCloseTo(2.04, 5);
  });
});

describe('plusPanel (the red crosses of the Medical Centre)', () => {
  it('draws a symmetric plus centred on its white panel: four equal arms with a margin to the edge (0.12.1: the arms used to sit at the bottom and read as an L / a T)', async () => {
    const { PartBuilder } = await import('../../src/render/meshes/common');
    const { plusPanel } = await import('../../src/render/meshes/buildings/kidsSafety');
    const b = new PartBuilder(1, 1);
    plusPanel(b, 1, 0.5, 2, 0.8);
    const g = b.finish().wood!, pos = g.getAttribute('position'), col = g.getAttribute('color');
    const red = { min: [Infinity, Infinity], max: [-Infinity, -Infinity] }, all = { min: [Infinity, Infinity], max: [-Infinity, -Infinity] };
    for (let i = 0; i < pos.count; i++) {
      const isRed = col.getX(i) > 0.5 && col.getY(i) < 0.4;
      for (const t of isRed ? [red, all] : [all]) { t.min[0] = Math.min(t.min[0]!, pos.getX(i)); t.max[0] = Math.max(t.max[0]!, pos.getX(i)); t.min[1] = Math.min(t.min[1]!, pos.getY(i)); t.max[1] = Math.max(t.max[1]!, pos.getY(i)); }
    }
    const cx = (all.min[0]! + all.max[0]!) / 2, cy = (all.min[1]! + all.max[1]!) / 2;
    expect((red.min[0]! + red.max[0]!) / 2).toBeCloseTo(cx, 2); expect((red.min[1]! + red.max[1]!) / 2).toBeCloseTo(cy, 2); // centred on the panel
    expect(red.max[0]! - red.min[0]!).toBeCloseTo(red.max[1]! - red.min[1]!, 2); // equal arm lengths
    expect(red.min[0]! - all.min[0]!).toBeGreaterThan(0.04); expect(all.max[1]! - red.max[1]!).toBeGreaterThan(0.04); // a margin on every side
  });
});
