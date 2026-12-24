/** 0.18.0 Ski Museum + Cheese Dairy (docs/ski-museum.md, docs/cheese-dairy.md): catalog rows, the bad-weather pull, the bad-day arrivals bonus, shared demand, the farm / Almabtrieb dairy bonuses, saves. */
import { describe, expect, it } from 'vitest';
import { BUILDINGS } from '../../../src/config/buildings';
import { PRICE_TABLE } from '../../../src/config/prices';
import { BAD_DAY_ARRIVALS, DAIRY, INDOOR_PULL, MUSEUM, dairyCrowd, museumCrowd } from '../../../src/config/indoor';
import { ACHIEVEMENTS } from '../../../src/config/achievements';
import { unlockLevel } from '../../../src/config/unlocks';
import { CORE_TYPE_COUNT, SHIPPED_TYPES, appealFor } from '../../../src/config/guestTypes';
import { ATTRACTION_SPECS } from '../../../src/sim/attractions/registry';
import { badDayArrivals, dairyNearFarm, dairyPull, indoorPull } from '../../../src/sim/attractions/indoor';
import { GuestType } from '../../../src/sim/guests/Guest';
import { seasonOf } from '../../../src/sim/Clock';
import { harness } from './harness';
import { createSim } from '../../../src/game/createSim';
import { placeIndoor } from '../../game/indoorFixture';

const dayOf = (season: string): number => { for (let d = 0; d < 180; d++) if (seasonOf({ day: d }) === season) return d + 3; throw new Error('no day'); };

describe('catalog rows (owner decisions 2026-12-23)', () => {
  it('Ski Museum: 3 x 3, $12,000, level 3, $8, footpath or road', () => {
    const d = BUILDINGS.skiMuseum!;
    expect([d.w, d.h, d.cost, d.upkeep, d.staff, d.capacity, d.access, d.altAccess, d.category]).toEqual([3, 3, 12000, 22, 1, 24, 'path', ['road'], 'recreation']);
    expect(d.maxCount).toBeUndefined();
    expect(PRICE_TABLE.skiMuseum).toMatchObject({ price: 8, billing: 'perUse' });
    expect(unlockLevel('building', 'skiMuseum')).toBe(3);
    expect(ATTRACTION_SPECS.skiMuseum!.hours).toEqual([9, 18]);
  });
  it('Cheese Dairy: 4 x 3, $8,500, level 2, $11 basket, on a road', () => {
    const d = BUILDINGS.cheeseDairy!;
    expect([d.w, d.h, d.cost, d.upkeep, d.staff, d.capacity, d.access, d.altAccess]).toEqual([4, 3, 8500, 24, 2, 16, 'road', ['path']]);
    expect(PRICE_TABLE.cheeseDairy).toMatchObject({ price: 11, billing: 'perUse', category: 'shops' });
    expect(unlockLevel('building', 'cheeseDairy')).toBe(2);
  });
  it('appeal: seniors love the museum, school groups like it; both buildings are skiing-neutral for the sporty types', () => {
    const ap = (b: string, id: string): number | undefined => appealFor(ATTRACTION_SPECS[b]!, b, CORE_TYPE_COUNT + SHIPPED_TYPES.findIndex((d) => d.id === id));
    expect(ap('skiMuseum', 'senior')).toBe(0.5);
    expect(ap('skiMuseum', 'school')).toBe(0.42);
    for (const id of ['tourer', 'racer', 'freestyler']) expect(ap('skiMuseum', id), id).toBeLessThanOrEqual(0.2);
    expect(ap('cheeseDairy', 'senior')).toBe(0.5);
  });
});

describe('bad-weather pull (pure)', () => {
  const fair = { kind: 'clear' as const, fog: 0 };
  it('1 on a fair day, 1.6 on every bad one, never above the cap', () => {
    expect(indoorPull(fair)).toBe(1);
    expect(indoorPull({ kind: 'snow', fog: 0 })).toBe(1);
    for (const kind of ['rain', 'storm', 'heavySnow'] as const) expect(indoorPull({ kind, fog: 0 }), kind).toBe(1.6);
    expect(indoorPull({ ...fair, fog: 0.6 })).toBe(1.6);
    for (const k of ['thaw', 'wind', 'avalanche', 'foggy'] as const) expect(indoorPull({ ...fair, [k]: true }), k).toBe(1.6);
    expect(indoorPull({ kind: 'storm', fog: 1, thaw: true, wind: true })).toBeLessThanOrEqual(INDOOR_PULL.cap);
    expect(indoorPull({ kind: 'storm', fog: 1 })).toBe(indoorPull({ kind: 'storm', fog: 1 })); // deterministic
  });
  it('the dairy feels half of it', () => { expect(dairyPull(1)).toBe(1); expect(dairyPull(1.6)).toBeCloseTo(1.3, 9); });
});

describe('bad-day arrivals bonus (owner choice 2026-12-23)', () => {
  it('exactly 1 without a museum and on every other kind of day', () => {
    for (const k of ['clear', 'cloudy', 'snow', 'heavySnow', 'rain', 'storm'] as const) expect(badDayArrivals(k, 0)).toBe(1);
    for (const k of ['clear', 'cloudy', 'snow', 'heavySnow'] as const) expect(badDayArrivals(k, 3)).toBe(1);
  });
  it('one museum +1.5 %, two or more +3 % (capped for the whole resort), only on rain and storm', () => {
    expect(badDayArrivals('rain', 1)).toBeCloseTo(1.015, 9);
    expect(badDayArrivals('storm', 2)).toBeCloseTo(1.03, 9);
    expect(badDayArrivals('rain', 9)).toBeCloseTo(1 + BAD_DAY_ARRIVALS.cap, 9);
  });
  it('a bad day never beats a good day: the bonus is far below the weather-rate gap', () => {
    // Spawner WEATHER_RATE: clear 1, rain 0.6, storm 0.25
    expect(0.6 * badDayArrivals('rain', 9)).toBeLessThan(1);
    expect(0.25 * badDayArrivals('storm', 9)).toBeLessThan(0.3);
  });
});

describe('shared demand across copies', () => {
  it('museums: 1 untouched, 2 = 0.8; dairies the same', () => {
    expect(museumCrowd(1)).toBe(1); expect(museumCrowd(2)).toBeCloseTo(0.8, 9); expect(dairyCrowd(3)).toBeCloseTo(1 / 1.5, 9);
    const h = harness(); const m1 = h.add('skiMuseum', 10, 10); h.add('skiMuseum', 30, 10); h.run(1);
    const one = harness(); const c = one.add('skiMuseum'); one.run(1);
    expect(h.sys.appeal(m1.id, GuestType.Family)).toBeCloseTo(one.sys.appeal(c.id, GuestType.Family) * 0.8, 5);
    expect(h.sys.indoorCopies('museum')).toBe(2);
  });
});

describe('Cheese Dairy bonuses (derived, never saved)', () => {
  it('Alpine Farm within the radius in summer: +15 % and the Farm cheese label; not in winter, not too far', () => {
    const near = harness(); near.state.date.day = dayOf('summer'); const d = near.add('cheeseDairy', 10, 10); near.add('alpineFarm', 20, 10); near.run(1);
    const plain = harness(); plain.state.date.day = dayOf('summer'); const p = plain.add('cheeseDairy', 10, 10); plain.run(1);
    expect(near.sys.get(d.id)!.info().indoor!.farmCheese).toBe(true);
    expect(near.sys.appeal(d.id, GuestType.Couple)).toBeCloseTo(plain.sys.appeal(p.id, GuestType.Couple) * DAIRY.farmAppeal, 9);
    const winter = harness(); winter.state.date.day = dayOf('winter'); const w = winter.add('cheeseDairy', 10, 10); winter.add('alpineFarm', 20, 10); winter.run(1);
    expect(winter.sys.get(w.id)!.info().indoor!.farmCheese).toBe(false);
    const far = harness(); far.state.date.day = dayOf('summer'); const f = far.add('cheeseDairy', 5, 5); far.add('alpineFarm', 40, 40); far.run(1);
    expect(far.sys.get(f.id)!.info().indoor!.farmCheese).toBe(false);
    expect(dairyNearFarm({ x: 0, y: 0, w: 4, h: 3 }, [{ x: 10, y: 0, w: 6, h: 5 }])).toBe(true);
  });
  it('Almabtrieb days: +25 % appeal', () => {
    let on = false;
    const h = harness({ almabtriebNow: () => on }); const d = h.add('cheeseDairy'); h.run(1);
    const base = h.sys.appeal(d.id, GuestType.Family); on = true;
    expect(h.sys.appeal(d.id, GuestType.Family)).toBeCloseTo(base * DAIRY.almabtriebAppeal, 9);
    expect(h.sys.get(d.id)!.info().indoor!.almabtrieb).toBe(true);
  });
});

describe('visits and sales', () => {
  it('a museum visit costs $8, a dairy basket $11, in winter too; hours 09-18 / 08-19', () => {
    const h = harness(); h.state.date.day = dayOf('winter'); h.state.date.minute = 11 * 60;
    const m = h.add('skiMuseum', 10, 10), d = h.add('cheeseDairy', 30, 10); h.run(1);
    expect(h.arrive(h.guest({ budget: 100 }), m)).toBe('using');
    expect(h.arrive(h.guest({ budget: 100 }), d)).toBe('using');
    h.run(15);
    expect(h.econ.ledger.recreation).toBe(8);
    expect(h.econ.ledger.shops).toBe(11);
    expect(h.sys.get(m.id)!.info().indoor).toMatchObject({ kind: 'museum', total: 1, today: 1 });
    h.state.date.minute = 19 * 60 + 30; h.run(1);
    expect(h.arrive(h.guest({ budget: 100 }), d)).not.toBe('using');
  });
  it('achievements read the lifetime counters', () => {
    expect(ACHIEVEMENTS.find((a) => a.id === 'rainy-day-out')!.tracker).toMatchObject({ kind: 'fact', fact: 'museumVisits', op: '>=', v: MUSEUM.achievementVisits });
    expect(ACHIEVEMENTS.find((a) => a.id === 'say-cheese')!.tracker).toMatchObject({ kind: 'fact', fact: 'cheeseSold', op: '>=', v: DAIRY.achievementSold });
  });
  it('the saved instance keeps the counters (structuredClone round trip)', () => {
    const h = harness(); h.state.date.minute = 11 * 60; const m = h.add('skiMuseum'); h.run(1);
    h.arrive(h.guest({ budget: 100 }), m); h.run(15);
    const s = structuredClone(h.sys.get(m.id)!.save());
    expect(s.stats.served).toBe(1);
  });
});

describe('in a real resort (same seed, weather forced day by day)', () => {
  const mkSim = (): ReturnType<typeof createSim> => createSim({ size: 64, seed: 61, starterResort: true, mode: 'sandbox', startSeason: 'winter', now: () => 0, money: 5e6 } as never);
  const play = (kind: 'clear' | 'rain', days: number): { visits: number; baskets: number; arrivals: number } => {
    const sim = mkSim(), m = placeIndoor(sim, 'skiMuseum'), d = placeIndoor(sim, 'cheeseDairy');
    expect(m).toBeDefined(); expect(d).toBeDefined();
    let arr = 0; sim.bus.on('guest:arrived', () => { arr++; });
    for (let day = 0; day < days; day++) for (let t = 0; t < 240; t++) { sim.weather.current.kind = kind; sim.weather.current.fog = 0; sim.tick(1); }
    return { visits: sim.attractions.get(m!)!.stats.served, baskets: sim.attractions.get(d!)!.stats.served, arrivals: arr };
  };
  it('a rain day sends a bigger share of the guests into the museum than a clear day', () => {
    const clear = play('clear', 8), rain = play('rain', 8);
    expect(clear.visits).toBeGreaterThan(0);
    expect(clear.baskets).toBeGreaterThan(0);
    // rain brings fewer guests (weather rate 0.6) but the museum is the better stop: more visits PER ARRIVAL than on a clear day
    expect(rain.visits / rain.arrivals).toBeGreaterThan(clear.visits / clear.arrivals);
    console.log('indoor real resort', JSON.stringify({ clear, rain }));
  }, 240_000);
});
