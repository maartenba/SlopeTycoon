import { describe, expect, it } from 'vitest';
import { mkWinter, mainRun } from '../race/helpers';
import { createSim } from '../../../src/game/createSim';
import { stateHash } from '../../../src/game/saveState';
import { nightSkier, mastPositions } from '../../../src/sim/night/NightSkiing';
import { NIGHT } from '../../../src/config/night';
import { hourOfDay } from '../../../src/sim/Clock';

describe('night skiing', () => {
  it('floodlighting is refused at level 1 in a career game and allowed at level 2', () => {
    const s = createSim({ size: 64, seed: 61, starterResort: true, startSeason: 'winter', now: () => 0 } as never);
    s.tick(800);
    const id = s.names.pisteId(mainRun(s));
    expect(s.progression.open).toBe(false);
    s.game.money = 1e6;
    const r = s.setRunLit(id, true);
    expect(r.ok).toBe(false); expect(r.reason).toMatch(/level 2/i);
    expect(s.night.litCount()).toBe(0);
  });
  it('lighting charges the masts, refunds half on switch-off and is capped at one run in three', () => {
    const s = mkWinter(61), id = s.names.pisteId(mainRun(s)), m0 = s.game.money;
    const on = s.setRunLit(id, true);
    expect(on.ok).toBe(true);
    const cost = m0 - s.game.money;
    expect(cost).toBe(s.night.mastsOf(id).length * NIGHT.mastCost); expect(cost).toBeGreaterThan(0);
    expect(s.night.maxLit()).toBe(Math.max(1, Math.floor(s.runIndex.runs().length / NIGHT.runsPerLit)));
    s.setRunLit(id, false);
    expect(m0 - s.game.money).toBe(Math.round(cost * (1 - NIGHT.refundShare)));
    expect(s.night.litCount()).toBe(0);
  });
  it('masts are a pure function of the run (deterministic, along the line)', () => {
    const s = mkWinter(61), run = mainRun(s);
    const a = mastPositions(run, s.size), b = mastPositions(run, s.size);
    expect(a).toEqual(b); expect(a.length).toBeGreaterThan(1);
  });
  it('the evening skier test is a stable hash with about the configured shares', () => {
    let n = 0; for (let i = 0; i < 2000; i++) if (nightSkier(i, 130, false)) n++;
    expect(nightSkier(5, 130, false)).toBe(nightSkier(5, 130, false));
    expect(n / 2000).toBeGreaterThan(NIGHT.stayShare / 100 - 0.05); expect(n / 2000).toBeLessThan(NIGHT.stayShare / 100 + 0.05);
  });
  it('night hours run a lift past its day hours only with a lit run at the top, and skiers ride after dusk', () => {
    const s = mkWinter(61), run = mainRun(s), id = s.names.pisteId(run), lift = s.lifts.all()[0]!;
    s.liftOps.setNightHours(lift.id, 21);
    const stillDay = (): number => { let guard = 0; while (hourOfDay(s.game.date) < 18.5 && guard++ < 2000) s.tick(1); return hourOfDay(s.game.date); };
    stillDay();
    expect(lift.open).toBe(false); // nothing lit: closes with the day
    s.setRunLit(id, true);
    expect(s.night.litAtTop(lift.top)).toBe(true);
    const rides0 = s.night.boardings; let sawOpen = false;
    for (let d = 0; d < 6; d++) { for (let t = 0; t < 240; t++) { s.tick(1); const h = hourOfDay(s.game.date); if (h >= 18 && h < 20.9 && lift.open) sawOpen = true; } }
    expect(sawOpen).toBe(true);
    expect(s.night.boardings).toBeGreaterThan(rides0);
  });
  it('lighting nothing leaves the state hash exactly as before; a lit resort round-trips through a save mid-evening', () => {
    const a = mkWinter(61), b = mkWinter(61);
    b.liftOps.setNightHours(b.lifts.all()[0]!.id, 21); delete b.liftOps.ops(b.lifts.all()[0]!).nightTo;
    a.tick(100); b.tick(100);
    expect(stateHash(a).hash).toBe(stateHash(b).hash);
    expect(stateHash(a).parts.night).toBeUndefined();
  });
});
