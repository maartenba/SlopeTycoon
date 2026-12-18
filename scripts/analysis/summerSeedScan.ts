/**
 * Seed scan for the summer-only scenario (docs/scenarios.md "0.14.0 Lakeside Summer"): 128 / lakeland seeds scored by lakes, natural streams with
 * brisk flow, VALID raft / canyoning sites (real placement rules), vertical drop and skiable flank (a red downhill trail needs a 50 m drop).
 *   SUMMER_FROM=1 SUMMER_TO=200 SUMMER_TOP=8 npx vite-node scripts/analysis/summerSeedScan.ts
 */
import { Grid } from '../../src/world/Grid';
import { generateTerrain } from '../../src/world/TerrainGen';
import { skiableStats } from '../../src/world/Skiable';
import { createSim } from '../../src/game/createSim';
import { validatePlacement } from '../../src/sim/PlaceBuilding';

const from = Number(process.env.SUMMER_FROM ?? 1), to = Number(process.env.SUMMER_TO ?? 200), top = Number(process.env.SUMMER_TOP ?? 8);
const taken = [46, 90, 54, 77, 153, 140, 97, 61, 80, 173];
const size = 128, preset = 'lakeland' as const;
interface Row { seed: number; lakes: number; forest: number; drop: number; skiable: number; relief: number; score: number }
const rows: Row[] = [];
for (let seed = from; seed <= to; seed++) {
  if (taken.includes(seed)) continue;
  const g = new Grid(size);
  const t = generateTerrain(g, seed, preset);
  const s = skiableStats(g);
  let forest = 0;
  for (let i = 0; i < t.forestDensity.length; i++) forest += t.forestDensity[i]!;
  forest /= t.forestDensity.length * 255;
  const score = Math.min(t.lakes.length, 4) * 0.3 + s.dropFrac * 1.2 + s.skiableFrac * 0.8 + forest * 0.8;
  rows.push({ seed, lakes: t.lakes.length, forest, drop: s.dropFrac, skiable: s.skiableFrac, relief: s.totalRelief, score });
}
rows.sort((a, b) => b.score - a.score);
console.log(`scan ${size}/${preset}: ${rows.length} seeds, top ${top * 2} by terrain score, then real sites:`);
for (const r of rows.slice(0, top * 2)) {
  const sim = createSim({ size, seed: r.seed, preset, startSeason: 'summer', mode: 'sandbox', now: () => 0, money: 5e9 } as never);
  sim.progression.unlockAll = true;
  const n = sim.size;
  const ways = sim.waterEnv.ways();
  const brisk = ways.reduce((a, w) => a + sim.waterEnv.flow(w.id, true)!.cls.filter((c) => c >= 1).length, 0);
  const valid = { raftingBase: 0, canyoningBase: 0, spa: 0 };
  for (const type of ['raftingBase', 'canyoningBase'] as const) for (let y = 2; y < n - 4; y += 1) for (let x = 2; x < n - 4; x += 1) if (!validatePlacement(sim.env, type, x, y, 0, true).reasons.length) valid[type]++;
  console.log(`seed ${String(r.seed).padStart(3)} score ${r.score.toFixed(2)} lakes ${r.lakes} forest ${r.forest.toFixed(2)} drop ${r.drop.toFixed(2)} skiable ${r.skiable.toFixed(2)} relief ${r.relief.toFixed(0)} streams ${ways.length} brisk+ tiles ${brisk} raft sites ${valid.raftingBase} canyon sites ${valid.canyoningBase}`);
}
