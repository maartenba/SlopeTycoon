import { describe, expect, it } from 'vitest';
import { createSim } from '../../src/game/createSim';
import { getScenario, scenarioSimOptions } from '../../src/config/scenarios';

/** 0.13.1: Rudi speaks up early in Second Chance Peak: a Patrol Hub tip and a price tip inside the first ~7 days. */
describe('Second Chance Peak: Rudi in the first week', () => {
  it('shows patrol.none and price.fair within 7 days', () => {
    const sim = createSim({ ...scenarioSimOptions(getScenario('second-chance-peak')!), now: () => 0 });
    const first = new Map<string, number>();
    sim.advisor.evaluate(true);
    for (let d = 0; d < 7; d++) for (let h = 0; h < 24; h++) {
      sim.tick(10);
      for (const a of sim.advisor.top()) if (!first.has(a.id)) first.set(a.id, d + h / 24);
    }
    if (process.env.RUDI_PROBE) console.log([...first.entries()]);
    expect(first.has('patrol.none'), 'patrol.none').toBe(true);
    expect(first.has('price.fair'), 'price.fair').toBe(true);
  });
});
