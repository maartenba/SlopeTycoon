/** 0.16.0 Snow Tubing Park (docs/snow-tubing.md): catalog row, sessions, closures, guests, several parks, achievement, saves. */
import { describe, expect, it } from 'vitest';
import { BUILDINGS } from '../../../src/config/buildings';
import { PRICE_TABLE } from '../../../src/config/prices';
import { TUBING, TUBING_REASON, tubingCrowd } from '../../../src/config/tubing';
import { ACHIEVEMENTS } from '../../../src/config/achievements';
import { UNLOCKS, unlockLevel } from '../../../src/config/unlocks';
import { CORE_TYPE_COUNT, SHIPPED_TYPES, appealFor } from '../../../src/config/guestTypes';
import { ATTRACTION_SPECS } from '../../../src/sim/attractions/registry';
import { tubingStatus } from '../../../src/sim/attractions/TubingPark';
import { GuestType } from '../../../src/sim/guests/Guest';
import { harness } from './harness';
import { createSim } from '../../../src/game/createSim';
import { placePark } from '../../game/tubingFixture';
import { seasonOf } from '../../../src/sim/Clock';

const dayOf = (season: string): number => { for (let d = 0; d < 180; d++) if (seasonOf({ day: d }) === season) return d + 3; throw new Error('no day'); };
const fair = { kind: 'clear' as const, wind: 0.1, fog: 0 };

describe('catalog row (owner decisions 2026-12-22)', () => {
  it('4 x 8, $9,500, level 2, $12 for three laps, a footpath or a road, no per-resort cap', () => {
    const d = BUILDINGS.tubingPark!, s = ATTRACTION_SPECS.tubingPark!;
    expect([d.w, d.h, d.cost, d.upkeep, d.staff, d.capacity, d.access, d.altAccess]).toEqual([4, 8, 9500, 28, 2, 18, 'path', ['road']]);
    expect(d.maxCount).toBeUndefined();
    expect(PRICE_TABLE.tubingPark).toMatchObject({ price: 12, billing: 'perUse', category: 'recreation' });
    expect(TUBING.laps).toBe(3);
    expect(s.hours).toEqual([9, 17]);
    expect(unlockLevel('building', 'tubingPark')).toBe(2);
    expect(UNLOCKS.filter((u) => u.id === 'tubingPark')).toHaveLength(1);
  });
  it('appeal: families love it, seniors 0.4, the sledder 1.0, freestyle types hardly', () => {
    const a = ATTRACTION_SPECS.tubingPark!.appeal;
    expect(a[GuestType.Family]).toBe(1.4);
    expect(a[GuestType.Family]).toBeGreaterThan(a[GuestType.Couple]!);
    const ap = (id: string): number | undefined => appealFor(ATTRACTION_SPECS.tubingPark!, 'tubingPark', CORE_TYPE_COUNT + SHIPPED_TYPES.findIndex((d) => d.id === id));
    expect(ap('senior')).toBe(0.4);
    expect(ap('sledder')).toBe(1.0);
    expect(ap('school')).toBe(1.4);
    for (const id of ['snowboarder', 'freestyler', 'racer', 'tourer']) expect(ap(id), id).toBeLessThanOrEqual(0.1);
  });
});

describe('open / closed rule (pure)', () => {
  const base = { season: 'winter' as const, weather: fair, thaw: false, playerClosed: false };
  it('open on a fair winter day, closed with the reason otherwise', () => {
    expect(tubingStatus(base)).toEqual({ open: true });
    expect(tubingStatus({ ...base, playerClosed: true }).reason).toBe(TUBING_REASON.player);
    expect(tubingStatus({ ...base, season: 'summer' }).reason).toBe(TUBING_REASON.season);
    expect(tubingStatus({ ...base, season: 'autumn' }).open).toBe(false);
    expect(tubingStatus({ ...base, weather: { ...fair, kind: 'storm' } }).reason).toBe(TUBING_REASON.storm);
    expect(tubingStatus({ ...base, weather: { ...fair, kind: 'heavySnow' } }).reason).toBe(TUBING_REASON.heavySnow);
    expect(tubingStatus({ ...base, weather: { ...fair, kind: 'rain' } }).reason).toBe(TUBING_REASON.rain);
    expect(tubingStatus({ ...base, thaw: true }).reason).toBe(TUBING_REASON.thaw);
    expect(tubingStatus({ ...base, weather: { ...fair, wind: 0.6 } }).reason).toBe(TUBING_REASON.wind);
    expect(tubingStatus({ ...base, weather: { ...fair, fog: 0.8 } }).reason).toBe(TUBING_REASON.fog);
    expect(tubingStatus({ ...base, weather: { ...fair, kind: 'snow' } }).open).toBe(true);
  });
});

describe('sessions', () => {
  it('a session costs $12, counts three laps, and the park serves only 09:00 - 17:00', () => {
    const h = harness();
    h.state.date.day = dayOf('winter'); h.state.date.minute = 11 * 60;
    const b = h.add('tubingPark');
    h.run(1);
    const g = h.guest({ budget: 100, type: GuestType.Family });
    expect(h.arrive(g, b)).toBe('using');
    h.run(15);
    expect(h.econ.ledger.recreation).toBe(12);
    const a = h.sys.get(b.id)!;
    expect(a.stats.served).toBe(1);
    expect(a.info().tubing?.laps).toBe(TUBING.laps);
    expect(a.info().tubing?.ridersToday).toBe(1);
    h.state.date.minute = 18 * 60; h.run(1);
    const late = h.guest({ budget: 100 });
    expect(h.arrive(late, b)).not.toBe('using'); // after the daylight window
  });
  it('closed by the player or a thaw: no new session; the switch is saved with the instance', () => {
    const h = harness();
    h.state.date.day = dayOf('winter'); h.state.date.minute = 11 * 60;
    const b = h.add('tubingPark'); h.run(1);
    expect(h.sys.setTubingClosed(b.id, true)).toEqual({ open: false, reason: TUBING_REASON.player });
    expect(h.arrive(h.guest({ budget: 100 }), b)).not.toBe('using');
    const saved = h.sys.get(b.id)!.save();
    expect(saved.closed).toBe(true);
    expect(h.sys.setTubingClosed(b.id, false)?.open).toBe(true);
  });
  it('does not pretend to be a Schirmbar or any other attraction (setTubingClosed refuses other types)', () => {
    const h = harness(); const b = h.add('cafe'); h.run(1);
    expect(h.sys.setTubingClosed(b.id, true)).toBeNull();
  });
});

describe('several parks share the guests', () => {
  it('1 park untouched, 2 = 0.8, 3 = 0.67 of the pull', () => {
    expect(tubingCrowd(1)).toBe(1);
    expect(tubingCrowd(2)).toBeCloseTo(0.8, 5);
    expect(tubingCrowd(3)).toBeCloseTo(1 / 1.5, 5);
    const h = harness(); const b1 = h.add('tubingPark', 10, 10), b2 = h.add('tubingPark', 30, 10); h.run(1);
    const one = harness(); const c = one.add('tubingPark'); one.run(1);
    expect(h.sys.appeal(b1.id, GuestType.Family)).toBeCloseTo(one.sys.appeal(c.id, GuestType.Family) * 0.8, 5);
    expect(b2.id).not.toBe(b1.id);
  });
});

describe('achievement', () => {
  it('Tube time at a thousand laps', () => {
    const a = ACHIEVEMENTS.find((x) => x.id === 'tube-time')!;
    expect(a.tracker).toMatchObject({ kind: 'fact', fact: 'tubingLaps', op: '>=', v: 1000 });
  });
});

describe('in a real resort', () => {
  const mkSim = (season: 'winter' | 'summer' = 'winter'): ReturnType<typeof createSim> => createSim({ size: 64, seed: 61, starterResort: true, mode: 'sandbox', startSeason: season, now: () => 0, money: 5e6 } as never);
  const days = (sim: ReturnType<typeof createSim>, n: number): void => { for (let d = 0; d < n; d++) for (let t = 0; t < 240; t++) sim.tick(1); };

  it('a park beside the village is placed by the real rules, earns on winter days and shows riders and laps', () => {
    const sim = mkSim(), id = placePark(sim);
    expect(id, 'a fall-line site beside the village on seed 61').toBeDefined();
    days(sim, 12);
    const a = sim.attractions.get(id!)!;
    expect(a.stats.revenue).toBeGreaterThan(0);
    expect(a.stats.revenue % 12).toBeCloseTo(0, 5); // $12 a session, charged on entry (riders still in the lanes are paid but not yet served)
    expect(a.stats.revenue).toBe((a.stats.served + a.users.length + (a.stats.cutShort ?? 0)) * 12); // every sold session is served, still riding, or cut short by another system (closing time and closures let sold sessions finish)
    expect(a.stats.cutShort ?? 0).toBeLessThanOrEqual(a.stats.served * 0.1);
    expect(a.info().tubing!.laps).toBe(a.stats.served * 3);

  }, 240_000);

  it('in summer it is closed for the season and earns nothing', () => {
    const sim = mkSim('summer'), id = placePark(sim);
    expect(id).toBeDefined();
    days(sim, 6);
    const a = sim.attractions.get(id!)!;
    expect(a.open).toBe(false);
    expect(a.stats.revenue).toBe(0);
  }, 240_000);

  it('closing time: no new sessions after 17:00, sold sessions finish within serviceTicks', () => {
    const sim = mkSim(), id = placePark(sim)!;
    sim.tick(1);
    const a = sim.attractions.get(id)!;
    const hr = (): number => sim.game.date.minute / 60 % 24;
    let found = false;
    for (let g = 0; g < 12 * 240 && !found; g++) { sim.tick(1); if (hr() >= 16.5 && hr() < 17 && a.users.length > 0) found = true; }
    expect(found, 'riders on the lanes just before closing').toBe(true);
    while (hr() < 17) sim.tick(1);
    const rev = a.stats.revenue;
    for (let t = 0; t < 12; t++) sim.tick(1); // a session is 10 ticks
    expect(a.stats.revenue, 'nothing is sold after closing time').toBe(rev);
    expect(a.users.length, 'sold sessions finished and left').toBe(0);
    expect(a.stats.revenue).toBe((a.stats.served + (a.stats.cutShort ?? 0)) * 12);
  });
});
