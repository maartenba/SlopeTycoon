import { describe, expect, it } from 'vitest';
import { createSim } from '../../src/game/createSim';
import { Bot, runBot } from '../../src/game/bot';
import { getScenario, scenarioSimOptions } from '../../src/config/scenarios';
import { FACTS, validateScenario, type FactInfo, type ScenarioDef } from '../../src/sim/scenario/ScenarioDef';
import { evalFact, type ScenarioWorld } from '../../src/sim/scenario/ScenarioRunner';
import { countSummerActivities } from '../../src/config/summer';
import { seasonOf } from '../../src/sim/Clock';

/** 0.14.0 summer facts (Lakeside Summer): catalogue, reader, validator, live values, save v3 -> v4. */
const NEW = ['festivalsHeld', 'mtbCourses', 'summerActivities', 'tourRiders'];
const C = { family: 0, summer: 0, openDays: 0, happy: 0, famHappy: 0 };
const lake = () => getScenario('lakeside-summer')!;
const play = (days: number) => { const sim = createSim({ ...scenarioSimOptions(lake()), now: () => 0 }); const bot = new Bot(sim, { respectBudget: true }); runBot(sim, bot, days); return sim; };

describe('summer facts: catalogue, reader, validator', () => {
  it('the four facts exist; cumulative ones are monotonic', () => {
    for (const id of NEW) expect(FACTS.some((f) => f.id === id), id).toBe(true);
    const mono = (id: string): boolean => !!(FACTS as readonly FactInfo[]).find((f) => f.id === id)!.mono;
    expect(mono('festivalsHeld')).toBe(true); expect(mono('tourRiders')).toBe(true);
    expect(mono('mtbCourses')).toBe(false); expect(mono('summerActivities')).toBe(false);
  });
  it('a fixture without hooks reads 0; the hooks are read; activities are derived from the active buildings', () => {
    const bare = { facts: () => ({}), buildings: () => [] } as unknown as ScenarioWorld;
    for (const id of NEW) expect(evalFact(bare, id as never, id === 'festivalsHeld' ? 'musicFestival' : undefined, C)).toBe(0);
    const w = { facts: () => ({}), festivalsHeld: (i: string) => (i === 'musicFestival' ? 2 : 0), mtbCourses: (d?: number) => (d === 4 ? 1 : 3), tourRiders: () => 40,
      buildings: () => [{ type: 'campground', active: true }, { type: 'viewpoint', active: true }, { type: 'treehouse', active: true }, { type: 'pettingZoo', active: false }, { type: 'quadBase', active: true }] } as unknown as ScenarioWorld;
    expect(evalFact(w, 'festivalsHeld', 'musicFestival', C)).toBe(2);
    expect(evalFact(w, 'mtbCourses', 4, C)).toBe(1); expect(evalFact(w, 'mtbCourses', undefined, C)).toBe(3);
    expect(evalFact(w, 'tourRiders', undefined, { ...C, tours: 90 })).toBe(90);
    expect(evalFact(w, 'summerActivities', undefined, C)).toBe(3); // campground, viewpoint + treehouse (one kind), quad base; the inactive zoo does not count
    expect(countSummerActivities(['campground', 'campground', 'crag'])).toBe(2);
  });
  it('the validator rejects an unknown festival id, a missing festival argument and startDay out of range', () => {
    const mk = (f: (d: ScenarioDef) => void): string => { const d = JSON.parse(JSON.stringify(lake())) as ScenarioDef; f(d); return validateScenario(d).errors.join('|'); };
    expect(mk(() => {})).toBe('');
    expect(mk((d) => { d.objectives.find((o) => o.id === 'music')!.arg = 'nope'; })).toMatch(/unknown festival id 'nope'/);
    expect(mk((d) => { delete d.objectives.find((o) => o.id === 'music')!.arg; })).toMatch(/needs an argument/);
    expect(mk((d) => { d.objectives.find((o) => o.id === 'trails')!.arg = 3; })).toMatch(/takes no argument/);
    expect(mk((d) => { d.startDay = 200; })).toMatch(/startDay/);
  });
});

describe('Lakeside Summer: live values (scripted budget bot, 30 days)', () => {
  const sim = play(30);
  const val = (id: string): number => sim.scenario!.state(id)!.value;
  it('starts on 1 June with the village only; ski buildings are disabled', () => {
    const fresh = createSim({ ...scenarioSimOptions(lake()), now: () => 0 });
    expect(fresh.game.date.day).toBe(30);
    expect(fresh.buildings.all().map((b) => b.type).sort()).toEqual(['baseLodge', 'parking', 'toilets']);
    expect(fresh.progression.locked('building', 'snowCannon')).toMatch(/Not available/);
    expect(fresh.progression.locked('building', 'groomerGarage')).toMatch(/Not available/);
    expect(fresh.progression.locked('building', 'startHut')).toBeNull();
    expect(seasonOf(fresh.game.date)).toBe('summer');
  });
  it('facts follow the sim counters', () => {
    expect(val('music')).toBe(sim.events.history.musicFestival ?? 0);
    expect(val('race')).toBe(sim.raceDay.held);
    expect(val('activities')).toBe(countSummerActivities(sim.buildings.all().filter((b) => b.active).map((b) => b.type)));
    expect(val('activities')).toBeGreaterThanOrEqual(5);
    expect(sim.race.courses().some((c) => c.mtb && c.valid)).toBe(true);
    let riders = 0; for (const a of sim.attractions.all()) if (a.spec.tour) riders += sim.tours.lifetimeRiders(a);
    expect(val('tours')).toBeGreaterThanOrEqual(riders);
  }, 120_000);
  it('tour riders survive a demolished base; a v3 save loads with 0 tours', () => {
    const s = play(40);
    const before = s.scenario!.state('tours')!.value;
    expect(before).toBeGreaterThan(0);
    for (const a of s.attractions.all()) if (a.spec.tour) s.buildings.remove(a.b.id);
    s.buildings.reevaluate(); s.tick(240);
    expect(s.scenario!.state('tours')!.value).toBeGreaterThanOrEqual(before);
    const save = JSON.parse(JSON.stringify(s.scenario!.serialize())); save.v = 3; delete save.tours; delete save.toursLast;
    const fresh = createSim({ ...scenarioSimOptions(lake()), now: () => 0 });
    expect(fresh.scenario!.load(save)).toBe(true);
    expect(fresh.scenario!.serialize().tours).toBe(0);
  }, 180_000);
  it('never leaves summer: the 4-month deadline ends on 1 October', () => {
    const s = createSim({ ...scenarioSimOptions(lake()), now: () => 0 });
    for (let d = 0; d < 59; d++) { s.tick(240); expect(seasonOf(s.game.date), `day ${d}`).toBe('summer'); }
  }, 120_000);
  it('doing nothing loses on the deadline (never bankrupt, never winter)', () => {
    const s = createSim({ ...scenarioSimOptions(lake()), now: () => 0 });
    for (let d = 0; d < 61 && s.scenario!.active; d++) s.tick(240);
    expect(s.scenario!.finished).toMatchObject({ result: 'lost', reason: 'Time is up.' });
  }, 120_000);
});

describe('Lakeside Summer: the budget bot (calibration pin)', () => {
  it('wins bronze with 10-25 % of the deadline to spare, cash never below 0, no silver, no gold', () => {
    const def = lake(), total = 60;
    const sim = createSim({ ...scenarioSimOptions(def), now: () => 0 }), bot = new Bot(sim, { respectBudget: true });
    expect(sim.game.money).toBeLessThanOrEqual(def.startMoney!);
    let ready: number | null = null, min = sim.game.money;
    for (let d = 0; d < total + 5 && sim.scenario!.active; d++) { bot.daily(); sim.tick(240); min = Math.min(min, sim.game.money); if (ready === null && sim.scenario!.ready) ready = sim.scenario!.elapsed; }
    expect(ready).not.toBeNull();
    const margin = (total - ready!) / total;
    expect(margin, `margin ${(margin * 100).toFixed(0)} %`).toBeGreaterThanOrEqual(0.1);
    expect(margin).toBeLessThanOrEqual(0.25);
    expect(min).toBeGreaterThan(0);
    expect(sim.scenario!.finished).toMatchObject({ result: 'won', medal: 'bronze' });
    expect(sim.scenario!.finished!.score).toBeLessThan(130);
  }, 120_000);
});
