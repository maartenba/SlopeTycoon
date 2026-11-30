import { describe, expect, it } from 'vitest';
import { PARK } from '../../../src/config/park';
import { RACE_DAY } from '../../../src/config/race';
import { ParkJam, jamScores, type ParkJamDeps } from '../../../src/sim/park/ParkJam';
import { absDay, advanceTo, nextSaturday, prepareCourse, mainRun } from '../race/helpers';
import { parkFixture, freestylers } from './helpers';
import type { ParkInfo } from '../../../src/sim/park/SnowPark';

import { buildEventsView } from '../../../src/ui/eventsFormat';
describe('Park Jam day events card (0.9.1)', () => {
  it('lists the park with dates, blockers and the booked jam as upcoming', () => {
    const { s, id } = parkFixture(2, 61); s.setRunPark(id, true); s.tick(1);
    const today = absDay(s), v = buildEventsView(s.events, today, s.game.money, { raceDay: s.raceDay, courses: s.race.courses(), courseName: (c) => s.courseName(c), jam: { parkJam: s.parkJam, parks: s.park.parks(), parkName: (p) => s.parkName(p) } });
    expect(v.parkJamCard!.parks.length).toBe(1); expect(v.parkJamCard!.options[id]!.some((o) => !o.blocker)).toBe(true);
    s.bookParkJam(id, nextSaturday(s));
    const v2 = buildEventsView(s.events, today, s.game.money, { raceDay: s.raceDay, courses: s.race.courses(), courseName: (c) => s.courseName(c), jam: { parkJam: s.parkJam, parks: s.park.parks(), parkName: (p) => s.parkName(p) } });
    expect(v2.upcoming.some((u) => u.id === `parkJam:${id}` && u.cancellable)).toBe(true);
  });
});
describe('Park Jam day (0.9.1)', () => {
  it('books on a winter weekend only, 2 days ahead, shares the one event day a week with race days, paid', () => {
    const { s, id } = parkFixture(2, 61);
    expect(s.setRunPark(id, true).ok).toBe(true); s.tick(1);
    const sat = nextSaturday(s);
    expect(s.parkJam.blocker(id, absDay(s) + 1)).toMatch(/notice|Saturday/);
    expect(s.parkJam.blocker(id, sat + 2)).toMatch(/Saturday or Sunday/);
    expect(s.parkJam.blocker(424242, sat)).toMatch(/Pick a snow park/);
    const money = s.game.money;
    expect(s.bookParkJam(id, sat)).toBeNull();
    expect(money - s.game.money).toBe(PARK.jam.cost);
    expect(s.parkJam.blocker(id, sat + 1)).toMatch(/one event day a week/i);
    // the race-day side of the shared limit: a Club Race the same week is refused
    prepareCourse(s, 2); // (huts only; the run is already a park, a course needs the flag too)
    s.setRunCourse(s.names.pisteId(mainRun(s)), true); s.tick(1);
    const cid = s.names.pisteId(mainRun(s));
    expect(s.raceDay.blocker(cid, sat)).toMatch(/one (race|event) day a week/i);
    expect(s.parkJam.cancel(id, sat)).toBe(true);
    expect(s.parkJam.blocker(id, sat + 7)).toBeNull();
    expect(s.bookRaceDay(cid, sat)).toBeNull();
    expect(s.parkJam.blocker(id, sat + 1)).toMatch(/one event day a week/i);
  }, 120_000);
  it('closes the park 10:00-14:00 (reason Park Jam), draws spectators, posts a winner + score, pays, reopens', () => {
    const { s, id } = parkFixture(2, 61);
    s.setRunPark(id, true); s.guestSim.spawner.rateMult = 4; s.tick(1);
    const sat = nextSaturday(s);
    expect(s.bookParkJam(id, sat)).toBeNull();
    advanceTo(s, sat, 9);
    const t0 = mainRun(s).tiles[0]!, st = (): ReturnType<typeof s.openStatus.pisteAt> => s.openStatus.pisteAt(t0 % s.size, (t0 / s.size) | 0);
    const rec0 = s.economy.ledger.recreation ?? 0;
    advanceTo(s, sat, 11.5);
    const j = s.parkJam.session!;
    expect(j).not.toBeNull();
    expect(j.field).toBeGreaterThanOrEqual(PARK.jam.field[0]); expect(j.field).toBeLessThanOrEqual(PARK.jam.field[1]);
    expect(st()?.open).toBe(false); expect(st()?.reason).toMatch(/Park Jam/);
    expect(s.park.active().length).toBe(0); // closed to the public: no freestyler is lapping
    expect(j.spectators.length).toBeGreaterThan(0); expect(j.spectators.length).toBeLessThanOrEqual(PARK.jam.maxSpectators);
    advanceTo(s, sat, 14.3);
    expect(s.parkJam.session).toBeNull();
    const r = s.parkJam.results[0]!;
    expect(r.park).toBe(id); expect(r.score).toBeGreaterThan(40); expect(r.score).toBeLessThanOrEqual(100); expect(r.winner).toMatch(/^[A-Z]\. /);
    expect((s.economy.ledger.recreation ?? 0) - rec0).toBeGreaterThanOrEqual(r.field * PARK.jam.entryFee);
    expect(st()?.reason ?? '').not.toMatch(/Park Jam/);
    expect(s.runList().find((x) => x.id === id)!.park.text).toMatch(/Last Park Jam: .+ points/);
    void freestylers; void RACE_DAY;
  }, 180_000);
  it('a park that is closed on the day cancels the jam and refunds the fee', () => {
    const { s, id } = parkFixture(2, 61);
    s.setRunPark(id, true); s.tick(1);
    const sat = nextSaturday(s);
    s.bookParkJam(id, sat);
    advanceTo(s, sat, 8);
    s.setRunClosed(id, true);
    advanceTo(s, sat, 10.2);
    expect(s.parkJam.session).toBeNull(); expect(s.parkJam.bookings.length).toBe(0);
  }, 180_000);
  it('scores are a pure function: shape, features and a Halfpipe help; the winner is the best of the field', () => {
    const a = jamScores(61, 100, 7, 18, 0.5, 6, false), b = jamScores(61, 100, 7, 18, 0.5, 6, false);
    expect(a).toEqual(b); expect(a.length).toBe(18);
    expect([...a].sort((x, y) => y - x)).toEqual(a);
    expect(jamScores(61, 100, 7, 18, 1, 6, false)[0]!).toBeGreaterThan(jamScores(61, 100, 7, 18, 0.1, 6, false)[0]!);
    expect(jamScores(61, 100, 7, 18, 0.5, 6, true)[0]!).toBeGreaterThan(a[0]!);
    expect(a[0]!).toBeLessThanOrEqual(100);
  });
  it('the Snowboard Park Jam promotion adds riders and spectators', () => {
    const park = { id: 1, valid: true, open: true, shape: 0.8, features: 6, pipe: null, reason: null, run: { tiles: [1, 2] } } as unknown as ParkInfo;
    const run = (campaign: boolean): { field: number; cap: number } => {
      let t = 0; const news: string[] = [];
      const d: ParkJamDeps = { seed: 3, day: () => t, weekday: (a) => a % 7, inSeason: () => true, funds: () => 1e6, pay: () => true, refund: () => undefined, earn: () => undefined, parks: () => [park], parkName: () => 'X park',
        raceInWeek: () => false, worldCupOn: () => false, usedSponsors: () => new Set(), campaign: () => campaign, close: () => undefined, send: () => [], fed: () => undefined, news: (m) => news.push(m) };
      const j = new ParkJam(d); t = 100; j.bookings.push({ park: 1, day: 104 }); t = 104; j.onHour(10);
      return { field: j.session!.field, cap: j.capFor() };
    };
    const a = run(false), b = run(true);
    expect(b.field).toBe(a.field + PARK.jam.campaignField); expect(b.cap).toBe(a.cap + PARK.jam.campaignSpectators);
    expect(b.cap).toBeLessThanOrEqual(PARK.jam.maxSpectators);
  });
});
