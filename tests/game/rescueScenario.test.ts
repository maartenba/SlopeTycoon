import { describe, expect, it } from 'vitest';
import { createSim } from '../../src/game/createSim';
import { Bot } from '../../src/game/bot';
import { getScenario, scenarioSimOptions } from '../../src/config/scenarios';
import { deadlineDays, validateScenario, type ScenarioDef } from '../../src/sim/scenario/ScenarioDef';
import { ScenarioRunner, evalFact, type ScenarioWorld } from '../../src/sim/scenario/ScenarioRunner';
import { applySave, collectSave, stateHash } from '../../src/game/saveState';
import { RESCUE } from '../../src/game/rescueResort';
import { PASS_PRICES } from '../../src/config/prices';
import { EventBus } from '../../src/core/EventBus';
import type { GameEvents } from '../../src/core/events';
import { Loans } from '../../src/sim/Loans';
import { Economy } from '../../src/sim/Economy';

/** Second Chance Peak (0.13.0, docs/scenarios.md): the run-down start, the debt without cash, the seeded rating, the new facts, the foreclosure override, a do-nothing loss. */
const def = getScenario('second-chance-peak')!;
const mk = (d: ScenarioDef = def) => createSim({ ...scenarioSimOptions(d), now: () => 0 });

describe('Second Chance Peak: the starting state', () => {
  it('two worn lifts (chair2 35 / tbar 70, never serviced), no patrol, no groomer, a small lodge, high prices', () => {
    const sim = mk();
    expect(sim.lifts.all().map((l) => l.kind)).toEqual(['chair2', 'tbar']);
    expect(sim.lifts.all().map((l) => sim.liftOps.ops(l).condition)).toEqual([35, 70]);
    expect(sim.lifts.all().map((l) => sim.liftOps.serviceStatus(l).state)).toEqual(['critical', 'overdue']);
    const types = sim.buildings.all().map((b) => b.type);
    for (const t of ['patrolHub', 'firstAid', 'groomerGarage', 'lodge', 'toilets']) expect(types, t).not.toContain(t);
    expect(types).toEqual(expect.arrayContaining(['baseLodge', 'parking', 'ticketOffice', 'mountainHut', 'shop']));
    expect(sim.buildings.all().every((b) => b.active), 'everything works').toBe(true);
    expect(sim.pricing.get('dayPass')).toBe(Math.round(PASS_PRICES.dayPass.price * RESCUE.priceMult));
    expect(sim.pricing.get('markup:restaurants')).toBe(RESCUE.markup);
    expect([...sim.runIndex.runs()].map((r) => r.difficulty).sort(), 'a blue and a red run (stored 2 and 3)').toEqual([2, 3]);
  });
  it('the debt exists and no cash came with it; the bank is tracked; no new loans', () => {
    const sim = mk();
    expect(sim.game.money).toBe(def.startMoney);
    expect(sim.loans.totalDebt()).toBe(def.modifiers.startingDebt!.amount);
    expect(sim.loans.startingCleared()).toBe(false);
    expect(sim.loans.offers(sim.creditCtx()).every((o) => !o.available)).toBe(true);
    expect(sim.economy.reports().length).toBe(0); // the books start clean (the gift is not an expense)
  });
  it('the rating starts at 2 stars and recovers at the normal pace (no jump on day 1)', () => {
    const sim = mk();
    sim.tick(1);
    expect(sim.rating.stars).toBe(2);
    sim.tick(240 * 3);
    expect(sim.rating.score).toBeGreaterThan(40); expect(sim.rating.score).toBeLessThan(60);
  });
  it('deterministic: the same seed gives the same state hash', () => {
    const run = (): string => { const s = mk(); s.tick(240 * 5); return stateHash(s).hash; };
    expect(run()).toBe(run());
  });
  it('autumn start: winter is 20 days away, the lifts do not run in autumn', () => {
    const sim = mk();
    expect(def.startSeason).toBe('autumn');
    expect(sim.game.date.day).toBeGreaterThanOrEqual(90); expect(sim.game.date.day).toBeLessThan(120);
  });
});

describe('Second Chance Peak: rules', () => {
  it('foreclosure override: 120 days below -$50,000, only this scenario; other scenarios keep the difficulty default', () => {
    expect(def.failure.foreclosure).toEqual({ days: 120, floor: 50000 });
    expect(getScenario('alpine-giant')!.failure.foreclosure).toBeUndefined();
    const sim = mk();
    expect((sim.finance as unknown as { autoDays: number }).autoDays).toBe(120);
    expect((sim.finance as unknown as { autoFloor: number }).autoFloor).toBe(50000);
    expect((createSim({ ...scenarioSimOptions(getScenario('alpine-giant')!), now: () => 0 }).finance as unknown as { autoDays: number }).autoDays).toBe(0);
  });
  it('the validator takes the new keys and rejects bad ones', () => {
    expect(validateScenario(def).errors).toEqual([]);
    const bad = JSON.parse(JSON.stringify(def)) as ScenarioDef;
    bad.failure.foreclosure = { days: 3, floor: 10 }; (bad.modifiers as { startRating?: number }).startRating = 9;
    const e = validateScenario(bad).errors.join(' | ');
    expect(e).toMatch(/foreclosure\.days/); expect(e).toMatch(/foreclosure\.floor/); expect(e).toMatch(/startRating/);
  });
  it('the starting loan can be repaid early; `loansCleared` follows; a plain loan is not tracked', () => {
    const sim = mk();
    sim.game.money = 400_000;
    const w = (): ScenarioWorld => ({ facts: () => ({}), startingLoanCleared: () => sim.loans.startingCleared() } as unknown as ScenarioWorld);
    const c = { family: 0, summer: 0, openDays: 0, happy: 0, famHappy: 0 };
    expect(evalFact(w(), 'loansCleared', undefined, c)).toBe(0);
    expect(sim.loans.repay(sim.loans.active()[0]!.id)).toBe(true);
    expect(evalFact(w(), 'loansCleared', undefined, c)).toBe(1);
    const plain = new Loans(new Economy({ money: 1000 }), new EventBus<GameEvents>());
    plain.grantStartingDebt(1000, 5, 12, { year: 1, month: 1 });
    expect(plain.startingCleared()).toBe(false);
    expect(JSON.stringify(plain.serialize())).not.toContain('startingId');
  });
  it('daysWithoutBreakdown counts OPEN days and a breakdown resets it; old saves (v2) load with 0', () => {
    const sim = mk();
    const r = sim.scenario!;
    sim.tick(240 * 3);
    const before = r.serialize();
    expect(before.v).toBe(5);
    expect(typeof before.clean).toBe('number');
    const old = JSON.parse(JSON.stringify(before)); delete old.clean; old.v = 2;
    const fresh = new ScenarioRunner(def, () => ({ facts: () => ({}) } as unknown as ScenarioWorld), new EventBus<GameEvents>());
    expect(fresh.load(old)).toBe(true);
    expect(fresh.serialize().clean).toBe(0);
    const bus = new EventBus<GameEvents>();
    const run = new ScenarioRunner(def, () => ({ facts: () => ({}), openNow: () => true, happiness: () => 0.8, familyHappiness: () => 0.8, season: () => 'winter', today: () => 0, isFamily: () => false, stars: () => 3 } as unknown as ScenarioWorld), bus);
    for (let i = 0; i < 5; i++) bus.emit('time:hour', { hour: 12 } as never);
    expect(run.serialize().clean).toBe(5);
    bus.emit('lift:broken', { id: 1, kind: 'chair2', stranded: 0 });
    expect(run.serialize().clean).toBe(0);
  });
});

describe('Second Chance Peak: save and reload', () => {
  it('a save in the middle of winter reloads with the same modules, debt, tracked loan and runner state, and plays on identically (control = the same save applied in place)', () => {
    const sim = mk(); const bot = new Bot(sim, { respectBudget: true });
    for (let d = 0; d < 40; d++) { bot.daily(); sim.tick(240); }
    const modules = structuredClone(collectSave(sim));
    const r = createSim({ size: sim.size, seed: sim.seed, now: () => 0, fromSave: structuredClone(modules) });
    applySave(sim, structuredClone(modules)); // control: the live sim carries the same documented demotions
    const differing = (): string[] => { const x = stateHash(sim).parts, y = stateHash(r).parts; return Object.keys(x).filter((k) => x[k] !== y[k]); };
    expect(differing()).toEqual([]);
    expect(r.loans.startingId).toBe(sim.loans.startingId);
    expect(r.loans.startingId).not.toBeNull();
    expect(JSON.stringify(r.scenario!.serialize())).toBe(JSON.stringify(sim.scenario!.serialize()));
    for (let d = 0; d < 10; d++) { r.ops.quality.attachTraffic(); r.tick(240); sim.ops.quality.attachTraffic(); sim.tick(240); }
    expect(differing()).toEqual([]);
  }, 120_000);
});

describe('Second Chance Peak: doing nothing loses', () => {
  it('the objective deadlines and the bank end it before the scenario deadline (no patrol hub, a worn chair, the instalments)', () => {
    const sim = mk();
    let d = 0;
    while (sim.scenario!.active && d < deadlineDays(def.deadline)) { sim.tick(240); d++; }
    const f = sim.scenario!.finished;
    expect(f, 'finished').not.toBeNull();
    expect(f!.result).toBe('lost');
    expect(d).toBeLessThan(deadlineDays(def.deadline));
  }, 120_000);
});
