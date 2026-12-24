/**
 * Scripted play for the 0.10.0 scenarios (Race Town, Freestyle Valley, Wellness Retreat; docs/scenarios.md "Bot scripts"): the generic wish list builds the resort, these scripts add what a
 * player does by hand for the scenario's concept (mark a race course, a snow park, a halfpipe, book event days, put a spa on the spring). Sim-only, through the same APIs the UI uses; each
 * step waits until the cash is there and is retried the next day, so a poor resort simply does it later. Never part of the default bot (the goldens do not see it).
 */
import type { Bot } from './bot';
import { placeBuilding } from '../sim/PlaceBuilding';
import { Layer, NetKind, interpolateStroke, sweepBrush, type Rect } from '../world/Networks';
import { buildStarterResort } from './starterResort';
import { RACE_DAY } from '../config/race';
import { PARK } from '../config/park';
import { BUILDINGS } from '../config/buildings';
import { DAYS_PER_YEAR } from '../config/balance';
import { seasonOf } from '../sim/Clock';
import type { Sim } from './createSim';
import { applySpring, planSpring } from '../world/Rivers';

const RESERVE = 8_000;
type ScriptState = { course?: number; park?: number; stage: number; failed: Set<string>; priced?: boolean };
const state = new WeakMap<Bot, ScriptState>();
const st = (bot: Bot): ScriptState => { let s = state.get(bot); if (!s) { s = { stage: 0, failed: new Set() }; state.set(bot, s); } return s; };
const abs = (sim: Sim): number => sim.game.date.year * DAYS_PER_YEAR + sim.game.date.day;
const mainRun = (sim: Sim) => [...sim.runIndex.runs()].sort((a, b) => b.dropM - a.dropM)[0];
const cash = (bot: Bot): number => bot.sim.game.money;
const winter = (sim: Sim): boolean => seasonOf(sim.game.date) === 'winter';

/** Paint the main run a colour (stored 1 blue, 2 red, 3 black) and put a hut of `type` on the first free tile beside one of `tiles`. */
function putBeside(sim: Sim, type: string, tiles: number[]): boolean {
  const n = sim.size;
  for (const t of tiles) for (let k = 1; k <= 3; k++) for (let dy = -k; dy <= k; dy++) for (let dx = -k; dx <= k; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) !== k) continue;
    const o = placeBuilding(sim.env, sim.props, type, (t % n) + dx, ((t / n) | 0) + dy, 0, true, false);
    if (o.ok) { sim.buildings.reevaluate(); sim.refreshCoverage(undefined, true); return true; }
  }
  return false;
}

/** Race Town: the main run becomes a red race course (both huts, marked), then a Club Race on every winter weekend the rules allow, then the World Cup when it can be booked. */
export const raceTownScript = {
  daily(bot: Bot): void {
    const sim = bot.sim, s = st(bot), n = sim.size;
    if (!sim.buildings.all().some((b) => b.type === 'baseLodge') || sim.lifts.all().length === 0) return;
    const hasHut = (t: string): boolean => sim.buildings.all().some((b) => b.type === t && b.active);
    if (s.course === undefined) {
      const run = mainRun(sim);
      if (!run || cash(bot) < BUILDINGS.startHut!.cost + BUILDINGS.timingHut!.cost + RESERVE) return;
      if (run.difficulty < 3) { sim.networks.paint(Layer.Ski, run.tiles.map((t) => ({ x: t % n, y: (t / n) | 0 })), 2); sim.tick(1); }
      const r = mainRun(sim)!, p = r.poly;
      if (!hasHut('startHut')) putBeside(sim, 'startHut', [p[1]!, p[0]!, p[2]!]);
      if (!hasHut('timingHut')) putBeside(sim, 'timingHut', [p[p.length - 2]!, p[p.length - 1]!, p[p.length - 3]!]);
      sim.tick(1);
      const id = sim.names.pisteId(mainRun(sim)!);
      if (hasHut('startHut') && hasHut('timingHut') && sim.setRunCourse(id, true).ok) s.course = id;
      return;
    }
    if (!winter(sim)) return;
    const t = abs(sim);
    if (!sim.events.booked.some((b) => b.id === 'worldCup') && (sim.events.history.worldCup ?? 0) < 1 && sim.events.requirement('worldCup') === null && cash(bot) > 15_000 + RESERVE) for (const d of sim.events.startOptions('worldCup')) if (!sim.events.blocker('worldCup', d)) { sim.events.book('worldCup', d); break; }
    if (cash(bot) < RACE_DAY.cost + RESERVE) return;
    for (let d = t + RACE_DAY.leadDays; d < t + RACE_DAY.leadDays + 14; d++) if (!sim.raceDay.blocker(s.course, d)) { sim.bookRaceDay(s.course, d); break; }
  },
};

/** Freestyle Valley: the main run becomes a red snow park, a halfpipe beside it, then a Park Jam day on every winter weekend. */
export const freestyleScript = {
  daily(bot: Bot): void {
    const sim = bot.sim, s = st(bot), n = sim.size;
    if (!sim.buildings.all().some((b) => b.type === 'baseLodge') || sim.lifts.all().length === 0) return;
    if (s.park === undefined) {
      const run = mainRun(sim);
      if (!run) return;
      if (run.difficulty < 3) { sim.networks.paint(Layer.Ski, run.tiles.map((t) => ({ x: t % n, y: (t / n) | 0 })), 2); sim.tick(1); }
      const id = sim.names.pisteId(mainRun(sim)!);
      if (sim.setRunPark(id, true).ok) s.park = id;
      return;
    }
    if (!sim.buildings.all().some((b) => b.type === 'halfpipe') && cash(bot) > BUILDINGS.halfpipe!.cost + RESERVE && !s.failed.has('halfpipe')) {
      let done = false;
      for (const t of mainRun(sim)!.poly) {
        for (let k = 1; k <= 5 && !done; k++) for (let dy = -k; dy <= k && !done; dy++) for (let dx = -k; dx <= k && !done; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== k) continue;
          for (const rot of [0, 1]) {
            const o = placeBuilding(sim.env, sim.props, 'halfpipe', (t % n) + dx, ((t / n) | 0) + dy, rot, true, false);
            if (!o.ok) continue;
            sim.buildings.reevaluate(); sim.refreshCoverage(undefined, true);
            if (o.building!.active) { done = true; break; }
            sim.buildings.remove(o.building!.id);
          }
        }
        if (done) break;
      }
      if (!done) s.failed.add('halfpipe');
    }
    if (!winter(sim) || cash(bot) < PARK.jam.cost + RESERVE) return;
    const t = abs(sim);
    for (let d = t + RACE_DAY.leadDays; d < t + RACE_DAY.leadDays + 14; d++) if (!sim.parkJam.blocker(s.park, d)) { sim.bookParkJam(s.park, d); break; }
  },
};

/** Wellness Retreat: a spa on a spring the script places (natural springs are 40+ tiles away), the chapel, then the Luxury Hotel, each as soon as the cash is there. */
export const wellnessScript = {
  daily(bot: Bot): void {
    const sim = bot.sim, s = st(bot);
    if (!sim.buildings.all().some((b) => b.type === 'baseLodge')) return;
    const has = (t: string): boolean => sim.buildings.all().some((b) => b.type === t);
    if (!has('spa') && !s.failed.has('spa') && cash(bot) > BUILDINGS.spa!.cost * 1.15 + RESERVE) {
      if (!placeSpaOnSpring(bot)) s.failed.add('spa');
    }
    if (!has('chapel') && !s.failed.has('chapel') && cash(bot) > BUILDINGS.chapel!.cost * 1.3 + RESERVE && !bot.build('chapel')) s.failed.add('chapel');
    if (has('spa') && has('chapel') && !has('luxuryHotel') && !s.failed.has('hotel') && cash(bot) > BUILDINGS.luxuryHotel!.cost * 1.15 + RESERVE && !bot.build('luxuryHotel')) s.failed.add('hotel');
  },
};

/**
 * A Thermal Spa on a spring. Natural springs sit 40+ tiles from every village (scan: `scripts/analysis/wellnessSeedScan.ts`), so, like a player, the script places a spring (Landscape tool,
 * `planSpring`) within 3 tiles of a spa that stands on a footpath near the lodge. Sites are tried in rings around the lodge; the spring is only paid for when the spa is placed.
 */
function placeSpaOnSpring(bot: Bot): boolean {
  const sim = bot.sim, lodge = sim.buildings.all().find((b) => b.type === 'baseLodge')!, env = sim.riverEnv();
  const cx = Math.round(lodge.x + lodge.w / 2), cy = Math.round(lodge.y + lodge.h / 2);
  for (let r = 4; r <= Math.min(34, sim.size * 0.3); r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
    for (const rot of [0, 1]) {
      const w = rot % 2 ? 4 : 3, h = rot % 2 ? 3 : 4, x = cx + dx - 1, y = cy + dy - 2;
      let spot: { x: number; y: number } | null = null;
      for (let sy = y - 3; sy <= y + h + 2 && !spot; sy++) for (let sx = x - 3; sx <= x + w + 2 && !spot; sx++) {
        if (sx >= x && sx < x + w && sy >= y && sy < y + h) continue;
        if (Math.hypot(sx + 0.5 - (x + w / 2), sy + 0.5 - (y + h / 2)) > 2.8) continue;
        if (planSpring(env, sim.rivers, sx, sy).ok) spot = { x: sx, y: sy };
      }
      if (!spot) continue;
      const o = placeBuilding(sim.env, sim.props, 'spa', x, y, rot, true, false);
      if (!o.ok || !o.building) continue;
      const b = o.building;
      sim.refreshCoverage(b, o.changed.length > 0);
      bot.link(b, 'path');
      sim.buildings.reevaluate(); sim.refreshCoverage(undefined, true);
      const plan = planSpring(env, sim.rivers, spot.x, spot.y);
      if (b.active && plan.ok && sim.economy.charge(plan.cost)) { applySpring(env, sim.rivers, plan); return true; }
      sim.buildings.remove(b.id); sim.buildings.reevaluate();
    }
  }
  return false;
}

/**
 * Second Chance Peak (0.13.0): what a sensible owner does with the run-down resort, one step at a time and only when the cash is there: prices back to the market, an overhaul of
 * both lifts (the old chair first), the Ski Patrol Hub, the Groomer Garage, a real restaurant, a first-aid hut and toilets, snowmaking on the red run. The generic monthly wish list and loan repayment run as usual.
 */
export const rescueScript = {
  daily(bot: Bot): void {
    const sim = bot.sim, s = st(bot);
    if (!sim.buildings.all().some((b) => b.type === 'baseLodge')) return;
    if (!s.priced) { s.priced = true; sim.pricing.reset('dayPass'); sim.pricing.reset('markup:restaurants'); sim.pricing.reset('markup:shops'); }
    // the bank: repay in full as soon as the cash covers the balance plus a buffer (the one thing the generic monthly rule is too shy to do)
    for (const l of [...sim.loans.active()]) if (cash(bot) > l.balance / 100 + 12_000 && sim.loans.repay(l.id)) break;
    const cashNow = cash(bot), has = (t: string): boolean => sim.buildings.all().some((b) => b.type === t);
    // the worn lifts, oldest first: a planned service (condition up, overdue risk gone) when nobody rides
    for (const l of [...sim.lifts.all()].sort((a, b) => sim.liftOps.ops(a).condition - sim.liftOps.ops(b).condition)) {
      const o = sim.liftOps.ops(l);
      if ((o.condition < 90 || sim.liftOps.serviceStatus(l).state === 'overdue' || sim.liftOps.serviceStatus(l).state === 'critical') && !o.fault && cashNow > 2_500 + RESERVE / 2 && sim.liftOps.serviceNow(l.id)) break;
    }
    const order: Array<[string, number]> = [['patrolHub', 1.2], ['groomerGarage', 1.4], ['lodge', 1.5], ['firstAid', 1.4], ['toilets', 2], ['chalet', 1.5]];
    for (const [type, mult] of order) {
      if (has(type) || s.failed.has(type)) continue;
      if (cashNow < BUILDINGS[type]!.cost * mult + RESERVE / 2) break; // keep the order: the next one waits for this one
      if (!bot.build(type)) s.failed.add(type);
      break;
    }
  },
};

/**
 * Lakeside Summer (0.14.0, docs/scenarios.md "Lakeside Summer"): what a sensible summer owner does beside the generic wish list, one step a day and only when the cash is there:
 * the cheap summer activities (campground, zoo, tackle hut + pier, viewpoint, rafting base ...), a red downhill course on the main bike trail (both huts, marked) and a few Downhill
 * Races on its weekends, the summer campaign and the Summer Music Festival as soon as 3 stars allow. No gondola: the Mountain Concert and the top-third trails stay for a person.
 */
const LAKESIDE_ACTIVITIES: ReadonlyArray<readonly [string, number]> = [['campground', 1.5], ['pettingZoo', 1.5], ['tackleHut', 1.5], ['viewpoint', 1.5], ['raftingBase', 1.4], ['crag', 1.4], ['fishingPier', 1.5], ['canyoningBase', 1.4], ['quadBase', 1.4]];
export const lakesideScript = {
  daily(bot: Bot): void {
    const sim = bot.sim, s = st(bot), n = sim.size;
    if (!sim.buildings.all().some((b) => b.type === 'baseLodge') || sim.lifts.all().length === 0) return;
    const has = (t: string): boolean => sim.buildings.all().some((b) => b.type === t && b.active);
    const t = abs(sim);
    // 1. the downhill course on the main bike trail: red, both huts beside its ends, marked
    if (s.course === undefined && !s.failed.has('course') && cash(bot) > BUILDINGS.startHut!.cost + BUILDINGS.timingHut!.cost + RESERVE) {
      const main = (): ReturnType<typeof sim.mtbRunIndex.runs>[number] | undefined => [...sim.mtbRunIndex.runs()].sort((a, b) => b.dropM - a.dropM)[0];
      const run = main();
      if (run) {
        if (run.difficulty < 3) { sim.networks.paint(Layer.Mtb, run.tiles.map((x) => ({ x: x % n, y: (x / n) | 0 })), 2); sim.tick(1); }
        const p = main()!.poly;
        if (!has('startHut')) putBeside(sim, 'startHut', [p[1]!, p[0]!, p[2]!]);
        if (!has('timingHut')) putBeside(sim, 'timingHut', [p[p.length - 2]!, p[p.length - 1]!, p[p.length - 3]!]);
        sim.tick(1);
        const id = sim.race.idOf(main()!);
        if (has('startHut') && has('timingHut') && sim.setRunCourse(id, true).ok) s.course = id; else s.failed.add('course');
      }
    }
    // 2. Downhill Races: at most three, on the first free weekend
    if (s.course !== undefined && sim.raceDay.held + sim.raceDay.bookings.length < 3 && cash(bot) > RACE_DAY.cost + RESERVE) {
      for (let d = t + RACE_DAY.leadDays; d < t + RACE_DAY.leadDays + 14; d++) if (!sim.raceDay.blocker(s.course, d)) { sim.bookRaceDay(s.course, d); break; }
    }
    // 3. the Summer Music Festival as soon as the rules allow it
    if (!sim.events.booked.some((b) => b.id === 'musicFestival') && (sim.events.history.musicFestival ?? 0) < 1 && sim.events.requirement('musicFestival') === null && cash(bot) > 6_000 + RESERVE) {
      for (const d of sim.events.startOptions('musicFestival')) if (!sim.events.blocker('musicFestival', d)) { sim.events.book('musicFestival', d); break; }
    }
    // 4. one activity a day, cheapest first, while the cash covers it
    for (const [type, mult] of LAKESIDE_ACTIVITIES) {
      if (has(type) || s.failed.has(type)) continue;
      const def = BUILDINGS[type]!;
      if (def.requires.some((r) => !has(r))) continue;
      if (cash(bot) < def.cost * mult + RESERVE) break;
      if (!bot.place(type)) s.failed.add(type);
      break;
    }
    // 5. the summer campaign once something to see stands
    if (!sim.marketing.blocker('summer') && cash(bot) > 12_000 + RESERVE && bot.count('campground') + bot.count('raftingBase') + bot.count('pettingZoo') > 0) sim.marketing.start('summer');
  },
};

/**
 * After Work Hill (0.15.0, docs/scenarios.md "After Work Hill"): what an owner of the town hill does, one step a day and only when the cash is there (the 5M bot just never waits):
 * the ticket office and a restaurant, the second piste beside the T-bar (a lit run needs only one, but gold needs six runs), floodlights on the longest run served, the patrol and the
 * groomers, then more lifts (each with a piste on both sides) until there are six runs, and the second lit run. Lifts keep their default Evening Auto.
 */
const NIGHT_BUILD: ReadonlyArray<readonly [string, number]> = [['ticketOffice', 1.3], ['lodge', 1.4], ['patrolHub', 1.3], ['groomerGarage', 1.3], ['snowcatOutpost', 1.3], ['firstAid', 1.3], ['chalet', 1.4]];
export const afterWorkScript = {
  daily(bot: Bot): void {
    const sim = bot.sim, s = st(bot), n = sim.size;
    if (!sim.buildings.all().some((b) => b.type === 'baseLodge') || sim.lifts.all().length === 0) return;
    if (!s.priced) { s.priced = true; sim.pricing.reset('dayPass'); }
    const free = !bot.opt.respectBudget; // the 5M bot never waits for cash
    const money = (): number => (free ? 1e9 : cash(bot));
    const has = (t: string): boolean => sim.buildings.all().some((b) => b.type === t);
    // 1. the other side of every lift gets a piste of its own (a second run between the same two stations)
    for (const l of sim.lifts.all()) {
      const key = `side${l.id}`;
      if (s.failed.has(key)) continue;
      if (money() < 1_500 + RESERVE / 2) break;
      const dx = l.bottom.x - l.top.x, dy = l.bottom.y - l.top.y, len = Math.hypot(dx, dy) || 1;
      const strokes = ([1, -1] as const).map((side) => {
        const nx = (-dy / len) * side, ny = (dx / len) * side, off = 3;
        const a = { x: Math.round(l.top.x + 1 + nx * off), y: Math.round(l.top.y + 1 + ny * off) }, b = { x: Math.round(l.bottom.x + 1 + nx * off), y: Math.round(l.bottom.y + 1 + ny * off) };
        const full = interpolateStroke([a, a, b]), stroke = sweepBrush(full, 2, n);
        return { stroke, existing: stroke.filter((t) => sim.networks.pisteAt(t.x, t.y)).length };
      }).sort((x, y) => x.existing - y.existing);
      const pick = strokes[0]!;
      if (pick.existing > pick.stroke.length / 3) { s.failed.add(key); continue; }
      const before = sim.runIndex.runs().length;
      sim.networks.paint(Layer.Ski, pick.stroke, 1); sim.tick(1);
      s.failed.add(key); // one try per lift (the key only says 'done')
      if (sim.runIndex.runs().length > before) break; // one new piste a day
    }
    // 2. floodlights: the longest unlit run a lift serves, while the rules allow another
    const lit = (): number => sim.night.litCount();
    if (lit() < Math.max(1, Math.min(4, Math.floor(sim.runIndex.runs().length / 3))) && money() > 3_000 + RESERVE / 2) {
      const cand = [...sim.runIndex.runs()].filter((r) => !r.disconnected && !r.loop && !r.synthetic && r.poly.length >= 6 && !sim.runSettings.isLit(sim.names.pisteId(r))).sort((a, b) => b.poly.length - a.poly.length)[0];
      if (cand) sim.setRunLit(sim.names.pisteId(cand), true);
    }
    // 3. the services, in order, one a day
    for (const [type, mult] of NIGHT_BUILD) {
      if (has(type) || s.failed.has(type)) continue;
      if (money() < BUILDINGS[type]!.cost * mult + RESERVE) break;
      if (!bot.build(type)) s.failed.add(type);
      break;
    }
    // 4. more lifts (a piste each, the other side later by step 1) until six runs stand: a chairlift once the cash is there
    const lifts = sim.lifts.all().length;
    if (lifts < 4 && sim.runIndex.runs().length < 6 && has('snowcatOutpost') && !s.failed.has('lift') && money() > (lifts === 1 ? 22_000 : lifts === 2 ? 42_000 : 46_000) + RESERVE) {
      const cash0 = sim.game.money, top = 5_000_000;
      sim.game.money = top;
      const rep = buildStarterResort(sim, { funds: top, lifts: 1, liftKinds: [lifts === 1 ? 'tbar' : 'chair4'], pisteDifficulties: [lifts === 1 ? 1 : 2], skipCore: true });
      const spent = top - sim.game.money;
      sim.game.money = cash0 - spent;
      if (rep.lifts.length === 0) { s.failed.add('lift'); sim.game.money = cash0; } else sim.tick(1);
    }
    // 5. the evening campaign when nobody knows yet
    if (!sim.marketing.blocker('budget') && money() > 14_000 + RESERVE && lit() > 0 && !s.failed.has('mk')) { sim.marketing.start('budget'); s.failed.add('mk'); }
  },
};

/**
 * A Breath of Fresh Air (0.17.0, docs/scenarios.md "A Breath of Fresh Air"): what an owner who promised the council clean power does, one step a day and only when the cash is there:
 * the services first (a rating of 3.5 is a mandatory objective), then the generators in a mixed order until the green share is near the gold 50 %, the Train Station + Shuttle Depot + Come by
 * Train, the recycling and nursery, the Eco Centre (policies and the audit through `Bot.ecoStep`), and more lifts. The bot never adds snow cannons (the control run does, `ecoControlCannons`).
 */
/** The Train Station beside the rail stub (the way `demoResort.trainStation` does it): a flat site a few tiles up the line from the tail, the rail extended to it, a footpath to the lodge; a site that cannot be wired up is taken back. */
export function placeStation(bot: Bot): boolean {
  const sim = bot.sim, n = sim.networks, lodge = sim.buildings.all().find((b) => b.type === 'baseLodge');
  if (!lodge) return false;
  let tail: { x: number; y: number } | null = null;
  for (let i = 0; i < n.kind.length; i++) {
    if (n.kind[i] !== NetKind.Rail) continue;
    const x = i % sim.size, y = (i / sim.size) | 0;
    if (!tail || Math.hypot(x - lodge.x, y - lodge.y) < Math.hypot(tail.x - lodge.x, tail.y - lodge.y)) tail = { x, y };
  }
  if (!tail) return false;
  for (let k = 0; k < 12; k++) {
    const ax = tail.x + ((k % 3) - 1) * 2, ay = tail.y - 3 - Math.floor(k / 3) * 2;
    const o = placeBuilding(sim.env, sim.props, 'trainStation', ax, ay, 2, true, false);
    if (!o.ok || !o.building) continue;
    const b = o.building;
    sim.refreshCoverage(b, o.changed.length > 0);
    const ring: Rect = { x: b.x, y: b.y, w: b.w, h: b.h }, goal = new Set<number>();
    for (let x = ring.x - 1; x <= ring.x + ring.w; x++) for (let y = ring.y - 1; y <= ring.y + ring.h; y++) if (n.inBounds(x, y)) goal.add(n.idxOf(x, y));
    for (const t of n.route(NetKind.Rail, tail, tail, 0, (x, y) => goal.has(n.idxOf(x, y)))) n.build(NetKind.Rail, t.x, t.y);
    bot.link(ring, 'path');
    sim.buildings.reevaluate(); sim.refreshCoverage(undefined, true);
    if (n.serves('rail', ring) && n.serves('path', ring)) return true;
    sim.buildings.remove(b.id); sim.buildings.reevaluate(); sim.refreshCoverage(undefined, true);
  }
  return false;
}

const ECO_SERVICES: ReadonlyArray<readonly [string, number]> = [['ticketOffice', 1.3], ['groomerGarage', 1.3], ['patrolHub', 1.3], ['firstAid', 1.3]];
const ECO_POWER: readonly string[] = ['solarArray', 'smallHydro', 'windTurbine', 'solarArray', 'windTurbine', 'solarArray', 'solarPlant', 'windTurbine', 'solarArray', 'solarPlant', 'windTurbine', 'solarPlant'];
/** The unconstrained (5M) bot also heats with biomass: the fourth kind of generator (gold needs a score the budget bot's plain mix does not reach). */
const ECO_POWER_FREE: readonly string[] = [...ECO_POWER, 'biomassHeating'];
export const ecoScript = {
  daily(bot: Bot): void {
    const sim = bot.sim, s = st(bot);
    if (!sim.buildings.all().some((b) => b.type === 'baseLodge') || sim.lifts.all().length === 0) return;
    if (!s.priced) { s.priced = true; sim.pricing.reset('dayPass'); }
    const free = !bot.opt.respectBudget; // the 5M bot: the same play with one more generator kind (the starter lift is built by createSim, so there is no top-up to take)
    const money = (): number => cash(bot);
    const has = (t: string): boolean => sim.buildings.all().some((b) => b.type === t);
    const tryBuild = (type: string, mult: number): boolean => {
      if (s.failed.has(type)) return false;
      if (money() < BUILDINGS[type]!.cost * mult + RESERVE) return true; // wait for the cash: keep the order
      if (!bot.place(type)) s.failed.add(type);
      return true;
    };
    // 1. services
    for (const [type, mult] of ECO_SERVICES) { if (has(type) || s.failed.has(type)) continue; tryBuild(type, mult); return; }
    // 2. generators: the next in the mix, while last month's green share is under the target
    const gs = sim.scenario?.state('green')?.value ?? 0;
    // `stage` = how many of the mix were tried (a kind without a site is skipped, not retried)
    if (s.stage < (free ? ECO_POWER_FREE.length : ECO_POWER.length) && gs < 56 && (s.stage < 2 || has('lodge') || bot.count('chalet') > 0)) {
      const type = (free ? ECO_POWER_FREE : ECO_POWER)[s.stage]!;
      if (money() >= BUILDINGS[type]!.cost * 1.3 + RESERVE) { bot.place(type); s.stage++; }
      return;
    }
    // 3. the train
    if (!has('trainStation') && !s.failed.has('trainStation') && sim.networks.railEntry) {
      if (money() >= BUILDINGS.trainStation!.cost * 1.3 + RESERVE && !placeStation(bot)) s.failed.add('trainStation');
      return;
    }
    if (has('trainStation') && !has('shuttleDepot') && !s.failed.has('shuttleDepot')) {
      if (money() >= BUILDINGS.shuttleDepot!.cost * 1.3 + RESERVE) {
        if (!bot.place('shuttleDepot')) s.failed.add('shuttleDepot');
        else { const d = sim.buildings.all().find((b) => b.type === 'shuttleDepot'); if (d && !d.active) { sim.buildings.remove(d.id); s.failed.add('shuttleDepot'); } }
      }
      return;
    }
    if (has('trainStation') && !sim.marketing.blocker('train') && money() > 8_000 + RESERVE) sim.marketing.start('train');
    // 4. recycling, nursery, the Eco Centre (its policies and the audit: Bot.ecoStep)
    for (const type of ['recyclingCentre', 'treeNursery', 'ecoCentre']) { if (has(type) || s.failed.has(type)) continue; tryBuild(type, 1.3); return; }
    if (sim.buildings.all().some((b) => b.type === 'ecoCentre' && b.active)) {
      bot.ecoStep(RESERVE);
    }
    // 5. more lifts: a chairlift with a piste when the cash is there (4,000 guests need a bigger mountain)
    const lifts = sim.lifts.all().length;
    if (lifts < 3 && !s.failed.has('lift') && has('trainStation') && money() > (lifts === 1 ? 30_000 : 50_000) + RESERVE) {
      const cash0 = sim.game.money, top = 5_000_000;
      sim.game.money = top;
      const rep = buildStarterResort(sim, { funds: top, lifts: 1, liftKinds: ['chair2'], pisteDifficulties: [lifts === 1 ? 1 : 2], skipCore: true });
      const spent = top - sim.game.money;
      sim.game.money = cash0 - spent;
      if (rep.lifts.length === 0) { s.failed.add('lift'); sim.game.money = cash0; } else sim.tick(1);
    }
  },
};
