/**
 * Medical Centre balance guard (0.12.1, docs/medical-centre.md, docs/balance.md "0.12.1"): `npm run analysis:medical [-- --seeds 1,4,6,61 --sizes 128,256 --days 180 --bots plain,all]`.
 * Two identical games per seed: the plain starter resort played by the bot (hub + hut as built), and the same plus ONE Medical Centre beside the village (placed with the real rules, linked by road).
 * Prints per pair: incidents, hospitalised, recovered, helicopter missions, mean response (ticks), safety rating part, yearly income and net money change. The centre is a cost centre:
 * the target is "fewer hospitalisations / helicopter missions, income within +-3 %, never a money machine".
 */
import { createSim, type Sim } from '../../src/game/createSim';
import { Bot, runBot } from '../../src/game/bot';
import { anchors, buildNetwork, findSite, placeSite, planRoadTo } from '../../src/tutorial/suggest';

const argv = process.argv.slice(2);
const arg = (k: string, d: string): string => { const i = argv.indexOf(`--${k}`); return i >= 0 ? argv[i + 1]! : d; };
const SEEDS = arg('seeds', '1,4,6,61').split(',').map(Number);
const SIZES = arg('sizes', '128').split(',').map(Number) as Array<64 | 128 | 256>;
const DAYS = Number(arg('days', '180'));
const BOTS = arg('bots', 'plain,all').split(',');
/** `--add toilets`: a neutral control building instead of the centre (shows the chaos floor of the bot's income: any added building reshuffles the Rng streams). */
const ADD = arg('add', 'medicalCentre');

const play = (size: 64 | 128 | 256, seed: number, bot: string, centre: boolean): Record<string, number> => {
  const sim: Sim = createSim({ size, seed, now: () => 0 } as never);
  const b = new Bot(sim, bot === 'all' ? { content: 'all' } : {}); // the Bot builds the starter resort first; the centre goes in afterwards so it never takes a site the bot wanted
  if (centre) {
    const m0 = sim.game.money; sim.game.money = 5e6;
    sim.progression.withBypass(() => {
      const site = findSite(sim, ADD, anchors(sim).lodge, { rmax: 30, route: 'road' });
      if (!site) throw new Error('no site');
      if (!placeSite(sim, site).ok) throw new Error('not placed');
      const p = planRoadTo(sim, site.rect); if (p?.length) buildNetwork(sim, 2, p);
      sim.refreshCoverage(undefined, true); sim.buildings.reevaluate();
      // the price is refunded at day 0 (cash goes back to what the other arm has) so the bot's own spending, which follows cash thresholds, is not delayed: only the upkeep and the effect remain
    });
    sim.game.money = m0;
  }
  const money0 = sim.economy.lifetimeIncome();
  runBot(sim, b, DAYS);
  const st = sim.ops.safety!.incidents.stats();
  const safety = sim.rating.breakdown().components.find((c) => c.id === 'safety');
  return { created: st.created, hosp: st.hospitalised, rec: st.recovered, heli: sim.ops.safety!.heli.missions, resp: st.meanResponseTicks, safety: safety?.score ?? 0, income: sim.economy.lifetimeIncome() - money0, treated: sim.ops.safety!.patrol.medicTreated, money: sim.game.money };
};
const f = (n: number, d = 0): string => n.toFixed(d);
let dInc = 0, n = 0;
console.log('size seed bot   | created hosp rec heli resp safety income        | -> with centre: created hosp rec heli resp safety income treated   (net money diff)');
for (const size of SIZES) for (const seed of SEEDS) for (const bot of BOTS) {
  const a = play(size, seed, bot, false), c = play(size, seed, bot, true);
  const d = c.income! / a.income! - 1; dInc += d; n++;
  console.log(`${size} ${String(seed).padEnd(4)} ${bot.padEnd(5)} | ${f(a.created!)} ${f(a.hosp!)} ${f(a.rec!)} ${f(a.heli!)} ${f(a.resp!, 1)} ${f(a.safety!)} ${f(a.income!)} | ${f(c.created!)} ${f(c.hosp!)} ${f(c.rec!)} ${f(c.heli!)} ${f(c.resp!, 1)} ${f(c.safety!)} ${f(c.income!)} ${f(c.treated!)}   (${f((c.money! - a.money!) / 1000, 1)}k, income ${d >= 0 ? '+' : ''}${f(d * 100, 1)}%)`);
}
console.log(`mean income delta ${(100 * dInc / n).toFixed(2)} % over ${n} pairs`);
