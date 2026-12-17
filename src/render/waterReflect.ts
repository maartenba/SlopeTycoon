import type { Grid } from '@/world/Grid';
import { TileType } from '@/world/Grid';
import { HEIGHT_UNIT } from '@/config/balance';

/**
 * Pond / lake reflections on High (0.13.1, docs/graphics-m8.md "Lane N+"): the water shader traces the reflected view ray through a coarse HEIGHT FIELD of the map
 * (one texel per tile, tile-centre terrain height + tree-line height) and shades the hit with a coarse per-tile COLOUR (grass / rock / snow, tree amount in alpha),
 * falling back to the sky gradient. No extra render pass, no render target, 0 draw calls; world-space data + the view vector only, so it is stable under camera motion
 * (the iso camera moves the reflection like a real mirror, never a screen-space texture that crawls). Pure builders here; the textures live in `Water`.
 */

/** World height a full tree cover adds to the reflection field (trees stand ~2 tiles tall at maturity). */
export const REFLECT_TREE_HEIGHT = 2.2;

export interface ReflectField {
  size: number;
  /** Tile-centre ground height (world units) + the tree line, row-major (y * size + x). */
  height: Float32Array;
  /** RGBA8 per tile: rgb = ground colour (linear-ish, as the other water constants), a = tree amount 0..255. */
  color: Uint8Array;
}

const GRASS = [0.17, 0.31, 0.09], ROCK = [0.30, 0.27, 0.24], SNOW = [0.86, 0.91, 0.96], SAND = [0.62, 0.58, 0.42];
const smooth = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Build the field. `cover` is the sim's tree cover per tile (`ForestCover.cover`, optional). Pure, finite. */
export function buildReflectField(grid: Grid, cover: ArrayLike<number> | null, out?: ReflectField): ReflectField {
  const N = grid.size;
  const f: ReflectField = out && out.size === N ? out : { size: N, height: new Float32Array(N * N), color: new Uint8Array(N * N * 4) };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x, c = grid.getCorners(x, y);
    const mean = (c[0] + c[1] + c[2] + c[3]) / 4, range = Math.max(c[0], c[1], c[2], c[3]) - Math.min(c[0], c[1], c[2], c[3]);
    const wet = grid.tileType[i] === TileType.Water || grid.tileType[i] === TileType.Stream;
    const tree = wet ? 0 : Math.min(1, (cover?.[i] ?? 0) * 0.8);
    f.height[i] = mean * HEIGHT_UNIT + tree * REFLECT_TREE_HEIGHT;
    const snow = wet ? 0 : smooth(0.02, 0.25, grid.snowDepth[i]!);
    const rock = smooth(1.5, 4, range) * 0.8; // steep tile: bare rock, wind-stripped
    const o = i * 4;
    for (let k = 0; k < 3; k++) {
      let v = wet ? SAND[k]! : GRASS[k]! + (ROCK[k]! - GRASS[k]!) * rock;
      v += (SNOW[k]! - v) * snow * (1 - 0.5 * rock);
      f.color[o + k] = Math.round(Math.min(1, Math.max(0, v)) * 255);
    }
    f.color[o + 3] = Math.round(tree * (1 - snow * 0.6) * 255);
  }
  return f;
}
