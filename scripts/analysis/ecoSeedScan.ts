/**
 * Seed scan for the eco scenario (docs/scenarios.md "0.17.0 A Breath of Fresh Air"): 128 / balanced seeds, scored by the REAL scenario starter and then by what the scenario needs from the map:
 * a site for every green generator kind (hydro on a stream, wind on a ridge, solar on gentle ground), a Train Station on the rail end, an Eco Centre site, the forest share and the
 * drop of the first run. The Train Station and hydro are the rare ones.
 *   ECO_FROM=1 ECO_TO=200 ECO_TOP=10 npx vite-node scripts/analysis/ecoSeedScan.ts
 */
import { createSim } from '../../src/game/createSim';
import { getScenario, scenarioSimOptions } from '../../src/config/scenarios';
import { findSite } from '../../src/tutorial/suggest';

const from = Number(process.env.ECO_FROM ?? 1), to = Number(process.env.ECO_TO ?? 200), top = Number(process.env.ECO_TOP ?? 10);
const taken = [35, 46, 54, 61, 77, 80, 90, 97, 103, 140, 153, 173];
const def = getScenario('breath-of-fresh-air')!;
interface Row { seed: number; score: number; sites: string; forest: number; drop: number; rail: boolean; hydroD: number; windD: number }
const rows: Row[] = [];
for (let seed = from; seed <= to; seed++) {
  if (taken.includes(seed)) continue;
  def.seed = seed;
  try {
    const sim = createSim({ ...scenarioSimOptions(def), now: () => 0 });
    const lodge = sim.buildings.all().find((b) => b.type === 'baseLodge');
    const r0 = [...sim.runIndex.runs()].sort((a, b) => b.dropM - a.dropM)[0];
    if (!lodge || sim.lifts.all().length !== 1 || !r0) continue;
    const anchor = { x: lodge.x, y: lodge.y };
    const dist = (s: { x: number; y: number } | null): number => (s ? Math.hypot(s.x - anchor.x, s.y - anchor.y) : 99);
    const at = (t: string, rmax: number): { x: number; y: number } | null => sim.progression.withBypass(() => findSite(sim, t, anchor, { rmax }));
    const hydro = at('smallHydro', 60), wind = at('windTurbine', 60), solar = at('solarPlant', 40), eco = at('ecoCentre', 30), nursery = at('treeNursery', 30);
    const rail = sim.networks.railEntry ? at('trainStation', 40) : null;
    const fd = sim.terrainInfo.forestDensity; let forest = 0; for (let i = 0; i < fd.length; i++) if (fd[i]! >= 0.35) forest++;
    const share = forest / fd.length;
    const sites = [hydro && 'H', wind && 'W', solar && 'S', eco && 'E', nursery && 'N', rail && 'T'].filter(Boolean).join('');
    const score = (hydro ? 2 - dist(hydro) / 40 : -3) + (wind ? 1.5 - dist(wind) / 40 : -2) + (solar ? 1 - dist(solar) / 40 : -1) + (rail ? 2 - dist(rail) / 30 : -3) + (eco ? 0.5 : -1) + (nursery ? 0.3 : 0) + Math.min(share, 0.3) * 4 + Math.min(r0.dropM, 80) / 80;
    rows.push({ seed, score, sites, forest: share, drop: r0.dropM, rail: !!rail, hydroD: dist(hydro), windD: dist(wind) });
  } catch { /* the starter did not fit */ }
}
rows.sort((a, b) => b.score - a.score);
console.log(`scan 128/balanced: ${rows.length} seeds placed the starter; sites H hydro W wind S solar plant E eco centre N nursery T train station; top ${top}:`);
for (const r of rows.slice(0, top)) console.log(`seed ${String(r.seed).padStart(3)} score ${r.score.toFixed(2)} sites ${r.sites.padEnd(6)} forest ${(r.forest * 100).toFixed(0)} % drop ${r.drop.toFixed(0)} m hydro ${r.hydroD.toFixed(0)} wind ${r.windD.toFixed(0)}`);
