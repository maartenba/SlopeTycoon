/**
 * Budget-respecting calibration (docs/scenarios.md "Human-like bot"): the scripted bot with `respectBudget` (no $5M top-up: the opening is paid from the scenario's real start money).
 * Prints per scenario the opening spend, the minimum cash (and minimum cash net of loans), loans taken, the day each objective was met and the margin of the REQUIRED set.
 * Usage: `npx vite-node scripts/analysis/scenarioBudget.ts [race-town freestyle-valley wellness-retreat] [--budget=0]` (`--budget=0` = the old $5M bot for comparison).
 */
import { createSim } from '../../src/game/createSim';
import { Bot } from '../../src/game/bot';
import { SCENARIOS, scenarioSimOptions } from '../../src/config/scenarios';
import { deadlineDays } from '../../src/sim/scenario/ScenarioDef';

const args = process.argv.slice(2), ids = args.filter((a) => !a.startsWith('--')), budget = !args.includes('--budget=0');
for (const def0 of SCENARIOS.filter((s) => (ids.length ? ids.includes(s.id) : ['race-town', 'freestyle-valley', 'wellness-retreat', 'lakeside-summer', 'after-work-hill', 'breath-of-fresh-air'].includes(s.id)))) {
  if (process.env.SEED) def0.seed = Number(process.env.SEED); // try another seed without editing the JSON
  const def = def0;
  const sim = createSim({ ...scenarioSimOptions(def), now: () => 0 }), start = sim.game.money;
  const bot = new Bot(sim, { respectBudget: budget }), total = deadlineDays(def.deadline);
  const opening = start - sim.game.money;
  let min = sim.game.money, minNet = sim.game.money - sim.loans.totalDebt(), loans = sim.loans.active().length, day = 0;
  while (day < total && sim.scenario!.active) {
    bot.daily(); sim.tick(240); day++;
    min = Math.min(min, sim.game.money); minNet = Math.min(minNet, sim.game.money - sim.loans.totalDebt()); loans = Math.max(loans, sim.loans.active().length);
  }
  const rows = def.objectives.map((o) => { const s = sim.scenario!.state(o.id)!; return { id: o.id, m: !!o.mandatory, day: s.metDay }; });
  const req = rows.filter((r) => r.m).map((r) => r.day), ready = req.every((d) => d !== null) ? Math.max(...(req as number[])) : null;
  console.log(`${def.id} [${budget ? 'budget' : '5M bot'}] start $${start}, opening spend $${Math.round(opening)} (cash after opening $${Math.round(start - opening)}), min cash $${Math.round(min)}, min cash net of loans $${Math.round(minNet)}, loans taken ${loans}, failures ${JSON.stringify(bot.report?.failures ?? [])}`);
  console.log(`  deadline ${total} d, required set ${ready === null ? 'NOT COMPLETE' : `done day ${Math.round(ready)} (margin ${Math.round(total - ready)} d = ${Math.round(((total - ready) / total) * 100)} %)`}; ` + rows.map((r) => `${r.id}${r.m ? '*' : ''}=${r.day === null ? '-' : Math.round(r.day)}`).join(' '));
  const f = sim.scenario!.finished; console.log(`  result ${f ? `${f.result} ${f.medal} score ${f.score} (${f.reason})` : 'running'}, stars ${sim.rating.stars}, final cash $${Math.round(sim.game.money)}`);
}
