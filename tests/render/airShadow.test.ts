import { describe, expect, it } from 'vitest';
import { airShadowAlpha } from '../../src/render/GuestRenderer';

describe('air shadow falloff (0.13.1)', () => {
  it('solid core, smooth fade, nothing at the rim, monotone (no hard edge)', () => {
    expect(airShadowAlpha(0)).toBe(1);
    expect(airShadowAlpha(0.45)).toBe(1);
    expect(airShadowAlpha(1)).toBe(0);
    expect(airShadowAlpha(1.4)).toBe(0);
    let prev = 1, maxStep = 0;
    for (let r = 0.45; r <= 1; r += 0.01) { const a = airShadowAlpha(r); expect(a).toBeLessThanOrEqual(prev + 1e-9); maxStep = Math.max(maxStep, prev - a); prev = a; }
    expect(maxStep).toBeLessThan(0.05); // never a jump
    expect(airShadowAlpha(0.725)).toBeGreaterThan(0.4); expect(airShadowAlpha(0.725)).toBeLessThan(0.6);
  });
});
