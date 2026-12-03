/**
 * Seed scan for the Wellness Retreat scenario (docs/scenarios.md): a 128 map of the chosen preset with a NATURAL spring (the Hot Spring Spa needs one within 3 tiles)
 * and enough chapel weddings in the first two years (the seeded `weddingPlan`; counted from the scenario start day). Usage:
 *   SCAN_PRESET=lakeland SCAN_FROM=1 SCAN_TO=200 npx vite-node scripts/analysis/wellnessSeedScan.ts
 */
import { createSim } from '../../src/game/createSim';
import { weddingPlan } from '../../src/sim/events/Wedding';
import type { TerrainPresetId } from '../../src/world/TerrainPresets';

const arg = (k: string, d: string): string => process.env[`SCAN_${k.toUpperCase()}`] ?? d;
const preset = arg('preset', 'lakeland') as TerrainPresetId, from = Number(arg('from', '1')), to = Number(arg('to', '200')), startDay = Number(arg('start', '120'));
for (let seed = from; seed <= to; seed++) {
  const sim = createSim({ size: 128, seed, preset, startSeason: 'winter', starterResort: false, money: 120000, mode: 'sandbox', now: () => 0 } as never);
  const sp = sim.rivers.allSprings(), lodge = sim.buildings.all().find((b) => b.type === 'baseLodge');
  if (!sp.length || !lodge) continue;
  const near = Math.round(Math.min(...sp.map((q) => Math.hypot(q.x - lodge.x, q.y - lodge.y))));
  if (near > Number(arg('maxdist', '30'))) continue;
  const springs = sp.length;
  let y1 = 0, y2 = 0;
  for (let d = startDay; d < startDay + 360; d++) if (weddingPlan(seed, d)) (d < startDay + 180 ? y1++ : y2++);
  console.log(`seed ${seed}: springs ${springs} nearest ${near} tiles from the lodge, weddings planned: year1 ${y1} year2 ${y2}`);
}
