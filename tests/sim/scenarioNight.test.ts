import { describe, expect, it } from 'vitest';
import { getScenario } from '../../src/config/scenarios';
import { NIGHT } from '../../src/config/night';
import { FACTS, validateScenario, type FactInfo, type ScenarioDef } from '../../src/sim/scenario/ScenarioDef';
import { evalFact, type ScenarioWorld } from '../../src/sim/scenario/ScenarioRunner';
import { NightSkiing, nightSkier } from '../../src/sim/night/NightSkiing';
import { RunSettings } from '../../src/sim/RunSettings';

/** 0.15.0 After Work Hill: scenario-only night modifiers, the four night facts, the evening-share bookkeeping and its save. */
const C = { family: 0, summer: 0, openDays: 0, happy: 0, famHappy: 0 };
const mk = (f: (d: ScenarioDef) => void): string => { const d = JSON.parse(JSON.stringify(getScenario('after-work-hill'))) as ScenarioDef; f(d); return validateScenario(d).errors.join('|'); };
const night = (): NightSkiing => new NightSkiing({ size: 64, runs: () => [], runId: () => 0, settings: new RunSettings(), gate: () => null, pay: () => true, refund: () => {} });

describe('night modifiers: validator', () => {
  it('the shipped definition is valid; the ranges are checked (cap 0.12..0.5, stay 35..70); unknown keys rejected', () => {
    expect(mk(() => {})).toBe('');
    expect(mk((d) => { d.modifiers.night!.capShare = 0.05; })).toMatch(/capShare/);
    expect(mk((d) => { d.modifiers.night!.capShare = 0.9; })).toMatch(/capShare/);
    expect(mk((d) => { d.modifiers.night!.stayShare = 20; })).toMatch(/stayShare/);
    expect(mk((d) => { d.modifiers.night!.ticketShare = 0.2; })).toMatch(/ticketShare/);
    expect(mk((d) => { d.modifiers.night!.ticketShare = 2; })).toMatch(/ticketShare/);
    expect(mk((d) => { d.modifiers.night!.stayShare = 99; })).toMatch(/stayShare/);
    expect(mk((d) => { (d.modifiers.night as Record<string, unknown>).fogShare = 1; })).toMatch(/unknown key 'fogShare'/);
    expect(mk((d) => { (d.starter as { lift: { kind: string } }).lift.kind = 'rocket'; })).toMatch(/starter\.lift\.kind/);
    expect(mk((d) => { (d.starter as { lift: { difficulty: number } }).lift.difficulty = 9; })).toMatch(/starter\.lift\.difficulty/);
  });
});

describe('night modifiers: the numbers', () => {
  it('without an override the cap is the Career 12 %, and the evening skier share is 35 %', () => {
    expect(night().capShare).toBe(NIGHT.capShare);
    let n = 0; for (let id = 0; id < 1000; id++) if (nightSkier(id, 5, false)) n++;
    expect(n).toBeGreaterThan(300); expect(n).toBeLessThan(400);
  });
  it('a raised cap lets the evening ticket take a bigger share of the day\'s lift income', () => {
    const career = night(), hill = night(); hill.capShare = 0.35;
    let c = 0, h = 0;
    for (let k = 0; k < 40; k++) { c += career.ticketFor(40, 1, 1000) > 0 ? 1 : 0; h += hill.ticketFor(40, 1, 1000) > 0 ? 1 : 0; }
    expect(c).toBe(Math.floor((0.12 * 1000) / (40 * NIGHT.ticketShare)));
    expect(h).toBe(Math.floor((0.35 * 1000) / (40 * NIGHT.ticketShare)));
    expect(h).toBeGreaterThan(2 * c);
  });
  it('a bigger stay share keeps more day guests, and every guest kept at 35 % is also kept at 50 % (same hash, higher threshold)', () => {
    let a = 0, b = 0;
    for (let id = 0; id < 2000; id++) { const s35 = nightSkier(id, 9, false), s50 = nightSkier(id, 9, false, 50); if (s35) { expect(s50).toBe(true); a++; } if (s50) b++; }
    expect(b).toBeGreaterThan(a * 1.25);
    for (let id = 0; id < 200; id++) expect(nightSkier(id, 3, true, 70), 'overnight guests ignore the day-guest share').toBe(nightSkier(id, 3, true));
  });
});

describe('night facts', () => {
  const NEW = ['litRuns', 'eveningRides', 'eveningIncome', 'eveningShare'];
  it('catalogue: the four facts exist; the cumulative ones are monotonic, the share is a percent', () => {
    const info = (id: string): FactInfo => (FACTS as readonly FactInfo[]).find((f) => f.id === id)!;
    for (const id of NEW) expect(info(id), id).toBeTruthy();
    expect(info('eveningRides').mono).toBe(true); expect(info('eveningIncome').mono).toBe(true);
    expect(info('litRuns').mono).toBeFalsy(); expect(info('eveningShare').unit).toBe('percent'); expect(info('eveningIncome').unit).toBe('money');
  });
  it('a fixture without the hooks reads 0; the hooks are read', () => {
    const bare = { facts: () => ({}) } as unknown as ScenarioWorld;
    for (const id of NEW) expect(evalFact(bare, id as never, undefined, C), id).toBe(0);
    const w = { facts: () => ({}), litRuns: () => 2, eveningRides: () => 340, eveningIncome: () => 5100, eveningShare: () => 9.5 } as unknown as ScenarioWorld;
    expect(evalFact(w, 'litRuns', undefined, C)).toBe(2); expect(evalFact(w, 'eveningRides', undefined, C)).toBe(340);
    expect(evalFact(w, 'eveningIncome', undefined, C)).toBe(5100); expect(evalFact(w, 'eveningShare', undefined, C)).toBe(9.5);
  });
  it('the evening share is last closed month\'s evening tickets over its lift income, and a month with no lift income is 0', () => {
    const n = night();
    expect(n.eveningShare()).toBe(0);
    n.ticketFor(40, 1, 1000); n.ticketFor(40, 1, 1000); // 2 x $31.2
    n.closeMonth(624);
    expect(n.eveningShare()).toBeCloseTo(10, 5);
    n.ticketFor(40, 20, 1000);
    expect(n.eveningShare(), 'the running month does not count until it closes').toBeCloseTo(10, 5);
    n.closeMonth(0); expect(n.eveningShare()).toBe(0);
  });
  it('save: a pristine night system is still null (older saves and goldens hash the same); the month bookkeeping round-trips; an older save loads with 0', () => {
    const a = night();
    expect(a.serialize()).toBeNull();
    a.ticketFor(40, 1, 1000); a.closeMonth(500); a.ticketFor(40, 20, 1000);
    const data = JSON.parse(JSON.stringify(a.serialize())) as Record<string, number>;
    const b = night(); b.load(data);
    expect(b.eveningShare()).toBeCloseTo(a.eveningShare(), 9);
    expect(JSON.stringify(b.serialize())).toBe(JSON.stringify(a.serialize()));
    const old = { ...data }; delete old.mt; delete old.ls;
    const c = night(); c.load(old); expect(c.eveningShare()).toBe(0);
  });
});
