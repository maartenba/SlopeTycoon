import { describe, expect, it } from 'vitest';
import { createSim } from '../../src/game/createSim';
import { Bot } from '../../src/game/bot';
import { getScenario, scenarioSimOptions } from '../../src/config/scenarios';
import { deadlineDays } from '../../src/sim/scenario/ScenarioDef';
import { MEDAL_RANK } from '../../src/sim/scenario/ScenarioRunner';
import { applySave, collectSave, stateHash } from '../../src/game/saveState';
import { NIGHT } from '../../src/config/night';
import { seasonOf } from '../../src/sim/Clock';

/** After Work Hill (0.15.0, docs/scenarios.md): the start, the scenario-only night numbers, the bots, a do-nothing loss, a save in the middle. */
const def = getScenario('after-work-hill')!;
const mk = () => createSim({ ...scenarioSimOptions(def), now: () => 0 });

describe('After Work Hill: the start', () => {
  it('1 December, winter, three stars, one winter of four months that ends 31 March; everything unlocked; no loan', () => {
    const sim = mk();
    expect(sim.game.date.day).toBe(120);
    expect(seasonOf(sim.game.date)).toBe('winter');
    expect(def.stars).toBe(3);
    expect(deadlineDays(def.deadline)).toBe(60);
    expect(def.startDay).toBeUndefined(); // winter starts on 1 December by default
    expect(seasonOf({ ...sim.game.date, day: 120 + 59 })).toBe('winter'); // the last day, 29 March... still winter (March is a winter month)
    expect(def.unlocks).toBe('all'); expect(sim.progression.open).toBe(true);
    expect(sim.loans.active().length).toBe(0); expect(sim.game.money).toBe(90_000);
  });
  it('the village (lodge, car park, toilets) plus ONE drag lift (T-bar) and ONE blue run; nothing lit, no snowcat, no patrol', () => {
    const sim = mk();
    const types = sim.buildings.all().map((b) => b.type);
    for (const t of ['baseLodge', 'parking', 'toilets']) expect(types, t).toContain(t);
    for (const t of ['groomerGarage', 'snowcatOutpost', 'patrolHub', 'ticketOffice']) expect(types, t).not.toContain(t);
    expect(sim.lifts.all().map((l) => l.kind)).toEqual(['tbar']);
    const runs = sim.runIndex.runs();
    expect(runs.length).toBe(1);
    expect(runs[0]!.difficulty).toBe(2); // blue
    expect(runs[0]!.poly.length).toBeGreaterThanOrEqual(NIGHT.minPoly); // long enough to floodlight
    expect(sim.night.litCount()).toBe(0);
  });
  it('the numbers: the evening ticket cap 0.35, 60 % of day guests stay and the evening ticket is 0.95 of the day ticket here; Career and other scenarios keep 0.12, 35 % and 0.78', () => {
    const sim = mk();
    expect(sim.night.capShare).toBe(0.35); expect(sim.guestSim.decider.nightStay).toBe(60); expect(sim.night.ticketShare).toBe(0.95);
    const career = createSim({ size: 64, seed: 5, now: () => 0 });
    expect(career.night.capShare).toBe(NIGHT.capShare); expect(career.night.ticketShare).toBe(NIGHT.ticketShare); expect(career.guestSim.decider.nightStay).toBe(NIGHT.stayShare);
    const other = createSim({ ...scenarioSimOptions(getScenario('first-tracks')!), now: () => 0 });
    expect(other.night.capShare).toBe(NIGHT.capShare); expect(other.guestSim.decider.nightStay).toBe(NIGHT.stayShare);
  });
  it('the lights come on: Auto evening hours count a lit run, and the evening guests stay through the gap before the night hours begin (Career too since 0.15.0)', () => {
    const sim = mk();
    const lift = sim.lifts.all()[0]!, run = sim.runIndex.runs()[0]!;
    expect(sim.liftOps.nightCloseToday(10)).toBe(0); // nothing lit yet
    expect(sim.setRunLit(sim.names.pisteId(run), true).ok).toBe(true);
    expect(sim.night.litAtTop(lift.top)).toBe(true);
    expect(sim.liftOps.nightCloseToday(10), 'a lift that will run night hours today').toBe(NIGHT.autoClose);
    expect(sim.liftOps.nightCloseNow(10), 'but not yet: still day hours').toBe(0);
    expect(sim.liftOps.nightCloseToday(NIGHT.autoClose + 0.5)).toBe(0);
  });
  it('Career: the same gap fix applies (a lit run on an Auto lift keeps the evening guests through the gap)', () => {
    const c = createSim({ size: 64, seed: 5, now: () => 0, starterResort: true, mode: 'sandbox' });
    const run = c.runIndex.runs().find((r) => c.night.reasonFor(r) === null)!;
    c.game.money = 500_000; c.game.date.day = 125;
    expect(c.setRunLit(c.names.pisteId(run), true).ok).toBe(true);
    expect(c.liftOps.nightCloseToday(10)).toBeGreaterThan(0);
  });
});

describe('After Work Hill: bots and the clock', () => {
  it('budget bot: the required set is done with 15-40 % of the deadline left, cash never below 0, bronze (neither silver nor gold)', () => {
    const total = deadlineDays(def.deadline), sim = mk(), bot = new Bot(sim, { respectBudget: true });
    expect(sim.game.money).toBeLessThanOrEqual(90_000);
    let ready: number | null = null, min = sim.game.money;
    for (let d = 0; d < total + 5 && sim.scenario!.active; d++) { bot.daily(); sim.tick(240); min = Math.min(min, sim.game.money); if (ready === null && sim.scenario!.ready) ready = sim.scenario!.elapsed; }
    expect(ready, 'every required objective met').not.toBeNull();
    expect(ready! / total, 'margin: at least 15 % left').toBeLessThanOrEqual(0.85);
    expect(ready! / total, 'margin: at most 40 % left').toBeGreaterThanOrEqual(0.6);
    expect(min).toBeGreaterThan(0);
    const f = sim.scenario!.finished!;
    expect(f.result).toBe('won'); expect(f.medal).toBe('bronze');
    expect(sim.night.litCount()).toBeGreaterThanOrEqual(1);
    expect(sim.night.ticketsIncome).toBeGreaterThan(def.objectives.find((o) => o.id === 'income')!.target);
  }, 300_000);
  it('the $5M bot lights two runs inside 25 days and wins gold; doing nothing loses ("Time is up")', () => {
    const sim = mk(), bot = new Bot(sim);
    for (let d = 0; d < 70 && sim.scenario!.active; d++) { bot.daily(); sim.tick(240); }
    const f = sim.scenario!.finished!;
    expect(f.result).toBe('won'); expect(MEDAL_RANK[f.medal]).toBe(MEDAL_RANK.gold);
    const idle = mk();
    for (let d = 0; d < 70 && idle.scenario!.active; d++) idle.tick(240);
    const g = idle.scenario!.finished!;
    expect(g.result).toBe('lost'); expect(g.reason).toMatch(/Time is up/);
    expect(idle.night.litCount()).toBe(0);
  }, 300_000);
});

describe('After Work Hill: save at 19:30 and reload', () => {
  it('a save in the middle of an evening reloads with the same state, the same evening bookkeeping and plays on identically', () => {
    const sim = mk(), bot = new Bot(sim, { respectBudget: true });
    for (let d = 0; d < 20; d++) { bot.daily(); sim.tick(240); }
    while (sim.game.date.minute < 19 * 60 + 30) sim.tick(1);
    expect(sim.night.boardings).toBeGreaterThan(0);
    const modules = structuredClone(collectSave(sim));
    const r = createSim({ size: sim.size, seed: sim.seed, now: () => 0, fromSave: structuredClone(modules) });
    applySave(sim, structuredClone(modules));
    const differing = (): string[] => { const x = stateHash(sim).parts, y = stateHash(r).parts; return Object.keys(x).filter((k) => x[k] !== y[k]); };
    expect(differing()).toEqual([]);
    expect(r.night.capShare).toBe(0.35); expect(r.guestSim.decider.nightStay).toBe(60); expect(r.night.ticketShare).toBe(0.95);
    expect(r.night.eveningShare()).toBe(sim.night.eveningShare());
    expect(JSON.stringify(r.scenario!.serialize())).toBe(JSON.stringify(sim.scenario!.serialize()));
    for (let d = 0; d < 6; d++) { r.ops.quality.attachTraffic(); r.tick(240); sim.ops.quality.attachTraffic(); sim.tick(240); }
    expect(differing()).toEqual([]);
  }, 300_000);
});
