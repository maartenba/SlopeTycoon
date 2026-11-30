import { describe, expect, it } from 'vitest';
import { validatePlacement } from '../../../src/sim/PlaceBuilding';
import { BUILDINGS } from '../../../src/config/buildings';
import { mainRun, parkFixture } from './helpers';

/** 0.9.1: the Halfpipe lies on the slope (site.follow, maxSlope 8) so a 64 map nearly always has a site beside the park. Measured numbers are in docs/snow-park.md. */
describe('halfpipe sites on 64 maps (0.9.1)', () => {
  it('follows the ground and tolerates a real slope', () => {
    expect(BUILDINGS.halfpipe!.site.follow).toBe(true);
    expect(BUILDINGS.halfpipe!.site.maxSlope).toBeGreaterThanOrEqual(8);
  });
  it('seeds 61 / 5 / 23 / 42 each have several valid sites within reach of the park (auto-flatten on, as the placement tool defaults)', () => {
    for (const seed of [61, 5, 23, 42]) {
      const { s, id } = parkFixture(2, seed); s.setRunPark(id, true);
      const r = mainRun(s), n = s.size; let ok = 0;
      for (let y = 2; y < n - 2; y++) for (let x = 2; x < n - 2; x++) for (const rot of [0, 1]) {
        const w = rot ? 8 : 3, h = rot ? 3 : 8; let near = false;
        for (const t of r.tiles) { const tx = t % n, ty = (t / n) | 0; if (Math.max(x - tx - 1, tx - (x + w - 1) - 1, y - ty - 1, ty - (y + h - 1) - 1, 0) <= 3) { near = true; break; } }
        if (near && s.progression.withBypass(() => validatePlacement(s.env, 'halfpipe', x, y, rot, true)).ok) ok++;
      }
      expect(ok, `seed ${seed}`).toBeGreaterThanOrEqual(20);
    }
  }, 120_000);
});
