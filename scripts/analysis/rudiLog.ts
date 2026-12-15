/**
 * Rudi message log (0.12.1): `npm run analysis:rudi [-- --seeds 61,5 --sizes 64,128 --bots plain,all --days 120 --start winter]`.
 * Plays a bot headless and, every in-game hour, reads what Rudi's card would show (advisor.top() = up to 3 lines). A "message" = an advice id that
 * ENTERS the card (new or back after leaving it). Prints messages per day and per rule, how often each rule re-appears (flapping), and every
 * advice whose 'Show me' cannot work (no target and no panel; a target outside the map; a building / lift target that no longer exists).
 */
import { createSim } from '../../src/game/createSim';
import { Bot } from '../../src/game/bot';

const argv = process.argv.slice(2);
const arg = (k: string, d: string): string => { const i = argv.indexOf(`--${k}`); return i >= 0 ? argv[i + 1]! : d; };
const SEEDS = arg('seeds', '61,5,7').split(',').map(Number);
const SIZES = arg('sizes', '64,128').split(',').map(Number) as Array<64 | 128 | 256>;
const BOTS = arg('bots', 'plain,all').split(',');
const DAYS = Number(arg('days', '120'));

interface Tot { enter: number; days: Set<number>; shownHours: number; broken: Map<string, number> }
const rules = new Map<string, Tot>();
let games = 0, totalEnter = 0, totalDays = 0, maxPerDay = 0, cardHours = 0, hours = 0;
const perDay: number[] = [];
const rowOf = (id: string): Tot => { let r = rules.get(id); if (!r) rules.set(id, r = { enter: 0, days: new Set(), shownHours: 0, broken: new Map() }); return r; };

for (const size of SIZES) for (const seed of SEEDS) for (const bot of BOTS) {
  const sim = createSim({ size, seed, now: () => 0, startSeason: arg('start', 'winter') } as never);
  const b = new Bot(sim, bot === 'all' ? { content: 'all' } : {});
  let prev = new Set<string>(), today = 0;
  games++;
  sim.advisor.evaluate(true);
  for (let d = 0; d < DAYS; d++) {
    b.daily();
    today = 0;
    for (let h = 0; h < 24; h++) {
      sim.tick(10);
      const top = sim.advisor.top();
      hours++; cardHours += top.length;
      const cur = new Set(top.map((a) => a.id));
      for (const a of top) {
        const r = rowOf(a.id); r.shownHours++; r.days.add(games * 1000 + d);
        if (!prev.has(a.id)) { r.enter++; today++; }
        const t = a.target, n = sim.size;
        let why = '';
        if (!t && !a.panel) why = 'no target and no panel';
        else if (t && (!Number.isFinite(t.x) || !Number.isFinite(t.y) || t.x < 0 || t.y < 0 || t.x >= n || t.y >= n)) why = `target off the map (${t.x},${t.y})`;
        else if (t?.kind === 'building' && t.id !== undefined && !sim.buildings.get(t.id)) why = 'building target gone';
        else if (t?.kind === 'lift' && t.id !== undefined && !sim.lifts.get(t.id)) why = 'lift target gone';
        if (why) r.broken.set(why, (r.broken.get(why) ?? 0) + 1);
      }
      prev = cur;
    }
    perDay.push(today); totalEnter += today; totalDays++; maxPerDay = Math.max(maxPerDay, today);
  }
}
console.log(`Rudi log: ${games} games x ${DAYS} days (${SIZES.join('/')} maps, seeds ${SEEDS.join(',')}, bots ${BOTS.join(',')}, start ${arg('start', 'winter')})`);
console.log(`messages entering the card: ${totalEnter} = ${(totalEnter / totalDays).toFixed(2)} per day (max ${maxPerDay} in a day); average lines on the card ${(cardHours / hours).toFixed(2)}`);
const rows = [...rules.entries()].sort((a, b) => b[1].enter - a[1].enter);
console.log('rule'.padEnd(26) + 'enters'.padStart(7) + 'perGameDay'.padStart(12) + 'shownHrs'.padStart(10) + '  broken Show me');
for (const [id, r] of rows) console.log(id.padEnd(26) + String(r.enter).padStart(7) + (r.enter / totalDays).toFixed(3).padStart(12) + String(r.shownHours).padStart(10) + '  ' + [...r.broken.entries()].map(([k, v]) => `${k} x${v}`).join('; '));
