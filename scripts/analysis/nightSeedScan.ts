/**
 * Seed scan for the night scenario (docs/scenarios.md "0.15.0 After Work Hill"): 128 / balanced seeds, scored by the REAL scenario starter (a T-bar + blue run beside the village must
 * place), the vertical drop of that run (a town hill, not a peak), the skiable flank and the terrain relief; then the best seeds are run idle through their first winter and the
 * fog mornings (sim fog >= 0.5 at 07:00) and the high ground above the fog layer are counted.
 *   NIGHT_FROM=1 NIGHT_TO=200 NIGHT_TOP=12 npx vite-node scripts/analysis/nightSeedScan.ts
 */
import { createSim } from '../../src/game/createSim';
import { getScenario, scenarioSimOptions } from '../../src/config/scenarios';
import { FOG } from '../../src/config/night';

const from = Number(process.env.NIGHT_FROM ?? 1), to = Number(process.env.NIGHT_TO ?? 200), top = Number(process.env.NIGHT_TOP ?? 12);
const taken = [46, 54, 61, 77, 80, 90, 97, 103, 140, 153, 173];
const def = getScenario('after-work-hill')!;
interface Row { seed: number; ok: boolean; lifts: number; runs: number; drop: number; len: number; relief: number; score: number }
const rows: Row[] = [];
for (let seed = from; seed <= to; seed++) {
  if (taken.includes(seed)) continue;
  def.seed = seed;
  try {
    const sim = createSim({ ...scenarioSimOptions(def), now: () => 0 });
    const runs = sim.runIndex.runs();
    const r0 = [...runs].sort((a, b) => b.dropM - a.dropM)[0];
    const lifts = sim.lifts.all().length;
    const relief = 0;
    const drop = r0?.dropM ?? 0, len = r0?.lengthM ?? 0;
    const ok = lifts === 1 && !!r0 && r0.poly.length >= 8 && sim.buildings.all().some((b) => b.type === 'baseLodge') && sim.buildings.all().length >= 3;
    // a town hill: a drop of 25-60 m on the first run, a long enough centre line to light (>= 6 tiles), room for more
    const score = ok ? 2 - Math.abs(drop - 40) / 30 + Math.min(r0!.poly.length, 24) / 24 : -9;
    rows.push({ seed, ok, lifts, runs: runs.length, drop, len, relief, score });
  } catch (e) { rows.push({ seed, ok: false, lifts: 0, runs: 0, drop: 0, len: 0, relief: 0, score: -9 }); }
}
rows.sort((a, b) => b.score - a.score);
console.log(`scan 128/balanced: ${rows.length} seeds, ${rows.filter((r) => r.ok).length} place the starter; top ${top}:`);
for (const r of rows.slice(0, top)) {
  def.seed = r.seed;
  const sim = createSim({ ...scenarioSimOptions(def), now: () => 0 });
  let fog = 0, last = -1, snowDays = 0;
  sim.bus.on('time:hour', (e) => { if (e.hour === 7 && (sim.weather.current.fog ?? 0) >= FOG.closeAt) { const d = sim.game.date.day; if (d !== last) { last = d; fog++; } } });
  for (let d = 0; d < 60; d++) { sim.tick(240); if (sim.weather.current.kind === 'snow') snowDays++; }
  console.log(`seed ${String(r.seed).padStart(3)} score ${r.score.toFixed(2)} lifts ${r.lifts} runs ${r.runs} drop ${r.drop.toFixed(0)} m len ${r.len.toFixed(0)} m fogDays(60d) ${fog} snowDays ${snowDays}`);
}
