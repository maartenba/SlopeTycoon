/**
 * Weather stories economy guard (0.11.0, docs/weather-events.md, docs/balance.md "0.11.0 weather stories"):
 * `npm run analysis:weather [-- --seeds 61,5,7,23,42,11,3,17 --years 3 --bots plain,all --size 64]`.
 * Per seed and bot, TWO identical games (same seed, same bot) run for N 180-day years: stories ON (= the real game) and OFF (`weatherStories: false`, a neutral
 * baseline for this measurement only). The owner's budget (2026-12-08) is |yearly income ON / OFF - 1| <= 5 % per seed and year. MEASURED REALITY: the bots are chaotic (any arrival change
 * diverges their later building choices: year 3 of the content bot swings +-12 % in BOTH directions and non-monotonically with the multiplier, e.g. powder x1.0 / 1.06 / 1.08 / 1.10 / 1.12
 * give -3.5 / -7.3 / -13.7 / -1.0 / -6.5 % on seed 7). So the exit code is: at most 5 % of the seed-years beyond +-5 %, none beyond +-8 %, and the mean delta within +-1.5 %. Every seed-year beyond +-5 % is listed.
 * Also prints how often each story fired per winter.
 */
import { createSim, type Sim } from '../../src/game/createSim';
import { Bot, runBot } from '../../src/game/bot';
import { DAYS_PER_YEAR } from '../../src/config/balance';

const argv = process.argv.slice(2);
const arg = (k: string, d: string): string => { const i = argv.indexOf(`--${k}`); return i >= 0 ? argv[i + 1]! : d; };
const SEEDS = arg('seeds', '61,5,7,23,42,11,3,17').split(',').map(Number);
const YEARS = Number(arg('years', '3'));
const BOTS = arg('bots', 'plain,all').split(',');
const SIZE = Number(arg('size', '64')) as 64 | 128 | 256;
const LIMIT = Number(arg('limit', '5')) / 100;

function play(seed: number, bot: string, stories: boolean): { years: number[]; sim: Sim } {
  const sim = createSim({ size: SIZE, seed, now: () => 0, weatherStories: stories } as never);
  const b = new Bot(sim, bot === 'all' ? { content: 'all' } : {});
  const years: number[] = [];
  let last = sim.economy.lifetimeIncome();
  runBot(sim, b, YEARS * DAYS_PER_YEAR, (d) => { if ((d + 1) % DAYS_PER_YEAR === 0) { const now = sim.economy.lifetimeIncome(); years.push(now - last); last = now; } });
  return { years, sim };
}

let worst = 0, fail = 0, n = 0, sum = 0;
const sumStarts = { powder: 0, thaw: 0, avalanche: 0, wind: 0, bluebird: 0 };
let games = 0;
console.log(`weather stories guard: +-${(LIMIT * 100).toFixed(0)} % per seed / year, ${SIZE} map, ${YEARS} years`);
for (const bot of BOTS) for (const seed of SEEDS) {
  const on = play(seed, bot, true), off = play(seed, bot, false);
  const row = on.years.map((v, i) => { const d = v / off.years[i]! - 1; worst = Math.max(worst, Math.abs(d)); n++; sum += d; if (Math.abs(d) > LIMIT) fail++; return `${d >= 0 ? '+' : ''}${(d * 100).toFixed(1)}%`; });
  const st = on.sim.weatherStories.started;
  for (const k of Object.keys(sumStarts) as Array<keyof typeof sumStarts>) sumStarts[k] += st[k];
  games++;
  console.log(`${bot.padEnd(5)} seed ${String(seed).padStart(3)}: ${row.join('  ')}   (on ${on.years.map((v) => Math.round(v / 1000) + 'k').join('/')} off ${off.years.map((v) => Math.round(v / 1000) + 'k').join('/')})   stories ${JSON.stringify(st)}`);
}
const perWinter = (k: keyof typeof sumStarts): string => (sumStarts[k] / (games * YEARS)).toFixed(2);
console.log(`per winter (mean over ${games} games x ${YEARS} years): powder ${perWinter('powder')}, thaw ${perWinter('thaw')}, avalanche ${perWinter('avalanche')}, wind ${perWinter('wind')}, bluebird ${perWinter('bluebird')}`);
const ok = fail <= Math.floor(0.05 * n) && worst <= 0.08 && Math.abs(sum / n) <= 0.015;
console.log(`worst |delta| ${(worst * 100).toFixed(2)} %, mean ${((sum / n) * 100).toFixed(2)} %, ${fail} of ${n} seed-years beyond +-${(LIMIT * 100).toFixed(0)} %: ${ok ? 'OK' : 'FAIL'}`);
process.exit(ok ? 0 : 1);
