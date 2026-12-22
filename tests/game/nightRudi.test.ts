import { describe, expect, it } from 'vitest';
import { createSim } from '../../src/game/createSim';
import { getScenario, scenarioSimOptions } from '../../src/config/scenarios';

/** 0.15.0: Rudi speaks up early in After Work Hill: the night tip inside the first days, from day one with every unlock open. */
describe('After Work Hill: Rudi in the first days', () => {
  it('shows night.lit and a grooming tip within 10 days of doing nothing', () => {
    const sim = createSim({ ...scenarioSimOptions(getScenario('after-work-hill')!), now: () => 0 });
    const first = new Map<string, number>();
    sim.advisor.evaluate(true);
    for (let d = 0; d < 10; d++) for (let h = 0; h < 24; h++) {
      sim.tick(10);
      for (const a of sim.advisor.top()) if (!first.has(a.id)) first.set(a.id, d + h / 24);
    }
    if (process.env.RUDI_PROBE) console.log([...first.entries()]);
    expect(first.has('night.lit'), 'night.lit').toBe(true);
    expect(first.get('night.lit')!, 'night.lit early').toBeLessThanOrEqual(1);
    expect(first.has('grooming.none'), 'a groomer tip too').toBe(true);
  });
  it('after lighting the run: no night.nolift while the lift is on Auto; with its evening switched Off the tip appears', () => {
    const sim = createSim({ ...scenarioSimOptions(getScenario('after-work-hill')!), now: () => 0 });
    sim.advisor.evaluate(true);
    expect(sim.setRunLit(sim.names.pisteId(sim.runIndex.runs()[0]!), true).ok).toBe(true);
    sim.advisor.evaluate(true);
    expect(sim.advisor.top().map((a) => a.id)).not.toContain('night.nolift');
    expect(sim.advisor.top().map((a) => a.id)).not.toContain('night.lit');
    sim.liftOps.setNightHours(sim.lifts.all()[0]!.id, 0);
    sim.advisor.evaluate(true);
    expect(sim.advisor.top().map((a) => a.id)).toContain('night.nolift');
  });
});
