import { describe, expect, it } from 'vitest';
import { createSim } from '../../src/game/createSim';
import { Bot, runBot } from '../../src/game/bot';
import { getScenario, scenarioSimOptions } from '../../src/config/scenarios';
import { FACTS, validateScenario, type FactInfo, type ScenarioDef } from '../../src/sim/scenario/ScenarioDef';
import { evalFact, type ScenarioWorld } from '../../src/sim/scenario/ScenarioRunner';
import { applySave, collectSave, stateHash } from '../../src/game/saveState';

/** 0.10.0 content facts (Race Town, Freestyle Valley, Wellness Retreat): the fact catalogue, the reader, the live values and the save round trip. */
const NEW = ['raceDays', 'worldCupsHeld', 'raceCourses', 'snowParks', 'parkJams', 'spaVisits', 'hotSpringSpas', 'weddings'];

describe('scenario content facts: catalogue and reader', () => {
  it('the eight facts exist; cumulative ones are monotonic, the live ones are not', () => {
    for (const id of NEW) expect(FACTS.some((f) => f.id === id), id).toBe(true);
    const mono = (id: string): boolean => !!(FACTS as readonly FactInfo[]).find((f) => f.id === id)!.mono;
    for (const id of ['raceDays', 'worldCupsHeld', 'parkJams', 'weddings']) expect(mono(id), id).toBe(true);
    for (const id of ['raceCourses', 'snowParks', 'spaVisits', 'hotSpringSpas']) expect(mono(id), id).toBe(false);
  });
  it('a fixture without the new hooks reads 0 (older fixtures keep working); the hooks are read, raceCourses takes a run difficulty', () => {
    const bare = { facts: () => ({}) } as unknown as ScenarioWorld;
    for (const id of NEW) expect(evalFact(bare, id as never, id === 'raceCourses' ? 4 : undefined, { family: 0, summer: 0, openDays: 0, happy: 0, famHappy: 0 })).toBe(0);
    const w = { facts: () => ({}), raceDaysHeld: () => 5, worldCupsHeld: () => 1, raceCourses: (d?: number) => (d === 4 ? 1 : 2), snowParks: () => 3, parkJamsHeld: () => 4, spaVisits: () => 99, hotSpringSpas: () => 2, weddingsHeld: () => 6 } as unknown as ScenarioWorld;
    const c = { family: 0, summer: 0, openDays: 0, happy: 0, famHappy: 0 };
    expect(NEW.map((id) => evalFact(w, id as never, id === 'raceCourses' ? 4 : undefined, c))).toEqual([5, 1, 1, 3, 4, 99, 2, 6]);
    expect(evalFact(w, 'raceCourses', undefined, c)).toBe(2);
  });
  it('the validator accepts raceCourses with a difficulty and rejects an unknown argument or an argument on the others', () => {
    const base = JSON.parse(JSON.stringify(getScenario('race-town'))) as ScenarioDef;
    expect(validateScenario(base).errors).toEqual([]);
    const bad = JSON.parse(JSON.stringify(base)) as ScenarioDef; bad.objectives[0]!.arg = 9; expect(validateScenario(bad).errors.join()).toMatch(/difficulty must be 1, 2, 3 or 4/);
    const bad2 = JSON.parse(JSON.stringify(base)) as ScenarioDef; bad2.objectives[1]!.arg = 3; expect(validateScenario(bad2).errors.join()).toMatch(/takes no argument/);
  });
});

describe('scenario content facts: live values of the scripted bot (60 days)', () => {
  const play = (id: string, days: number) => { const sim = createSim({ ...scenarioSimOptions(getScenario(id)!), now: () => 0 }); const bot = new Bot(sim); runBot(sim, bot, days); return sim; };
  const val = (sim: ReturnType<typeof play>, oid: string): number => sim.scenario!.state(oid)!.value;

  it('Race Town: course, club race days and the World Cup follow the sim counters', () => {
    const sim = play('race-town', 60);
    expect(sim.raceDay.held).toBeGreaterThan(0);
    expect(val(sim, 'races')).toBe(sim.raceDay.held);
    expect(val(sim, 'course')).toBe(sim.race.courses().filter((c) => c.valid && !c.mtb).length);
    expect(val(sim, 'course')).toBeGreaterThanOrEqual(1);
    expect(val(sim, 'black')).toBe(0); // the bot marks a red course
    expect(val(sim, 'worldcup')).toBe(sim.events.history.worldCup ?? 0);
  }, 120_000);
  it('Freestyle Valley: snow parks and held Park Jam days', () => {
    const sim = play('freestyle-valley', 60);
    expect(val(sim, 'park')).toBe(sim.park.parks().filter((p) => p.valid).length);
    expect(val(sim, 'park')).toBeGreaterThanOrEqual(1);
    expect(sim.parkJam.held).toBeGreaterThan(0);
    expect(val(sim, 'jams')).toBe(sim.parkJam.held);
  }, 120_000);
  it('Wellness Retreat: a Hot Spring Spa on a placed spring, visits = what the spas served, weddings = the chapel counter (the scenario enables them)', () => {
    const sim = play('wellness-retreat', 150);
    expect(val(sim, 'spring')).toBe(1);
    const served = sim.attractions.all().filter((a) => a.b.type === 'spa').reduce((n, a) => n + a.stats.served, 0);
    expect(served).toBeGreaterThan(0);
    expect(val(sim, 'visits')).toBe(served);
    expect(sim.wedding.enabled).toBe(true);
    expect(val(sim, 'weddings')).toBe(sim.wedding.count);
    expect(sim.wedding.count).toBeGreaterThanOrEqual(1);
  }, 120_000);
  it('weddings stay off in every other scenario (their economy is unchanged)', () => {
    for (const id of ['first-tracks', 'family-valley', 'race-town', 'freestyle-valley']) expect(createSim({ ...scenarioSimOptions(getScenario(id)!), now: () => 0 }).wedding.enabled, id).toBe(false);
  });
  it('save + reload keeps the counters and the objective values identical', () => {
    const sim = play('race-town', 45);
    const held = sim.raceDay.held, before = sim.scenario!.view().objectives.map((o) => [o.id, o.value]);
    const env = collectSave(sim);
    const b = createSim({ ...scenarioSimOptions(getScenario('race-town')!), now: () => 0, fromSave: structuredClone(env) } as never);
    applySave(sim, structuredClone(env)); // control: the same save applied in place (what the save-load tests compare)
    expect(b.raceDay.held).toBe(held);
    expect(b.scenario!.view().objectives.map((o) => [o.id, o.value])).toEqual(sim.scenario!.view().objectives.map((o) => [o.id, o.value]));
    expect(before.find((r) => r[0] === 'races')![1]).toBe(held);
    const x = stateHash(sim).parts, y = stateHash(b).parts;
    expect(Object.keys({ ...x, ...y }).filter((k) => x[k] !== y[k])).toEqual([]);
  }, 120_000);
});

describe('scenario content: Rudi', () => {
  it('Wellness Retreat: Rudi suggests the spa in the cold season whatever the guest mix (the scenario asks for one)', () => {
    const run = (id: string): string[] => {
      const sim = createSim({ ...scenarioSimOptions(getScenario(id)!), now: () => 0 }), bot = new Bot(sim, { policy: null }), seen = new Set<string>();
      for (let d = 0; d < 55; d += 5) { runBot(sim, bot, 5); for (const a of sim.advisor.ranked()) seen.add(a.id); }
      return [...seen];
    };
    expect(run('wellness-retreat')).toContain('spa.build');
  }, 120_000);
});
