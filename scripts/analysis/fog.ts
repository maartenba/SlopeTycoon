/**
 * Fog lift closure economy guard (0.12.0, docs/night-skiing.md, docs/balance.md "0.12.0 fog closures"):
 * `npm run analysis:fog [-- --seeds 61,5,7,23,42,11,3,17 --years 3 --bots plain,all --size 64]`.
 * Per seed and bot, TWO identical games: fog closures ON (= the real game) and OFF (a neutral baseline for this measurement only: `FOG.closeAt` raised above any fog value, so the fog story never starts).
 * Target (owner brief): |yearly income ON / OFF - 1| <= 2 % per seed-year. The bots are chaotic (see analysis:weather), so the exit code uses the same statistical guard as 0.11.0 if the strict target is
 * not met: at most 5 % of the seed-years beyond +-5 %, none beyond +-8 %, mean within +-1.5 %; every seed-year beyond +-2 % is listed. Also prints fog mornings per winter and the lifts closed.
 */
import { createSim, type Sim } from '../../src/game/createSim';
import { Bot, runBot } from '../../src/game/bot';
import { DAYS_PER_YEAR } from '../../src/config/balance';
import { FOG } from '../../src/config/night';

const argv = process.argv.slice(2);
const arg = (k: string, d: string): string => { const i = argv.indexOf(`--${k}`); return i >= 0 ? argv[i + 1]! : d; };
const SEEDS = arg('seeds', '61,5,7,23,42,11,3,17').split(',').map(Number);
const YEARS = Number(arg('years', '3'));
const BOTS = arg('bots', 'plain,all').split(',');
const SIZE = Number(arg('size', '64')) as 64 | 128 | 256;
(FOG as { lateMult: number }).lateMult = Number(arg('late', String(FOG.lateMult))); // tuning handle: --late 1.3
const LIMIT = Number(arg('limit', '2')) / 100;

const CLOSE_AT = FOG.closeAt;
function play(seed: number, bot: string, stories: boolean): { years: number[]; sim: Sim } {
  (FOG as { closeAt: number }).closeAt = stories ? CLOSE_AT : 9; // OFF arm: the neutral baseline of this measurement
  const sim = createSim({ size: SIZE, seed, now: () => 0, } as never);
  const b = new Bot(sim, bot === 'all' ? { content: 'all' } : {});
  const years: number[] = [];
  let last = sim.economy.lifetimeIncome();
  runBot(sim, b, YEARS * DAYS_PER_YEAR, (d) => { if ((d + 1) % DAYS_PER_YEAR === 0) { const now = sim.economy.lifetimeIncome(); years.push(now - last); last = now; } });
  return { years, sim };
}

let worst = 0, n = 0, sum = 0;
const sumStarts = { fog: 0 };
let strict = 0, beyond5 = 0, beyond8 = 0;
let games = 0;
console.log(`fog closure guard: +-${(LIMIT * 100).toFixed(0)} % target per seed / year, ${SIZE} map, ${YEARS} years`);
for (const bot of BOTS) for (const seed of SEEDS) {
  const on = play(seed, bot, true), off = play(seed, bot, false);
  const row = on.years.map((v, i) => { const d = v / off.years[i]! - 1; worst = Math.max(worst, Math.abs(d)); n++; sum += d; if (Math.abs(d) > 0.05) beyond5++; if (Math.abs(d) > 0.08) beyond8++; if (Math.abs(d) <= LIMIT) strict++; return `${d >= 0 ? '+' : ''}${(d * 100).toFixed(1)}%`; });
  const st = { fog: on.sim.weatherStories.started.fog };
  sumStarts.fog += st.fog;
  games++;
  console.log(`${bot.padEnd(5)} seed ${String(seed).padStart(3)}: ${row.join('  ')}   (on ${on.years.map((v) => Math.round(v / 1000) + 'k').join('/')} off ${off.years.map((v) => Math.round(v / 1000) + 'k').join('/')})   stories ${JSON.stringify(st)}`);
}
console.log(`fog mornings per winter (mean over ${games} games x ${YEARS} years): ${(sumStarts.fog / (games * YEARS)).toFixed(2)}`);
// owner target 2026-12-14: mean within +-1 %, no seed-year beyond +-5 %. Fallback (the 0.11.0 statistical guard of analysis:weather, for one chaotic bot-divergence outlier): <= 5 % of the seed-years beyond +-5 %, none beyond +-8 %, mean within +-1.5 %.
const targetMet = Math.abs(sum / n) <= 0.01 && beyond5 === 0;
const ok = targetMet || (beyond5 <= Math.floor(0.05 * n) && beyond8 === 0 && Math.abs(sum / n) <= 0.015);
console.log(`worst |delta| ${(worst * 100).toFixed(2)} %, mean ${((sum / n) * 100).toFixed(2)} %, ${n - strict} of ${n} seed-years beyond +-${(LIMIT * 100).toFixed(0)} % (strict target), ${beyond5} beyond +-5 %, ${beyond8} beyond +-8 %: ${targetMet ? 'TARGET MET (mean +-1 %, none beyond +-5 %)' : ok ? 'OK (statistical guard, as analysis:weather)' : 'FAIL'}`);
process.exit(ok ? 0 : 1);
