import { describe, expect, it } from 'vitest';
import { createSim } from '../../src/game/createSim';
import { Bot } from '../../src/game/bot';
import { getScenario, scenarioSimOptions } from '../../src/config/scenarios';

/** 0.14.0 Lakeside Summer: Rudi speaks summer (no ski or snow advice) and points at the Downhill Race once a course stands. */
const mk = () => createSim({ ...scenarioSimOptions(getScenario('lakeside-summer')!), now: () => 0 });
const SKI = ['grooming.none', 'school.none', 'snow.none', 'season.winter'];

describe('Lakeside Summer: Rudi', () => {
  it('the first 20 days: at least 3 summer-relevant tips and no ski / snow advice', () => {
    const sim = mk(), bot = new Bot(sim, { respectBudget: true }), seen = new Set<string>();
    sim.advisor.evaluate(true);
    for (let d = 0; d < 20; d++) { bot.daily(); for (let h = 0; h < 24; h++) { sim.tick(10); for (const a of sim.advisor.top()) seen.add(a.id); } }
    const relevant = ['marketing.ready', 'marketing.summerCamp', 'patrol.none', 'toilets.none', 'hikers.hungry', 'energy.green', 'building.inactive', 'summer.camp', 'tour.water', 'tour.quad'];
    expect(relevant.filter((id) => seen.has(id)).length, [...seen].join()).toBeGreaterThanOrEqual(3);
    for (const id of SKI) expect(seen.has(id), id).toBe(false);
  }, 120_000);
  it('a valid downhill course and no race day booked: race.mtb.book shows; once booked it is gone', () => {
    const sim = mk(), bot = new Bot(sim, { respectBudget: true });
    for (let d = 0; d < 6; d++) { bot.daily(); sim.tick(240); }
    expect(sim.race.courses().some((c) => c.mtb && c.valid)).toBe(true);
    const booked = [...sim.raceDay.bookings], held = sim.raceDay.held, results = [...sim.raceDay.results]; sim.raceDay.bookings.length = 0; sim.raceDay.results.length = 0; sim.raceDay.held = 0; // the scripted bot already held one: pretend nobody ever booked sim.guestSim.store.count = Math.max(sim.guestSim.store.count, 20);
    sim.advisor.evaluate(true);
    expect(sim.advisor.ranked().map((a) => a.id)).toContain('race.mtb.book');
    sim.raceDay.bookings.push(...booked); sim.raceDay.held = held; sim.raceDay.results.push(...results); sim.advisor.evaluate(true);
    expect(sim.advisor.ranked().map((a) => a.id)).not.toContain('race.mtb.book');
  }, 120_000);
});
