import { describe, it, expect } from 'vitest';
import { BUILDINGS } from '../../src/config/buildings';
import { Grid, TileType } from '../../src/world/Grid';
import { OccFlag } from '../../src/world/Occupancy';
import { Buildings } from '../../src/sim/Buildings';
import { Economy } from '../../src/sim/Economy';
import { Networks, Layer } from '../../src/world/Networks';
import { validatePlacement } from '../../src/build/PlacementTool';
import { checkSlope, describeRules } from '../../src/sim/PlacementRules';

const mk = () => {
  const grid = new Grid(64);
  const buildings = new Buildings(grid.occupancy);
  const economy = new Economy({ money: 1e7 });
  const net = new Networks(grid, buildings);
  buildings.setNetwork({ pathDistance: net.pathDistance, roadConnected: net.roadConnected, access: net.access });
  return { grid, buildings, economy, net, env: { grid, buildings, economy } };
};
/** Ground along y over the 4 x 8 footprint at (20,20): `rise` half-steps in total, higher at SMALL y when `downhillTowardPlusY`. */
const slopeY = (grid: Grid, rise: number, downhillTowardPlusY: boolean): void => {
  for (let vy = 20; vy <= 28; vy++) for (let vx = 20; vx <= 24; vx++) {
    const t = Math.round((rise * (vy - 20)) / 8);
    grid.setCornerUnchecked(vx, vy, downhillTowardPlusY ? rise - t : t);
  }
};
const slopeReasons = (env: ReturnType<typeof mk>['env'], rot = 0): string[] => validatePlacement(env, 'tubingPark', 20, 20, rot).reasons.filter((r) => /slope|lanes|steep/i.test(r));

describe('Snow Tubing Park placement (fall-line site)', () => {
  it('is a 4 x 8 level-2 winter venue with the fall-line rule', () => {
    const d = BUILDINGS.tubingPark!;
    expect([d.w, d.h, d.cost]).toEqual([4, 8, 9500]);
    expect(d.site.slopeKind).toBe('gentleSlope');
    expect(d.site.autoFlatten).toBe('never');
    expect(d.needs).toContain('snow');
    expect(describeRules('tubingPark').join('|')).toMatch(/lanes/);
  });
  it('accepts a 3 half-step slope falling toward the booth end, and never flattens', () => {
    const { env, grid } = mk();
    slopeY(grid, 3, true);
    expect(slopeReasons(env)).toEqual([]);
    expect(validatePlacement(env, 'tubingPark', 20, 20, 0, true).flatten).toBe(false);
  });
  it('refuses flat ground', () => {
    const { env } = mk();
    expect(slopeReasons(env).join()).toMatch(/gentle slope/);
  });
  it('refuses a drop that is too steep', () => {
    const { env, grid } = mk();
    slopeY(grid, 6, true);
    expect(slopeReasons(env).join()).toMatch(/gentle slope/);
  });
  it('refuses a reversed slope with the rotate hint, accepts it rotated by 180 degrees', () => {
    const { env, grid } = mk();
    slopeY(grid, 3, false);
    expect(slopeReasons(env).join()).toMatch(/must run downhill/);
    expect(slopeReasons(env, 2)).toEqual([]);
  });
  it('refuses a cross slope', () => {
    const { env, grid } = mk();
    slopeY(grid, 3, true);
    for (let vy = 20; vy <= 28; vy++) grid.setCornerUnchecked(24, vy, grid.getCorner(24, vy) + 3);
    expect(slopeReasons(env).join()).toMatch(/gentle slope/);
  });
  it('refuses a piste tile under the lanes', () => {
    const { env, grid, net } = mk();
    slopeY(grid, 3, true);
    expect(validatePlacement(env, 'tubingPark', 20, 20, 0).ok).toBe(true);
    net.paint(Layer.Ski, [{ x: 21, y: 22 }], 0);
    expect(validatePlacement(env, 'tubingPark', 20, 20, 0).reasons).toContain('Cannot build on a piste');
  });
  it('refuses water', () => {
    const { env, grid } = mk();
    slopeY(grid, 3, true);
    grid.tileType[grid.tileIndex(21, 22)] = TileType.Water;
    grid.occupancy.set(21, 22, OccFlag.Water);
    expect(validatePlacement(env, 'tubingPark', 20, 20, 0).reasons).toContain('Cannot build on water');
  });
  it('leaves every other building verdict untouched (rotation only matters for a fall-line rule)', () => {
    const { grid } = mk();
    slopeY(grid, 3, true);
    for (const d of Object.values(BUILDINGS)) {
      if (d.site.fallLine) continue;
      const w = d.w, h = d.h;
      const a = checkSlope(d.site, grid, 20, 20, w, h), b = checkSlope(d.site, grid, 20, 20, w, h, 3);
      expect(b, d.id).toEqual(a);
    }
  });
});
