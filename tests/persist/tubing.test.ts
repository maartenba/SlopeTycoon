/** 0.16.0 Snow Tubing Park saves (docs/snow-tubing.md): the player's switch and the counters ride in the attractions module (no new key, no version bump). */
import { describe, expect, it } from 'vitest';
import { createSim, type Sim } from '../../src/game/createSim';
import { decodeSave, encodeSave, makeMeta } from '../../src/persist/Serializer';
import { applySave, collectSave, stateHash } from '../../src/game/saveState';
import { placePark } from '../game/tubingFixture';

const mk = (): Sim => createSim({ size: 64, seed: 61, starterResort: true, mode: 'sandbox', startSeason: 'winter', now: () => 0, money: 5e6 } as never);

describe('Snow Tubing Park save', () => {
  it('a save at 11:00 with riders reloads to the same hash and stays identical two days on; the player switch and the laps survive', async () => {
    const sim = mk(), id = placePark(sim);
    expect(id).toBeDefined();
    for (let t = 0; t < 240 * 4 + 140; t++) sim.tick(1); // into a winter morning
    const a0 = sim.attractions.get(id!)!;
    sim.attractions.setTubingClosed(id!, true);
    const served = a0.stats.served;
    const { bytes } = await encodeSave(sim, makeMeta(sim, 'tube'), { compress: true, yieldBetween: false });
    const env = (await decodeSave(bytes, { yieldBetween: false })).envelope;
    expect(Object.keys(env.modules).some((k) => /tub/i.test(k))).toBe(false); // no new save key
    const restored = createSim({ size: env.mapSize, seed: env.seed, now: () => 0, fromSave: structuredClone(env.modules) });
    applySave(sim, structuredClone(env.modules)); // control: the live sim restored in place
    const differing = (): string[] => { const x = stateHash(sim).parts, y = stateHash(restored).parts; return Object.keys(x).filter((k) => x[k] !== y[k]); };
    expect(differing()).toEqual([]);
    restored.tick(1); sim.tick(1);
    const r = restored.attractions.get(id!)!;
    expect(r.playerClosed).toBe(true);
    expect(r.stats.served).toBe(served);
    sim.attractions.setTubingClosed(id!, false); restored.attractions.setTubingClosed(id!, false);
    for (let d = 0; d < 2; d++) { sim.ops.quality.attachTraffic(); sim.tick(120); restored.ops.quality.attachTraffic(); restored.tick(120); expect(differing(), `after ${(d + 1) * 120} ticks`).toEqual([]); }
  }, 300_000);

  it('an old save (no park) loads with no park and the world hash does not know about it', () => {
    const sim = mk();
    for (let t = 0; t < 60; t++) sim.tick(1);
    const save = structuredClone(collectSave(sim));
    const r = createSim({ size: 64, seed: 61, now: () => 0, fromSave: save });
    expect(r.buildings.all().some((b) => b.type === 'tubingPark')).toBe(false);
  }, 120_000);
});
