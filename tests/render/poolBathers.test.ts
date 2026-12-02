/** Cosmetic bathers in the Thermal Spa / Luxury Hotel pools (docs/spa.md): count follows occupancy, capped, zero when closed or empty; deterministic; inside the basin; one draw call. */
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { BATHERS, PoolBathers, poolViews, batherCount, batherSpot, bob, type PoolView } from '../../src/render/PoolBathers';
import { createSim } from '../../src/game/createSim';
import { findSite, planPathTo } from '../../src/tutorial/suggest';
import { placeBuilding } from '../../src/sim/PlaceBuilding';
import { NetKind } from '../../src/world/Networks';
import { SPA_BASIN } from '../../src/render/meshes/buildings/spa';
import { POOL_BASIN } from '../../src/render/meshes/hotelLuxury';

const mk = (views: PoolView[], rot = 0): { pb: PoolBathers; set: (v: PoolView[]) => void } => {
  let cur = views;
  const g = new THREE.Group(); g.position.set(10, 2, 20); g.rotation.set(0, rot, 0);
  const pb = new PoolBathers(() => cur, () => g);
  return { pb, set: (v) => { cur = v; } };
};

describe('batherCount', () => {
  it('follows the occupancy, is capped per pool, and is zero when empty or closed', () => {
    const v = (users: number, open = true): PoolView => ({ id: 1, type: 'spa', users, open });
    expect(batherCount(v(0))).toBe(0);
    expect(batherCount(v(3))).toBe(3);
    expect(batherCount(v(24))).toBe(BATHERS.perSpa);
    expect(batherCount(v(5, false))).toBe(0);
    expect(batherCount({ type: 'luxuryHotel', users: 14, open: true })).toBe(BATHERS.perHotel);
    expect(batherCount(v(24), 'low')).toBe(BATHERS.perSpa / 2);
  });
});

describe('PoolBathers view', () => {
  it('draws one instance per bather, up to the cap per pool and the map total, in ONE mesh (one draw call)', () => {
    const { pb, set } = mk([{ id: 1, type: 'spa', users: 5, open: true }]);
    pb.update(0); expect(pb.count).toBe(5);
    set([{ id: 1, type: 'spa', users: 24, open: true }]); pb.update(1); expect(pb.count).toBe(BATHERS.perSpa);
    set([{ id: 1, type: 'spa', users: 0, open: true }]); pb.update(2); expect(pb.count).toBe(BATHERS.perSpa); // recent visitors linger
    pb.update(1 + BATHERS.holdTicks); expect(pb.count).toBe(0);
    set([{ id: 1, type: 'spa', users: 9, open: false }]); pb.update(3); expect(pb.count).toBe(0);
    set(Array.from({ length: 12 }, (_, i) => ({ id: i + 1, type: 'spa' as const, users: 24, open: true }))); pb.update(4);
    expect(pb.count).toBe(BATHERS.total);
    expect(pb.group.children).toHaveLength(1);
    expect((pb.mesh.geometry.getAttribute('position').count) / 3).toBeLessThan(120); // triangles per bather
  });
  it('is hidden when zoomed far out and halves its cap on Low quality', () => {
    const { pb } = mk([{ id: 1, type: 'spa', users: 24, open: true }]);
    pb.quality = 'low'; pb.update(0); expect(pb.count).toBe(BATHERS.perSpa / 2);
    pb.far = true; pb.update(1); expect(pb.count).toBe(0); expect(pb.group.visible).toBe(false);
  });
  it('placement is deterministic per pool id, stays in the basin (water) or on the coping edge, and summer seats two on the edge', () => {
    for (const type of ['spa', 'luxuryHotel'] as const) {
      const B = type === 'spa' ? SPA_BASIN : POOL_BASIN;
      for (const summer of [false, true]) for (let i = 0; i < 8; i++) {
        const a = batherSpot(7, i, type, summer), b = batherSpot(7, i, type, summer);
        expect(a).toEqual(b);
        expect(a.x).toBeGreaterThan(B.x0); expect(a.x).toBeLessThan(B.x1);
        if (!a.sit) { expect(a.z).toBeGreaterThan(B.z0); expect(a.z).toBeLessThan(B.z1); expect(a.y).toBe(B.water); }
        else expect(a.y).toBe(B.deck);
      }
      expect([0, 1, 2, 3].filter((i) => batherSpot(3, i, type, true).sit)).toHaveLength(BATHERS.sitters);
      expect([0, 1, 2, 3].filter((i) => batherSpot(3, i, type, false).sit)).toHaveLength(0);
    }
    expect(batherSpot(1, 0, 'spa', false)).not.toEqual(batherSpot(2, 0, 'spa', false));
  });
  it('bathers move with the building rotation and bob slowly (a few cm)', () => {
    const a = mk([{ id: 1, type: 'spa', users: 1, open: true }], 0), b = mk([{ id: 1, type: 'spa', users: 1, open: true }], Math.PI / 2);
    a.pb.update(0); b.pb.update(0);
    const pa = new THREE.Vector3().setFromMatrixPosition((a.pb.mesh.getMatrixAt(0, new THREE.Matrix4()), new THREE.Matrix4().fromArray(a.pb.mesh.instanceMatrix.array as unknown as number[], 0)));
    const pbv = new THREE.Vector3().setFromMatrixPosition(new THREE.Matrix4().fromArray(b.pb.mesh.instanceMatrix.array as unknown as number[], 0));
    expect(Math.hypot(pa.x - 10, pa.z - 20)).toBeCloseTo(Math.hypot(pbv.x - 10, pbv.z - 20), 5); // same distance from the centre, rotated
    expect(Math.abs(pa.x - pbv.x) + Math.abs(pa.z - pbv.z)).toBeGreaterThan(0.1);
    for (let t = 0; t < 200; t++) expect(Math.abs(bob(t, 3))).toBeLessThanOrEqual(0.0121);
  });
});

describe('real sim occupancy (regression: no bathers in normal play)', () => {
  it('a winter spa with natural visitors shows bathers on most frames in its open hours, through the same poolViews path main.ts uses', () => {
    const sim = createSim({ size: 64, seed: 61, starterResort: true, mode: 'sandbox', startSeason: 'winter', now: () => 0, money: 5e6 } as never);
    const lodge = sim.buildings.all().find((b) => b.type === 'baseLodge')!;
    let id: number | undefined;
    for (const [dx, dy] of [[-10, 4], [0, -10], [-14, -4], [8, -8], [14, 0], [8, 10]] as const) {
      const site = findSite(sim, 'spa', { x: lodge.x + dx, y: lodge.y + dy }, { rmax: 16, route: 'path' }); if (!site) continue;
      const route = planPathTo(sim, site.rect); if (!route || route.length > 40) continue;
      const o = sim.progression.withBypass(() => placeBuilding(sim.env, sim.props, 'spa', site.x, site.y, site.rot, true, false)); if (!o.ok) continue;
      if (route.length) sim.networks.buildSegment(NetKind.Path, route);
      sim.buildings.reevaluate(); sim.refreshCoverage(undefined, true);
      if (o.building!.active) { id = o.building!.id; break; }
    }
    expect(id).toBeDefined();
    const g = new THREE.Group();
    const pb = new PoolBathers(() => poolViews(sim.attractions), () => g);
    let withUsers = 0, shownWhenUsers = 0, frames = 0, shown = 0;
    for (let t = 0; t < 240 * 4; t++) {
      sim.tick(1);
      if (t % 4) continue;
      const a = sim.attractions.get(id!)!; pb.update(sim.game.date.tick); frames++;
      if (pb.count > 0) shown++;
      if (a.usersNow > 0) { withUsers++; if (pb.count > 0) shownWhenUsers++; }
    }
    expect(withUsers).toBeGreaterThan(0);
    expect(shownWhenUsers).toBe(withUsers); // never hidden while someone is in the pool
    expect(shown).toBeGreaterThan(withUsers); // and recent visitors linger
    expect(shown / frames).toBeGreaterThan(0.3);
  });
});
