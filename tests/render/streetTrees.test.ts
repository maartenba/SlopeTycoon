import { describe, expect, it } from 'vitest';
import { layoutStreetTrees, STREET_TREES } from '../../src/render/StreetTrees';

const N = 64;
function env(): { kind: Uint8Array; blocked: Set<number>; water: Set<number> } {
  const kind = new Uint8Array(N * N);
  for (let x = 10; x < 50; x++) kind[32 * N + x] = 2; // a road along x
  for (let y = 20; y < 45; y++) kind[y * N + 30] = 1; // a path along y
  return { kind, blocked: new Set(), water: new Set() };
}
const mk = (e: ReturnType<typeof env>) => ({ size: N, kind: e.kind, blocked: (i: number) => e.kind[i] !== 0 || e.blocked.has(i), isWater: (i: number) => e.water.has(i), height: () => 0 });

describe('autumn street trees (0.12.2)', () => {
  it('is deterministic, capped, spaced and only beside roads / paths', () => {
    const e = env(), a = layoutStreetTrees(mk(e), 30, 32), b = layoutStreetTrees(mk(e), 30, 32);
    expect(a).toEqual(b);
    expect(a.length).toBeGreaterThan(3); expect(a.length).toBeLessThanOrEqual(STREET_TREES.max);
    for (const t of a) {
      const tx = Math.floor(t.x), ty = Math.floor(t.z);
      expect(e.kind[ty * N + tx]).toBe(0);
      expect([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => e.kind[(ty + dy!) * N + tx + dx!] !== 0)).toBe(true);
    }
    for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) expect(Math.hypot(a[i]!.x - a[j]!.x, a[i]!.z - a[j]!.z)).toBeGreaterThanOrEqual(STREET_TREES.spacing - 1e-6);
  });
  it('never stands on a blocked or water tile and is empty without roads', () => {
    const e = env(); const base = layoutStreetTrees(mk(e), 30, 32);
    for (const t of base) e.blocked.add(Math.floor(t.z) * N + Math.floor(t.x));
    const again = layoutStreetTrees(mk(e), 30, 32);
    for (const t of again) expect(e.blocked.has(Math.floor(t.z) * N + Math.floor(t.x))).toBe(false);
    expect(layoutStreetTrees({ ...mk(env()), kind: new Uint8Array(N * N) }, 30, 32)).toEqual([]);
  });
});
