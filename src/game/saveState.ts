/**
 * Save registry (Task 33): every stateful sim module registers `{key, version, serialize, load}`; `collectSave` / `applySave` walk the list.
 * Derived state (coverage, spatial hash, nav graph, piste index, forest cover, open/closed verdicts) is NOT saved but rebuilt in `finishLoad`.
 *
 * Documented demotions (identical for the control run of the determinism test, see docs/saves.md):
 *  - guests Queueing / Riding a lift become Idle (lift queues are rebuilt empty);
 *  - guests Using an attraction stay `Using` but attraction queues/slots are empty (released by the next membership check);
 *  - overnight room bookings (RoomBook) are cleared;
 *  - navigation graph, guest paths and decision caches restart (they are rebuilt lazily from the restored world).
 */
import type { Sim } from './createSim';
import { CHUNK_SIZE } from '../world/Grid';
import type { PropChunk } from '../world/Props';
import { pack } from '../persist/codec';
import { defaultResortName, resortNameOr } from '../sim/ResortName';

export interface ModuleData { v: number; data: unknown }
export type SaveModules = Record<string, ModuleData>;

/** lifts v4 -> v5 (0.12.3): an evening setting that was never chosen on a lift with manual day hours stays Off (explicit 0); daylight lifts become Auto (absent). */
export function upgradeLiftsV5(items: unknown): void {
  if (!Array.isArray(items)) return;
  for (const l of items as Array<{ ops?: { daylight?: boolean; nightTo?: number } }>) {
    const o = l?.ops; if (o && o.nightTo === undefined && !o.daylight) o.nightTo = 0;
  }
}

export interface SaveModule {
  key: string;
  version: number;
  serialize(sim: Sim): unknown;
  load(sim: Sim, data: unknown, version: number): void;
  /** Pure observer state (achievements): saved, but not part of `stateHash` (it can never change a simulation outcome). */
  observer?: boolean;
  /** Left out of `stateHash` while `serialize` returns null (a module whose feature has no content yet: keeps older goldens identical). */
  omitWhenNull?: boolean;
  /** Called when the save has no data for this module (older save): put the module in a sane default state. */
  reset?(sim: Sim): void;
}

type Obj = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

const sysModule = (id: string, version = 1): SaveModule => ({
  key: `sys.${id}`, version,
  serialize: (sim) => sim.registry.get(id)?.serialize?.() ?? null,
  load: (sim, d) => { if (d !== null) sim.registry.get(id)?.load?.(d); },
});

const TAU = Math.PI * 2;
const emptyProps = (): PropChunk => ({ kind: [], tx: [], ty: [], ox: [], oy: [], scale: [], rot: [], seed: [], born: [] });

/** Load order matters: world first, then stores, then the registry systems (which read them), then derived-state consumers. */
export const SAVE_MODULES: SaveModule[] = [
  {
    key: 'core', version: 1,
    serialize: (sim) => ({ seed: sim.seed, size: sim.size, date: { ...sim.game.date }, money: sim.game.money, rng: sim.game.rng.getState(), ids: sim.game.ids.getState(), loop: sim.loop.serialize(), simTick: sim.getSimTick(), locked: sim.economy.locked }),
    load: (sim, d) => {
      const s = d as Obj;
      Object.assign(sim.game.date, s.date); sim.game.money = s.money; sim.game.rng.setState(s.rng); sim.game.ids.setState(s.ids);
      sim.loop.load(s.loop); sim.setSimTick(s.simTick);
    },
  },
  // New-game options (size / seed / preset / difficulty / start season / money / loan / radius / sandbox / hints). Read by createSim BEFORE terrain generation.
  { key: 'config', version: 1, serialize: (sim) => ({ ...sim.config }), load: () => { /* consumed by createSim (terrain, difficulty, radius are derived from it) */ } },
  // The resort name (M7.8): shown on the Schirmbar banner and in the menus. Observer: it never changes a simulation outcome (stateHash unchanged). Additive: old saves have none -> the seed's default name.
  { key: 'resort', version: 1, observer: true, serialize: (sim) => ({ name: sim.resort.name }), load: (sim, d) => { sim.resort.name = resortNameOr((d as { name?: unknown } | null)?.name, sim.seed); }, reset: (sim) => { sim.resort.name = defaultResortName(sim.seed); } },
  // Rare high-country visitor: the current visit record. Observer (not in stateHash); additive: old saves have none.
  { key: 'visitor', version: 1, observer: true, serialize: (sim) => sim.visitor.serialize(), load: (sim, d) => sim.visitor.load(d), reset: (sim) => sim.visitor.reset() },
  // Chapel weddings (0.7.1): the current party record + the count. Observer (not in stateHash); additive: old saves have none.
  { key: 'wedding', version: 1, observer: true, serialize: (sim) => sim.wedding.serialize(), load: (sim, d) => sim.wedding.load(d), reset: (sim) => sim.wedding.reset() },
  // Photo buzz (docs/photographers.md): a small decaying arrival bonus earned by photographers. Observer (not in stateHash); omitted while pristine so a world without a photographer saves as before.
  { key: 'photoBuzz', version: 1, observer: true, omitWhenNull: true, serialize: (sim) => sim.photoBuzz.serialize(), load: (sim, d) => sim.photoBuzz.load(d), reset: (sim) => sim.photoBuzz.reset() },
  {
    key: 'grid', version: 1,
    serialize: (sim) => { const g = sim.grid; return { heights: g.heights.slice(), tileType: g.tileType.slice(), snow: g.snowDepth.slice(), flags: g.flags.slice(), occId: g.occupancy.entityId.slice(), occFlags: g.occupancy.flags.slice() }; },
    load: (sim, d) => {
      const s = d as Obj, g = sim.grid;
      g.heights.set(s.heights); g.tileType.set(s.tileType); g.snowDepth.set(s.snow); g.flags.set(s.flags); g.occupancy.entityId.set(s.occId); g.occupancy.flags.set(s.occFlags);
      for (let cy = 0; cy < g.chunksPerRow; cy++) for (let cx = 0; cx < g.chunksPerRow; cx++) g.markDirty(cx * CHUNK_SIZE, cy * CHUNK_SIZE);
      g.markAllSnowDirty();
    },
  },
  // Player landscaping: ponds (level + tiles) and garden decor. Observer: the grid / props modules already carry every effect on the simulation (tile types, heights, rocks);
  // the pond list and decor map only drive rendering and the lake-tile lookup. Additive: old saves have none.
  { key: 'landscape', version: 1, observer: true, serialize: (sim) => sim.landscape.serialize(), load: (sim, d) => sim.landscape.load(d), reset: (sim) => sim.landscape.reset() },
  // Dug rivers (record + exact carve diff) and player springs (Phase 6 M6.2). null while the player has dug / placed none: absent from the save and from stateHash (older goldens identical). The carved heights / stream tiles themselves are in `grid`.
  { key: 'rivers', version: 1, omitWhenNull: true, serialize: (sim) => { const r = sim.rivers.serialize(); return r ? { ...r, ice: sim.flow.serializeIce() } : null; }, load: (sim, d) => { sim.rivers.load(d); sim.flow.loadIce((d as { ice?: unknown } | null)?.ice); }, reset: (sim) => { sim.rivers.reset(); sim.flow.resetIce(); } },
  {
    key: 'props', version: 1,
    // Props dominate save size (~100k on a 256 map): sub-tile jitter / scale / rotation are quantised (8-16 bit, idempotent: re-saving a
    // loaded prop store yields the same bytes). Position inside the tile (1/255), rotation (1.4°) and scale (0.001) are cosmetic; kind, tile
    // and growth (`born`) are exact and are the only fields the sim reads.
    serialize: (sim) => ({
      now: sim.props.now,
      chunks: sim.props.chunks.map((c) => ({
        kind: Uint8Array.from(c.kind), tx: Uint16Array.from(c.tx), ty: Uint16Array.from(c.ty),
        ox: Uint8Array.from(c.ox, (v) => Math.round(v * 255)), oy: Uint8Array.from(c.oy, (v) => Math.round(v * 255)),
        scale: Uint16Array.from(c.scale, (v) => Math.min(65535, Math.round(v * 1000))), rot: Uint8Array.from(c.rot, (v) => Math.round((((v % TAU) + TAU) % TAU) / TAU * 256) & 255),
        seed: Uint8Array.from(c.seed), born: Int32Array.from(c.born),
      })),
    }),
    load: (sim, d) => {
      const s = d as { now: number; chunks: Array<Record<string, ArrayLike<number>>> };
      s.chunks.forEach((c, i) => {
        if (i >= sim.props.chunks.length) return;
        const f = (a: ArrayLike<number>, k = 1): number[] => Array.from(a, (v) => v / k);
        sim.props.chunks[i] = {
          kind: f(c.kind!), tx: f(c.tx!), ty: f(c.ty!), ox: f(c.ox!, 255), oy: f(c.oy!, 255), scale: f(c.scale!, 1000),
          rot: Array.from(c.rot!, (v) => (v / 256) * TAU), seed: f(c.seed!), born: f(c.born!),
        };
        sim.props.chunkVersion[i]!++;
      });
      sim.props.now = s.now;
    },
    reset: (sim) => { sim.props.chunks.forEach((_, i) => { sim.props.chunks[i] = emptyProps(); }); },
  },
  {
    key: 'networks', version: 2, // v2: `cross` (level crossings / rail footbridges) and `bridges` (Phase 6): both written only when non-empty, so a world without them saves and hashes exactly as v1
    serialize: (sim) => { const n = sim.networks; return { kind: n.kind.slice(), conn: n.conn.slice(), bridge: n.bridge.slice(), ...(n.crossCount > 0 ? { cross: n.cross.slice() } : {}), ...(n.bridgeTiles > 0 ? { bid: n.bid.slice(), bridges: n.liveBridges() } : {}), ...(n.overpassTiles > 0 ? { oid: n.oid.slice(), overpasses: n.liveOverpasses() } : {}), layers: n.layers.slice(), difficulty: n.difficulty.slice(), quality: n.quality.slice(), roadEntry: n.roadEntry, railEntry: n.railEntry, version: n.version }; },
    load: (sim, d) => sim.networks.restoreAll(d as Parameters<Sim['networks']['restoreAll']>[0]),
  },
  {
    key: 'buildings', version: 1,
    serialize: (sim) => ({ items: sim.buildings.serialize(), nextId: sim.buildings.nextIdValue() }),
    load: (sim, d) => { const s = d as Obj; sim.buildings.restore(s.items, s.nextId); sim.buildings.reevaluate(); /* networks load first: never trust a saved status */ },
  },
  {
    key: 'lifts', version: 5, // v5 (0.12.3): `nightTo` absent = Auto evening hours (until 20:00 with a lit run, daylight lifts only), 0 = Off, 19..21 = manual; a v<5 save: absent + manual day hours becomes 0 (Off), absent + daylight stays absent (= Auto), a set value is kept (`upgradeLiftsV5`). v4 (0.12.0): optional ops.nightTo (night hours; absent = none). v3: optional `stations` (N-station lifts; absent = 2 stations). v2: ops.maint (planned maintenance). v1 lifts get it lazily: commissioning = the day they are first ticked after loading, policy Auto
    serialize: (sim) => ({ items: sim.lifts.serialize(), nextId: sim.lifts.nextIdValue() }),
    load: (sim, d, v) => { const s = d as Obj; if (v < 5) upgradeLiftsV5(s.items); sim.lifts.restore(s.items, s.nextId); },
  },
  {
    key: 'cond', version: 1,
    serialize: (sim) => ({ skiOpen: sim.cond.skiOpen.slice(), hikeOk: sim.cond.hikeOk.slice() }),
    load: (sim, d) => { const s = d as Obj; sim.cond.skiOpen.set(s.skiOpen); sim.cond.hikeOk.set(s.hikeOk); },
  },
  { key: 'names', version: 1, serialize: (sim) => sim.names.serialize(), load: (sim, d) => sim.names.load(d as Parameters<Sim['names']['load']>[0]) },
  // Per-run player settings (manual close, grooming order) keyed by persistent run id; weekly traffic / last groomed are observer-only (`runStats`). Old saves: nothing closed, all Auto.
  { key: 'runs', version: 4, // v2 (0.8.0): optional `course` (race course run ids); v3 (0.9.0): optional `park` (snow park run ids); v4 (0.12.0): optional `lit` (floodlit run ids); older saves have none
     serialize: (sim) => sim.runSettings.serialize(), load: (sim, d) => { sim.runSettings.load(d as Parameters<Sim['runSettings']['load']>[0]); }, reset: (sim) => sim.runSettings.load(undefined) },
  // Race courses (0.8.0): racer lap records + the board (null while nothing has happened: hashes of resorts without a course are unchanged). The course flags live in `runs`.
  // v2 (0.8.1): race days (bookings, the running race, results, sponsors, the rating bonus) next to the lap records; v1 saves have only the laps and load with no race day.
  { key: 'raceCourse', version: 3, // v3 (0.10.0): `held` (lifetime Club Races, scenario goals); absent = the length of `results`
    omitWhenNull: true,
    serialize: (sim) => { const a = sim.race.serialize(), b = sim.raceDay.serialize(); return a || b ? { ...(a ?? {}), ...(b ?? {}) } : null; },
    load: (sim, d) => { sim.race.load(d as Parameters<Sim['race']['load']>[0]); sim.raceDay.load(d as Parameters<Sim['raceDay']['load']>[0]); },
    reset: (sim) => { sim.race.reset(); sim.raceDay.reset(); } },
  // Snow parks (0.9.0): shape per park, the Freestyler lap records (null while nothing has happened: hashes of resorts without a park are unchanged). The park flags live in `runs` (v3, optional `park`).
  // v2 (0.9.1): the Park Jam day (`jam`: bookings, the running jam, results, sponsors) next to the park data; v1 saves have no `jam` and load with none.
  { key: 'snowPark', version: 3, // v3 (0.10.0): `jam.held` (lifetime Park Jam days, scenario goals); absent = the length of `jam.results`
    omitWhenNull: true,
    serialize: (sim) => { const a = sim.park.serialize(), j = sim.parkJam.serialize(); return a || j ? { ...(a ?? {}), ...(j ? { jam: j } : {}) } : null; },
    load: (sim, d) => { sim.park.load(d as Parameters<Sim['park']['load']>[0]); sim.parkJam.load((d as { jam?: Parameters<Sim['parkJam']['load']>[0] } | null | undefined)?.jam); },
    reset: (sim) => { sim.park.reset(); sim.parkJam.reset(); } },
  { key: 'runStats', version: 1, observer: true, serialize: (sim) => sim.runSettings.serializeStats(), load: (sim, d) => sim.runSettings.loadStats(d as Parameters<Sim['runSettings']['loadStats']>[0]), reset: (sim) => sim.runSettings.loadStats(undefined) },
  { key: 'nature', version: 1, serialize: (sim) => sim.nature.serialize(), load: (sim, d) => sim.nature.load(d) },
  { key: 'leavers', version: 1, serialize: (sim) => sim.leavers.serialize(), load: (sim, d) => sim.leavers.load(d as { v: number }) },
  ...(['clock', 'season', 'weather', 'spawner', 'guests', 'attractions', 'economy', 'rating'] as const).map((id) => sysModule(id, id === 'economy' ? 2 : 1)), // economy v2: liftOps.policy (maintenance Auto/Manual; absent = Auto)
  sysModule('ops', 2), // v2: snowmaking mode + per-cannon switches (absent = On, all cannons on)
  { key: 'families', version: 1, serialize: (sim) => sim.guestSim.families.serialize(), load: (sim, d) => sim.guestSim.families.load(d) },
  { key: 'openStatus', version: 1, serialize: (sim) => sim.openStatus.serialize(), load: (sim, d) => sim.openStatus.load(d) },
  // Staff pools (Auto / override / wage level / morale) and the six staff upgrades (M5.4 Tasks 19-20). Additive: old saves have none -> Auto, nothing trained.
  { key: 'staff', version: 1, serialize: (sim) => sim.staff.serialize(), load: (sim, d) => sim.staff.load(d), reset: (sim) => sim.staff.reset() },
  { key: 'staffUpgrades', version: 1, serialize: (sim) => sim.staffUpgrades.serialize(), load: (sim, d) => sim.staffUpgrades.load(d), reset: (sim) => sim.staffUpgrades.reset() },
  // Events calendar: booked festivals, critic schedule / review effect, powder day (M5.4 Task 21). Additive: old saves have none -> nothing booked.
  { key: 'events', version: 1, serialize: (sim) => sim.events.serialize(), load: (sim, d) => sim.events.load(d), reset: (sim) => sim.events.reset() },
  // Weather stories (0.11.0): active stories, per-winter counts, the powder / bluebird bookkeeping. `null` (left out of stateHash) until the first weather day has rolled. Additive: old saves have none.
  { key: 'weatherStories', version: 2, // v2 (0.12.0): optional counts.fog + started.fog (fog mornings; absent = 0)
    omitWhenNull: true, serialize: (sim) => sim.weatherStories.serialize(), load: (sim, d) => sim.weatherStories.load(d), reset: (sim) => sim.weatherStories.reset() },
  // Night skiing (0.12.0, docs/night-skiing.md): the evening-ticket cap bookkeeping, mast energy / night staff accruals, lifetime evening boardings. `null` (left out of stateHash) until a run is lit. The lit flags live in `runs` (v4).
  { key: 'night', version: 1, omitWhenNull: true, serialize: (sim) => sim.night.serialize(), load: (sim, d) => sim.night.load(d), reset: (sim) => sim.night.reset() },
  // Story guests: active wishes, counters, own RNG, pin (M5.4 Task 22). Additive: old saves have none -> no stories yet.
  { key: 'stories', version: 1, serialize: (sim) => sim.stories.serialize(), load: (sim, d) => sim.stories.load(d), reset: (sim) => sim.stories.reset() },
  // Rival resorts + yearly accumulators + sustainability tracker + tree counters (M5.4 Task 23). Additive: old saves have none -> fresh rivals from the seed, counters 0.
  {
    key: 'rivals', version: 1,
    serialize: (sim) => ({ rivals: sim.rivals.serialize(), sustain: sim.sustain.serialize(), felled: sim.props.treesFelled, planted: sim.props.treesPlanted }),
    load: (sim, d) => { const o = d as { rivals?: unknown; sustain?: unknown; felled?: number; planted?: number }; sim.rivals.load(o.rivals); sim.sustain.load(o.sustain); sim.props.treesFelled = o.felled ?? 0; sim.props.treesPlanted = o.planted ?? 0; },
    reset: (sim) => { sim.rivals.reset(); sim.sustain.reset(); sim.props.treesFelled = 0; sim.props.treesPlanted = 0; },
  },
  // Energy grid (item F): today's / yesterday's generation per generator, biomass timber stock, nursery credit, last settled day. Additive: old saves have none -> empty (no generators = no effect).
  { key: 'energy', version: 1, serialize: (sim) => sim.energy.serialize(), load: (sim, d) => sim.energy.load(d), reset: (sim) => sim.energy.reset() },
  // Eco programme (docs/eco.md): policies on, certificate hold, rolling renewable share, sapling credit. `null` (left out of stateHash) until the player touches it.
  { key: 'eco', version: 1, omitWhenNull: true, serialize: (sim) => sim.eco.serialize(), load: (sim, d) => sim.eco.load(d), reset: (sim) => sim.eco.reset() },
  // Tour bases (Phase 6 Task 5): per-tour counters + schedule slot. `null` (= left out of stateHash, like an absent module) until a tour base exists.
  { key: 'tours', version: 1, omitWhenNull: true, serialize: (sim) => sim.tours.serialize(), load: (sim, d) => sim.tours.load(d), reset: (sim) => sim.tours.reset() },
  // Backcountry routes (Phase 6 Task 32, docs/backcountry.md): player overrides, closed-by-danger flags + shown levels. `null` (= left out of stateHash) until a route exists.
  { key: 'backcountry', version: 1, omitWhenNull: true, serialize: (sim) => sim.backcountry.serialize(), load: (sim, d) => sim.backcountry.load(d), reset: (sim) => sim.backcountry.reset() },
  // Fish stock per water body (Phase 6 Task 49, docs/anglers.md). `null` (= left out of stateHash) until somebody has fished.
  { key: 'fishStock', version: 1, omitWhenNull: true, serialize: (sim) => sim.fishStock.serialize(), load: (sim, d) => sim.fishStock.load(d), reset: (sim) => sim.fishStock.reset() },
  // Welcome-back recap data (M5.1). Additive: old saves have none -> reduced recap.
  { key: 'sessionMeta', version: 1, serialize: (sim) => sim.session.serialize(), load: (sim, d) => sim.session.load(d), reset: (sim) => sim.session.reset() },
  // Resort goal chain. Keep LAST: reset() (old saves without it) silently completes goals the restored world already satisfies.
  { key: 'goals', version: 1, serialize: (sim) => sim.goals.serialize(), load: (sim, d) => sim.goals.load(d), reset: (sim) => sim.goals.reset() },
  // Daily stats ring + Resort of the Year reports (M5.3). Additive: old saves have none -> empty history / no reports.
  { key: 'stats', version: 1, observer: true, serialize: (sim) => sim.stats.serialize(), load: (sim, d) => sim.stats.load(d), reset: (sim) => sim.stats.reset() },
  { key: 'yearReports', version: 1, serialize: (sim) => sim.yearReports.serialize(), load: (sim, d) => sim.yearReports.load(d), reset: (sim) => sim.yearReports.reset() },
  // Advisor snooze timers (Ranger Rudi). Additive: old saves have none -> nothing snoozed.
  { key: 'advisor', version: 1, serialize: (sim) => sim.advisor.serialize(), load: (sim, d) => sim.advisor.load(d), reset: (sim) => sim.advisor.reset() },
  // Game mode + latched resort level + unlocked-item snapshot + level-up history (M5.3). Old saves have none -> Sandbox (everything unlocked).
  {
    key: 'progression', version: 1,
    serialize: (sim) => sim.progression.serialize(),
    load: (sim, d) => { sim.progression.load(d); sim.config.mode = sim.progression.mode; },
    reset: (sim) => { sim.progression.reset(); sim.config.mode = 'sandbox'; },
  },
  // Scenario progress (M5.3 Task 15): def id + version + objective states + start day. Additive: old saves have none -> no scenario. Rules (modifiers) are re-applied from `config.scenario`.
  {
    key: 'scenario', version: 4, // v4 (0.14.0): `tours` / `toursLast` (cumulative tour riders); v3 (0.13.0): `clean` (open days since the last lift breakdown); v2 (0.10.0): cumulative spa visits; v1 / v2 saves load
    serialize: (sim) => sim.scenario?.serialize() ?? null,
    load: (sim, d) => {
      const sc = sim.scenario;
      if (!sc || d === null) return;
      if (!sc.load(d)) sc.begin();
      if (sc.sandbox) { sim.progression.unlockAll = true; sim.goals.paused = false; }
    },
  },
  // Per-game achievement tracker state (windows, streaks, distinct sets; M5.3 Task 16). Observer: excluded from stateHash. Profile-wide unlocks live in the ProfileStore, not here.
  { key: 'achievementsRun', version: 1, observer: true, serialize: (sim) => sim.achievements.serializeRun(), load: (sim, d) => sim.achievements.loadRun(d), reset: (sim) => sim.achievements.resetRun() },
];

export { SAVE_FORMAT_VERSION as SAVE_VERSION } from '../persist/migrations';

/** Plain (un-packed) module data of the whole sim. Typed arrays are copies. */
export function collectSave(sim: Sim): SaveModules {
  const out: SaveModules = {};
  for (const m of SAVE_MODULES) out[m.key] = { v: m.version, data: m.serialize(sim) };
  return out;
}

/** Collect one module at a time (the async saver yields in between). */
export function collectModule(sim: Sim, m: SaveModule): ModuleData { return { v: m.version, data: m.serialize(sim) }; }

export interface LoadReport { warnings: string[]; missing: string[] }

/** Restore every module, then rebuild derived state. Missing modules are reset with a warning. Throws on a newer module version. */
export function applySave(sim: Sim, modules: SaveModules): LoadReport {
  const report: LoadReport = { warnings: [], missing: [] };
  for (const m of SAVE_MODULES) {
    const entry = modules[m.key];
    if (!entry || entry.data === undefined) {
      report.missing.push(m.key); report.warnings.push(`Save has no '${m.key}' data (older save): using defaults.`);
      m.reset?.(sim);
      continue;
    }
    if (entry.v > m.version) throw new Error(`Module '${m.key}' was saved by a newer game version (${entry.v} > ${m.version}).`);
    m.load(sim, entry.data, entry.v);
  }
  finishLoad(sim);
  return report;
}

/** Rebuild everything derived from the restored state. */
export function finishLoad(sim: Sim): void {
  sim.refreshCoverage(undefined, true);
  sim.guestSim.resetRuntime();
  sim.economy.locked = sim.finance.ended;
  sim.nature.cover.rebuild();
}

/** Round every non-integer number to 1e-3 (deep). Used only for hashing: last-ulp libm differences (Linux vs macOS) in float positions cannot move the hash. */
export function quantiseForHash(v: unknown): unknown {
  if (typeof v === 'number') return Number.isInteger(v) ? v : Math.round(v * 1000) / 1000;
  if (Array.isArray(v)) return v.map(quantiseForHash);
  if (v && typeof v === 'object' && !ArrayBuffer.isView(v)) { const o: Record<string, unknown> = {}; for (const k of Object.keys(v)) o[k] = quantiseForHash((v as Record<string, unknown>)[k]); return o; }
  return v;
}

/** FNV-1a over every registered module's saved form (typed arrays included). Returns the total plus per-module hashes (debugging). */
export function stateHash(sim: Sim): { hash: string; parts: Record<string, string> } {
  const parts: Record<string, string> = {};
  let total = 0x811c9dc5;
  for (const m of SAVE_MODULES) {
    if (m.observer) continue;
    const data = m.serialize(sim);
    if (m.omitWhenNull && data === null) continue;
    const text = JSON.stringify(pack(m.key === 'nature' ? quantiseForHash(data) : data));
    let h = 0x811c9dc5;
    for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    parts[m.key] = h.toString(16).padStart(8, '0');
    total ^= h; total = Math.imul(total, 0x01000193) >>> 0;
  }
  return { hash: total.toString(16).padStart(8, '0'), parts };
}
