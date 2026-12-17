import { describe, expect, it } from 'vitest';
import { FREESTYLER_TYPE } from '../../src/config/guestTypes';
import { GuestRenderer, airShadowAlpha } from '../../src/render/GuestRenderer';
import { GState, GuestStore } from '../../src/sim/guests/Guest';
import { NavMode } from '../../src/sim/guests/NavGraph';

/** 0.10.1: an airborne freestyler casts a small disc on the snow and leans forward; no air, no disc. */
describe('freestyle air shadow', () => {
  const mk = (h: number) => {
    const st = new GuestStore(10);
    const i = st.add({ x: 10, y: 10, z: 0, type: FREESTYLER_TYPE, skill: 1, budget: 1, group: 0, mode: 0, overnight: false, leaveDay: 1, tick: 0 });
    st.state[i] = GState.Walking; st.moveMode[i] = NavMode.Ski1; st.px[i] = 10; st.py[i] = 10;
    const r = new GuestRenderer(st);
    r.air = (_x, _y, _id, out) => { out.h = h; out.spin = 0; out.slide = false; return h > 0; };
    r.update(1, 30);
    return r;
  };
  it('draws one disc under a rider in the air, none on the ground', () => {
    const up = mk(1.2), down = mk(0);
    expect(up.airShadow.count).toBe(1); expect(up.airShadow.visible).toBe(true);
    expect(down.airShadow.count).toBe(0); expect(down.airShadow.visible).toBe(false);
  });
  it('the disc sits on the ground, below the lifted rider', () => {
    const r = mk(1.2), m = r.airShadow.instanceMatrix.array as Float32Array;
    const rider = r.meshes.find((q) => q.count > 0)!, a = rider.instanceMatrix.array as Float32Array;
    expect(Math.abs(m[12]! - a[12]!)).toBeLessThan(0.3); expect(Math.abs(m[14]! - a[14]!)).toBeLessThan(0.3); // under the rider (0.12.2: slid a little away from it)
    expect(a[13]! - m[13]!).toBeGreaterThan(1.0); // the rider is lifted well above the disc
  });
  it('is not a shadow caster and is a single draw', () => {
    const r = mk(1.2);
    expect(r.airShadow.userData.noShadow).toBe(true);
  });
});

/** 0.13.1: the shadow's edge is a soft radial falloff, not a hard disc. */
describe('air shadow falloff (0.13.1)', () => {
  it('solid core, smooth fade, nothing at the rim, monotone (no hard edge)', () => {
    expect(airShadowAlpha(0)).toBe(1);
    expect(airShadowAlpha(0.45)).toBe(1);
    expect(airShadowAlpha(1)).toBe(0);
    expect(airShadowAlpha(1.4)).toBe(0);
    let prev = 1, maxStep = 0;
    for (let r = 0.45; r <= 1; r += 0.01) { const a = airShadowAlpha(r); expect(a).toBeLessThanOrEqual(prev + 1e-9); maxStep = Math.max(maxStep, prev - a); prev = a; }
    expect(maxStep).toBeLessThan(0.05);
    expect(airShadowAlpha(0.725)).toBeGreaterThan(0.4); expect(airShadowAlpha(0.725)).toBeLessThan(0.6);
  });
});
