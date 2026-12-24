import { describe, expect, it } from 'vitest';
import { createSim } from '../../src/game/createSim';
import { Bot } from '../../src/game/bot';
import { policyFor } from '../../src/game/botPolicies';
import { getScenario, scenarioSimOptions } from '../../src/config/scenarios';
import { deadlineDays } from '../../src/sim/scenario/ScenarioDef';
import { MEDAL_RANK } from '../../src/sim/scenario/ScenarioRunner';
import { applySave, collectSave, stateHash } from '../../src/game/saveState';
import { ENERGY } from '../../src/config/energy';
import { seasonOf } from '../../src/sim/Clock';
import { formatGameDate } from '../../src/sim/calendar';

/** A Breath of Fresh Air (0.17.0, docs/scenarios.md): the start, the bots, a do-nothing loss, a cannon-heavy resort without green power, a save in the middle of a month. */
const def = getScenario('breath-of-fresh-air')!;
const mk = () => createSim({ ...scenarioSimOptions(def), now: () => 0 });

describe('A Breath of Fresh Air: the start', () => {
  it('1 October, autumn, four stars, 18 months (270 days) that end 1 April; everything unlocked; $160,000 and no loan', () => {
    const sim = mk();
    expect(formatGameDate(sim.game.date).chip).toMatch(/1 Oct/);
    expect(seasonOf(sim.game.date)).toBe('autumn');
    expect(def.stars).toBe(4); expect(deadlineDays(def.deadline)).toBe(270);
    expect(def.unlocks).toBe('all'); expect(sim.progression.open).toBe(true);
    expect(sim.loans.active().length).toBe(0); expect(sim.game.money).toBe(160_000);
    expect(def.failure).toEqual({ bankrupt: true });
  });
  it('the village (lodge, car park, toilets) plus ONE chairlift and ONE blue run; no generator, no snowmaking; the snowscooter and quad bases stay allowed', () => {
    const sim = mk();
    const types = sim.buildings.all().map((b) => b.type);
    for (const t of ['baseLodge', 'parking', 'toilets']) expect(types, t).toContain(t);
    for (const t of ['solarArray', 'windTurbine', 'smallHydro', 'snowCannon', 'reservoir']) expect(types, t).not.toContain(t);
    expect(sim.lifts.all().map((l) => l.kind)).toEqual(['chair2']);
    expect(sim.runIndex.runs().length).toBe(1);
    expect(def.modifiers.disabledBuildings ?? []).toEqual([]);
    expect(policyFor(def.id)).toBeTruthy();
  });
  it('the objectives: five required, the 60 % grid cap holds (green share target below it), gold = half green + a fifth by train', () => {
    const req = def.objectives.filter((o) => o.mandatory).map((o) => o.id);
    expect(req).toEqual(['green', 'sustain', 'forest', 'guests', 'stars']);
    const g50 = def.objectives.find((o) => o.id === 'green50')!;
    expect(g50.target).toBeLessThanOrEqual(ENERGY.maxOffsetShare * 100);
    expect(def.medals.gold.objectives).toEqual(['green50', 'rail']);
    expect(def.objectives.find((o) => o.id === 'rail')!.target).toBe(20);
    expect(def.objectives.find((o) => o.id === 'cert')!.mandatory).toBeFalsy();
  });
});

describe('A Breath of Fresh Air: bots and the clock', () => {
  it('budget bot: the required set is done with 15-40 % of the deadline left, cash never below 0, bronze (neither silver nor gold)', () => {
    const total = deadlineDays(def.deadline), sim = mk(), bot = new Bot(sim, { respectBudget: true });
    let ready: number | null = null, min = sim.game.money;
    for (let d = 0; d < total + 5 && sim.scenario!.active; d++) { bot.daily(); sim.tick(240); min = Math.min(min, sim.game.money); if (ready === null && sim.scenario!.ready) ready = sim.scenario!.elapsed; }
    expect(ready, 'every required objective met').not.toBeNull();
    expect(ready! / total, 'margin: at least 15 % left').toBeLessThanOrEqual(0.85);
    expect(ready! / total, 'margin: at most 40 % left').toBeGreaterThanOrEqual(0.6);
    expect(min).toBeGreaterThan(0);
    const f = sim.scenario!.finished!;
    expect(f.result).toBe('won'); expect(f.medal).toBe('bronze');
    expect(sim.energy.hasRenewable()).toBe(true);
    expect(sim.scenario!.state('rail')!.met, 'the station + campaign carry a fifth of the arrivals').toBe(true);
  }, 300_000);
  it('the $5M bot (one more generator kind) wins gold; doing nothing loses ("Time is up") with the green objective open', () => {
    const total = deadlineDays(def.deadline), sim = mk(), bot = new Bot(sim);
    for (let d = 0; d < total + 5 && sim.scenario!.active; d++) { bot.daily(); sim.tick(240); }
    const f = sim.scenario!.finished!;
    expect(f.result).toBe('won'); expect(MEDAL_RANK[f.medal]).toBe(MEDAL_RANK.gold);
    const idle = mk();
    for (let d = 0; d < total + 5 && idle.scenario!.active; d++) idle.tick(240);
    const g = idle.scenario!.finished!;
    expect(g.result).toBe('lost'); expect(g.reason).toMatch(/Time is up/);
    expect(idle.scenario!.state('green')!.met).toBe(false);
  }, 400_000);
  it('a cannon-heavy resort with no green power and no Eco Centre cannot hold the sustainability score, and misses the green objective', () => {
    const sim = mk(), base = policyFor(def.id)!;
    const bot = new Bot(sim, { respectBudget: true, policy: { ...base, script: { daily: (b) => { if (!b.sim.buildings.all().some((x) => x.type === 'ticketOffice')) b.place('ticketOffice'); } } } });
    for (let d = 0; d < 270 && sim.scenario!.active; d++) {
      bot.daily();
      if (d === 0 || d % 10 === 0) { const c0 = sim.game.money; sim.game.money = 1e6; if (!sim.buildings.all().some((b) => b.type === 'reservoir')) bot.place('reservoir'); for (let k = 0; k < 8 && sim.buildings.all().filter((b) => b.type === 'snowCannon').length < 40; k++) bot.place('snowCannon'); sim.game.money = c0 - (1e6 - sim.game.money); }
      sim.tick(240);
    }
    expect(sim.buildings.all().filter((b) => b.type === 'snowCannon').length).toBeGreaterThanOrEqual(30);
    expect(sim.scenario!.state('sustain')!.met, 'six months at 85').toBe(false);
    expect(sim.scenario!.state('green')!.met).toBe(false);
    expect(sim.scenario!.finished!.result).toBe('lost');
  }, 400_000);
});

describe('A Breath of Fresh Air: save in the middle of a month and reload', () => {
  it('a save with part of a month on the books reloads with the same state, the same green-share bookkeeping and plays on identically', () => {
    const sim = mk(), bot = new Bot(sim, { respectBudget: true });
    for (let d = 0; d < 52; d++) { bot.daily(); sim.tick(240); } // 52 days: 7 days into the fourth month
    const ser = sim.scenario!.serialize();
    expect(ser.v).toBe(5); expect(ser.gd ?? 0).toBeGreaterThan(0); expect(ser.ga ?? 0).toBeGreaterThan(0); expect(ser.gs ?? 0).toBeGreaterThan(0);
    const modules = structuredClone(collectSave(sim));
    const r = createSim({ size: sim.size, seed: sim.seed, now: () => 0, fromSave: structuredClone(modules) });
    applySave(sim, structuredClone(modules));
    const differing = (): string[] => { const x = stateHash(sim).parts, y = stateHash(r).parts; return Object.keys(x).filter((k) => x[k] !== y[k]); };
    expect(differing()).toEqual([]);
    expect(JSON.stringify(r.scenario!.serialize())).toBe(JSON.stringify(sim.scenario!.serialize()));
    for (let d = 0; d < 20; d++) { r.ops.quality.attachTraffic(); r.tick(240); sim.ops.quality.attachTraffic(); sim.tick(240); }
    expect(differing()).toEqual([]);
    expect(JSON.stringify(r.scenario!.serialize())).toBe(JSON.stringify(sim.scenario!.serialize()));
  }, 300_000);
});
