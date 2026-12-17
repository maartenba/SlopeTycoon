import { describe, expect, it } from 'vitest';
import { Grid, TileType } from '../../src/world/Grid';
import { fieldAt, triangleHeight } from '../../src/render/waterContour';
import { buildWaterData } from '../../src/render/Water';
import { buildReflectField, REFLECT_TREE_HEIGHT } from '../../src/render/waterReflect';
import { HEIGHT_UNIT } from '../../src/config/balance';

describe('pond reflection field (0.13.1, High)', () => {
  it('height is the tile-centre terrain plus the tree line; colour is grass / snow; tree amount in alpha', () => {
    const g = new Grid(64);
    for (let v = 0; v < g.vsize * g.vsize; v++) g.heights[v] = 10;
    const cover = new Float32Array(64 * 64); cover[5 * 64 + 5] = 2;
    g.snowDepth[7 * 64 + 7] = 0.5;
    const f = buildReflectField(g, cover);
    expect(f.height[3 * 64 + 3]).toBeCloseTo(10 * HEIGHT_UNIT, 5);
    expect(f.height[5 * 64 + 5]).toBeCloseTo(10 * HEIGHT_UNIT + REFLECT_TREE_HEIGHT, 5);
    const o = (7 * 64 + 7) * 4, a = (3 * 64 + 3) * 4;
    expect(f.color[o]!).toBeGreaterThan(200); // snow is bright
    expect(f.color[a + 1]!).toBeGreaterThan(f.color[a]!); // grass is green
    expect(f.color[(5 * 64 + 5) * 4 + 3]!).toBeGreaterThan(200);
    expect(f.color[a + 3]).toBe(0);
    expect(buildReflectField(g, cover, f)).toBe(f); // reused, no allocation
  });
  it('water tiles carry no trees and no snow', () => {
    const g = new Grid(64); g.tileType[10 * 64 + 10] = TileType.Water; g.snowDepth[10 * 64 + 10] = 1;
    const cover = new Float32Array(64 * 64).fill(1);
    const f = buildReflectField(g, cover);
    expect(f.color[(10 * 64 + 10) * 4 + 3]).toBe(0);
  });
});

describe('diagonal river links (0.13.1, segment field 0.13.2)', () => {
  const chain = (): Grid => { const g = new Grid(64); for (let i = 4; i < 40; i++) g.tileType[i * 64 + i] = TileType.Stream; return g; };
  it('a corner-only diagonal run keeps a steady width, the same as a straight river across the flow (0.13.1 filled it 1.4 wide, before that it beaded 0.08 .. 0.66)', () => {
    const g = chain();
    const widths: number[] = [];
    for (let t = 0; t < 4; t += 0.2) {
      const cx = 16.5 + 0.7071 * t, cy = 16.5 + 0.7071 * t; let w = 0;
      for (let s = -2; s <= 2; s += 0.01) if (fieldAt(g, cx + 0.7071 * s, cy - 0.7071 * s) >= 0.5) w += 0.01;
      widths.push(w);
    }
    expect(Math.min(...widths)).toBeGreaterThan(0.95); expect(Math.max(...widths)).toBeLessThan(1.08); // a straight one-tile river is 0.99 across
    expect(Math.max(...widths) - Math.min(...widths)).toBeLessThan(0.1);
  });
  it('a straight river and a lake shore are unchanged (0.5 on the bank, 0.75 on the centre line)', () => {
    const g = new Grid(64); for (let y = 4; y < 40; y++) g.tileType[y * 64 + 20] = TileType.Stream;
    expect(fieldAt(g, 20, 16)).toBeCloseTo(0.5, 5); expect(fieldAt(g, 20.5, 16)).toBeCloseTo(0.75, 5);
  });
});

describe('river mouth below the bed (0.13.1)', () => {
  it('the eased surface never goes under the terrain triangle', () => {
    // a river entering a pond whose surface (20) is below the bed (21 at the mouth tile's south corners)
    const g = new Grid(64);
    for (let v = 0; v < g.vsize * g.vsize; v++) g.heights[v] = 22;
    for (let y = 30; y <= 36; y++) { g.tileType[y * 64 + 30] = TileType.Stream; }
    const lakeTiles: number[] = [];
    for (let x = 28; x <= 32; x++) for (let y = 37; y <= 40; y++) { g.tileType[y * 64 + x] = TileType.Water; lakeTiles.push(y * 64 + x); }
    for (const v of [(36 + 1) * g.vsize + 30, (36 + 1) * g.vsize + 31]) g.heights[v] = 21;
    const d = buildWaterData(g, [{ level: 20, tileIdx: lakeTiles } as never], [{ path: Array.from({ length: 7 }, (_, i) => ({ x: 30, y: 30 + i })) } as never], [], { contour: true });
    const r = d.ranges.find((q) => q.id === 'n0')!, per = r.vpt, tileI = 6; // the mouth tile (30, 36)
    const cs = g.getCorners(30, 36);
    let worst = Infinity;
    for (let k = 0; k < per; k++) {
      const vi = r.first + tileI * per + k, u = d.local[vi * 2]!, v = d.local[vi * 2 + 1]!;
      worst = Math.min(worst, d.positions[vi * 3 + 1]! - triangleHeight(cs, u, v) * HEIGHT_UNIT);
    }
    expect(worst).toBeGreaterThanOrEqual(0); // the surface stays on the bed (it used to sink up to 0.5 units under it)
  });
});
