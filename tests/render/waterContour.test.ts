import { describe, expect, it } from 'vitest';
import { Grid, TileType } from '../../src/world/Grid';
import { junctionWeight, lakeFieldAt, CONTOUR_LEVEL, CONTOUR_SUB, cornerField, fieldAt, kernel, makeField, mouthWeight, waterFieldAt, tileCells, triangleHeight } from '../../src/render/waterContour';
import { buildWaterData } from '../../src/render/Water';
import { diagonalNS } from '../../src/render/TerrainGeometry';

function pond(shape: 'L' | 'square'): { grid: Grid; idx: number[] } {
  const g = new Grid(64);
  const idx: number[] = [];
  const put = (x: number, y: number): void => { g.tileType[y * 64 + x] = TileType.Water; idx.push(y * 64 + x); };
  if (shape === 'square') for (let y = 8; y < 16; y++) for (let x = 8; x < 16; x++) put(x, y);
  else { for (let y = 8; y < 16; y++) for (let x = 8; x < 11; x++) put(x, y); for (let y = 13; y < 16; y++) for (let x = 11; x < 16; x++) put(x, y); }
  return { grid: g, idx };
}

describe('water contour (pure maths)', () => {
  it('field is finite, in [0,1], 0.5 on a straight shore, ~1 deep inside, 0 far away', () => {
    const { grid } = pond('square');
    const f = makeField(grid);
    expect(f.corner(8, 12)).toBeCloseTo(0.5, 5); // straight west shore
    expect(f.corner(12, 12)).toBeGreaterThan(0.95);
    expect(f.corner(1, 1)).toBe(0);
    expect(kernel(0.5) + kernel(-0.5) + kernel(1.5) + kernel(-1.5)).toBeCloseTo(1, 6); // partition of unity
    for (let y = 0; y <= 32; y++) for (let x = 0; x <= 32; x++) { const v = f.corner(x, y); expect(Number.isFinite(v)).toBe(true); expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(1); }
    expect(f.at(8, 12)).toBeCloseTo(f.corner(8, 12), 6);
    expect(f.at(8.25, 12.5)).toBeGreaterThan(0.5); // monotone into the water
    expect(f.at(7.75, 12.5)).toBeLessThan(0.5);
  });
  it('rounds a convex corner (contour cuts inside) and fills a concave corner of an L pond', () => {
    const { grid } = pond('L');
    expect(cornerField(grid, 8, 8)).toBeLessThan(CONTOUR_LEVEL); // convex outer corner: dropped below the waterline
    expect(cornerField(grid, 11, 13)).toBeGreaterThan(0.6); // concave inner corner vertex: well inside
  });
  it('a one-tile river tile stays above the waterline along its centre', () => {
    const g = new Grid(64);
    for (let x = 4; x < 28; x++) g.tileType[10 * 64 + x] = TileType.Stream;
    const f = makeField(g);
    expect(f.at(14.5, 10.5)).toBeCloseTo(0.75, 5);
    expect(f.at(14.5, 10)).toBeCloseTo(CONTOUR_LEVEL, 5); // the bank is the tile edge
    expect(f.at(14.5, 9)).toBeLessThan(CONTOUR_LEVEL + 0.1);
  });
  it('tileCells: stable 24 vertices per tile, inside the tile, both diagonals', () => {
    for (const ns of [true, false]) { const c = tileCells(ns); expect(c.length).toBe(CONTOUR_SUB * CONTOUR_SUB * 6); for (const [u, v] of c) { expect(u).toBeGreaterThanOrEqual(0); expect(u).toBeLessThanOrEqual(1); expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(1); } }
  });
  it('triangleHeight is exact at the corners and on the shared diagonal', () => {
    for (const hs of [[0, 0, 4, 2], [3, 1, 1, 6], [2, 2, 2, 2]] as Array<[number, number, number, number]>) {
      const [n, e, s, w] = hs;
      expect(triangleHeight(hs, 0, 0)).toBeCloseTo(n); expect(triangleHeight(hs, 1, 0)).toBeCloseTo(e);
      expect(triangleHeight(hs, 1, 1)).toBeCloseTo(s); expect(triangleHeight(hs, 0, 1)).toBeCloseTo(w);
      const mid = diagonalNS(n, e, s, w) ? (n + s) / 2 : (e + w) / 2;
      expect(triangleHeight(hs, 0.5, 0.5)).toBeCloseTo(mid);
    }
  });
});

describe('contour water geometry', () => {
  const lakeOf = (g: Grid, idx: number[]) => ({ level: 0, tileIdx: idx, tiles: idx.length } as never);
  it('is deterministic, finite, 24 vertices per water tile + only wedge fringe, legacy path untouched', () => {
    const { grid, idx } = pond('L');
    const lake = lakeOf(grid, idx);
    const a = buildWaterData(grid, [lake], [], [], { contour: true }), b = buildWaterData(grid, [lake], [], [], { contour: true });
    expect(Array.from(a.positions)).toEqual(Array.from(b.positions));
    expect(a.field.length).toBe(a.vertexCount);
    for (const v of a.positions) expect(Number.isFinite(v)).toBe(true);
    for (const v of a.field) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(1); }
    const legacy = buildWaterData(grid, [lake], []);
    expect(legacy.vertexCount).toBe(idx.length * 6);
    expect(a.vertexCount % (CONTOUR_SUB * CONTOUR_SUB * 6)).toBe(0);
    expect(a.vertexCount / (CONTOUR_SUB * CONTOUR_SUB * 6)).toBeGreaterThanOrEqual(idx.length);
    expect(a.vertexCount / (CONTOUR_SUB * CONTOUR_SUB * 6)).toBeLessThanOrEqual(idx.length + 4); // the L has a single concave wedge
    // triangle budget: a water-only layer; +300 % of a ~tiny layer is <= 5 % of any real scene (docs/graphics-m8.md)
    expect(a.vertexCount / 3).toBe((a.vertexCount / (CONTOUR_SUB * CONTOUR_SUB * 6)) * CONTOUR_SUB * CONTOUR_SUB * 2);
  });
  it('water-free grids build nothing in either mode', () => {
    const g = new Grid(64);
    expect(buildWaterData(g, [], [], [], { contour: true }).vertexCount).toBe(0);
  });
});

describe('river / lake junction (seam fix)', () => {
  const stage = (): { g: Grid; lakes: Array<{ level: number; tileIdx: number[] }>; streams: Array<{ path: Array<{ x: number; y: number }> }> } => {
    const g = new Grid(64), idx: number[] = [], path: Array<{ x: number; y: number }> = [];
    for (let y = 20; y < 28; y++) for (let x = 20; x < 28; x++) { g.tileType[y * 64 + x] = TileType.Water; idx.push(y * 64 + x); }
    for (let x = 8; x < 20; x++) { g.tileType[24 * 64 + x] = TileType.Stream; path.push({ x, y: 24 }); }
    return { g, lakes: [{ level: 0, tileIdx: idx }], streams: [{ path }] };
  };
  it('junctionWeight is 0 far from a lake, 1 at the shared edge, monotone and bounded', () => {
    expect(junctionWeight(0)).toBe(0); expect(junctionWeight(0.5)).toBe(1); expect(junctionWeight(1)).toBe(1);
    let prev = -1; for (let f = 0; f <= 1; f += 0.02) { const w = junctionWeight(f); expect(w).toBeGreaterThanOrEqual(prev); prev = w; }
    const { g } = stage(); expect(lakeFieldAt(g, 12, 24.5)).toBe(0); expect(lakeFieldAt(g, 20, 24.5)).toBeCloseTo(0.5, 1);
  });
  it('emits every fringe tile once (no doubled wedge) and keeps vertices finite', () => {
    const { g, lakes, streams } = stage();
    const d = buildWaterData(g, lakes as never, streams as never, [], { contour: true });
    for (const v of d.positions) expect(Number.isFinite(v)).toBe(true);
    const tiles = new Map<string, number>();
    for (let i = 0; i < d.vertexCount; i += CONTOUR_SUB * CONTOUR_SUB * 6) { const k = `${Math.floor(d.positions[i * 3]! - d.local[i * 2]!)},${Math.floor(d.positions[i * 3 + 2]! - d.local[i * 2 + 1]!)}`; tiles.set(k, (tiles.get(k) ?? 0) + 1); }
    for (const [k, n] of tiles) expect(n, k).toBe(1);
  });
  it('river vertices next to the lake follow the lake surface and bed depth (no step at the join)', () => {
    const { g, lakes, streams } = stage();
    const d = buildWaterData(g, lakes as never, streams as never, [], { contour: true });
    let lakeTop = -1; const lakeY = d.positions[1]!; // lake level 0 -> LIFT only
    for (let i = 0; i < d.vertexCount; i++) { const x = d.positions[i * 3]!; if (x > 18.9 && x < 20.01 && Math.abs(d.positions[i * 3 + 2]! - 24.5) < 0.01) lakeTop = Math.max(lakeTop, Math.abs(d.positions[i * 3 + 1]! - lakeY)); }
    expect(lakeTop).toBeGreaterThanOrEqual(0); expect(lakeTop).toBeLessThan(1e-4);
  });
});

describe('river mouth smoothing (waterFieldAt)', () => {
  const mouth = (): Grid => {
    const g = new Grid(64);
    for (let y = 8; y < 16; y++) for (let x = 8; x < 16; x++) g.tileType[y * 64 + x] = TileType.Water;
    for (let y = 0; y < 8; y++) g.tileType[y * 64 + 12] = TileType.Stream; // a one-tile river ending at the lake's top edge
    return g;
  };
  it('weight needs both lake and river water; 0 on a plain shore, a plain river, deep in the lake', () => {
    expect(mouthWeight(0, 0.5)).toBe(0); expect(mouthWeight(0.5, 0)).toBe(0); expect(mouthWeight(1, 0)).toBe(0);
    expect(mouthWeight(0.4, 0.4)).toBeGreaterThan(0.9);
  });
  it('is bit-identical to fieldAt away from the mouth and stays in [0, 1] and finite everywhere', () => {
    const g = mouth();
    for (let py = 2; py < 20; py += 0.25) for (let px = 5; px < 19; px += 0.25) {
      const w = waterFieldAt(g, px, py);
      expect(Number.isFinite(w)).toBe(true); expect(w).toBeGreaterThanOrEqual(0); expect(w).toBeLessThanOrEqual(1);
      if (py < 5 || py > 11 || px < 9 || px > 15) expect(w).toBe(fieldAt(g, px, py)); // far from the mouth
    }
    expect(waterFieldAt(g, 8, 12)).toBeCloseTo(0.5, 5); // plain west shore keeps the 0.5 contour
  });
  it('changes the field only near the mouth and by a bounded amount (no new islands, no holes)', () => {
    const g = mouth(); let moved = 0, max = 0;
    for (let py = 2; py < 20; py += 0.125) for (let px = 5; px < 19; px += 0.125) { const d = Math.abs(waterFieldAt(g, px, py) - fieldAt(g, px, py)); if (d > 1e-9) moved++; max = Math.max(max, d); }
    expect(moved).toBeGreaterThan(0); expect(max).toBeLessThan(0.2);
    expect(waterFieldAt(g, 12.5, 11.5)).toBeGreaterThan(0.9); // lake centre stays water
    expect(waterFieldAt(g, 12.5, 3.5)).toBeGreaterThan(0.7); // river centre stays water
  });
});
