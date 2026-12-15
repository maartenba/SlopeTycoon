import { describe, expect, it } from 'vitest';
import { createSim } from '../../src/game/createSim';
import { encodeSave, decodeSave, makeMeta } from '../../src/persist/Serializer';
import { applySave, stateHash } from '../../src/game/saveState';
import { mkWinter, mainRun } from '../sim/race/helpers';
import { hourOfDay } from '../../src/sim/Clock';

describe('night skiing save / load (runs v4, lifts v4, night v1)', () => {
  it('a save at 19:30 with skiers on a lit run reloads identically and stays identical', async () => {
    const s = mkWinter(61), id = s.names.pisteId(mainRun(s));
    s.setRunLit(id, true); for (const l of s.lifts.all()) s.liftOps.setNightHours(l.id, 21);
    s.guestSim.spawner.rateMult = 3;
    let g = 0; while ((hourOfDay(s.game.date) < 19.5 || hourOfDay(s.game.date) > 20) && g++ < 4000) s.tick(1);
    const { bytes } = await encodeSave(s, makeMeta(s, 'x'), { compress: true, yieldBetween: false });
    const env = (await decodeSave(bytes, { yieldBetween: false })).envelope;
    expect(env.modules['runs']!.v).toBe(4); expect(env.modules['night']).toBeDefined();
    const a = createSim({ size: env.mapSize, seed: env.seed, now: () => 0, fromSave: structuredClone(env.modules) });
    applySave(s, structuredClone(env.modules));
    a.guestSim.spawner.rateMult = 3;
    expect(a.runSettings.isLit(id)).toBe(true); expect(a.liftOps.ops(a.lifts.all()[0]!).nightTo).toBe(21);
    const differing = (): string[] => { const x = stateHash(s).parts, y = stateHash(a).parts; return Object.keys({ ...x, ...y }).filter((k) => x[k] !== y[k]); };
    expect(differing()).toEqual([]);
    for (let d = 0; d < 100; d += 20) { s.ops.quality.attachTraffic(); s.tick(20); a.ops.quality.attachTraffic(); a.tick(20); expect(differing(), `after ${d + 20} ticks`).toEqual([]); }
  }, 180_000);
  it('a 0.11 save (no lit, no night hours) loads with nothing lit', async () => {
    const s = createSim({ size: 64, seed: 61, starterResort: true, now: () => 0 });
    s.tick(40);
    const { bytes } = await encodeSave(s, makeMeta(s, 'old'), { compress: true, yieldBetween: false });
    const env = (await decodeSave(bytes, { yieldBetween: false })).envelope;
    const b = createSim({ size: env.mapSize, seed: env.seed, now: () => 0, fromSave: structuredClone(env.modules) });
    expect(b.night.litCount()).toBe(0); expect(b.night.serialize()).toBeNull();
    b.tick(20);
  });
});

describe('lifts v5 (Auto evening)', () => {
  it('an old (v4) lifts module loads: never-set daylight lift is Auto, manual-hours lift is Off, a set time is kept; new saves are v5', async () => {
    const s = createSim({ size: 64, seed: 61, starterResort: true, now: () => 0 });
    s.tick(20);
    const { bytes } = await encodeSave(s, makeMeta(s, 'old'), { compress: true, yieldBetween: false });
    const env = (await decodeSave(bytes, { yieldBetween: false })).envelope;
    expect(env.modules['lifts']!.v).toBe(5);
    const m = structuredClone(env.modules) as Record<string, { v: number; data: { items: Array<{ ops?: { daylight?: boolean; nightTo?: number } }> } }>;
    m['lifts']!.v = 4;
    const items = m['lifts']!.data.items; expect(items.length).toBeGreaterThan(0);
    delete items[0]!.ops!.nightTo; items[0]!.ops!.daylight = true;
    const b = createSim({ size: env.mapSize, seed: env.seed, now: () => 0, fromSave: structuredClone(m) as never });
    expect(b.liftOps.nightIsAuto(b.lifts.all()[0]!)).toBe(true);
    delete items[0]!.ops!.nightTo; items[0]!.ops!.daylight = false;
    const c = createSim({ size: env.mapSize, seed: env.seed, now: () => 0, fromSave: structuredClone(m) as never });
    expect(c.liftOps.ops(c.lifts.all()[0]!).nightTo).toBe(0);
    items[0]!.ops!.nightTo = 21;
    const d = createSim({ size: env.mapSize, seed: env.seed, now: () => 0, fromSave: structuredClone(m) as never });
    expect(d.liftOps.ops(d.lifts.all()[0]!).nightTo).toBe(21);
    b.tick(10);
  });
});
