import { describe, expect, it } from 'vitest';
import { RACE_DAY } from '../../../src/config/race';
import { absDay, advanceTo, nextSaturday, raceFixture } from './helpers';

/** 0.11.0 weather stories: an avalanche hold that keeps a booked course closed moves the race one day later (once); when it cannot move, the fee is refunded. */
const hold = (s: ReturnType<typeof raceFixture>['s'], id: number, day: number): void => {
  const run = s.runIndex.runs().find((r) => s.names.pisteId(r) === id)!;
  for (const t of run.tiles) s.safety.avalanche.inst[t] = 2.5;
  s.safety.avalanche.fresh = 4;
  s.weatherStories.active.push({ id: 'avalanche', start: day, until: day + 2, keys: [id] });
  s.openStatus.closeTiles([...run.tiles], 'Avalanche danger', s.getSimTick(), 480);
};
describe('weather stories: a held course moves the booked race', () => {
  it('Saturday booking moves to Sunday, once; the fee stays paid', () => {
    const { s, id } = raceFixture();
    const sat = nextSaturday(s);
    expect(s.bookRaceDay(id, sat)).toBeNull();
    advanceTo(s, sat, 8);
    hold(s, id, sat);
    const money = s.game.money;
    advanceTo(s, sat, 10.2);
    expect(s.raceDay.session).toBeNull();
    expect(s.raceDay.bookings.map((b) => [b.day, b.moved])).toEqual([[sat + 1, true]]);
    expect(s.game.money).toBeLessThan(money + RACE_DAY.cost); // no refund (only a day of income)
  }, 120_000);
  it('a Sunday booking cannot move to a Monday: refunded', () => {
    const { s, id } = raceFixture();
    const sun = nextSaturday(s) + 1;
    expect(s.bookRaceDay(id, sun)).toBeNull();
    advanceTo(s, sun, 8);
    hold(s, id, sun);
    const money = s.game.money;
    advanceTo(s, sun, 10.2);
    expect(s.raceDay.session).toBeNull();
    expect(s.raceDay.bookings.length).toBe(0);
    expect(s.game.money).toBeGreaterThanOrEqual(money + RACE_DAY.cost - 5_000);
    expect(absDay(s)).toBe(sun);
  }, 120_000);
});
