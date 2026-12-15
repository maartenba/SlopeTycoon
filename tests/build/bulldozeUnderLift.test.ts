import { describe, it, expect } from 'vitest';
import { Grid } from '../../src/world/Grid';
import { Economy } from '../../src/sim/Economy';
import { LiftStore, placeLift, stationAnchor, liftPath } from '../../src/sim/Lift';
import { pickLift } from '../../src/sim/Lift';

// Owner bug 2026-12-15: bulldozing a tile under a lift's cable destroyed the lift (the cable ray-pick won over the tile).
describe('bulldozer vs a lift cable', () => {
  const setup = () => {
    const grid = new Grid(64);
    for (let vy = 0; vy <= 64; vy++) for (let vx = 0; vx <= 64; vx++) grid.setCornerUnchecked(vx, vy, Math.min(Math.round(vx * 0.5), 12));
    const lifts = new LiftStore(grid.occupancy);
    const out = placeLift({ grid, lifts, economy: new Economy({ money: 1e9 }) }, undefined, 'chair4', stationAnchor(grid, 10, 30), stationAnchor(grid, 40, 30), true);
    expect(out.ok).toBe(true);
    const l = lifts.all()[0]!;
    const pts = liftPath(l).pts;
    const mid = pts[Math.floor(pts.length / 2)]!;
    return { lifts, l, mid, tileX: Math.floor(mid.x), tileY: Math.floor(mid.z) };
  };
  const down = { x: 0, y: -1, z: 0 };
  it('selecting still finds the cable (ray passes right at it)', () => {
    const { lifts, l, mid, tileX, tileY } = setup();
    expect(lifts.at(tileX, tileY)).toBeUndefined(); // a plain tile under the cable
    expect(pickLift(lifts, { x: tileX, y: tileY }, { x: mid.x, y: mid.y + 3, z: mid.z }, down, false)?.id).toBe(l.id);
  });
  it('bulldozing a tile under the cable never picks the lift', () => {
    const { lifts, mid, tileX, tileY } = setup();
    expect(pickLift(lifts, { x: tileX, y: tileY }, { x: mid.x, y: mid.y + 3, z: mid.z }, down, true)).toBeUndefined();
  });
  it('bulldozing a station tile still picks the lift', () => {
    const { lifts, l } = setup();
    const st = l.tiles[0]!;
    const x = st % 64, y = Math.floor(st / 64);
    expect(pickLift(lifts, { x, y }, { x: x + 0.5, y: 50, z: y + 0.5 }, down, true)?.id).toBe(l.id);
  });
});
