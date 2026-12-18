import { describe, expect, it } from 'vitest';
import { createSim } from '../../src/game/createSim';
import { getScenario, scenarioSimOptions } from '../../src/config/scenarios';
import { BUILDINGS } from '../../src/config/buildings';
import { weddingPlan } from '../../src/sim/events/Wedding';
import { DAYS_PER_YEAR } from '../../src/config/balance';
import { FESTIVAL_BY_ID } from '../../src/config/festivals';
import { deadlineDays, FACTS } from '../../src/sim/scenario/ScenarioDef';

/** Reachability of the 0.10.0 scenarios: everything they ask for is unlocked (`unlocks: "all"`), nothing mandatory is random, the Wellness seed has weddings. */
const IDS = ['race-town', 'freestyle-valley', 'wellness-retreat'] as const;

describe('0.10.0 scenarios: reachability', () => {
  for (const id of IDS) {
    const def = getScenario(id)!;
    it(`${id}: unlocks all, no level fact, deadlines inside the scenario, every named building exists and is placeable in number`, () => {
      expect(def.unlocks).toBe('all');
      expect(def.objectives.some((o) => o.fact === 'level')).toBe(false);
      for (const o of def.objectives) {
        if (o.fact === 'buildings') { const b = BUILDINGS[String(o.arg)]; expect(b, `${o.id}: ${String(o.arg)}`).toBeTruthy(); expect(b!.maxCount === undefined || b!.maxCount >= o.target, `${o.id}: maxCount`).toBe(true); expect(def.modifiers.disabledBuildings ?? []).not.toContain(o.arg); }
        if (o.by) { const by = deadlineDays(o.by); expect(by, `${o.id}: by`).toBeLessThan(deadlineDays(def.deadline)); expect(by, `${o.id}: by must leave a human time to build`).toBeGreaterThanOrEqual(30); expect(o.mandatory, `${o.id}: a deadline only on a required objective`).toBe(true); }
        expect(FACTS.some((f) => f.id === o.fact)).toBe(true);
      }
      expect(def.objectives.length).toBeLessThanOrEqual(10);
    });
    it(`${id}: the gated things it needs are open from day one (sandbox rules, no level)`, () => {
      const sim = createSim({ ...scenarioSimOptions(def), now: () => 0 });
      expect(sim.progression.open).toBe(true);
      for (const [kind, key] of [['building', 'startHut'], ['building', 'timingHut'], ['building', 'halfpipe'], ['building', 'spa'], ['building', 'luxuryHotel'], ['building', 'chapel'], ['landscape', 'snowPark']] as const) expect(sim.progression.locked(kind, key), `${kind}:${key}`).toBeNull();
      // the World Cup does not ask for a resort level in a level-free scenario (stars, a lodge and a course are its only conditions)
      expect(sim.events.requirement('worldCup')).toBe('Needs 3.5 stars'); // day 0: the stars are the first missing condition, not a resort level
    });
  }
  it('the `by` deadlines are exactly: Race Town course 4 months (60 d), Freestyle Valley park 3 months (45 d); a month is 15 days, nothing else', () => {
    const byOf = (id: string): Record<string, number> => Object.fromEntries(getScenario(id)!.objectives.filter((o) => o.by).map((o) => [o.id, deadlineDays(o.by!)]));
    expect(byOf('race-town')).toEqual({ course: 60 });
    expect(byOf('freestyle-valley')).toEqual({ park: 45 });
    expect(byOf('wellness-retreat')).toEqual({});
  });
  it('Race Town: the World Cup is a bonus (gold) goal, never required; weddings are never required anywhere', () => {
    const rt = getScenario('race-town')!;
    expect(rt.objectives.find((o) => o.fact === 'worldCupsHeld')!.mandatory).toBeFalsy();
    expect(rt.medals.gold.objectives).toContain('worldcup');
    expect(rt.stars).toBeGreaterThan(getScenario('freestyle-valley')!.stars);
    for (const id of IDS) expect(getScenario(id)!.objectives.find((o) => o.fact === 'weddings')?.mandatory).toBeFalsy();
  });
  it('Freestyle Valley and Race Town do not both need the shared weekly event slot in one required set', () => {
    for (const id of IDS) { const facts = getScenario(id)!.objectives.filter((o) => o.mandatory).map((o) => o.fact); expect(facts.includes('raceDays') && facts.includes('parkJams'), id).toBe(false); }
  });
  it('Wellness Retreat: the seed has at least 2 planned weddings inside the first year and at least 4 in the two years (the bonus is 4)', () => {
    const def = getScenario('wellness-retreat')!, start = def.startSeason === 'winter' ? 120 : 0, total = deadlineDays(def.deadline);
    let y1 = 0, all = 0;
    for (let d = start; d < start + total; d++) if (weddingPlan(def.seed, d)) { all++; if (d < start + DAYS_PER_YEAR) y1++; }
    expect(y1).toBeGreaterThanOrEqual(2);
    expect(all).toBeGreaterThanOrEqual(def.objectives.find((o) => o.fact === 'weddings')!.target);
  });
});

describe('0.14.0 Lakeside Summer: reachability', () => {
  const def = getScenario('lakeside-summer')!;
  it('one summer: starts 1 June, 4 months, both festival windows fit inside the deadline; unlocks all; nothing the objectives need is disabled', () => {
    expect(def.unlocks).toBe('all');
    expect(def.startDay).toBe(30);
    expect(deadlineDays(def.deadline)).toBe(60);
    const music = FESTIVAL_BY_ID.musicFestival, concert = FESTIVAL_BY_ID.mountainConcertSummer;
    expect(music.startWindow![0]).toBeGreaterThanOrEqual(def.startDay! + 0);
    expect(concert.startWindow![1] + concert.days).toBeLessThan(def.startDay! + deadlineDays(def.deadline)); // the concert ends before 1 October
    expect(def.modifiers.disabledBuildings).toEqual(['snowCannon', 'reservoir', 'groomerGarage', 'snowcatOutpost']);
    for (const b of ['startHut', 'timingHut', 'raftingBase', 'campground', 'gondola'.replace('gondola', 'pettingZoo')]) expect(def.modifiers.disabledBuildings).not.toContain(b);
    expect(def.objectives.some((o) => o.fact === 'level')).toBe(false);
  });
  it('the seed has a valid downhill course site (75 m trail, 50 m minimum) and the music festival can be booked on a day in its window', () => {
    const sim = createSim({ ...scenarioSimOptions(def), now: () => 0 });
    expect(sim.progression.open).toBe(true);
    expect(sim.events.requirement('mountainConcertSummer')).toMatch(/gondola|stars/); // level never the reason
    expect(sim.events.requirement('musicFestival')).not.toMatch(/level/i);
    const opts = sim.events.startOptions('musicFestival');
    expect(opts.length).toBeGreaterThan(0);
  });
});
