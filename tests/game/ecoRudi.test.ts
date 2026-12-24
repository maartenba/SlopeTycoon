import { describe, expect, it } from 'vitest';
import { createSim } from '../../src/game/createSim';
import { Bot } from '../../src/game/bot';
import { getScenario, scenarioSimOptions } from '../../src/config/scenarios';

/** 0.17.0: Rudi speaks up early in A Breath of Fresh Air: the green-power tip from day one (the objectives need generators before any energy is measured). */
describe('A Breath of Fresh Air: Rudi in the first days', () => {
  it('shows energy.green on day one, and stops once a generator works', () => {
    const sim = createSim({ ...scenarioSimOptions(getScenario('breath-of-fresh-air')!), now: () => 0 });
    sim.advisor.evaluate(true);
    expect(sim.advisor.top().map((a) => a.id)).toContain('energy.green');
    const a = sim.advisor.top().find((x) => x.id === 'energy.green')!;
    expect(a.title).toMatch(/council/i);
    const bot = new Bot(sim, { respectBudget: true });
    expect(bot.place('solarArray')).toBe(true);
    sim.tick(2); expect(sim.energy.hasRenewable()).toBe(true);
    sim.advisor.evaluate(true);
    expect(sim.advisor.top().map((x) => x.id)).not.toContain('energy.green');
  });
  it('in another scenario (and in a career game) the day-one tip does not show', () => {
    const sim = createSim({ ...scenarioSimOptions(getScenario('after-work-hill')!), now: () => 0 });
    sim.advisor.evaluate(true);
    expect(sim.advisor.top().map((a) => a.id)).not.toContain('energy.green');
  });
});
