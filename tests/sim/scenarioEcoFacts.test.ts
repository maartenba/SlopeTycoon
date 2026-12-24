import { describe, expect, it } from 'vitest';
import { EventBus } from '../../src/core/EventBus';
import type { GameEvents } from '../../src/core/events';
import { getScenario } from '../../src/config/scenarios';
import { ENERGY } from '../../src/config/energy';
import { FACTS, SCENARIO_VERSION, validateScenario, type FactInfo, type ScenarioDef } from '../../src/sim/scenario/ScenarioDef';
import { ScenarioRunner, evalFact, type ScenarioWorld } from '../../src/sim/scenario/ScenarioRunner';

/** 0.17.0 A Breath of Fresh Air: the six eco facts, the month bookkeeping of the green share and its save (v5). */
const C = { family: 0, summer: 0, openDays: 0, happy: 0, famHappy: 0 };
const NEW = ['greenShare', 'sustainability', 'forestLost', 'railShare', 'ecoCertified', 'greenKinds'];
const info = (id: string): FactInfo => (FACTS as readonly FactInfo[]).find((f) => f.id === id)!;

describe('eco facts: catalogue and hooks', () => {
  it('six facts exist; the certificate is monotonic, the shares are percents; the shipped definition is valid', () => {
    for (const id of NEW) expect(info(id), id).toBeTruthy();
    expect(info('ecoCertified').mono).toBe(true);
    for (const id of ['greenShare', 'forestLost', 'railShare']) expect(info(id).unit, id).toBe('percent');
    expect(validateScenario(getScenario('breath-of-fresh-air')).errors).toEqual([]);
  });
  it('a fixture without the hooks reads 0; the hooks are read; the green share comes from the counters', () => {
    const bare = { facts: () => ({}) } as unknown as ScenarioWorld;
    for (const id of NEW) expect(evalFact(bare, id as never, undefined, C), id).toBe(0);
    const w = { facts: () => ({}), sustainability: () => 88, forestLost: () => 2.5, railShare: () => 23, ecoCertified: () => true, greenKinds: () => 3 } as unknown as ScenarioWorld;
    expect(evalFact(w, 'sustainability', undefined, C)).toBe(88); expect(evalFact(w, 'forestLost', undefined, C)).toBe(2.5);
    expect(evalFact(w, 'railShare', undefined, C)).toBe(23); expect(evalFact(w, 'ecoCertified', undefined, C)).toBe(1); expect(evalFact(w, 'greenKinds', undefined, C)).toBe(3);
    expect(evalFact(bare, 'greenShare', undefined, { ...C, green: 47 })).toBe(47);
  });
});

describe('green share bookkeeping (a runner on a fake grid)', () => {
  const def = JSON.parse(JSON.stringify(getScenario('breath-of-fresh-air'))) as ScenarioDef;
  def.objectives = def.objectives.filter((o) => o.id === 'green50'); def.objectives[0]!.hold = undefined; def.objectives[0]!.target = 99; // a lone, never-met objective: the runner only reads the grid
  const mk = (grid: { demand: number; applied: number }) => {
    const bus = new EventBus<GameEvents>(); let day = 0;
    const world = { facts: () => ({ lifetime: 0 }), today: () => day, stars: () => 0, money: () => 0, openNow: () => false, happiness: () => -1, familyHappiness: () => -1, season: () => 'winter', gridDay: () => grid } as unknown as ScenarioWorld;
    const r = new ScenarioRunner(def, () => world, bus);
    r.begin();
    return { r, bus, nextDay: (): void => { day++; bus.emit('day:changed', {} as never); }, grid };
  };
  it('the month share is applied / demand of the closed month (never above the 60 % cap), and the running month does not count', () => {
    const g = { demand: 100, applied: ENERGY.maxOffsetShare * 100 };
    const t = mk(g);
    for (let d = 0; d < 15; d++) t.nextDay();
    expect(t.r.view().objectives.find((o) => o.id === 'green50')!.value, 'no month closed yet').toBe(0);
    t.bus.emit('finance:monthClosed', { year: 0, month: 0, net: 0, income: 0, expense: 0 } as never);
    t.nextDay();
    const v = t.r.view().objectives.find((o) => o.id === 'green50')!.value;
    expect(v).toBeCloseTo(60, 5); expect(v).toBeLessThanOrEqual(ENERGY.maxOffsetShare * 100 + 1e-9);
    g.applied = 20;
    for (let d = 0; d < 15; d++) t.nextDay();
    t.bus.emit('finance:monthClosed', { year: 0, month: 1, net: 0, income: 0, expense: 0 } as never);
    t.nextDay();
    expect(t.r.view().objectives.find((o) => o.id === 'green50')!.value).toBeLessThan(60);
  });
  it('save v5 round-trips the sums; a v4 save loads with 0; nothing extra is written while the grid is idle', () => {
    expect(SCENARIO_VERSION).toBe(5);
    const g = { demand: 50, applied: 20 };
    const t = mk(g);
    for (let d = 0; d < 7; d++) t.nextDay();
    const s = JSON.parse(JSON.stringify(t.r.serialize())) as Record<string, unknown> & { gd?: number; ga?: number; gs?: number };
    expect(s.v).toBe(5); expect(s.gd).toBeGreaterThan(0); expect(s.ga).toBeGreaterThan(0);
    const t2 = mk({ demand: 0, applied: 0 }); expect(t2.r.load(s)).toBe(true);
    expect(JSON.stringify(t2.r.serialize())).toBe(JSON.stringify(t.r.serialize()));
    const idle = mk({ demand: 0, applied: 0 }); idle.nextDay();
    const z = idle.r.serialize() as unknown as Record<string, unknown>; expect('gd' in z || 'ga' in z || 'gs' in z).toBe(false);
    const old = { ...s, v: 4 }; delete old.gd; delete old.ga; delete old.gs;
    const t3 = mk({ demand: 0, applied: 0 }); expect(t3.r.load(old)).toBe(true);
    expect((t3.r.serialize() as unknown as Record<string, unknown>).gd).toBeUndefined();
  });
});
