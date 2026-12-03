/**
 * Completion margins of the scripted bot (docs/scenarios.md "Bot margins"): for each scenario id, the day (since the scenario start) each objective was met, the day the REQUIRED set was
 * complete, and the margin to the deadline. Usage: `npx vite-node scripts/analysis/scenarioMargins.ts race-town freestyle-valley wellness-retreat`.
 */
import { createSim } from '../../src/game/createSim';
import { Bot, runBot } from '../../src/game/bot';
import { SCENARIOS, scenarioSimOptions } from '../../src/config/scenarios';
import { deadlineDays } from '../../src/sim/scenario/ScenarioDef';

const ids = process.argv.slice(2).filter((a) => !a.startsWith('--'));
for (const def of SCENARIOS.filter((s) => !ids.length || ids.includes(s.id))) {
  const sim = createSim({ ...scenarioSimOptions(def), now: () => 0 }), bot = new Bot(sim), total = deadlineDays(def.deadline);
  for (let d = 0; d < total && sim.scenario!.active; d += 5) runBot(sim, bot, 5);
  const rows = def.objectives.map((o) => { const s = sim.scenario!.state(o.id)!; return { id: o.id, m: !!o.mandatory, day: s.metDay }; });
  const req = rows.filter((r) => r.m).map((r) => r.day);
  const ready = req.every((d) => d !== null) ? Math.max(...(req as number[])) : null;
  console.log(`${def.id}: deadline ${total} d, required set complete on day ${ready ?? 'NEVER'}${ready !== null ? ` (margin ${total - ready} d = ${Math.round(((total - ready) / total) * 100)} %)` : ''}`);
  console.log('  ' + rows.map((r) => `${r.id}${r.m ? '*' : ''}=${r.day === null ? '-' : Math.round(r.day)}`).join('  '));
  const f = sim.scenario!.finished; console.log(`  result ${f ? `${f.result} ${f.medal} score ${f.score}` : 'running'}`);
}
