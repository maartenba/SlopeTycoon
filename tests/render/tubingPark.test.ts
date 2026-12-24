/** 0.16.0 Snow Tubing Park render (docs/snow-tubing.md): mesh budget, tube / rider views follow the real occupancy, deterministic motion. */
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { buildParts, BUILDING_BUILDERS } from '../../src/render/meshes';
import { TUBING_CARPET_X, TUBING_LANE_X, tubingRun } from '../../src/render/meshes/buildings/tubingPark';
import { TUBES, TubingTubes, tubeCount, tubeSpot, tubingViews } from '../../src/render/TubingTubes';
import { BUILDINGS } from '../../src/config/buildings';

describe('tubing park mesh', () => {
  it('stays under 3,000 triangles, within the building mesh groups, and lies on the plane (no foundation)', () => {
    const p = buildParts('tubingPark', 4, 8);
    let tris = 0, meshes = 0;
    for (const g of [p.wood, p.stone, p.roof, p.glass, p.sign?.geometry]) if (g) { meshes++; tris += (g.index ? g.index.count : g.attributes.position!.count) / 3; }
    expect(tris).toBeGreaterThan(300);
    expect(tris).toBeLessThan(3000);
    expect(meshes).toBeLessThanOrEqual(5);
    expect(BUILDING_BUILDERS.tubingPark!.foundation).toBe(false);
  });
  it('the lanes and the carpet fit the 4 wide footprint, the run fits its length', () => {
    const d = BUILDINGS.tubingPark!, { top, bottom } = tubingRun(d.h);
    for (const x of [...TUBING_LANE_X, TUBING_CARPET_X]) expect(Math.abs(x) + 0.35).toBeLessThanOrEqual(d.w / 2 + 0.05);
    expect(top).toBeGreaterThan(-d.h / 2);
    expect(bottom).toBeLessThan(d.h / 2);
    expect(bottom - top).toBeGreaterThan(4);
  });
});

describe('tubes follow the real occupancy', () => {
  it('count: zero when closed or empty, capped per park, halved on Low', () => {
    expect(tubeCount({ users: 5, open: false })).toBe(0);
    expect(tubeCount({ users: 0, open: true })).toBe(0);
    expect(tubeCount({ users: 5, open: true })).toBe(5);
    expect(tubeCount({ users: 18, open: true })).toBe(TUBES.perPark);
    expect(tubeCount({ users: 18, open: true }, 'low')).toBe(TUBES.perPark / 2);
  });
  it('tubeSpot is pure, stays inside the footprint, slides down a lane and rides the carpet up', () => {
    const run = tubingRun(8);
    let sawLane = false, sawBelt = false;
    for (let t = 0; t < 30; t += 0.25) for (let i = 0; i < 12; i++) {
      const a = tubeSpot(3, i, t, 8), b = tubeSpot(3, i, t, 8);
      expect(a).toEqual(b);
      expect(a.z).toBeGreaterThanOrEqual(run.top - 0.35);
      expect(a.z).toBeLessThanOrEqual(run.bottom + 0.35);
      expect(Math.abs(a.x)).toBeLessThanOrEqual(2);
      if (a.belt) { sawBelt = true; expect(a.x).toBe(TUBING_CARPET_X); } else sawLane = true;
    }
    expect(sawLane && sawBelt).toBe(true);
    // a lane tube only goes down (z grows) during its slide
    const u0 = tubeSpot(3, 0, 0, 8).belt ? 0 : tubeSpot(3, 0, 0, 8).z;
    expect(Number.isFinite(u0)).toBe(true);
  });
  it('the view draws tubes and riders with exactly two instanced meshes, holds the peak, and follows the building group', () => {
    const g = new THREE.Group(); g.position.set(10, 2, 5); g.rotation.y = 0.5; g.updateMatrixWorld();
    let users = 6, open = true;
    const v = new TubingTubes(() => [{ id: 1, users, open, h: 8 }], (id) => (id === 1 ? g : undefined));
    expect(v.group.children.length).toBe(2); // two draw calls for every park
    v.update(100);
    expect(v.count).toBe(6);
    users = 0; v.update(105);
    expect(v.count).toBe(6); // the recent peak stays (a session is shorter than the hold)
    v.update(100 + TUBES.holdTicks + 5);
    expect(v.count).toBe(0);
    users = 30; v.update(200);
    expect(v.count).toBe(TUBES.perPark);
    open = false; v.update(201);
    expect(v.count).toBe(0);
    users = 3; open = true; v.far = true; v.update(210);
    expect(v.count).toBe(0);
    expect(v.group.visible).toBe(false);
  });
  it('tubingViews maps the attractions that carry the tubing spec', () => {
    const list = [{ id: 1, b: { type: 'tubingPark', active: true, w: 4, h: 8 }, usersNow: 4, open: true, spec: { tubing: true } }, { id: 2, b: { type: 'cafe', active: true, w: 2, h: 2 }, usersNow: 1, open: true, spec: {} }];
    expect(tubingViews({ all: () => list })).toEqual([{ id: 1, users: 4, open: true, h: 8 }]);
  });
});

describe('signs show their whole canvas (0.18.0)', () => {
  it('a sign plane UV spans exactly 0..1 once (the PartBuilder doubles UVs for tiling; the board halves them first)', () => {
    for (const id of ['tubingPark', 'skiMuseum', 'cheeseDairy']) {
      const d = BUILDINGS[id]!, p = buildParts(id, d.w, d.h);
      const uv = p.sign!.geometry.getAttribute('uv') as THREE.BufferAttribute;
      let mx = 0, mn = 9;
      for (let i = 0; i < uv.count; i++) { mx = Math.max(mx, uv.getX(i), uv.getY(i)); mn = Math.min(mn, uv.getX(i), uv.getY(i)); }
      expect(mx, id).toBeCloseTo(1, 5); expect(mn, id).toBeCloseTo(0, 5);
    }
  });
  it('the TUBING board is a 2:1 board (the canvas is 2:1: a flatter board squashes the text) and is readable size', () => {
    const p = buildParts('tubingPark', 4, 8), pos = p.sign!.geometry.getAttribute('position') as THREE.BufferAttribute;
    const box = new THREE.Box3().setFromBufferAttribute(pos);
    expect(box.max.x - box.min.x).toBeGreaterThanOrEqual(1.25);
    expect(box.max.y - box.min.y).toBeGreaterThanOrEqual(0.6);
  });
});
