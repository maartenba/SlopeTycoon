import { describe, expect, it } from 'vitest';
import { Floodlights, floodlightViews, MAST_TRIS, MAST_CAP } from '../../src/render/night/Floodlights';
import { Grid } from '../../src/world/Grid';

describe('floodlights render', () => {
  const masts = Array.from({ length: 10 }, (_, i) => ({ x: 10 + i * 4, y: 12, cx: 10 + i * 4 + 1.3, cy: 12 }));
  it('views are a pure mapping; lamps face the centre line; capped', () => {
    const v = floodlightViews(masts); expect(v.length).toBe(10); expect(v[0]!.dx).toBeCloseTo(1);
    expect(floodlightViews(Array.from({ length: 500 }, () => masts[0]!)).length).toBe(MAST_CAP);
  });
  it('stays within the triangle budget per tier with 3 meshes (3 draw calls)', () => {
    const f = new Floodlights(new Grid(64));
    expect(f.group.children.length).toBe(3);
    for (const [q, tier] of [['low', 'low'], ['med', 'med'], ['high', 'high']] as const) {
      f.setQuality(q); f.set(floodlightViews(masts));
      expect(f.tris / 10).toBeLessThanOrEqual(MAST_TRIS[tier] + 0.001);
      expect(MAST_TRIS[tier]).toBeLessThanOrEqual(60);
    }
    f.setQuality('low'); f.set(floodlightViews(masts)); expect(f.light.geometry.getAttribute('position').count).toBe(0);
  });
  it('hidden with nothing lit; pools fade in with the night', () => {
    const f = new Floodlights(new Grid(64)); f.set([]); expect(f.group.visible).toBe(false);
    f.setQuality('med'); f.set(floodlightViews(masts)); f.setNight(0); expect(f.light.visible).toBe(false); f.setNight(1); expect(f.light.visible).toBe(true);
  });
});
