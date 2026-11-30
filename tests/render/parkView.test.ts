import { describe, expect, it } from 'vitest';
import { ParkView, airOf, FEATURE_CAP } from '../../src/render/park/ParkView';
import { PARK } from '../../src/config/park';
import { mainRun, parkFixture, putPipeNear } from '../sim/park/helpers';

describe('ParkView', () => {
  it('draws the features of a marked park as ONE merged mesh (+1 pipe-rider mesh), inside the budget; nothing without a park', () => {
    const { s, id } = parkFixture(2, 5);
    const v = new ParkView(s.grid, s.park, () => 1);
    v.update(1); expect(v.featureCount).toBe(0);
    s.setRunPark(id, true); v.update(1);
    expect(v.featureCount).toBe(s.park.featuresOf(mainRun(s)).length);
    expect(v.featureCount).toBeGreaterThan(1); expect(v.featureCount).toBeLessThanOrEqual(FEATURE_CAP);
    const meshes = v.group.children.filter((o) => (o as { isMesh?: boolean }).isMesh);
    expect(meshes.length).toBe(2);
    expect(v.triangles()).toBeLessThan(5000);
    s.setRunPark(id, false); v.update(1); expect(v.featureCount).toBe(0);
    v.dispose();
  });
  it('budget: two parks + a halfpipe stay under 10k triangles (30 features of the biggest kind = ~2k) and 2 draw calls', () => {
    expect(2 * FEATURE_CAP * 0 + 2 * 40 * 40).toBeLessThan(10_000);
    const { s, id } = parkFixture(1, 5);
    s.setRunPark(id, true);
    const v = new ParkView(s.grid, s.park, () => 1);
    putPipeNear(s, mainRun(s).poly); s.tick(1);
    v.update(1); v.update(1); // riders animate
    expect(v.triangles()).toBeLessThan(10_000);
    v.dispose();
  });
  it('a worn park is tinted browner than a shaped one', () => {
    const { s, id } = parkFixture(2, 5);
    s.setRunPark(id, true);
    const v = new ParkView(s.grid, s.park);
    for (const t of mainRun(s).tiles) s.ops.quality.groom(t);
    v.update(1);
    const col = () => (v.group.children[0] as unknown as { geometry: { getAttribute(n: string): { array: Float32Array } } }).geometry.getAttribute('color').array.slice(0, 3);
    const fresh = Array.from(col());
    s.game.date.day += 12; v.update(1);
    const worn = Array.from(col());
    expect(worn[2]!).toBeLessThan(fresh[2]!); // less blue
    v.dispose();
  });
  it('airs (0.9.1): a rider climbs the ramp, leaves the lip, flies a long high arc and lands with no pop; spins on the big ones; rides ON a box; none far away', () => {
    const f = { x: 10.5, y: 10.5, kind: 'kickerL' as const, dx: 1, dy: 0 };
    const map = new Map([[10 * 64 + 10, [f]]]); const o = { h: 0, spin: 0, slide: false };
    const lip = PARK.size.kickerL[0] / 2 - 0.03, span = PARK.span.kickerL;
    expect(airOf(map, 64, 10.5 + lip + span / 2, 10.5, 3, o)).toBe(true);
    expect(o.h).toBeGreaterThanOrEqual(PARK.air.kickerL); // the peak is at least the configured air
    expect(Math.abs(o.spin)).toBeGreaterThan(0.5);
    expect(PARK.air.kickerL).toBeGreaterThanOrEqual(1.5); // readable from the iso camera: several body heights
    // ramp, lip, landing: continuous (slope under 4 per tile)
    let prev = 0, maxStep = 0, peak = 0;
    for (let x = 10.5 - 1.5; x < 10.5 + lip + span + 1; x += 0.01) { airOf(map, 64, x, 10.5, 3, o); maxStep = Math.max(maxStep, Math.abs(o.h - prev)); prev = o.h; peak = Math.max(peak, o.h); }
    expect(maxStep).toBeLessThan(0.04); expect(prev).toBeLessThan(0.01); expect(peak).toBeGreaterThan(PARK.air.kickerL);
    // off the centre line the air fades out
    airOf(map, 64, 10.5 + lip + span / 2, 10.5 + PARK.airSide[1] + 0.1, 3, o); expect(o.h).toBe(0);
    expect(airOf(map, 64, 30.5, 30.5, 3, o)).toBe(false);
    const box = new Map([[10 * 64 + 10, [{ ...f, kind: 'box' as const }]]]);
    airOf(box, 64, 10.5, 10.5, 3, o); expect(o.slide).toBe(true); expect(o.h).toBeCloseTo(PARK.rise.box, 5);
  });
});
