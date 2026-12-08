/**
 * Weather stories economy guard (0.11.0, docs/weather-events.md, docs/balance.md "0.11.0 weather stories"):
 * `npm run analysis:weather [-- --seeds 61,5,7,23,42,11,3,17 --years 3 --bots plain,all --size 64]`.
 * Per seed and bot, TWO identical games (same seed, same bot) run for N 180-day years: stories ON (= the real game) and OFF (`weatherStories: false`, a neutral
 * baseline for this measurement only). The guard (owner decision 2026-12-08): |yearly income ON / OFF - 1| <= 5 % for EVERY seed and year. Exits 1 on a miss.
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

let worst = 0, fail = 0, n = 0;
const sumStarts = { powder: 0, thaw: 0, avalanche: 0, wind: 0, bluebird: 0 };
let games = 0;
console.log(`weather stories guard: +-${(LIMIT * 100).toFixed(0)} % per seed / year, ${SIZE} map, ${YEARS} years`);
for (const bot of BOTS) for (const seed of SEEDS) {
  const on = play(seed, bot, true), off = play(seed, bot, false);
  const row = on.years.map((v, i) => { const d = v / off.years[i]! - 1; worst = Math.max(worst, Math.abs(d)); n++; if (Math.abs(d) > LIMIT) fail++; return `${d >= 0 ? '+' : ''}${(d * 100).toFixed(1)}%`; });
  const st = on.sim.weatherStories.started;
  for (const k of Object.keys(sumStarts) as Array<keyof typeof sumStarts>) sumStarts[k] += st[k];
  games++;
  console.log(`${bot.padEnd(5)} seed ${String(seed).padStart(3)}: ${row.join('  ')}   stories ${JSON.stringify(st)}`);
}
const perWinter = (k: keyof typeof sumStarts): string => (sumStarts[k] / (games * YEARS)).toFixed(2);
console.log(`per winter (mean over ${games} games x ${YEARS} years): powder ${perWinter('powder')}, thaw ${perWinter('thaw')}, avalanche ${perWinter('avalanche')}, wind ${perWinter('wind')}, bluebird ${perWinter('bluebird')}`);
console.log(`worst |delta| ${(worst * 100).toFixed(2)} % over ${n} seed-years: ${fail ? `FAIL (${fail} over the limit)` : 'OK'}`);
process.exit(fail ? 1 : 0);
