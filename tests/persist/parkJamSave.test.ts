import { describe, expect, it } from 'vitest';
import { createSim } from '../../src/game/createSim';
import { encodeSave, decodeSave, makeMeta } from '../../src/persist/Serializer';
import { applySave, stateHash } from '../../src/game/saveState';
import { advanceTo, nextSaturday } from '../sim/race/helpers';
import { parkFixture } from '../sim/park/helpers';

describe('Park Jam day save / load (snowPark module v3)', () => {
  it('a save in the middle of a jam reloads identically and the jam ends the same way', async () => {
    const { s, id } = parkFixture(2, 61);
    s.setRunPark(id, true); s.guestSim.spawner.rateMult = 4; s.tick(1);
    const sat = nextSaturday(s);
    expect(s.bookParkJam(id, sat)).toBeNull();
    advanceTo(s, sat, 11.5);
    expect(s.parkJam.session).not.toBeNull(); expect(s.parkJam.session!.spectators.length).toBeGreaterThan(0);
    const { bytes } = await encodeSave(s, makeMeta(s, 'x'), { compress: true, yieldBetween: false });
    const env = (await decodeSave(bytes, { yieldBetween: false })).envelope;
    expect(env.modules['snowPark']!.v).toBe(3);
    const a = createSim({ size: env.mapSize, seed: env.seed, now: () => 0, fromSave: structuredClone(env.modules) });
    applySave(s, structuredClone(env.modules));
    a.guestSim.spawner.rateMult = 4;
    expect(a.parkJam.serialize()).toEqual(s.parkJam.serialize());
    const differing = (): string[] => { const x = stateHash(s).parts, y = stateHash(a).parts; return Object.keys({ ...x, ...y }).filter((k) => x[k] !== y[k]); };
    expect(differing()).toEqual([]);
    for (let d = 0; d < 120; d += 20) { s.ops.quality.attachTraffic(); s.tick(20); a.ops.quality.attachTraffic(); a.tick(20); expect(differing(), `after ${d + 20} ticks`).toEqual([]); }
    expect(a.parkJam.session).toBeNull(); expect(a.parkJam.results.length).toBe(1);
    expect(a.parkJam.results[0]).toEqual(s.parkJam.results[0]);
    expect(a.parkJam.held).toBe(1); expect(s.parkJam.held).toBe(1); // the lifetime counter (scenario fact `parkJams`) survives the reload
  }, 180_000);
  it('a v1 save (no jam) loads with no jam; a resort without a jam writes no jam data', async () => {
    const s = createSim({ size: 64, seed: 61, starterResort: true, now: () => 0 });
    s.tick(40);
    expect(s.parkJam.serialize()).toBeNull();
    const { bytes } = await encodeSave(s, makeMeta(s, 'old'), { compress: true, yieldBetween: false });
    const env = (await decodeSave(bytes, { yieldBetween: false })).envelope;
    (env.modules as Record<string, unknown>)['snowPark'] = { v: 1, data: { shape: [[1, 0.5]], stamp: [[1, 3]], laps: [], total: 4, tricks: 9, day: 2, today: 1 } };
    const b = createSim({ size: env.mapSize, seed: env.seed, now: () => 0, fromSave: structuredClone(env.modules) });
    expect(b.parkJam.bookings).toEqual([]); expect(b.parkJam.session).toBeNull(); expect(b.park.total).toBe(4);
    b.tick(20);
  });
  it('v3 `held`: written only when > 0; a v2 save without it loads with the length of its results', () => {
    const s = createSim({ size: 64, seed: 61, starterResort: true, now: () => 0 });
    expect(s.parkJam.held).toBe(0); expect(s.parkJam.serialize()).toBeNull();
    const r = (day: number) => ({ day, park: 1, name: 'x', winner: 'a', score: 1, field: 1, spectators: 0, sponsor: null, earned: 0 });
    s.parkJam.load({ results: [r(3), r(2)] });
    expect(s.parkJam.held).toBe(2);
    s.parkJam.load({ results: [r(3)], held: 7 });
    expect(s.parkJam.held).toBe(7); expect(s.parkJam.serialize()!.held).toBe(7);
    s.parkJam.reset(); expect(s.parkJam.held).toBe(0);
  });
});
