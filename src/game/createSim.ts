import { Grid, TileType } from '../world/Grid';
import { generateTerrain, type TerrainResult } from '../world/TerrainGen';
import { generateProps, PropStore } from '../world/Props';
import { Layer as NetLayer, NetKind, Networks } from '../world/Networks';
import { Weather, SnowCover, createWeatherSystem } from '../sim/Weather';
import { Safety } from '../sim/ops/Safety';
import { Backcountry } from '../sim/ops/Backcountry';
import { Sev } from '../sim/ops/Incidents';
import { createOps, Reservoirs, SNOWMAKING, qualityPreference, qualityInjuryScale, qualitySpeedFactor, type Ops } from '../sim/ops';
import { TileConditions } from '../sim/TileConditions';
import { OpenStatus } from '../sim/OpenStatus';
import { altitudeMetres, constructionMultiplierAt, worldScaleFor } from '../sim/Season';
import { seasonOf, hourOfDay, jumpTo, seasonStartDay, monthIndex, weekdayOf } from '../sim/Clock';
import { nightWarp } from '../core/pacing';
import { sunTimes } from '../sim/Daylight';
import { Energy } from '../sim/Energy';
import { poolHeatCost, SPA, GENERATORS } from '../config/energy';
import { SPA_USE } from '../config/spa';
import { TUBING } from '../config/tubing';
import { MUSEUM, DAIRY, INDOOR_FACILITIES_CAP } from '../config/indoor';
import { badDayArrivals, indoorPull } from '../sim/attractions/indoor';
import { Eco } from '../sim/meta/Eco';
import { BUILDINGS } from '../config/buildings';
import { CLOSED_BUILDING_UPKEEP_SHARE, HEIGHT_UNIT, OFFSEASON_RELIEF, REMOTE_SUPPLY_MULT, oldDays } from '../config/balance';
import { LIFTS, normalizeLiftKind, type LiftKind } from '../config/lifts';
import { SUSPENSION } from '../config/bridges';
import type { ViewpointSite } from '../sim/attractions/Viewpoint';
import { Buildings } from '../sim/Buildings';
import { Names } from '../sim/Names';
import { pisteReport, type PisteReport } from '../sim/PisteStats';
import { RunIndex } from '../sim/Runs';
import { RunSettings, type GroomMode } from '../sim/RunSettings';
import { RaceCourse, fmtTime, lapQuota } from '../sim/race/RaceCourse';
import { RaceDay } from '../sim/race/RaceDay';
import { RACE, RACE_DAY, reasonText } from '../config/race';
import { DOWNHILLER_TYPE, FREESTYLER_TYPE, RACER_TYPE } from '../config/guestTypes';
import { PARK } from '../config/park';
import { SnowPark, parkQuota } from '../sim/park/SnowPark';
import { ParkJam } from '../sim/park/ParkJam';
import { formatGameDate } from '../sim/calendar';
import type { Run, RunNetwork } from '../world/Runs';
import { Economy } from '../sim/Economy';
import { Pricing } from '../sim/Pricing';
import { Loans, type CreditContext } from '../sim/Loans';
import { Ticketing } from '../sim/Ticketing';
import { Finance } from '../sim/Finance';
import { LiftOps, liftOpenForBusiness } from '../sim/ops/LiftOps';
import type { SimSystem } from '../sim/Systems';
import { OccFlag } from '../world/Occupancy';
import { LiftStore, liftClearanceViolations } from '../sim/Lift';
import { STAFF_WAGE_PER_DAY, type LedgerCategory } from '../config/prices';
import { placeBuilding, type PlacementEnv } from '../sim/PlaceBuilding';
import { createGameState, type GameState, type MapSize } from '../core/GameState';
import { EventBus } from '../core/EventBus';
import type { GameEvents } from '../core/events';
import { EventLog } from '../core/EventLog';
import { TickLoop } from '../core/TickLoop';
import { createDefaultRegistry, registerGuestSystems, type SystemRegistry } from '../sim/Systems';
import { GuestSim } from '../sim/guests/GuestSim';
import { AttractionSystem } from '../sim/attractions/AttractionSystem';
import { TourSystem } from '../sim/attractions/Tour';
import { makeWaterEnv, planWaterRoute } from '../sim/attractions/WaterTour';
import { TOUR_DEFS } from '../config/tours';
import { SLED } from '../config/sled';
import { sledRuns } from '../world/SledRuns';
import { FAUNA } from '../sim/nature/Fauna';
import type { GuestWorld } from '../sim/guests/GuestWorld';
import type { NavWorld } from '../sim/guests/NavGraph';
import { routeOnKind } from '../sim/guests/Arrivals';
import { RailCrossings } from '../sim/RailCrossings';
import { CROSSING } from '../config/crossings';
import { FACILITY, measureFacilities } from '../sim/meta/Facilities';
import { costumed } from '../sim/events/Costume';
import { CARNIVAL } from '../config/festivals';
import { Visitor } from '../sim/nature/Visitor';
import { hasStreet } from '../sim/events/Street';
import { resortNameOr } from '../sim/ResortName';
import { skyClosedReason } from '../sim/attractions/SkySites';
import { TOURIST_OFFICE, BAKERY } from '../config/visitorServices';
import { CHAPEL, WEDDING } from '../config/wedding';
import { Wedding, routeOnPaths } from '../sim/events/Wedding';
import { PhotoBuzz } from '../sim/guests/PhotoBuzz';
import { TOILET_USES_PER_DAY } from '../sim/attractions/Toilets';
import { Rating, createRatingSystem } from '../sim/Rating';
import { LeaverTracker, gatherRatingInput } from '../sim/RatingInputs';
import { Coverage, type NetworkProvider } from '../sim/Coverage';
import { networkProviderFrom } from '../build/NetworkAdapter';
import { heightAt } from '../render/Picking';
import { Nature } from '../sim/nature/Nature';
import { FlowModel, riverHabitatPoints } from '../sim/nature/Flow';
import { FishStock } from '../sim/nature/FishStock';
import { fishBodies } from '../sim/nature/FishWaters';
import { AnglingPlanner } from '../sim/attractions/Angling';
import { Marketing } from '../sim/Marketing';
import { EVENING_VENUES, FOOD } from '../sim/guests/Decision';
import { accepts as elasticAccepts, affordShare, demandMultiplier, mixVolume } from '../sim/Elasticity';
import { TYPE_MIX, offSeasonNoLiftFactor } from '../sim/guests/Spawner';
import { POWDER, SHOCK, PRICE_KEY_INFO, MARKUP, VIP_LODGING_MIN, FESTIVAL_CAMPAIGN, ANGLER_CAMPAIGN, VIEWS_MIN, type DayClass, type ScheduleProfile } from '../config/marketing';
import { PRICE_TABLE } from '../config/prices';
import { Staff } from '../sim/staff/Staff';
import { StaffUpgrades } from '../sim/staff/Upgrades';
import { EventCalendar } from '../sim/events/EventCalendar';
import { WeatherStories } from '../sim/weather/WeatherStories';
import { STORY } from '../config/weatherStories';
import { isWaterType } from '../world/Grid';
import { NIGHT, FOG } from '../config/night';
import { NightSkiing, nightSkier, LIT_REASONS } from '../sim/night/NightSkiing';
import { ENERGY } from '../config/energy';
import { AVA, DANGER } from '../sim/ops/Avalanche';
import { Stories } from '../sim/guests/Stories';
import { STAFF } from '../config/staff';
import { SKI_SCHOOL } from '../sim/attractions/SkiSchool';
import { lockedReason } from '../config/unlocks';
import { applySave, type SaveModules } from './saveState';
import { Goals, type GoalWorld } from '../sim/goals/Goals';
import { Achievements } from '../sim/meta/Achievements';
import { Progression } from '../sim/progression/Progression';
import type { UnlockGate } from '../config/unlocks';
import { PROFIT_WINDOW_MONTHS, type GameMode } from '../config/progression';
import { Advisor } from '../sim/advisor/Advisor';
import { SessionMeta } from '../sim/SessionMeta';
import { StatsHistory } from '../sim/meta/StatsHistory';
import { YearReports } from '../sim/meta/YearReport';
import { GuestType } from '../sim/guests/Guest';
import { GAME_MINUTES_PER_TICK } from '../config/balance';
import { Q } from '../sim/ops/PisteQuality';
import { WEATHER_CODES } from '../sim/meta/StatsHistory';
import { Layer as StatLayer } from '../world/Networks';
import { DEFAULT_CONFIG, difficultyDef, normalizeConfig, startingMoney, walkingRadius, type GameConfig } from './difficulty';
import { buildStarterResort } from './starterResort';
import { buildRescueResort } from './rescueResort';
import { Sustainability, sustainHint } from '../sim/meta/Sustainability';
import { Rivals } from '../sim/meta/Rivals';
import { SUSTAIN } from '../config/rivals';
import { TREE_KINDS } from '../world/Props';
import { ScenarioRunner, type ScenarioWorld } from '../sim/scenario/ScenarioRunner';
import { getScenario } from '../config/scenarios';
import { GUEST_TYPE_NAMES } from '../sim/guests/Guest';
import { COND_BACKCOUNTRY, COND_COASTER, COND_FISHING, COND_MTB_BIKE_LIFT, COND_SLED } from '../config/guestTypes';
import { DAYS_PER_YEAR } from '../config/balance';
import { Landscape, type LandscapeEnv } from '../sim/landscape/Landscape';
import { Rivers } from '../world/Rivers';
import { deriveSpringSites } from '../world/SpringSites';
import type { RiverEnv } from '../world/RiverPlanner';
import { Layer } from '../world/Networks';
import { key as unlockKey, isGated } from '../config/unlocks';
import type { TerrainPresetId } from '../world/TerrainPresets';
import type { DifficultyId } from '../config/balance';

export interface SimHooks {
  /** News/toast sink (UI). */
  toast?(text: string, kind?: 'info' | 'error' | 'warn', category?: string): void;
  /** Called after the daily weather/open-status evaluation. */
  onDay?(): void;
}

export interface SimOptions {
  size: MapSize;
  seed: number;
  hooks?: SimHooks;
  /** Automatic events of the Events calendar (Almabtrieb, New Year, critic visits, powder days). Default ON (= the real game); pass false to opt out (title demo). Booked festivals always work. */
  autoEvents?: boolean;
  /** Weather stories (0.11.0, docs/weather-events.md): powder mornings, thaw, avalanche hold, wind hold, bluebird. Default ON (= the real game; only with autoEvents); pass false for a neutral baseline (the economy guard, `npm run analysis:weather`). */
  weatherStories?: boolean;
  /** Rare winter high-country visitor. Default ON (= the real game); the tutorial and the title demo pass false. Also off in scenarios and when autoEvents is false. */
  visitor?: boolean;
  /** Rival market share scales arrivals. Default ON; the guided tutorial passes false (exactly neutral). Scenarios are always neutral. */
  rivalMarket?: boolean;
  /** Story guests (named guests with one wish; sim/guests/Stories.ts). Default ON; the title demo opts out. */
  stories?: boolean;
  /** Buildings reached only by hiking trail / piste edge pay REMOTE_SUPPLY_MULT (+25%) upkeep. Default ON; the title demo opts out. */
  remoteSupply?: boolean;
  /** Campaigns v2 (Task 50): track arrivals by mode (rail share) and pay the capped train sustainability bonus. Default ON; the title demo opts out. */
  campaignsV2?: boolean;
  /** Comfort need (Phase 6 Task 7, docs/comfort.md): guests get an urge, toilets restore it, an unmet urge costs a little happiness; the pre-built starter resort gets one free toilet. Default ON (= the real game); pass false for a neutral baseline. */
  comfortNeed?: boolean;
  /** Starting money override (tests). */
  money?: number;
  /** Place the free starting Base Lodge (default true). */
  lodge?: boolean;
  /** Day of year to start on (default: the game's start day, early winter). */
  startDay?: number;
  /** Season to start the game in (default winter = the game's start day); same settle as `jumpToDay`. */
  startSeason?: 'winter' | 'spring' | 'summer' | 'autumn';
  /** New Game options (Task 35). All optional: omitted = Balanced terrain, Normal difficulty, empty map, default radius. */
  preset?: TerrainPresetId;
  difficulty?: DifficultyId;
  /** Walking radius override (tiles). */
  radius?: number | null;
  /** Start with the Starter loan already taken. */
  startLoan?: boolean;
  /** Pre-built starter resort (sandbox; a free gift: the books start clean). */
  starterResort?: boolean;
  /** Hints preference stored in the save / config. */
  hints?: boolean;
  /** Game mode (default Career for new games; a save without the progression module loads as Sandbox). Headless tests that build a whole resort use 'sandbox'. */
  mode?: GameMode;
  /** Id of a shipped scenario (src/config/scenarios): rules, objectives and the runner come from its definition. */
  scenario?: string;
  /** Do not arm the achievement trackers yet (the page arms them once the local profile has loaded). Default: armed at the end of createSim. */
  deferAchievements?: boolean;
  /** Token of this game for unlock records (default derived from the seed). */
  gameId?: string;
  /** Profiler clock override. */
  now?: () => number;
  /**
   * Rebuild from a loaded save (Task 33): skips the starting lodge / road stubs / snow seeding / fauna population and restores every module
   * from the save instead. `size` and `seed` must match the save (terrain is re-derived from the seed for lakes / streams / forest density).
   */
  fromSave?: SaveModules;
  /** The resort name (M7.8): sanitised, defaults from the seed. A save's own 'resort' module wins. */
  resortName?: string;
}

/** Expected registry order after createSim (guarded by tests/game/createSim.test.ts). */
/** Ledger categories the hospitality training lifts (Task 20): food, drinks, shop. */
const HOSPITALITY_CATS: ReadonlySet<string> = new Set(['restaurants', 'bars', 'shops']);

export const EXPECTED_SYSTEM_IDS = ['clock', 'season', 'weather', 'spawner', 'guests', 'attractions', 'ops', 'economy', 'rating'] as const;

/** Terrain surface height at a tile position (world units). */
export const groundHeight = (grid: Grid, x: number, y: number): number => heightAt(grid, x, y);

/**
 * Sim-side composition of the whole game (no three / DOM). main.ts calls this and only adds renderer / UI / view wiring.
 * System ordering and adapters are identical to the previous inline wiring.
 */
/** Dining venues that partly cover the comfort need (facilities facet). */
const FOOD_VENUES: ReadonlySet<string> = new Set(['baseLodge', 'lodge', 'cafe', 'mountainHut', 'heatedTerrace', 'pizzeria']);

export function createSim(opts: SimOptions) {
  const { size, seed } = opts;
  const hooks = opts.hooks ?? {};
  const toast = (t: string, k: 'info' | 'error' | 'warn' = 'info', category?: string): void => hooks.toast?.(t, k, category);

  // Resolve the new-game config: a save's own 'config' module wins (so terrain + difficulty come back identical); legacy options fill the rest.
  const savedCfg = opts.fromSave?.config?.data as Partial<GameConfig> | undefined;
  const cfg: GameConfig = normalizeConfig({
    ...DEFAULT_CONFIG, startSeason: opts.startSeason ?? 'winter', preset: opts.preset, difficulty: opts.difficulty, money: null,
    radius: opts.radius ?? null, startLoan: opts.startLoan ?? false, starterResort: opts.starterResort ?? false, hints: opts.hints ?? true, mode: opts.mode, scenario: opts.scenario ?? null,
    ...(savedCfg ?? {}), size, seed,
  });
  if (opts.fromSave && savedCfg?.mode === undefined) cfg.mode = 'sandbox'; // saves from before M5.3 have no mode: everything stays unlocked
  const diff = difficultyDef(cfg.difficulty);
  const sdef = cfg.scenario ? getScenario(cfg.scenario) ?? null : null;
  const mods = sdef?.modifiers ?? {};
  const genStart = performance.now();
  const grid = new Grid(size);
  const terrainInfo: TerrainResult = generateTerrain(grid, seed, cfg.preset);
  const props: PropStore = opts.fromSave ? new PropStore(grid) : generateProps(grid, terrainInfo.forestDensity, seed);
  const genMs = performance.now() - genStart;

  const game: GameState = createGameState(seed, size, opts.money ?? startingMoney(cfg));
  if (opts.startDay !== undefined) game.date.day = opts.startDay;
  else if (sdef?.startDay !== undefined) game.date.day = sdef.startDay; // 0.14.0: a scenario that starts on an exact day (Lakeside Summer: 1 June = sim day 30)
  else if (opts.startSeason && opts.startSeason !== 'winter') game.date.day = seasonStartDay(opts.startSeason) + oldDays(20);
  const bus = new EventBus<GameEvents>();
  const eventLog = new EventLog(bus);
  const registry: SystemRegistry = createDefaultRegistry(bus, opts.now);
  let natureRef: Nature | null = null; // set below; ticked after the registry (nature is cosmetic + small bonuses)
  const loop = new TickLoop({ bus, onTick: (tick) => { registry.update(game, tick); natureRef?.update(tick); }, visibility: opts.now ? null : undefined, warp: () => nightWarp(hourOfDay(game.date), sunTimes(game.date.day)) });

  let simTick = 0;
  const pricing = new Pricing();
  const economy = new Economy(game, (money, delta, info) => bus.emit('money:changed', { money, delta, reason: info.reason, category: info.category }));
  economy.setSeasonHook(() => constructionMultiplierAt(game.date) * (mods.costMultipliers?.construction ?? 1)); // summer = 50 % construction discount
  const buildings = new Buildings(grid.occupancy);
  buildings.bus = bus;
  buildings.streamAt = (x, y) => x >= 0 && y >= 0 && x < size && y < size && grid.tileType[grid.tileIndex(x, y)] === TileType.Stream;
  buildings.lakeTiles = terrainInfo.lakes.flatMap((l) => l.tileIdx.map((i) => ({ x: i % size, y: Math.floor(i / size) })));
  buildings.core = null;
  buildings.walkingRadius = walkingRadius(cfg);
  // Career unlock gate (M5.3): answers once `progression` exists below; Sandbox / tutorial / builders open it.
  let progressionRef: Progression | null = null;
  const gate: UnlockGate = { locked: (k, id) => progressionRef?.locked(k, id) ?? null };
  const env: PlacementEnv = { grid, buildings, economy, props, gate };

  const coverage = new Coverage(size);
  const refreshCoverage = (b?: { x: number; y: number; w: number; h: number; type: string }, statusChanged = false): void => {
    coverage.refresh(buildings.all(), b && !statusChanged ? coverage.affectedRect(b) : undefined);
  };

  // Starting Base Lodge at the village anchor (resort core).
  let lodgeTouched: number[] = [];
  if (opts.lodge !== false && !opts.fromSave) {
    const a = terrainInfo.villageAnchor;
    const def = BUILDINGS.baseLodge!;
    let placed = false;
    for (let r = 0; r <= 12 && !placed; r++) {
      for (let dy = -r; dy <= r && !placed; dy++) for (let dx = -r; dx <= r && !placed; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const out = placeBuilding(env, props, 'baseLodge', a.x - Math.floor(def.w / 2) + dx, a.y - Math.floor(def.h / 2) + dy, 0, true, true);
        if (out.ok) { placed = true; lodgeTouched = out.touchedChunks; refreshCoverage(out.building, out.changed.length > 0); }
      }
    }
    if (!placed) console.warn('Could not place starting Base Lodge');
  }

  // Paths, roads, rail + starter road/rail stub.
  const networks = new Networks(grid, buildings);
  buildings.setNetwork({ pathDistance: networks.pathDistance, roadConnected: networks.roadConnected, access: networks.access });
  if (!opts.fromSave) networks.placeInitialStubs(terrainInfo.roadEntry, terrainInfo.railEntry, terrainInfo.villageAnchor, buildings.all().find((b) => b.type === 'baseLodge'));
  buildings.reevaluate();
  refreshCoverage(undefined, true);
  const networkProvider: NetworkProvider = networkProviderFrom(networks);
  const lifts = new LiftStore(grid.occupancy);
  buildings.liftClearance = (c) => liftClearanceViolations(grid, lifts, c);

  // ---- Landscaping (Landscape drawer): player ponds, boulders, garden decor. Ponds count as lake tiles (beach / boat rental / wildlife). ----
  const naturalLakeTiles = buildings.lakeTiles;
  const landscape = new Landscape(grid);
  landscape.onChange(() => { buildings.lakeTiles = naturalLakeTiles.concat(landscape.pondTiles().map((i) => ({ x: i % size, y: Math.floor(i / size) }))); buildings.reevaluate(); });
  const landscapeEnv = (): LandscapeEnv => ({
    grid, props, seed, gate,
    netAt: (i) => (networks.layers[i] ?? 0) | (networks.kind[i] ?? 0),
    isPiste: (i) => ((networks.layers[i] ?? 0) & Layer.Ski) !== 0,
    liftClearanceViolations: (c) => liftClearanceViolations(grid, lifts, c),
    waterDependent: (tiles) => {
      const set = new Set(tiles);
      for (const b of buildings.all()) {
        if (b.type !== 'beach' && b.type !== 'boatRental') continue;
        for (let y = b.y - 1; y <= b.y + b.h; y++) for (let x = b.x - 1; x <= b.x + b.w; x++) if (set.has(y * size + x)) return BUILDINGS[b.type]?.name ?? b.type;
      }
      return null;
    },
    multiplier: () => economy.constructionMultiplier(),
  });

  // ---- Dug rivers + springs (Phase 6 M6.2, docs/rivers.md). Inert until the player digs one: no state, no save data, no hash part. Natural spring sites are
  // derived from the GENERATED map (before any save is applied) on their own RNG stream and are never saved. ----
  const rivers = new Rivers(grid);
  rivers.natural = deriveSpringSites(grid, { lakes: terrainInfo.lakes, streams: terrainInfo.streams, villageAnchor: terrainInfo.villageAnchor }, seed);
  rivers.onChange(() => buildings.reevaluate()); // hydro buildings read stream tiles
  const riverEnv = (): RiverEnv => ({
    grid, props, isSpring: (x, y) => rivers.isSource(x, y),
    lakes: terrainInfo.lakes.concat(landscape.ponds),
    netAt: (i) => (networks.layers[i] ?? 0) | (networks.kind[i] ?? 0),
    liftClearanceViolations: (c) => liftClearanceViolations(grid, lifts, c),
    multiplier: () => economy.constructionMultiplier(),
  });

  // Flow model of every waterway + ice of dug rivers (Phase 6 Tasks 15 / 17): lazy table, nothing per tick, saved only inside the `rivers` module.
  const flow = new FlowModel({ natural: () => terrainInfo.streams, rivers: () => rivers });

  // ---- Sim-driven season (weather + per-tile snow, altitude-dependent snowline) ----
  const worldScale = worldScaleFor(size);
  const weather = new Weather(seed, worldScale, game.date);
  const cond = new TileConditions(grid);
  const reservoirs = new Reservoirs();
  const state = { opsOn: false }; // once ops runs hourly snowmaking, Weather's daily snowmaking hook is disabled
  const snow = new SnowCover(grid, cond, weather, { snowmaking: () => (state.opsOn ? null : coverage.map('snowmaking')), water: reservoirs });
  if (mods.snowMultiplier !== undefined) snow.snowfallMult = mods.snowMultiplier;
  if (mods.weatherHarsh !== undefined) weather.harsh = mods.weatherHarsh;
  if (!opts.fromSave) snow.seed(game.date);
  // A "piste" for names / inspector / goals / advisor is a RUN (world/Runs.ts): a stretch between junctions / lift stations / ends, not the whole 8-connected blob.
  const runIndex = new RunIndex({
    networks, terrainVersion: () => grid.terrainVersion,
    alt: (i) => { const c = grid.getCorners(i % size, (i / size) | 0); return ((c[0] + c[1] + c[2] + c[3]) / 4) * HEIGHT_UNIT; },
    stations: () => { const out: Array<{ x: number; y: number }> = []; for (const l of lifts.all()) { if (l.stations) for (const st of l.stations) out.push({ x: st.x + 1, y: st.y + 1 }); else out.push({ x: l.bottom.x + 1, y: l.bottom.y + 1 }, { x: l.top.x + 1, y: l.top.y + 1 }); } return out; }, // (mid-stations split runs too)
  });
  // Downhill courses (0.8.2): a second run index over the MTB trails (no stations); a trail is a course candidate like a run (docs/race-course.md "Downhill course").
  const mtbRunIndex = new RunIndex({
    networks, terrainVersion: () => grid.terrainVersion, layer: NetLayer.Mtb, stations: () => [],
    alt: (i) => { const c = grid.getCorners(i % size, (i / size) | 0); return ((c[0] + c[1] + c[2] + c[3]) / 4) * HEIGHT_UNIT; },
  });
  type PisteEntryInfo = Run & { difficulty: number };
  let pisteIdx: { net: RunNetwork | null; map: Map<number, PisteEntryInfo>; list: PisteEntryInfo[] } = { net: null, map: new Map(), list: [] };
  const pisteIndex = (): typeof pisteIdx => {
    const net = runIndex.network();
    if (pisteIdx.net !== net) {
      const map = new Map<number, PisteEntryInfo>(), list: PisteEntryInfo[] = net.runs;
      for (const r of net.runs) for (const t of r.tiles) map.set(t, r);
      for (const nd of net.nodes) { const r = net.runs[nd.runsOut[0] ?? nd.runsIn[0] ?? -1]; if (r) for (const t of nd.tiles) map.set(t, r); }
      pisteIdx = { net, map, list };
      runSettings.prune(new Set([...list.map((r) => names.pisteId(r)), ...runSettings.courseIds().filter((id) => id >= RACE.mtb.idBase)])); // a downhill course id is a tile of a MTB trail: kept (inactive, invisible) while the trail is gone
    }
    return pisteIdx;
  };
  const names = new Names({
    size,
    pisteAt: (x, y) => {
      const i = y * size + x;
      if (((networks.layers[i] ?? 0) & NetLayer.Ski) === 0) return null;
      return pisteIndex().map.get(i) ?? null;
    },
    pistes: () => pisteIndex().list,
    pisteVersion: () => { pisteIndex(); return runIndex.rebuilds; },
    onSplit: (parentId, childId) => { runSettings.setClosed(childId, runSettings.isClosed(parentId)); runSettings.setGroomMode(childId, runSettings.groomMode(parentId)); },
    lifts: () => lifts.all().map((l) => ({ id: l.id, kindName: LIFTS[l.kind]?.name ?? l.kind, tiles: l.tiles })),
    buildings: () => buildings.all().map((b) => ({ id: b.id, typeName: BUILDINGS[b.type]?.name ?? b.type, x: b.x, y: b.y, w: b.w, h: b.h })),
    altFrac: (x, y) => (cond.altitude(x, y) - worldScale.baseWorld) / worldScale.reliefWorld,
  });
  const runSettings = new RunSettings();
  const openStatus = new OpenStatus({
    grid, cond, weather, bus, networks: () => networks, lifts: () => lifts.all(), buildings: () => buildings.all(),
    // pistes are evaluated PER RUN (docs/runs.md): ids are the persistent Names ids, so manual closes survive edits
    runs: () => pisteIndex().list, runId: (r) => names.pisteId(r as Run), runClosed: (id) => runSettings.isClosed(id),
    runNodes: () => runIndex.network().nodes.map((n) => ({ tiles: n.tiles, runs: [...n.runsOut, ...n.runsIn] })),
  });
  let nightBoardRef: ((liftId: number, id: number) => void) | null = null; // night skiing (0.12.0): the evening boarding hook, wired next to the lift ops
  let storiesRef: WeatherStories | null = null; // weather stories (0.11.0), built next to the events calendar
  const weatherSystem = createWeatherSystem(weather, snow, { bus, onDay: () => { flow.onDay(game.date.day, weather.current.valleyT); openStatus.evaluate(); storiesRef?.onDay(); hooks.onDay?.(); } });
  registry.replace(weatherSystem);
  openStatus.evaluate();

  // ---- Guests: navigation view = live arrays of Networks / Grid / TileConditions + the lift store ----
  // Rail level crossings (Phase 6 Task 10, docs/crossings.md): pure derivation from the train polylines; inert (no work, no state) while the world has none.
  const crossings = new RailCrossings(networks);
  const navWorld: NavWorld = {
    size, kind: networks.kind, layers: networks.layers, difficulty: networks.difficulty, occ: grid.occupancy.flags, tileType: grid.tileType,
    skiOpen: cond.skiOpen, hikeOk: cond.hikeOk, snow: grid.snowDepth, closed: openStatus.closedMask, bridge: networks.bridge,
    cross: networks.cross, crossClosed: (t) => crossings.isClosed(t), onCrossingWait: (t) => crossings.noteWait(t),
    networkVersion: () => networks.version,
    terrainVersion: () => grid.terrainVersion,
    tileAlt: (x, y) => cond.altitude(x, y),
    isBikeable: (x, y) => cond.isBikeable(x, y),
    lifts: () => lifts.all(),
    consumeFlips: () => { const a = cond.takeFlips(), b = openStatus.takeClosureFlips(); return a && b ? [...a, ...b] : a ?? b; },
  };
  let ticketing: Ticketing | null = null;
  const guestWorld: GuestWorld = {
    mapSize: size,
    nav: () => navWorld,
    buildings: () => buildings.all(),
    roadEntry: () => networks.roadEntry ?? null,
    railEntry: () => networks.railEntry ?? null,
    isRoadServed: (id) => networks.isRoadServed(id),
    isRailServed: (id) => networks.isRailServed(id),
    networkVersion: () => networks.version,
    route: (k, from, to) => routeOnKind(networks.kind, size, k === 'road' ? 2 : 3, from, to, networks.cross),
    walkNet: () => networks,
    groundAt: (x, y) => { // guests climb the rail footbridge stairs and walk on bridge decks
      const g = groundHeight(grid, x, y) + (networks.crossCount > 0 ? networks.footLift(x, y) * CROSSING.footbridge.deck : 0);
      if (networks.bridgeTiles === 0 && networks.overpassTiles === 0) return g;
      const d = networks.deckY(x, y);
      return d !== null && d > g ? d : g;
    },
    stats: () => {
      let openLifts = 0, openPisteTiles = 0, attractions = 0;
      const cats = new Set<string>();
      for (const l of lifts.all()) if (liftOpenForBusiness(l)) openLifts++;
      for (const p of openStatus.pisteStatuses()) if (p.open) openPisteTiles += p.openTiles;
      for (const b of buildings.all()) {
        const c = BUILDINGS[b.type]?.category;
        if (!b.active) continue;
        if (c === 'recreation' || c === 'kids' || c === 'water') attractions++;
        if (c === 'services' || c === 'core' || c === 'lodging') cats.add(b.type);
      }
      return { openLifts, openPisteTiles, attractions, amenityVariety: cats.size };
    },
    weather: () => ({ kind: weather.current.kind, intensity: weather.current.intensity }),
    onEarn: (c, a) => economy.earn(c as LedgerCategory, a),
    onLiftRide: (liftId, id, foot) => { ticketing?.onBoard(id, foot); storiesRef?.onRide(!!foot); if (!foot) nightBoardRef?.(liftId, id); },
    canRide: (id, foot) => ticketing?.canRide(id, foot) ?? true,
    ticketAtEntrance: () => ticketing?.ticketAtEntrance() ?? true,
    dayTicketPrice: () => pricing.effective('dayPass'),
    onArrival: (id, paid) => ticketing?.onArrival(id, paid),
    isSnowy: () => openStatus.pisteStatuses().some((p) => p.open),
    isBuildingOpen: (id) => openStatus.buildingStatus(id)?.open ?? true,
  };
  const guestSim = new GuestSim(guestWorld, size, bus);
  guestSim.spawner.rateMult = diff.spawn; guestSim.patienceMult = diff.patience; guestSim.injuryMult = diff.incidents * (mods.eventBias?.incidents ?? 1);
  guestSim.spawner.crossings = crossings;
  guestSim.comfortNeed = opts.comfortNeed !== false; // default ON like the real game (tests that need the old needs opt out)
  guestSim.spawner.typesV2 = true; // extra guest types of config/guestTypes.ts (the game always draws them; shipped rows: mtb)
  guestSim.spawner.levelFn = (): number => (progressionRef && !progressionRef.open ? progressionRef.level : 99);
  if (mods.guestMix) guestSim.spawner.mixBias = GUEST_TYPE_NAMES.map((n) => mods.guestMix?.[n] ?? 1);
  registerGuestSystems(registry, guestSim);

  // ---- Operations AI: piste quality, nightly grooming, hourly snowmaking ----
  const ops: Ops = createOps({
    grid, cond, weather, snow, coverage, net: networks, buildings: () => buildings.all(), bus, reservoirs,
    onCost: (c, a) => { economy.spend(c === 'energy' ? 'snowmaking' : c === 'wages' ? 'staff' : 'upkeep', c === 'energy' ? a * eco.snowEnergyMod() : a); },
  });
  registry.replace(ops.system);
  state.opsOn = true;
  const pq = ops.quality;
  guestSim.pisteQualityAt = (tile, skill) => { const q = pq.at(tile); return q ? { like: 0.5 + 0.5 * qualityPreference(skill, q), injury: qualityInjuryScale(skill, q) } : null; };
  guestSim.pisteSpeedFactor = (tile) => qualitySpeedFactor(pq.at(tile));
  guestSim.exploration.usage = (tile) => (pq.traffic[tile] ?? 0) + (pq.trafficDay[tile] ?? 0);
  const skillScore = [0, 0, 0, 0]; let scoreVersion = -1;
  guestSim.decider.pisteQualityScore = (skill) => {
    if (scoreVersion !== pq.version) { scoreVersion = pq.version; for (let k = 0; k < 4; k++) skillScore[k] = pq.averagePreference(k); }
    return skillScore[Math.max(0, Math.min(3, skill | 0))]!;
  };
  // Human names for places (pistes/lifts/buildings/areas) used by news messages; see sim/Names.ts.
  let backcountryRef: Backcountry | null = null;
  const safety: Safety = new Safety({
    size, seed, guests: guestSim.safetyPort(), coverage, buildings: () => buildings.all(), bus,
    spend: (c, a) => { economy.spend(c, a); },
    // News text comes from ui/newsFormat via bus events (with names); the sim-side hook stays silent to avoid duplicate toasts.
    news: () => {},
    where: (x, y) => names.describeLocation(x, y).name,
    isPiste: (x, y) => ((networks.layers[(y | 0) * size + (x | 0)] ?? 0) & NetLayer.Ski) !== 0,
    forest: terrainInfo.forestDensity,
    blocked: (i) => grid.occupancy.flags[i] !== 0 || (networks.layers[i] ?? 0) !== 0,
    season: () => seasonOf(game.date),
    onTick: (t) => { openStatus.tickClosures(t); backcountryRef?.update(t); },
    avalanche: {
      grid, weather, altitude: (x, y) => cond.altitude(x, y), addSnow: (i, d) => snow.addSnow(i, d),
      isPiste: (i) => ((networks.layers[i] ?? 0) & NetLayer.Ski) !== 0, isGroomed: (i) => pq.at(i) === 2,
      forestProtection: (i) => natureRef?.cover.protection[i] ?? 0,
      isWater: (i) => grid.snowDepth[i] === undefined || (grid.occupancy.flags[i]! & 32) !== 0,
      closeTiles: (tiles, reason, ticks) => openStatus.closeTiles(tiles, reason, safety.incidents.nowTick ?? 0, ticks),
    },
  });
  ops.attachSafety(safety);
  // ---- Backcountry routes (Phase 6 Task 32, docs/backcountry.md): danger 1-5 from the avalanche model, auto-close at 4, player override. Inert (no routes) = no cost, no state. ----
  const backcountry = new Backcountry({
    size, networks, avalanche: safety.avalanche, patrol: () => coverage.map('patrol'), snowy: (i) => cond.isSkiable(i % size, (i / size) | 0),
    onClosedChange: (tiles) => openStatus.setExtraClosed(tiles), bus,
  });
  backcountryRef = backcountry;
  guestSim.decider.touring.attach(backcountry); // Ski tourers (Task 34, docs/guest-types.md): the routes, their open state and danger; tourers never go at danger >= 4
  navWorld.onPisteTraffic = (t) => ops.quality.recordTraffic(t); // per sim: the old process-wide PisteTraffic.sink leaked between live sims (0.8.3)
  (navWorld as { bcOff?: Uint8Array }).bcOff = backcountry.offPisteMask;

  // ---- Per-run operations (docs/runs.md): grooming orders, traffic history, last-groomed day ----
  const absDayNow = (): number => game.date.year * DAYS_PER_YEAR + game.date.day;
  let orderCache: { net: RunNetwork; ver: number; arr: Uint8Array } | null = null;
  ops.grooming.tileOrder = (i) => {
    const net = runIndex.network();
    if (!orderCache || orderCache.net !== net || orderCache.ver !== runSettings.version) {
      const arr = new Uint8Array(size * size);
      for (const r of net.runs) {
        const m = runSettings.groomMode(names.pisteId(r));
        if (m !== 'auto') for (const t of r.tiles) arr[t] = m === 'first' ? 1 : 2;
      }
      orderCache = { net, ver: runSettings.version, arr };
    }
    return orderCache.arr[i] as 0 | 1 | 2;
  };
  // Run-aware via choice (phase 3): per run crowd cached per sim hour
  const crowdCache = new Map<number, { stamp: number; net: RunNetwork; v: number }>();
  guestSim.exploration.runChoice = (t, skill) => {
    const net = runIndex.network(), r = net.runAt(t);
    if (!r) return null;
    const stamp = absDayNow() * 24 + Math.floor(game.date.minute / 60);
    let c = crowdCache.get(r.index);
    if (!c || c.stamp !== stamp || c.net !== net) {
      let sum = 0; const pts = r.poly.length ? r.poly : r.tiles;
      for (const q of pts) sum += (pq.traffic[q] ?? 0) + (pq.trafficDay[q] ?? 0);
      c = { stamp, net, v: Math.log1p(sum / Math.max(1, pts.length)) };
      crowdCache.set(r.index, c);
    }
    const ql = guestSim.pisteQualityAt?.(t, skill);
    const st = openStatus.pisteAt(t % size, (t / size) | 0);
    return { diff: r.difficulty, crowd: c.v, like: ql ? ql.like : 0.5, open: st ? st.open : true };
  };
  pq.onGroom = (i) => { const r = runIndex.runOfTile(i); if (r) runSettings.noteGroomed(names.pisteId(r), absDayNow()); };
  const runPasses = (r: Run): number => { let m = 0; for (const t of r.poly.length ? r.poly : r.tiles) { const v = (pq.trafficDay[t] ?? 0) + (pq.traffic[t] ?? 0); if (v > m) m = v; } return m; };
  // Downhill courses: tiles a rider can reach from the top of a bike-carrying lift over trails (downhill or level) and footpaths / roads (any slope). Snow is ignored (a structural answer: "connect it to a bike lift").
  const bikeReach = { v: -1, tv: -1, sig: '', set: new Set<number>() };
  const bikeReachable = (): Set<number> => {
    const lf = lifts.all().filter((l) => LIFTS[l.kind]?.carriesBikes), sig = lf.map((l) => `${l.id}:${l.top.x},${l.top.y}`).join(';');
    if (bikeReach.v === networks.version && bikeReach.tv === grid.terrainVersion && bikeReach.sig === sig) return bikeReach.set;
    const set = new Set<number>(), q: number[] = [], alt = (i: number): number => { const c = grid.getCorners(i % size, (i / size) | 0); return (c[0] + c[1] + c[2] + c[3]) / 4; };
    const passable = (j: number): boolean => ((networks.layers[j] ?? 0) & NetLayer.Mtb) !== 0 || (networks.kind[j] === NetKind.Path || networks.kind[j] === NetKind.Road);
    for (const l of lf) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const x = l.top.x + dx, y = l.top.y + dy; if (x < 0 || y < 0 || x >= size || y >= size) continue; const j = y * size + x; if (passable(j) && !set.has(j)) { set.add(j); q.push(j); } }
    for (let h = 0; h < q.length; h++) {
      const i = q[h]!, x = i % size, y = (i / size) | 0, ai = alt(i), onFlat = networks.kind[i] === NetKind.Path || networks.kind[i] === NetKind.Road;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= size || ny >= size) continue;
        const j = ny * size + nx; if (set.has(j) || !passable(j)) continue;
        const flatJ = networks.kind[j] === NetKind.Path || networks.kind[j] === NetKind.Road;
        if (!flatJ && !onFlat && alt(j) > ai + 0.26) continue; // a trail is ridden downhill or level
        set.add(j); q.push(j);
      }
    }
    bikeReach.v = networks.version; bikeReach.tv = grid.terrainVersion; bikeReach.sig = sig; bikeReach.set = set;
    return set;
  };
  const structurallyReachable = (starts: readonly number[]): boolean => starts.some((start) => { const set = bikeReachable(), x = start % size, y = (start / size) | 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const nx = x + dx, ny = y + dy; if (nx >= 0 && ny >= 0 && nx < size && ny < size && set.has(ny * size + nx)) return true; } return false; });
  // Race courses (0.8.0, docs/race-course.md): a property of a run; racers train on it. Wired here because it needs runs, buildings, the open status and the guests.
  const race = new RaceCourse({
    size, runs: () => runIndex.runs(), runId: (r) => names.pisteId(r), settings: runSettings,
    startHuts: () => buildings.all().filter((b) => b.type === 'startHut' && b.active).map((b) => ({ x: b.x, y: b.y, w: b.w, h: b.h })),
    timingHuts: () => buildings.all().filter((b) => b.type === 'timingHut' && b.active).map((b) => ({ x: b.x, y: b.y, w: b.w, h: b.h, rot: b.rot })),
    runOpen: (r) => { const st = openStatus.pisteAt(r.tiles[0]! % size, (r.tiles[0]! / size) | 0); return st ? st.open : true; },
    mtbRuns: () => mtbRunIndex.runs(),
    mtbReach: (starts, open) => structurallyReachable(starts) && (!open || guestSim.decider.downhillReachable(starts)),
    mtbOpen: (r) => { for (const t of r.tiles) { if (cond.hikeOk[t] !== 1 || openStatus.isTileClosed(t)) return false; } return true; },
    groomedDaysAgo: (id) => { const g = runSettings.lastGroomedDay(id); return g === undefined ? null : Math.max(0, absDayNow() - g); },
    day: absDayNow, earn: (a) => economy.earn('recreation', a),
  });
  guestSim.exploration.racerTiles = () => race.courseTiles();
  guestSim.raceLap = (id, tile) => { race.onLap(id, tile); };
  guestSim.holdsRide = (id) => attractions.tubingRider(id);
  guestSim.raceDone = (id) => { const sl = guestSim.store.slotOf(id); return race.lapsOf(id) >= lapQuota(id, sl >= 0 && guestSim.store.type[sl] === DOWNHILLER_TYPE); };
  guestSim.decider.mtbCourseStarts = () => race.mtbStarts();
  guestSim.mtbRoute = (tile) => race.mtbRoute(tile);
  guestSim.mtbLap = (id, tile) => { race.onLap(id, tile, true); };
  bus.on('day:changed', () => race.prune((id) => guestSim.store.slotOf(id) >= 0));
  const racersAlive = (): number => { const st = guestSim.store; let n = 0; for (let i = 0; i < st.limit; i++) if (st.alive[i] && st.type[i] === RACER_TYPE) n++; return n; };
  guestSim.spawner.raceDemand = () => race.demand(racersAlive());
  const ridersAlive = (): number => { const st = guestSim.store; let n = 0; for (let i = 0; i < st.limit; i++) if (st.alive[i] && st.type[i] === DOWNHILLER_TYPE) n++; return n; };
  guestSim.spawner.mtbDemand = () => race.demandMtb(ridersAlive());
  // Snow parks (0.9.0, docs/snow-park.md): a property of a run; Freestylers ride it, the groomer shapes it. Wired here like the race course (runs, buildings, the open status, the guests).
  const park = new SnowPark({
    size, runs: () => runIndex.runs(), runId: (r) => names.pisteId(r), settings: runSettings,
    hasGarage: () => buildings.all().some((b) => b.type === 'groomerGarage' && b.active),
    blocked: (t) => (grid.occupancy.flags[t]! & (OccFlag.Building | OccFlag.Lift | OccFlag.Decor)) !== 0,
    halfpipes: () => buildings.all().filter((b) => b.type === 'halfpipe' && b.active).map((b) => ({ x: b.x, y: b.y, w: b.w, h: b.h, rot: b.rot })),
    runOpen: (r) => { const st = openStatus.pisteAt(r.tiles[0]! % size, (r.tiles[0]! / size) | 0); return st ? st.open : true; },
    day: absDayNow, earn: (a) => economy.earn('recreation', a),
  });
  { const prev = pq.onGroom; pq.onGroom = (i) => { prev?.(i); park.onGroom(i); }; }
  guestSim.exploration.parkTiles = () => park.parkTiles();
  guestSim.parkLap = (id, tile) => { park.onLap(id, tile); };
  guestSim.parkDone = (id) => park.lapsOf(id) >= parkQuota(id);
  guestSim.parkInjury = (tile) => park.injuryScale(tile);
  bus.on('day:changed', () => park.prune((id) => guestSim.store.slotOf(id) >= 0));
  const freestylersAlive = (): number => { const st = guestSim.store; let n = 0; for (let i = 0; i < st.limit; i++) if (st.alive[i] && st.type[i] === FREESTYLER_TYPE) n++; return n; };
  guestSim.spawner.parkDemand = () => park.demand(freestylersAlive());
  const parkOf = (e: Run): { on: boolean; can: boolean; text: string; shape: number } => {
    const id = names.pisteId(e), on = runSettings.isPark(id), why = park.reasonFor(e), lock = gate.locked('landscape', 'snowPark');
    if (on) {
      const sh = Math.round(park.shapeOf(id) * 100), jm = parkJamRef, jr = jm?.lastResult(id), jb = jm?.nextBooking(id);
      const jam = jm?.jamOn(id) ? ` · Park Jam on now (${jm.session!.field} riders)` : jb ? ` · Park Jam booked ${formatGameDate({ year: Math.floor(jb.day / DAYS_PER_YEAR), day: ((jb.day % DAYS_PER_YEAR) + DAYS_PER_YEAR) % DAYS_PER_YEAR }).chip.split(' · ')[0]}` : jr ? ` · Last Park Jam: ${jr.winner}, ${jr.score.toFixed(1)} points` : '';
      return { on, can: true, shape: park.shapeOf(id), text: why ? `Snow park, inactive: ${PARK.reasons[why]}` : `Snow park · ${park.ridersToday()} ${park.ridersToday() === 1 ? 'rider' : 'riders'} today · shape ${sh} %${park.shapeOf(id) < PARK.shape.worn ? ' (worn)' : ''}${jam}` };
    }
    return { on, can: !lock && why === null, shape: 0, text: lock ?? (why ? PARK.reasons[why] : 'Can be a snow park') };
  };
  const setRunPark = (id: number, on: boolean): { ok: boolean; reason?: string } => {
    if (on) { const lock = gate.locked('landscape', 'snowPark'); if (lock) return { ok: false, reason: lock }; }
    const r = park.setPark(id, on); return r.ok ? r : { ok: false, reason: r.reason ? PARK.reasons[r.reason] : undefined };
  };
  /** Display name of a course: a ski run's name; a downhill trail is "Downhill N" by its place among the marked downhill courses. */
  const courseName = (c: { id: number; mtb: boolean; run: Run }): string => c.mtb ? `Downhill ${race.nameNo(c.id)}` : names.pisteName(c.run);
  const setRunCourse = (id: number, on: boolean): { ok: boolean; reason?: string } => { const r = race.setCourse(id, on); return r.ok ? r : { ok: false, reason: r.reason ? reasonText(r.reason, id >= RACE.mtb.idBase) : undefined }; };
  pq.onDayRollover = () => {
    const ids: number[] = [];
    for (const r of runIndex.runs()) { const id = names.pisteId(r); ids.push(id); runSettings.notePasses(id, runPasses(r)); }
    runSettings.rollDay(ids);
  };
  if (mods.eventBias?.avalanche !== undefined) safety.avalanche.gainMult = mods.eventBias.avalanche;
  if (mods.bearsMax !== undefined) safety.wildlife.bearsOverride = mods.bearsMax;
  guestSim.injuryHook = (id, x, y, f) => !!safety.incidents.onGuestInjured(id, x, y, f);
  guestSim.decider.offPisteScale = () => {
    const k = weather.current.kind;
    return (coverage.sources('warning').length ? 0.5 : 1) * (k === 'storm' || k === 'heavySnow' ? 0.5 : 1);
  };
  guestSim.decider.hikePenalty = (t) => (coverage.map('warning')[t]! > 0 ? 0.3 : 0);
  guestSim.decider.avoidTile = (t) => safety.wildlife.avoidance(t);
  // Suspension footbridges on hiking trails are viewpoints at mid-span (Phase 6 Task 46, docs/bridges.md); nothing exists without one (inert, hash untouched)
  guestSim.decider.bridgeViews = () => {
    if (networks.bridgeTiles === 0) return [];
    const out: ViewpointSite[] = [];
    for (const b of networks.liveBridges()) {
      if (b.kind !== 'suspensionHike') continue;
      const m = b.span[b.span.length >> 1]!;
      out.push({ id: -b.id, x: m.x, y: m.y, w: 1, h: 1, spec: SUSPENSION.viewpoint, alt: b.deck * HEIGHT_UNIT });
    }
    return out;
  };

  // ---- Attractions & commercial buildings ----
  const SOLID = OccFlag.Building | OccFlag.Lift | OccFlag.Water;
  const exitCache = new Map<number, { v: number; b: object; pt: { x: number; y: number } | null }>();
  /** Walkable tile just outside a footprint (path/road preferred, else any non-solid edge tile), nearest to the centre. */
  const exitFor = (b: { id: number; x: number; y: number; w: number; h: number }): { x: number; y: number } | null => {
    const hit = exitCache.get(b.id);
    if (hit && hit.v === networks.version && hit.b === b) return hit.pt;
    const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
    let best: { i: number; d: number } | null = null, bestAny: { i: number; d: number } | null = null;
    const consider = (x: number, y: number): void => {
      if (x < 0 || y < 0 || x >= size || y >= size) return;
      const i = y * size + x;
      if (grid.occupancy.flags[i]! & SOLID) return;
      const d = (x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2;
      const k = networks.kind[i]!;
      if ((k === 1 || k === 2) && (!best || d < best.d || (d === best.d && i < best.i))) best = { i, d };
      if (!bestAny || d < bestAny.d || (d === bestAny.d && i < bestAny.i)) bestAny = { i, d };
    };
    for (let x = b.x; x < b.x + b.w; x++) { consider(x, b.y - 1); consider(x, b.y + b.h); }
    for (let y = b.y; y < b.y + b.h; y++) { consider(b.x - 1, y); consider(b.x + b.w, y); }
    const pick = (best ?? bestAny) as { i: number } | null;
    const pt = pick ? { x: (pick.i % size) + 0.5, y: Math.floor(pick.i / size) + 0.5 } : null;
    exitCache.set(b.id, { v: networks.version, b, pt });
    return pt;
  };
  // Water tours (Phase 6 Task 24, docs/water-tours.md): waterways + flow + gorge test; placement (`site.nearWaterway`) judges the NOMINAL flow so a base is never refused for a dry August.
  const waterEnv = makeWaterEnv({ natural: () => terrainInfo.streams, rivers: () => rivers, flow, grid });
  env.waterSite = (type, rect) => {
    const def = TOUR_DEFS[type];
    if (!def?.water) return { ok: true, reason: '', hint: '', info: '' };
    const p = planWaterRoute(waterEnv, rect, def, size, true);
    if (!p.ok) return { ok: false, reason: p.reason, hint: p.detail, info: '' };
    const w = p.info;
    return { ok: true, reason: '', hint: '', info: def.water.flow ? `Water in reach: ${w.good} brisk tiles${w.rapids ? `, ${w.rapids} rapids` : ''} over ${p.tiles.length} tiles` : `Stream in reach: ${w.steep} steep tiles, ${w.gorge} rock wall tiles over ${p.tiles.length} tiles` };
  };
  const sledMemo: { key: string; sled: Map<number, string>; coaster: Map<number, string> } = { key: '', sled: new Map(), coaster: new Map() };
  const sledCache = (kind: 'sled' | 'coaster'): { bad: Map<number, string> } => {
    const key = `${networks.version}|${grid.terrainVersion}`;
    if (sledMemo.key !== key) {
      sledMemo.key = key; sledMemo.sled = new Map(); sledMemo.coaster = new Map();
      for (const k of ['sled', 'coaster'] as const) for (const r of sledRuns(networks, grid, k)) if (r.problem) for (const i of r.tiles) sledMemo[k].set(i, r.problem);
    }
    return { bad: sledMemo[kind] };
  };
  /** Is a lift station anchor within `SLED.liftReach` tiles (Chebyshev) of a route end tile? */
  const near = (st: { x: number; y: number }, t: number): boolean => Math.max(Math.abs(st.x - (t % size)), Math.abs(st.y - ((t / size) | 0))) <= SLED.liftReach;
  // Tour attractions (Phase 6 Task 5, docs/tours.md): schedule / route / closures for bases with `spec.tour`. Inert while TOUR_DEFS is empty.
  const tours = new TourSystem({
    size,
    water: waterEnv,
    allows: (kind, x, y, def) => {
      const i = y * size + x, k = networks.kind[i] ?? 0, l = networks.layers[i] ?? 0;
      switch (kind) {
        case 'road': return k === 2;
        case 'path': return k === 1 || k === 2;
        case 'trail': return (l & (def.trailLayer ?? NetLayer.Hike)) !== 0;
        case 'piste': return (l & NetLayer.Ski) !== 0;
        case 'sled': return (l & NetLayer.Sled) !== 0;
        case 'coaster': return (l & NetLayer.Coaster) !== 0;
        default: return false; // 'water': validator filled in Task 24
      }
    },
    isPiste: (x, y) => ((networks.layers[y * size + x] ?? 0) & NetLayer.Ski) !== 0,
    // Sled runs / coaster (M7.3, docs/sled-runs.md): the verdict of every painted run, cached per network version + terrain version.
    sledProblem: (kind, t) => { const c = sledCache(kind); return c.bad.get(t) ?? null; },
    sledLift: (first, last) => lifts.all().some((l) => l.open && LIFTS[l.kind].carriesSleds && ((near(l.bottom, first) && near(l.top, last)) || (near(l.bottom, last) && near(l.top, first)))),
    version: () => networks.version,
    instability: (i) => safety.avalanche.inst[i] ?? 0,
    weather: () => ({ wind: weather.current.wind }),
    frozen: (b) => weather.temperatureAt(cond.altitude(b.x + (b.w >> 1), b.y + (b.h >> 1))) <= 0 || flow.anyDugFrozen(),
    disturb: (x, y, r) => { const f = natureRef?.fauna; if (f) for (const a of f.animals) if ((a.x - x) ** 2 + (a.y - y) ** 2 <= r * r) a.flee = Math.max(a.flee, FAUNA.fleeTicks); },
  });
  // ---- Angling (Phase 6 Task 49, docs/anglers.md): fish stock per water body (null module while nobody has fished), the plan of every tackle hut. ----
  const fishStock = new FishStock();
  let fishBodiesCache: { stamp: number; list: ReturnType<typeof fishBodies> } | null = null;
  const waterBodies = (): ReturnType<typeof fishBodies> => {
    const stamp = rivers.version * 4099 + landscape.version;
    if (!fishBodiesCache || fishBodiesCache.stamp !== stamp) fishBodiesCache = { stamp, list: fishBodies(size, terrainInfo.lakes, landscape.ponds, terrainInfo.streams, rivers.rivers) };
    return fishBodiesCache.list;
  };
  const tileFrozen = (t: number): boolean => weather.temperatureAt(cond.altitude(t % size, Math.floor(t / size))) <= 0;
  const anglingPlanner = new AnglingPlanner({
    size, bodies: waterBodies, buildings: () => buildings.all(),
    isWalk: (x, y) => { const i = y * size + x; return (networks.kind[i] ?? 0) === NetKind.Path || ((networks.layers[i] ?? 0) & (NetLayer.Mtb | NetLayer.Hike)) !== 0; },
    frozen: (b) => weather.temperatureAt(cond.altitude(b.x + (b.w >> 1), b.y + (b.h >> 1))) <= 0,
    riverFrozen: (key) => (key[0] === 'r' || key[0] === 'n') && (flow.get(key)?.frozen ?? false),
    stamp: () => rivers.version * 4099 + landscape.version * 131 + networks.version * 7 + flow.version * 17 + buildings.all().length,
  });
  const attractions = new AttractionSystem({
    // Sky activities (M7.4, docs/m74-buildings.md): weather closes jumps and flights; a centre needs an active Grass Strip, a ramp a Landing Field in reach.
    skyClosed: (a) => skyClosedReason(a.spec.sky!, a.b, weather.current, buildings.all(), (x, y) => groundHeight(grid, x, y)),
    // Climbing crag (Phase 6 Task 23, docs/climbing.md): a rare MINOR twisted ankle at the base; the patrol answers (never worse than the unattended escalation of any minor injury).
    mishap: (a, id) => { const s = guestSim.store, i = s.slotOf(id); return i >= 0 && !!safety.incidents.report('injury', s.x[i]!, s.y[i]!, Sev.Minor, id); },
    angling: { stock: fishStock, planner: anglingPlanner },
    weatherNow: () => ({ kind: weather.current.kind, wind: weather.current.wind, fog: weather.current.fog }), // Schirmbar open rule (docs/schirmbar.md)
    almabtriebNow: (): boolean => eventsRef?.active().some((e) => e.id === 'almabtrieb') ?? false, // the dairy sells 25 % better (docs/cheese-dairy.md)
    indoorStories: (): { thaw: boolean; wind: boolean; avalanche: boolean; foggy: boolean } => ({ thaw: wxStories.has('thaw'), wind: wxStories.windy(), avalanche: wxStories.has('avalanche'), foggy: wxStories.foggy() }), // bad days send guests indoors (docs/ski-museum.md)
    thawNow: (): boolean => wxStories.has('thaw'), // Snow Tubing Park closes in a thaw (docs/snow-tubing.md)
    tours,
    springs: () => rivers.allSprings(), // Hot Spring Spa bonus (docs/spa.md): derived each time, never saved
    exitFor,
    buildings: () => buildings.all(),
    store: guestSim.store,
    hash: guestSim.hash,
    status: (id) => openStatus.buildingStatus(id),
    earn: (c0, a0) => { const c = c0, a = HOSPITALITY_CATS.has(c) ? a0 * staffUpgrades.mod('hospitalitySpend') : a0; economy.earn(c, a); if (c === 'restaurants' && eco.restaurantMod() !== 1) { economy.earn(c, Math.round(a * (eco.restaurantMod() - 1) * 100) / 100); } const fb = c === 'restaurants' ? natureRef?.farmBonus() ?? 0 : 0; if (fb > 0) economy.earn(c, Math.round(a * fb * 100) / 100); if (c === 'restaurants' || c === 'shops') { const cm = eventsRef?.spendMult() ?? 1; if (cm !== 1) economy.earn(c, Math.round(a * (cm - 1) * 100) / 100); } }, // Carnival spend bonus (M7.4); Alpine Farm dairy bonus; hospitality training (Task 20)
    bus,
    groundAt: (x, y) => groundHeight(grid, x, y),
    lakeFrozen: (b) => weather.temperatureAt(cond.altitude(b.x + (b.w >> 1), b.y + (b.h >> 1))) <= 0,
    // Pricing menus (Task 32): list price per building type, markup x seasonal multiplier, nightly rates, elasticity.
    basePrice: (type) => (type in PRICE_TABLE ? pricing.get(type) : undefined),
    priceScale: (type) => pricing.multiplierFor(type),
    nightRate: (type) => pricing.effective(`night:${type}`),
    willBuy: (gt, gid, type, price, salt) => {
      const tol = type.startsWith('night:') ? 1 : tours.tolerance(type); // water tours: a thrilling route makes the ticket look fairer (exactly 1 elsewhere)
      const ratio = type.startsWith('night:') ? price / pricing.fairOf(type) : (price * pricing.multiplierFor(type)) / (tol === 1 ? pricing.fairOf(type) : pricing.fairOf(type) * tol);
      return elasticAccepts(gt, ratio, gid, salt, diff.priceSens);
    },
  });
  registry.replace(attractions.asSystem());
  bus.on('day:changed', () => fishStock.newDay((key) => { const b = waterBodies().find((w) => w.key === key); return !b || (b.kind === 'river' || b.kind === 'stream' ? (flow.get(key)?.frozen ?? false) || tileFrozen(b.tiles[0]!) : tileFrozen(b.tiles[0]!)); }, (key) => flow.get(key)?.mouthQ ?? 0));
  guestSim.setAttractions(attractions);

  // ---- Nature: wild fauna, farm livestock, forest cover/growth (cosmetic + scenery/avalanche/restaurant hooks) ----
  const nature = new Nature({
    size, grid, props, forest: terrainInfo.forestDensity,
    blocked: (i) => grid.occupancy.flags[i] !== 0 || (networks.layers[i] ?? 0) !== 0 || (networks.kind[i] ?? 0) !== 0,
    solid: (i) => grid.occupancy.flags[i] !== 0 || (networks.kind[i] ?? 0) !== 0,
    farms: () => buildings.all().filter((b) => b.type === 'alpineFarm').map((b) => ({ id: b.id, x: b.x, y: b.y, w: b.w, h: b.h, active: b.active })),
    forEachGuest: (cb) => { const st = guestSim.store; for (let i = 0; i < st.limit; i++) if (st.alive[i]) cb(st.x[i]!, st.y[i]!, st.id[i]!); },
    bump: (id, amount) => { const st = guestSim.store, sl = st.slotOf(id); if (sl >= 0) st.happiness[sl] = Math.min(1, st.happiness[sl]! + amount); },
    predators: () => safety.wildlife.animals,
    date: () => game.date,
    season: () => seasonOf(game.date),
    news: (m) => toast(m, 'info', 'building'),
    seed,
  });
  if (!opts.fromSave) nature.init();
  natureRef = nature;
  bus.on('building:placed', () => nature.farmsChanged());
  bus.on('building:removed', () => nature.farmsChanged());

  // ---- Resort rating: daily aggregate of sim stats; drives guest arrivals ----
  const leavers = new LeaverTracker(); leavers.attach(bus);
  // ---- Energy grid + green buildings (item F, docs/energy.md): generators feed `energy`; the daily cost settlement takes the capped offset off the lift energy line ----
  let heightRange: { lo: number; hi: number } | null = null;
  const energy = new Energy({
    buildings: () => buildings.all(),
    exposure: (b) => {
      if (!heightRange) { let lo = Infinity, hi = -Infinity; for (let vy = 0; vy <= size; vy++) for (let vx = 0; vx <= size; vx++) { const c = grid.getCorner(vx, vy); if (c < lo) lo = c; if (c > hi) hi = c; } heightRange = { lo, hi }; }
      const cs = grid.getCorners(b.x + (b.w >> 1), b.y + (b.h >> 1)), m = (cs[0] + cs[1] + cs[2] + cs[3]) / 4;
      return Math.min(1, Math.max(0, (m - heightRange.lo) / Math.max(1, heightRange.hi - heightRange.lo)));
    },
    snowDepth: (x, y) => grid.snowDepth[grid.tileIndex(x, y)] ?? 0,
    weather: () => weather.current, day: () => game.date.day, season: () => seasonOf(game.date),
    felled: () => props.treesFelled, planted: () => props.treesPlanted,
  });
  bus.on('time:hour', (e) => { if (e) energy.hour(e.hour); });
  // Eco Centre + Eco programme (docs/eco.md): policies are multipliers that are exactly 1 without an active Eco Centre
  const eco = new Eco({
    centreActive: () => buildings.all().some((b) => b.type === 'ecoCentre' && b.active),
    funds: () => game.money, pay: (a) => { economy.spend('upkeep', a); },
    transit: () => buildings.all().some((b) => b.active && (b.type === 'trainStation' || b.type === 'shuttleDepot')),
    treeDeficit: () => props.treesFelled - props.treesPlanted - Math.floor(energy.nurseryCredit),
    grid: () => ({ demand: energy.last.demand, applied: energy.last.applied }),
    onCertified: () => bus.emit('milestone', { id: 'eco:certified', title: 'Carbon-neutral certificate earned', major: false }),
  });
  bus.on('day:changed', () => eco.newDay());
  // Sustainability facet (Task 23): energy per guest, trees felled vs planted, wildlife-habitat overlap (reduced by the rangers upgrade). Read-only measurements.
  let habitatTiles: Int32Array | null = null; // forest-habitat tiles of the ORIGINAL terrain (static), built lazily
  const treeSet = new Set<number>(TREE_KINDS);
  let marketingRef: Marketing | null = null; // Come by Train: rail share feeds the sustainability facet (marketing is built further down)
  const sustain = new Sustainability({
    energyToday: () => { const e = economy.dayBuckets().expense; return (e.energy ?? 0) + (e.snowmaking ?? 0); },
    trees: () => { let live = 0; const byKind = props.countByKind(); for (const k of treeSet) live += byKind[k] ?? 0; return { felled: props.treesFelled, planted: props.treesPlanted + Math.floor(energy.nurseryCredit) + Math.floor(eco.treeCredit()), live }; },
    habitat: () => {
      if (!habitatTiles) {
        const fd = terrainInfo.forestDensity, list: number[] = [];
        for (let i = 0; i < fd.length; i++) if (fd[i]! >= SUSTAIN.habitat.forestMin && grid.snowDepth[i] !== undefined && (grid.occupancy.flags[i]! & 32) === 0) list.push(i);
        habitatTiles = Int32Array.from(list);
      }
      let built = 0;
      for (let k = 0; k < habitatTiles.length; k++) { const i = habitatTiles[k]!; if ((networks.layers[i] ?? 0) !== 0 || (networks.kind[i] ?? 0) !== 0 || grid.occupancy.flags[i] !== 0) built++; }
      return habitatTiles.length ? built / habitatTiles.length : 0;
    },
    protection: () => staffUpgrades.wildlifeProtection(),
    bonus: () => energy.recyclingBonus() + riverHabitatPoints(rivers.rivers),
    eco: () => eco.points(),
    motor: () => tours.motorPenalty(),
    fish: () => fishStock.sustainPoints(),
    trainShare: () => (opts.campaignsV2 !== false ? marketingRef?.railShare() ?? null : null),
  });
  bus.on('guest:arrived', () => sustain.noteArrival());
  bus.on('time:hour', (e) => { if (e?.hour === 12) sustain.noteNoon(guestSim.store.count); });
  economy.onDayClosed(() => sustain.closeDay());
  const rating: Rating = new Rating({
    bus,
    inputs: () => ({ ...gatherRatingInput({
      guests: () => {
        const st = guestSim.store, mix = [0, 0, 0, 0]; let n = 0, h = 0, nb = 0;
        for (let i = 0; i < st.limit; i++) if (st.alive[i]) { n++; h += st.happiness[i]!; mix[st.skill[i]!]!++; nb += guestSim.hash.countAt(st.x[i]!, st.y[i]!); }
        return { count: n, avgHappiness: n ? h / n : 0.5, skillMix: mix, avgNeighbours: n ? nb / n : 0, overnight: st.overnightCount };
      },
      leavers: () => leavers.share,
      incidents: () => { const x = safety.incidents.stats(); return { penalty: x.penalty, open: x.open, unresolved: x.unresolved, meanResponseTicks: x.meanResponseTicks, severe: x.severe, wildlife: safety.wildlife.scareLevel() }; },
      buildings: () => buildings.all(),
      lifts: () => lifts.all().map((l) => ({ id: l.id, kind: l.kind, open: liftOpenForBusiness(l), name: `${LIFTS[l.kind]?.name ?? l.kind} ${l.id}` })),
      waitTicks: (id) => guestSim.queues.waitTicks(id, 0),
      forEachOpenPisteTile: (cb) => {
        for (let i = 0; i < networks.layers.length; i++) {
          if (!(networks.layers[i]! & NetLayer.Ski) || networks.kind[i] !== 0) continue;
          const x = i % size, y = (i / size) | 0;
          if (!cond.isSkiable(x, y) || openStatus.isTileClosed(i) || !openStatus.pisteAt(x, y)?.open) continue;
          cb(networks.difficulty[i]!, ops.quality.at(i) ?? 0);
        }
      },
      season: () => seasonOf(game.date),
      trailOpen: () => openStatus.trailOpenFraction(),
      qualityLike: (skill, q) => 0.5 + 0.5 * qualityPreference(skill, q),
      debt: () => finance.debtSeverity(),
      value: () => pricing.valueScore(),
      eventBonus: () => (raceDayRef?.ratingBonus() ?? 0) + (seasonOf(game.date) === 'winter' ? night.ratingBonus() : 0),
      facilities: () => {
        if (!guestSim.comfortNeed) return undefined; // comfort need off: facet not measured (the other weights renormalise)
        const pt = (b: { x: number; y: number; w: number; h: number }): { x: number; y: number } => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 });
        const toilets: Array<{ x: number; y: number }> = [], venues: Array<{ x: number; y: number }> = [];
        let overrun = 0, lodgeAt: { x: number; y: number } | null = null;
        for (const b of buildings.all()) {
          if (!b.active) continue;
          if (b.type === 'toilets') { toilets.push(pt(b)); const a = attractions.get(b.id); if (a && a.open && attractions.usesToday(a) > TOILET_USES_PER_DAY) overrun++; if (a && !a.open) toilets.pop(); }
          else if (FOOD_VENUES.has(b.type)) venues.push(pt(b));
          if (b.type === 'baseLodge') lodgeAt = pt(b);
        }
        const tiles: Array<{ x: number; y: number }> = [];
        let k = 0;
        for (let i = 0; i < networks.layers.length; i++) {
          if (!(networks.layers[i]! & NetLayer.Ski) || networks.kind[i] !== 0) continue;
          const x = i % size, y = (i / size) | 0;
          if (!cond.isSkiable(x, y) || openStatus.isTileClosed(i) || !openStatus.pisteAt(x, y)?.open) continue;
          if (k++ % 4 === 0) tiles.push({ x, y }); // a quarter of the open tiles is plenty for a share
        }
        const st = guestSim.store; let n = 0, bad = 0;
        for (let i = 0; i < st.limit; i++) if (st.alive[i]) { n++; if (st.urge[i]! > FACILITY.desperate) bad++; }
        const f = measureFacilities({ toilets, venues, lodge: lodgeAt, pisteTiles: tiles, guests: { count: n, desperate: bad }, overrun });
        // Bakery breakfast (M7.4): an active bakery within reach of an active lodging adds a small capped bonus, once
        const bakery = buildings.all().some((b) => b.active && b.type === 'bakery' && buildings.all().some((l) => l.active && BAKERY.lodgings.includes(l.type) && Math.hypot(l.x + l.w / 2 - (b.x + b.w / 2), l.y + l.h / 2 - (b.y + b.h / 2)) <= BAKERY.radius));
        const spaBonus = buildings.all().some((b) => b.active && b.type === 'spa') ? SPA_USE.facilities : 0; // Thermal Spa: a flat wellness term, capped OVERALL (one spa or five), 0 without one
        const tubeBonus = buildings.all().some((b) => b.active && b.type === 'tubingPark') ? TUBING.facilities : 0; // Snow Tubing Park: a small family-venue term, capped OVERALL, 0 without a park
        const indoorBonus = Math.min(INDOOR_FACILITIES_CAP, (buildings.all().some((b) => b.active && b.type === 'skiMuseum') ? MUSEUM.facilities : 0) + (buildings.all().some((b) => b.active && b.type === 'cheeseDairy') ? DAIRY.facilities : 0)); // Ski Museum + Cheese Dairy: capped OVERALL, 0 without either
        return { score: bakery || spaBonus || tubeBonus || indoorBonus ? Math.min(100, f.score + (bakery ? BAKERY.facilities : 0) + spaBonus + tubeBonus + indoorBonus) : f.score, hint: f.hint };
      },
    }), scenery: (() => { const sc = nature.scenery() + (buildings.all().some((b) => b.type === 'chapel' && b.active) ? CHAPEL.charm : 0) /* village charm (0.7.1): one connected chapel */, pen = energy.sceneryPenalty(); return Math.min(1, pen > 0 ? Math.max(0, sc - pen) : sc); })(), sustainability: ((): { score: number; hint: string } => { const p = sustain.measure(); return { score: p.score, hint: sustainHint(p) }; })() }),
  });
  registry.replace(createRatingSystem(rating));
  // Rivals + market share (Task 23): scales arrivals by a small bounded factor (exactly 1 in the grace period, in scenarios / the tutorial).
  const rivals = new Rivals({
    seed, today: () => game.date.year * DAYS_PER_YEAR + game.date.day,
    stars: () => rating.stars, priceRatio: () => pricing.ratioOf('dayPass'), sustainability: () => sustain.last()?.score ?? null,
    affectsArrivals: () => !sdef && opts.rivalMarket !== false,
    news: (title, id) => bus.emit('milestone', { id, title, major: false }),
  });
  bus.on('day:changed', () => rivals.newDay());
  // Photographers (docs/photographers.md): the light roll's seed, the session hook, the small photo buzz (observer state, saved while non-pristine) and its day tick.
  const photoBuzz = new PhotoBuzz(bus);
  guestSim.photoSeed = seed; guestSim.spawner.photoSeed = seed;
  guestSim.onPhotoSession = (info) => photoBuzz.session(info);
  bus.on('day:changed', () => photoBuzz.newDay(game.date.year * DAYS_PER_YEAR + game.date.day));
  let visitorRef: Visitor | null = null; // rare visitor (built further down): its sighting buzz is one more arrival factor
  let parkJamRef: ParkJam | null = null; // Park Jam day (0.9.1): a few more arrivals on the day; built next to the race days
  let raceDayRef: RaceDay | null = null; // Race days (0.8.1): a club race day draws a few more guests; built further down
  let eventsRef: EventCalendar | null = null; // Events calendar (festival / critic / powder arrival effects), built further down
  guestSim.spawner.setAttractiveness((st) => rating.attractiveness(st.openLifts, seasonOf(game.date) === 'winter' ? undefined : offSeasonNoLiftFactor(st)) * safety.wildlife.arrivalFactor() * (buildings.all().some((b) => b.type === 'touristOffice' && b.active) ? TOURIST_OFFICE.arrivalMult : 1) * (eventsRef?.arrivalMult() ?? 1) * (storiesRef?.arrivalMult() ?? 1) * (raceDayRef?.arrivalMult() ?? 1) * (parkJamRef?.arrivalMult() ?? 1) * (visitorRef?.buzzMult() ?? 1) * photoBuzz.mult() * rivals.arrivalMult() * eco.arrivalMult() * badDayArrivals(weather.current.kind, buildings.all().filter((b) => b.type === 'skiMuseum' && b.active).length));
  pricing.bind({
    date: () => game.date,
    powder: () => (weather.current.kind === 'snow' || weather.current.kind === 'heavySnow') && weather.current.intensity >= POWDER.minIntensity,
    stars: () => rating.stars,
  });
  const hasActive = (types: readonly string[]): boolean => buildings.all().some((b) => b.active && types.includes(b.type));
  const festDay = (): number => game.date.year * DAYS_PER_YEAR + game.date.day;
  /** Snowboard Park Jam bonus: an active Stunt Park within 12 tiles of the top station of an open lift. */
  const parkNearLiftTop = (): boolean => park.active().some((p) => { const t = p.run.top; return lifts.all().some((l) => liftOpenForBusiness(l) && Math.hypot(l.top.x - t.x, l.top.y - t.y) <= 12); }) || buildings.all().some((b) => b.active && b.type === 'stuntPark' && lifts.all().some((l) => liftOpenForBusiness(l) && Math.hypot(l.top.x - (b.x + b.w / 2), l.top.y - (b.y + b.h / 2)) <= 12));
  /** Fish stock of every water an active Tackle hut reaches (Angler's Paradise prerequisite and effectiveness). */
  const hutWaters = (): number[] => attractions.all().filter((a) => a.spec.angling && a.b.active).flatMap((a) => anglingPlanner.plan(a.b).bodies.map((b) => fishStock.get(b.key)));
  const marketing = new Marketing({
    economy, bus, date: () => game.date, gate, trackRail: opts.campaignsV2 !== false,
    ctx: {
      season: () => seasonOf(game.date), stars: () => rating.stars,
      has: (f) => (f === 'kids' ? hasActive(['skiSchoolHQ', 'kidsGround', 'playground', 'magicCarpet']) : f === 'altiport' ? hasActive(['altiport']) : f === 'luxury' ? hasActive(['chalet', 'apartment', 'smallHotel', 'luxuryHotel']) : f === 'shuttle' ? hasActive(['shuttleDepot']) : f === 'parkLift' ? parkNearLiftTop() : f === 'pettingZoo' ? hasActive(['pettingZoo']) : f === 'trainCampaign' ? (marketingRef?.running() ?? []).some((r) => r.id === 'train' && !r.lapsed) : hasActive(['adventurePark', 'boatRental', 'beach', 'rental'])),
      dayClass: () => pricing.dayClass(),
      powderDay: () => eventsRef?.active().some((e) => e.id === 'powder') ?? false,
      fishStock: () => { const v = hutWaters(); return v.length ? v.reduce((a, x) => a + x, 0) / v.length : null; },
      festivalWindow: () => (eventsRef?.booked ?? []).some((b) => festDay() >= b.start - FESTIVAL_CAMPAIGN.leadDays && festDay() < b.end),
      carnivalWindow: () => (eventsRef?.booked ?? []).some((b) => b.id === 'carnival' && festDay() >= b.start - FESTIVAL_CAMPAIGN.leadDays && festDay() < b.end),
      festivalMult: () => eventsRef?.arrivalMult() ?? 1,
      rail: () => { const r = guestSim.spawner.status().arrivals?.rail; return { available: r?.available ?? false, load: guestSim.spawner.modeLoadOf(1), capacity: r?.capacity ?? 0 }; },
      met: (id) => {
        switch (id) {
          case 'skiSchool': return hasActive(['skiSchoolHQ']);
          case 'kidsArea': return hasActive(['kidsGround', 'playground', 'magicCarpet']);
          case 'openLift': return lifts.all().some((l) => liftOpenForBusiness(l));
          case 'piste': return openStatus.pisteStatuses().some((p) => p.open);
          case 'parking': return hasActive(['parking']);
          case 'dining': return hasActive([...EVENING_VENUES]);
          case 'vipAccess': return hasActive(['altiport', 'luxuryHotel']) || buildings.all().filter((b) => b.active && (b.type === 'chalet' || b.type === 'apartment' || b.type === 'smallHotel')).length >= VIP_LODGING_MIN;
          case 'rating': return rating.stars >= 3;
          case 'summerSeason': return seasonOf(game.date) === 'summer';
          case 'summerAttraction': return hasActive(['adventurePark']) || guestSim.decider.mtbTiles.length > 0;
          case 'summerAccess': return guestSim.decider.hikeTiles.length > 0 || lifts.all().some((l) => liftOpenForBusiness(l) && LIFTS[l.kind]?.carriesBikes);
          case 'rental': return hasActive(['rental']);
          case 'railStation': return hasActive(['trainStation']) && (guestSim.spawner.status().arrivals?.rail.available ?? false);
          case 'stationPath': return hasActive(['trainStation']); // Dependencies: active = within walking reach of the lodge (path distance) or served by a Shuttle Depot
          case 'stuntPark': return hasActive(['stuntPark']) || park.active().length > 0; // a Stunt Park or an open snow park (0.9.0)
          case 'campground': return hasActive(['campground']);
          case 'kidsOrZoo': return hasActive(['kidsGround', 'playground', 'magicCarpet', 'pettingZoo']);
          case 'tackleHut': return hasActive(['tackleHut']);
          case 'poolOrViews': return attractions.all().some((a) => a.spec.amenity === 'pool' && a.b.active) || buildings.all().filter((b) => b.active && !!BUILDINGS[b.type]?.viewpoint).length >= VIEWS_MIN; // Lodging v2 pool amenity (Luxury Hotel) or viewpoints
          case 'toilets': return hasActive(['toilets']);
          case 'cheapLodging': return hasActive(['apartment', 'campground', 'baseLodge']);
          case 'backcountry': return guestSim.decider.touring.hasSafeRoute(); // an open backcountry route with danger < 4 (Ski tourer cut-off)
          case 'patrol': return hasActive(['patrolHub']);
          case 'water': return hutWaters().some((v) => v >= ANGLER_CAMPAIGN.minStock);
          case 'bookedCarnival': return (eventsRef?.booked ?? []).some((b) => b.id === 'carnival' && b.end > festDay() && b.start - festDay() <= FESTIVAL_CAMPAIGN.prereqDays);
          case 'bookedFestival': return (eventsRef?.booked ?? []).some((b) => b.end > festDay() && b.start - festDay() <= FESTIVAL_CAMPAIGN.prereqDays);
        }
      },
      dayPassRatio: () => pricing.ratioOf('dayPass'),
      spendPerGuest: () => pricing.effective('dayPass') + 40,
    },
  });
  marketingRef = marketing;
  bus.on('guest:arrived', (e) => { const sl = guestSim.store.slotOf(e.id); if (sl >= 0) marketing.recordArrival(guestSim.store.type[sl]!, guestSim.store.mode[sl]); });
  bus.on('day:changed', () => { pricing.newDay(); marketing.update(); });
  guestSim.spawner.marketingFn = () => marketing.effect();
  // World conditions for the extra guest types (config/guestTypes.ts pseudo ids; Phase 6 Task 25): a rideable MTB trail AND an open bike-capable lift.
  guestSim.spawner.flagsFn = (): string[] => {
    const f: string[] = [];
    if (guestSim.decider.mtbTiles.length > 0 && lifts.all().some((l) => liftOpenForBusiness(l) && LIFTS[l.kind]?.carriesBikes)) f.push(COND_MTB_BIKE_LIFT);
    // Angler (Task 42): an open tackle hut with a fishable water in reach that still has fish
    if (attractions.all().some((a) => a.spec.angling && a.open && anglingPlanner.plan(a.b).bodies.some((b) => fishStock.get(b.key) > 0.05))) f.push(COND_FISHING);
    if (attractions.all().some((a) => a.open && a.b.type === 'sledRental')) f.push(COND_SLED); // Sledder (M7.3): an open Sled Rental (safe run, winter, snow)
    if (attractions.all().some((a) => a.open && a.b.type === 'alpineCoaster')) f.push(COND_COASTER);
    if (race.active().length) f.push(RACE.cond);
    if (park.active().length) f.push(PARK.cond); // Freestyler (0.9.0): an open, valid snow park
    if (race.activeMtb().length && lifts.all().some((l) => liftOpenForBusiness(l) && LIFTS[l.kind]?.carriesBikes)) f.push(RACE.mtb.cond); // Downhiller (0.8.2): an open downhill course and an open bike lift // Racer (0.8.0): an open, valid race course
    if (guestSim.decider.touring.hasSafeRoute()) f.push(COND_BACKCOUNTRY); // Ski tourer (Task 34): an open backcountry route below danger 4
    return f;
  };
  guestSim.spawner.pricingDemand = {
    volume: (mix) => mixVolume(mix, pricing.ratioOf('dayPass'), diff.priceSens) * pricing.dayDemand() * (1 - SHOCK.volumePenalty * pricing.shock),
    typeWeight: (k) => demandMultiplier(k, pricing.ratioOf('dayPass'), diff.priceSens),
  };
  /** Menu write API: keeps the live attraction instances in sync with the central price table. */
  const syncPrice = (key: string): void => { for (const a of attractions.all()) if (a.b.type === key) a.setPrice(pricing.get(key)); };
  const priceApi = {
    set: (key: string, v: number): void => { pricing.set(key, v); syncPrice(key); },
    setFree: (key: string, on: boolean): void => { pricing.setFree(key, on); syncPrice(key); },
    reset: (key: string): void => { pricing.reset(key); syncPrice(key); },
    resetAll: (): void => { pricing.resetAll(); for (const i of PRICE_KEY_INFO) syncPrice(i.key); },
    /** Preset: scale every price (markups use MARKUP.restaurants tiers). */
    preset: (factor: number): void => {
      const keys = PRICE_KEY_INFO.map((i) => i.key).filter((k) => k !== 'seasonPass' && !k.startsWith('markup:'));
      pricing.applyPreset(factor, keys); pricing.set('seasonPass', pricing.defaultOf('seasonPass') * factor);
      pricing.set('markup:restaurants', factor < 1 ? MARKUP.restaurants.cheap : factor > 1 ? MARKUP.restaurants.premium : MARKUP.restaurants.standard);
      pricing.set('markup:shops', MARKUP.default * factor);
      for (const i of PRICE_KEY_INFO) syncPrice(i.key);
    },
    setSchedule: (profile: ScheduleProfile, cls: DayClass, m: number): void => pricing.setSchedule(profile, cls, m),
    setPowder: (on: boolean): void => { pricing.powderSurcharge = on; },
    /** Revenue to date of one price key (attraction stats); null = not tracked. */
    revenue: (key: string): number | null => { let r = 0, n = 0; for (const a of attractions.all()) if (a.b.type === key || `night:${a.b.type}` === key) { r += a.stats.revenue; n++; } return n ? r : null; },
    /** Inspector: one attraction's price edit applies to its type everywhere (single source of truth). */
    setForBuilding: (id: number, v: number): void => { const a = attractions.get(id); if (!a) return; priceApi.set(a.b.type, v); },
  };

  // ---- Finance: pricing, loans, lift passes, daily costs, monthly close, bankruptcy ----
  const loans = new Loans(economy, bus);
  loans.rateMult = diff.loanRate;
  if (mods.noLoans) loans.disabled = true;
  const guestBudget = (id: number): number => { const sl = guestSim.store.slotOf(id); return sl < 0 ? 0 : guestSim.store.budget[sl]!; };
  ticketing = new Ticketing({
    economy, pricing,
    hasTicketOffice: () => buildings.all().some((b) => b.type === 'ticketOffice' && b.active),
    date: () => game.date,
    budgetOf: guestBudget,
    adjustBudget: (id, delta) => { const sl = guestSim.store.slotOf(id); if (sl >= 0) guestSim.store.budget[sl] = guestSim.store.budget[sl]! + delta; },
    seasonDemand: () => Math.round(guestSim.spawner.status().attractiveness * 60 * mixVolume(TYPE_MIX.winter, pricing.ratioOf('seasonPass'))),
    affordShare: (id) => { const sl = guestSim.store.slotOf(id); return sl < 0 ? 1 : affordShare(guestSim.store.type[sl]!); },
  });
  const resortValue = (): number => {
    let v = 0;
    for (const b of buildings.all()) v += BUILDINGS[b.type]?.cost ?? 0;
    for (const l of lifts.all()) v += l.cost;
    return v;
  };
  const avgHappiness = (): number => {
    const st = guestSim.store; let n = 0, sum = 0;
    for (let i = 0; i < st.limit; i++) if (st.alive[i]) { n++; sum += st.happiness[i]!; }
    return n ? sum / n : 0;
  };
  const creditCtx = (): CreditContext => {
    const rs = economy.reports();
    return { resortValue: resortValue(), rating: rating.stars, annualRevenue: rs.slice(-12).reduce((a, r) => a + r.incomeTotal, 0), monthlyNet: rs.length ? rs[rs.length - 1]!.net : 0 };
  };
  // ---- Staff (Task 19, AUTO by default = pre-staff behaviour) + six staff upgrades (Task 20): hooks into the systems below ----
  const staff = new Staff({
    wageScale: () => diff.wages * (mods.costMultipliers?.wages ?? 1),
    needs: () => ({
      instructors: buildings.all().reduce((a, b) => a + (b.type === 'skiSchoolHQ' && b.active ? guestSim.families.schools.get(b.id)?.instructors ?? SKI_SCHOOL.defaultInstructors : 0), 0),
      patrol: safety.patrol.staffNeed(),
      groomers: ops.grooming.fleetNeed(),
      liftOps: lifts.all().reduce((a, l) => a + (STAFF.liftCrew[LIFTS[l.kind]?.family ?? 'chair'] ?? 1), 0),
    }),
  });
  const staffUpgrades = new StaffUpgrades({
    funds: () => game.money,
    pay: (a) => { economy.spend('staff', a); return true; },
    gate: (lvl) => (progression.open || progression.level >= lvl ? null : lockedReason(lvl)),
    onDone: (def) => bus.emit('milestone', { id: `staff:${def.id}`, title: `Training complete: ${def.name}`, major: false }),
  });
  bus.on('day:changed', () => { staff.newDay(); staffUpgrades.newDay(); });

  // ---- Events calendar (Task 21): booked festivals + automatic Almabtrieb / New Year / critic / powder day. Neutral (x1) when nothing is on ----
  const absDay = (): number => game.date.year * DAYS_PER_YEAR + game.date.day;
  let blackCache = { day: -1, v: false };
  let streetCache = { day: -1, v: false };
  const events = new EventCalendar({
    today: absDay, funds: () => game.money, pay: (a) => { economy.spend('marketing', a); return true; }, refund: (a) => { economy.refund(a, 'marketing'); },
    stars: () => rating.stars,
    gate: (lvl) => (progression.open || progression.level >= lvl ? null : lockedReason(lvl)),
    hasLodge: () => buildings.all().some((b) => b.type === 'baseLodge'),
    hasGondola: () => lifts.all().some((l) => { const k = normalizeLiftKind(l.kind); return k === 'gondola6' || k === 'gondola10' || k === 'cablecar'; }),
    hasStreet: () => {
      if (streetCache.day === absDay()) return streetCache.v;
      const anchors: Array<{ x: number; y: number }> = [{ x: terrainInfo.villageAnchor.x, y: terrainInfo.villageAnchor.y }];
      const lodge = buildings.all().find((b) => b.type === 'baseLodge'); if (lodge) anchors.push({ x: lodge.x + lodge.w / 2, y: lodge.y + lodge.h / 2 });
      let low: { x: number; y: number } | null = null, lowest = Infinity;
      for (const l of lifts.all()) if (l.bottom.ground < lowest) { lowest = l.bottom.ground; low = { x: l.bottom.x + 0.5, y: l.bottom.y + 0.5 }; }
      if (low) anchors.push(low);
      const v = hasStreet({ size, kind: (i) => networks.kind[i] ?? 0, anchors });
      streetCache = { day: absDay(), v };
      return v;
    },
    hasBlackPiste: () => {
      if (blackCache.day === absDay()) return blackCache.v;
      let v = false; const lay = networks.layers, kd = networks.kind, df = networks.difficulty;
      for (let i = 0; i < lay.length; i++) if ((lay[i]! & NetLayer.Ski) && kd[i] === 0 && df[i] === 3) { v = true; break; }
      blackCache = { day: absDay(), v };
      return v;
    },
    hasRaceCourse: () => race.courses().some((c) => c.valid && !c.mtb),
    worldCupBonus: () => (race.courses().some((c) => c.valid && !c.mtb && c.run.difficulty === 4) ? RACE_DAY.worldCupBlackMult : 1),
    powder: () => (weather.current.kind === 'snow' || weather.current.kind === 'heavySnow') && weather.current.intensity >= POWDER.minIntensity,
    hasHerd: () => nature.livestock.animals.length > 0,
    critic: () => { const x = safety.incidents.stats(); return { stars: rating.stars, happiness: avgHappiness(), openShare: openStatus.pisteStatuses().length ? openStatus.pisteStatuses().filter((p) => p.open).length / openStatus.pisteStatuses().length : 0, incidents: x.penalty > 0 ? 1 : 0 }; },
    cheer: (amt) => { const st = guestSim.store; for (let i = 0; i < st.limit; i++) if (st.alive[i]) st.happiness[i] = Math.min(1, st.happiness[i]! + amt); },
    news: (m) => toast(m, 'info', 'building'),
    seed, auto: opts.autoEvents !== false,
  });
  eventsRef = events;
  // Race days (0.8.1, docs/race-course.md "Race days"): the Club Race the player books on a weekend, the World Cup race on the course, spectators and the sponsor.
  const raceDay = new RaceDay({
    seed, day: absDay,
    weekday: (a) => weekdayOf({ year: 0, day: a }),
    inSeason: (a, mtb) => seasonOf({ day: ((a % DAYS_PER_YEAR) + DAYS_PER_YEAR) % DAYS_PER_YEAR }) === (mtb ? 'summer' : 'winter'),
    gate: (lvl) => (progression.open || progression.level >= lvl ? null : lockedReason(lvl)),
    funds: () => game.money, pay: (a) => { economy.spend('marketing', a); return true; }, refund: (a) => { economy.refund(a, 'marketing'); },
    earn: (cat, a) => economy.earn(cat, a),
    courses: () => race.courses(), courseName,
    worldCupToday: () => events.active().some((e) => e.id === 'worldCup'),
    worldCupOn: (a) => events.active(a).some((e) => e.id === 'worldCup') || events.booked.some((b) => b.id === 'worldCup' && a >= b.start && a < b.end),
    close: (c, ticks) => openStatus.closeTiles([...c.run.tiles], 'Race day', safety.incidents.nowTick ?? 0, ticks),
    send: (c, n, taken) => {
      const t = c.timing; if (!t) return [];
      const hut = buildings.all().find((b) => b.type === 'timingHut' && b.active && b.x === t.x && b.y === t.y); if (!hut) return [];
      return guestSim.sendSpectators(t.x + t.w / 2, t.y + t.h / 2, RACE_DAY.radius, n, taken, hut.id);
    },
    fed: (ids) => { const st = guestSim.store; for (const id of ids) { const i = st.slotOf(id); if (i >= 0 && st.alive[i]) st.hunger[i] = Math.min(1, st.hunger[i]! + RACE_DAY.hungerAfter); } },
    news: (m) => toast(m, 'info', 'building'),
    jamInWeek: (ws) => parkJamRef?.inWeek(ws) ?? false,
    held: (c) => storiesRef?.holdsTiles(c.run.tiles) ?? false,
  }, RACE.boardBaseS, RACE.boardMps, RACE.mtb.boardBaseS, RACE.mtb.boardMps);
  raceDayRef = raceDay;
  // Park Jam day (0.9.1, docs/snow-park.md "Park Jam day"): the freestyle contest on a snow park, built on the race-day rules and sharing their weekly limit and sponsor pool.
  const parkNameOf = (p: { run: Run }): string => `${names.pisteName(p.run)} park`;
  const parkJam = new ParkJam({
    seed, day: absDay,
    weekday: (a) => weekdayOf({ year: 0, day: a }),
    inSeason: (a) => seasonOf({ day: ((a % DAYS_PER_YEAR) + DAYS_PER_YEAR) % DAYS_PER_YEAR }) === 'winter',
    gate: (lvl) => (progression.open || progression.level >= lvl ? null : lockedReason(lvl)),
    funds: () => game.money, pay: (a) => { economy.spend('marketing', a); return true; }, refund: (a) => { economy.refund(a, 'marketing'); },
    earn: (cat, a) => economy.earn(cat, a),
    parks: () => park.parks(), parkName: parkNameOf,
    raceInWeek: (ws) => raceDay.eventInWeek(ws),
    worldCupOn: (a) => events.active(a).some((e) => e.id === 'worldCup') || events.booked.some((b) => b.id === 'worldCup' && a >= b.start && a < b.end),
    usedSponsors: () => raceDay.usedSponsors(),
    campaign: () => (marketingRef?.running() ?? []).some((r) => r.id === 'parkJam' && !r.lapsed),
    close: (p, ticks) => openStatus.closeTiles([...p.run.tiles], PARK.jam.reason, safety.incidents.nowTick ?? 0, ticks),
    send: (p, n, taken) => {
      // spectators gather at the foot of the park: at its Halfpipe when it has one, otherwise at the active building nearest the foot (a village building, usually the base lodge)
      const foot = p.run.poly[p.run.poly.length - 1]!, fx = (foot % size) + 0.5, fy = ((foot / size) | 0) + 0.5;
      let best: { id: number; d: number } | null = null;
      for (const b of buildings.all()) {
        if (!b.active || (p.pipe ? !(b.type === 'halfpipe' && b.x === p.pipe.x && b.y === p.pipe.y) : !(b.w > 0))) continue;
        const d = Math.hypot(b.x + b.w / 2 - fx, b.y + b.h / 2 - fy);
        if (!best || d < best.d || (d === best.d && b.id < best.id)) best = { id: b.id, d };
      }
      if (!best) return [];
      const b = buildings.all().find((x) => x.id === best!.id)!;
      return guestSim.sendSpectators(b.x + b.w / 2, b.y + b.h / 2, PARK.jam.radius, n, taken, b.id);
    },
    fed: (ids) => { const st = guestSim.store; for (const id of ids) { const i = st.slotOf(id); if (i >= 0 && st.alive[i]) st.hunger[i] = Math.min(1, st.hunger[i]! + RACE_DAY.hungerAfter); } },
    news: (m) => toast(m, 'info', 'building'),
    held: (p) => storiesRef?.holdsTiles(p.run.tiles) ?? false,
  });
  parkJamRef = parkJam;
  // ---- Night skiing (0.12.0, docs/night-skiing.md): floodlit runs (a RUN setting, masts derived), lift night hours, evening skiers. Pure + hash based: no RNG draw; nothing exists until the player lights a run. ----
  const night = new NightSkiing({
    size, runs: () => runIndex.runs(), runId: (r) => names.pisteId(r), settings: runSettings,
    blocked: (t) => (grid.occupancy.flags[t]! & (OccFlag.Building | OccFlag.Lift | OccFlag.Decor)) !== 0 || isWaterType(grid.tileType[t]!),
    gate: () => (progression.open || progression.level >= NIGHT.level ? null : lockedReason(NIGHT.level)),
    pay: (a) => economy.charge(a),
    refund: (a) => { economy.refund(a, 'construction'); },
  });
  const nightStay = sdef?.modifiers.night?.stayShare ?? NIGHT.stayShare;
  if (sdef?.modifiers.night?.capShare !== undefined) night.capShare = sdef.modifiers.night.capShare;
  if (sdef?.modifiers.night?.ticketShare !== undefined) night.ticketShare = sdef.modifiers.night.ticketShare;
  guestSim.decider.nightStay = nightStay;
  bus.on('finance:monthClosed', () => night.closeMonth(economy.lastReport()?.income.lifts ?? 0));
  const setRunLit = (id: number, on: boolean): { ok: boolean; reason?: string; cost?: number } => {
    const r = night.setLit(id, on);
    if (r.ok) { openStatus.evaluate(); return r; }
    return { ok: false, reason: r.reason ? LIT_REASONS[r.reason] : undefined };
  };
  /** Lit state of a run for the inspector / Runs list: the toggle, whether it can be switched, one line. */
  const litOf = (e: Run): { on: boolean; can: boolean; text: string; cost: number; masts: number } => {
    const id = names.pisteId(e), on = runSettings.isLit(id), lock = night.reasonFor(e), cost = night.costOf(e), masts = night.mastsOf(id).length || Math.round(cost / NIGHT.mastCost);
    if (on) { const late = lifts.all().some((l) => liftOps.nightClose(l) > 0 && night.litAtTop(l.top)); return { on, can: true, cost, masts, text: `Floodlit · ${masts} masts${late ? ' · Groomed late: the snowcats wait until the evening lift has stopped' : ' · no lift has evening hours at its top'}` }; }
    const gate = progression.open || progression.level >= NIGHT.level ? null : lockedReason(NIGHT.level);
    if (gate) return { on, can: false, cost, masts, text: gate };
    if (lock) return { on, can: false, cost, masts, text: LIT_REASONS[lock] };
    const full = runSettings.litIds().length >= night.maxLit();
    return { on, can: !full, cost, masts, text: full ? LIT_REASONS.tooMany : `Floodlight this run: ${masts} masts, $${cost.toLocaleString('en-US')}` };
  };
  // ---- Weather stories (0.11.0, docs/weather-events.md): powder mornings, thaw, avalanche hold on uncovered pistes, wind hold, bluebird. Pure functions of the seeded weather: no RNG draw. ----
  /** Fog hold (0.12.0): chairs / gondolas / cable cars whose top station is above the fog layer (base + 40 % of the relief). A running concert keeps its gondola. */
  const fogExposed = (l: { kind: string; top: { ground: number } }): boolean => {
    const fam = LIFTS[normalizeLiftKind(l.kind)]?.family;
    if (fam !== 'chair' && fam !== 'gondola' && fam !== 'cablecar') return false;
    if (fam !== 'chair' && eventsRef?.active().some((e) => e.def.needs?.includes('gondola'))) return false;
    return l.top.ground > worldScale.baseWorld + FOG.layerShare * worldScale.reliefWorld;
  };
  const wxStories = new WeatherStories({
    today: absDay, hour: () => Math.floor(hourOfDay(game.date)),
    weather: weather as unknown as ConstructorParameters<typeof WeatherStories>[0]['weather'],
    keyOf: (tile) => { const r = pisteIndex().map.get(tile); return r ? names.pisteId(r) : undefined; },
    runs: () => pisteIndex().list.map((r) => ({ key: names.pisteId(r), tiles: r.tiles, name: names.pisteName(r) })),
    altitude: (i) => cond.altitude(i % size, (i / size) | 0),
    depth: (i) => grid.snowDepth[i] ?? 0,
    danger: (tiles) => safety.avalanche.dangerScore(tiles),
    dangerLevel: (score) => safety.avalanche.levelOfScore(score),
    reopenScore: DANGER.reopenScore,
    loaded: () => safety.avalanche.fresh >= AVA.freshMin,
    covered: (tiles) => { const m = coverage.map('patrol'); let n = 0; for (const t of tiles) if (m[t]! > 0) n++; return n >= tiles.length * STORY.avalanche.coverShare; },
    eventRun: (tiles) => {
      const t0 = tiles[0]; if (t0 === undefined) return false;
      const has = new Set(tiles);
      return race.courses().some((c) => c.valid && (raceDay.bookings.some((b) => b.course === c.id && b.day === absDay()) || raceDay.raceOn(c.id)) && c.run.tiles.some((x) => has.has(x)))
        || park.parks().some((p) => p.valid && (parkJam.bookings.some((b) => b.park === p.id && b.day === absDay()) || parkJam.jamOn(p.id)) && p.run.tiles.some((x) => has.has(x)));
    },
    anySnow: () => { const sd = grid.snowDepth; for (let i = 0; i < sd.length; i += 5) if (sd[i]! > 0.2) return true; return false; },
    closeTiles: (tiles, reason, ticks) => openStatus.closeTiles(tiles, reason, safety.incidents.nowTick ?? 0, ticks),
    clearClosures: (reason) => openStatus.clearClosures(reason),
    windLifts: () => lifts.all().filter((l) => windExposed(l)).length,
    fogLifts: () => lifts.all().filter((l) => fogExposed(l)).length,
    news: (m) => toast(m, 'info', 'building'),
    cheer: (amt) => { const st = guestSim.store; for (let i = 0; i < st.limit; i++) if (st.alive[i]) st.happiness[i] = Math.min(1, st.happiness[i]! + amt); },
    earn: (amt) => economy.earn('other', amt),
  }, opts.autoEvents !== false && opts.weatherStories !== false);
  storiesRef = wxStories;
  guestSim.indoorHook = () => indoorPull({ kind: weather.current.kind, fog: weather.current.fog ?? 0, thaw: wxStories.has('thaw'), wind: wxStories.windy(), avalanche: wxStories.has('avalanche'), foggy: wxStories.foggy() });
  guestSim.spectateUntil = (id) => ((raceDay.session && raceDay.session.spectators.includes(id)) || (parkJam.session && parkJam.session.spectators.includes(id)) ? RACE_DAY.to : null);
  bus.on('time:hour', (e) => { const h = e?.hour ?? Math.floor(hourOfDay(game.date)); raceDay.onHour(h); parkJam.onHour(h); storiesRef?.onHour(h); guestSim.windy = wxStories.windy(h); if (guestSim.windy && (h === 10 || h === 12)) { const st = guestSim.store; for (let i = 0; i < st.limit; i++) if (st.alive[i]) st.hunger[i] = Math.min(1, st.hunger[i]! + 0.12); } }); // (some tests emit the event without a payload)
  bus.on('day:changed', () => { raceDay.onDay(); parkJam.onDay(); });
  const bookParkJam = (id: number, day: number): string | null => { const why = parkJam.blocker(id, day); if (why) return why; return parkJam.book(id, day) ? null : 'Not enough cash'; };
  const bookRaceDay = (course: number, day: number): string | null => { const why = raceDay.blocker(course, day); if (why) return why; return raceDay.book(course, day) ? null : 'Not enough cash'; };
  // Story guests (M5.4 Task 22): observer module polled at the end of every guest tick; own RNG; on unless `stories: false`.
  const storyCache = { day: -1, black: false, trail: false };
  const storyHas = (need: 'black' | 'meal' | 'apres' | 'school' | 'trail'): boolean => {
    if (need === 'meal') return buildings.all().some((b) => b.active && FOOD.has(b.type));
    if (need === 'apres') return buildings.all().some((b) => b.active && b.type === 'apresBar');
    if (need === 'school') return buildings.all().some((b) => b.active && b.type === 'skiSchoolHQ');
    if (storyCache.day !== absDay()) {
      storyCache.day = absDay(); storyCache.black = false; storyCache.trail = guestSim.decider.hikeTiles.length > 0;
      const lay = networks.layers, kd = networks.kind, df = networks.difficulty;
      for (let i = 0; i < lay.length; i++) if ((lay[i]! & NetLayer.Ski) && kd[i] === 0 && df[i] === 3) { storyCache.black = true; break; }
    }
    return need === 'black' ? storyCache.black : storyCache.trail;
  };
  const stories = new Stories({
    store: guestSim.store, bus, seed, today: absDay, has: storyHas,
    buildingType: (id) => buildings.get(id)?.type ?? null,
    isKid: (slot) => guestSim.families.isKid(slot),
    tip: (amount) => economy.earn('other', amount),
  });
  stories.enabled = opts.stories !== false;
  guestSim.afterUpdate = (tick) => { if (stories.enabled) stories.update(tick); };
  bus.on('guest:arrived', (e) => stories.onArrived(e.id));
  bus.on('lesson:started', (e) => stories.onLesson(e.kids));
  bus.on('guest:left', (e) => stories.onLeft(e.id));
  bus.on('day:changed', () => events.newDay());
  bus.on('time:hour', () => events.newHour());
  guestSim.families.capacityFactor = () => staff.fill('instructors') * staffUpgrades.mod('instructorCapacity');
  guestSim.queues.crewFactor = () => staff.fill('liftOps');
  safety.patrol.speedFactor = () => staff.fill('patrol') * staffUpgrades.mod('patrolSpeed');
  safety.wildlife.scareMod = () => staffUpgrades.mod('wildlifeScare');
  ops.grooming.crewLimit = () => staff.groomerLimit();
  ops.grooming.capacityMod = () => staffUpgrades.mod('groomCapacity');
  ops.grooming.fuelMod = () => staffUpgrades.mod('groomFuel') * eco.groomFuelMod();
  // ---- Lift operations: schedules, energy, wear, inspections, breakdowns, stranded guests (ticked by the economy system) ----
  /** Weather stories wind hold: chairs / gondolas / cable cars whose top station is high above the snowline (T-bars and funiculars keep running). A running concert keeps its gondola. */
  const windExposed = (l: { kind: string; top: { ground: number } }): boolean => {
    const fam = LIFTS[normalizeLiftKind(l.kind)]?.family;
    if (fam !== 'chair' && fam !== 'gondola' && fam !== 'cablecar') return false;
    if (fam !== 'chair' && eventsRef?.active().some((e) => e.def.needs?.includes('gondola'))) return false;
    return altitudeMetres(l.top.ground) > altitudeMetres(weather.current.snowline) + STORY.wind.aboveSnowlineM;
  };
  const liftOps = new LiftOps({
    lifts: () => lifts.all(), bus, seed,
    weather: () => ({ kind: weather.current.kind, intensity: weather.current.intensity }),
    temperature: (l) => weather.temperatureAt(cond.altitude(l.top.x, l.top.y)),
    hasWorkshop: () => buildings.all().some((b) => b.type === 'liftWorkshop' && b.active),
    queues: { ridersOn: (id) => guestSim.queues.ridersOn(id), queueLength: (id) => guestSim.queues.queueLength(id, 0) },
    incidents: safety.incidents,
    spend: (a) => { economy.spend('maintenance', a); },
    breakdownFactor: () => staff.breakdownFactor() * staffUpgrades.mod('liftBreakdown'),
    repairFactor: () => staffUpgrades.mod('liftRepairTime'),
    // planned service: lift-mechanics training and crew morale (careful crew < 1 < sloppy crew) shorten it and cut the bill; untouched = exactly 1
    today: () => game.date.year * DAYS_PER_YEAR + game.date.day,
    windHold: (l, hr) => storiesRef?.windy(hr) === true && windExposed(l),
    fogHold: (l, hr) => storiesRef?.foggy(hr) === true && fogExposed(l),
    nightLit: (l) => night.litAtTop(l.top),
    nightRun: (_l, hours) => { night.addStaff(NIGHT.staffPerLiftHour * hours); },
    serviceFactor: () => { const m = 0.6 + 0.4 * staff.breakdownFactor(); return { time: staffUpgrades.mod('liftRepairTime') * m, cost: (0.5 + 0.5 * staffUpgrades.mod('liftBreakdown')) * m }; },
  });
  // Night skiing wiring (0.12.0): who skis the evening, the evening ticket, mast energy, the dark runs, the groomers' hold.
  guestSim.nightClose = () => { const h = hourOfDay(game.date); return liftOps.nightCloseNow(h) || liftOps.nightCloseToday(h); };
  ops.grooming.tileHold = (i) => {
    if (!night.litCount()) return false;
    const h = hourOfDay(game.date), c = liftOps.nightCloseNow(h);
    return c > 0 && h < c + NIGHT.groomAfterH && night.tileLit(i);
  };
  nightBoardRef = (liftId, id) => {
    const l = lifts.all().find((x) => x.id === liftId); if (!l || !liftOps.runningAtNight(l)) return;
    const day = absDay(), st = guestSim.store, sl = st.slotOf(id);
    night.noteRide(day);
    if (sl < 0) return;
    st.happiness[sl] = Math.min(1, st.happiness[sl]! + NIGHT.cheer);
    if (!st.overnight[sl] && !ticketing.isHolder(id) && nightSkier(id, game.date.day, false, nightStay) && !night.hasPaid(id)) {
      const c = night.ticketFor(pricing.effective('dayPass'), day, economy.dayBuckets().income.lifts ?? 0);
      if (c > 0 && guestBudget(id) >= c) { night.markPaid(id); guestSim.store.budget[sl] = guestSim.store.budget[sl]! - c; economy.earn('lifts', c); }
    }
  };
  bus.on('day:changed', () => night.newDay(absDay()));
  const NIGHT_DARK = NIGHT.darkReason;
  bus.on('time:hour', (e) => {
    const h = e?.hour ?? Math.floor(hourOfDay(game.date)), close = liftOps.nightCloseNow(h);
    if (close > 0) {
      const masts = night.masts().length;
      if (masts) night.addEnergy(masts * NIGHT.kwPerMast * ENERGY.gridPricePerKwh);
      const lit = new Set(runSettings.litIds());
      openStatus.clearClosures(NIGHT_DARK);
      for (const r of runIndex.runs()) if (!lit.has(names.pisteId(r))) openStatus.closeTiles([...r.tiles], NIGHT_DARK, safety.incidents.nowTick ?? 0, 12);
    } else if (openStatus.activeClosures(0).some((c) => c.reason === NIGHT_DARK)) openStatus.clearClosures(NIGHT_DARK);
  });
  /** Off-season relief bookkeeping (derived, not saved): consecutive idle days per venue + dollars saved this game session. */
  const closedDays = new Map<number, { sig: number; idle: number }>();
  const relief = { furlough: 0, mothball: 0 };
  /** Energy dollars the heated pools of the active Luxury Hotels burn today (noon air temperature at each hotel's altitude); 0 without one. */
  const poolHeatToday = (): number => {
    let n = 0;
    for (const x of buildings.all()) {
      if (!x.active || (x.type !== 'luxuryHotel' && x.type !== 'spa')) continue;
      const base = poolHeatCost(weather.temperatureAt(cond.altitude(Math.floor(x.x + x.w / 2), Math.floor(x.y + x.h / 2)), 12));
      // Thermal Spa (docs/spa.md): a bigger basin (x1.5), cheaper to heat next to a spring (x0.75 instead)
      n += x.type === 'spa' ? Math.round(base * (attractions.hotSpring(attractions.get(x.id)) ? SPA.springMul : SPA.heatMul) * 100) / 100 : base;
    }
    return n;
  };
  /** Energy dollars the carpet motors of the active Snow Tubing Parks burn on a winter day (docs/snow-tubing.md); exactly 0 without a park. */
  const tubingEnergyToday = (): number => { if (seasonOf(game.date) !== 'winter') return 0; let n = 0; for (const x of buildings.all()) if (x.active && x.type === 'tubingPark') n += TUBING.energyPerDay; return n; };
  /** Heating of the Ski Museum (not in summer) and the cold room of the Cheese Dairy, energy dollars a day; exactly 0 without either (docs/ski-museum.md, docs/cheese-dairy.md). */
  const indoorEnergyToday = (): number => { const summer = seasonOf(game.date) === 'summer'; let n = 0; for (const x of buildings.all()) { if (!x.active) continue; if (x.type === 'skiMuseum' && !summer) n += MUSEUM.energyPerDay; else if (x.type === 'cheeseDairy') n += DAIRY.energyPerDay; } return n; };
  const finance = new Finance({
    economy, loans, ticketing, bus, startupGraceDays: 14, autoBankruptcyDays: sdef?.failure.foreclosure?.days ?? diff.foreclosureDays, autoBankruptcyFloor: sdef?.failure.foreclosure?.floor ?? diff.foreclosureFloor,
    costs: () => {
      let b = 0, l = 0, st = 0;
      const offSeason = seasonOf(game.date) !== 'winter';
      for (const x of buildings.all()) {
        const def = BUILDINGS[x.type], full = (def?.upkeep ?? 0) * diff.upkeep * (mods.costMultipliers?.upkeep ?? 1);
        let share = x.active && openStatus.buildingStatus(x.id)?.open === false ? CLOSED_BUILDING_UPKEEP_SHARE : 1;
        if (offSeason && def?.season === 'winter' && OFFSEASON_RELIEF.winterOnlyUpkeepShare < share) { relief.mothball += full * (share - OFFSEASON_RELIEF.winterOnlyUpkeepShare); share = OFFSEASON_RELIEF.winterOnlyUpkeepShare; }
        if (x.type === 'snowCannon' && ops.snowmaking.isMothballed(x.id) && SNOWMAKING.mothballUpkeepShare < share) { relief.mothball += full * (share - SNOWMAKING.mothballUpkeepShare); share = SNOWMAKING.mothballUpkeepShare; } // switched off by the player: 15 % upkeep
        if (opts.remoteSupply !== false && networks.suppliedOnFootOnly(x.id)) share *= REMOTE_SUPPLY_MULT; // supplied on foot: +25% upkeep
        b += full * share;
      }
      b += eco.upkeepPerDay(); // Eco programme running costs (0 without an Eco Centre)
      const lo = liftOps.settleDay(); // closed lifts only cost base maintenance; running lifts cost energy
      lo.energy *= eco.liftEnergyMod(); // Eco programme: dimmed lifts (exactly 1 without it)
      l = lo.upkeep * diff.upkeep * (mods.costMultipliers?.upkeep ?? 1);
      const seen = new Set<number>();
      for (const a of attractions.all()) {
        const wage = a.staff * STAFF_WAGE_PER_DAY * diff.wages * (mods.costMultipliers?.wages ?? 1), id = a.b.id;
        seen.add(id);
        // idle = closed for the season, or open but nobody was served / stayed since yesterday
        const sig = a.stats.served + a.stats.nights, prev = closedDays.get(id);
        const closed = a.b.active && openStatus.buildingStatus(id)?.open === false;
        const days = closed || (prev && prev.sig === sig) ? (prev?.idle ?? 0) + 1 : 0;
        closedDays.set(id, { sig, idle: days });
        if (days >= OFFSEASON_RELIEF.furloughAfterDays && wage > 0) { st += wage * OFFSEASON_RELIEF.furloughWageShare; relief.furlough += wage * (1 - OFFSEASON_RELIEF.furloughWageShare); } else st += wage;
      }
      for (const id of [...closedDays.keys()]) if (!seen.has(id)) closedDays.delete(id);
      // green power: the generators' capped offset comes off the lift energy line (nothing changes without generators)
      // heated pools (Luxury Hotel, docs/hotels.md): booked on the energy line AND counted as demand, so solar / wind / hydro offset them like the lifts (exactly 0 without a hotel)
      const nt = night.settle(), pool = poolHeatToday() + nt.energy + tubingEnergyToday() + indoorEnergyToday();
      const offset = energy.settleDay(lo.energy + pool + (economy.dayBuckets().expense.snowmaking ?? 0), lo.energy + pool);
      return { buildings: b, lifts: l, staff: (st + nt.staff + staff.extraWagesPerDay()) * staff.wageMult() + staffUpgrades.upkeepPerDay(), energy: offset > 0 ? lo.energy + pool - offset : lo.energy + pool };
    },
    guests: () => ({ count: guestSim.store.count, happiness: avgHappiness() }),
    credit: creditCtx,
  });
  const economySystem: SimSystem = {
    id: 'economy',
    update: (s, t) => { if (finance.ended) return; staff.update(t); liftOps.update(s, t); finance.update(s); },
    serialize: () => ({ ...(finance.serialize() as object), liftOps: liftOps.serialize(), marketing: marketing.serialize(), pricing: pricing.serialize(), relief: { ...relief }, idle: [...closedDays] }),
    load: (d) => {
      finance.load(d); const o = d as { liftOps?: unknown; marketing?: unknown; pricing?: Parameters<Pricing['load']>[0]; relief?: typeof relief; idle?: Array<[number, { sig: number; idle: number }]> };
      liftOps.load(o.liftOps); marketing.load(o.marketing); pricing.load(o.pricing);
      relief.furlough = o.relief?.furlough ?? 0; relief.mothball = o.relief?.mothball ?? 0; closedDays.clear(); for (const [id, v] of o.idle ?? []) closedDays.set(id, v); // furlough depends on the idle-day counters: they are part of the save
    },
  };
  registry.replace(economySystem);
  // Bankruptcy ends the game: the clock stops and cannot be restarted (the UI offers a new game or a read-only look).
  bus.on('finance:declaredBankrupt', () => { economy.locked = true; loop.setSpeed(0); });
  bus.on('speed:changed', (e) => { if (finance.ended && e.speed !== 0) loop.setSpeed(0); });
  const ticketingRef = ticketing;
  bus.on('guest:left', (e) => ticketingRef.forget(e.id));

  /**
   * Jump the calendar to `dayOfYear` (forward in time) and instantly settle the per-tile snow, weather, tile conditions, piste quality
   * and open/closed status for that date. Deterministic (depends on seed + date only). Marks every terrain chunk snow-dirty so the
   * renderer's next flush rebuilds the aSnow attributes.
   */
  const jumpToDay = (dayOfYear: number, hour = 8): void => {
    jumpTo(game.date, dayOfYear, hour);
    weather.rollDay(game.date);
    flow.settle(game.date.day, weather.current.valleyT);
    snow.settle(game.date);
    weatherSystem.resync();
    ops.settle(game);
    openStatus.evaluate();
  };
  if (!opts.fromSave && (opts.startDay !== undefined || (opts.startSeason && opts.startSeason !== 'winter'))) {
    snow.settle(game.date); ops.settle(game); openStatus.evaluate();
  }

  /** Inspector report for the piste containing tile (x, y), or null. Names persist via `names` (renamePiste). */
  const pisteEntryAt = (x: number, y: number): PisteEntryInfo | undefined =>
    x < 0 || y < 0 || x >= size || y >= size ? undefined : (((networks.layers[y * size + x] ?? 0) & NetLayer.Ski) ? pisteIndex().map.get(y * size + x) : undefined);
  const renamePisteAt = (x: number, y: number, name: string): boolean => {
    const e = pisteEntryAt(x, y);
    if (e) names.renamePiste(e, name);
    return !!e;
  };
  /** Race course state of a run (0.8.0): marked or not, can it be marked right now, and the one line the inspector / Runs tab shows (the reason when it cannot). */
  const courseOf = (e: Run): { on: boolean; can: boolean; text: string } => {
    const on = runSettings.isCourse(names.pisteId(e)), why = race.reasonFor(e);
    return { on, can: on || why === null, text: on ? (why ? `Race course, inactive: ${RACE.reasons[why]}` : `Race course · ${race.racersToday()} ${race.racersToday() === 1 ? 'racer' : 'racers'} today${race.bestMs(names.pisteId(e)) === null ? '' : ` · best ${fmtTime(race.bestMs(names.pisteId(e))!)}`}`) : why ? RACE.reasons[why] : 'Can be a race course' };
  };
  /** Everything the inspector / Runs list shows about one run. */
  type RunInfo = PisteReport & { tileIdx: number[]; x: number; y: number; closedByPlayer: boolean; groomMode: GroomMode; passesToday: number; passesWeek: number; groomedDaysAgo: number | null; nodeFrom: number; nodeTo: number; course: { on: boolean; can: boolean; text: string }; park: { on: boolean; can: boolean; text: string; shape: number }; lit: { on: boolean; can: boolean; text: string; cost: number; masts: number } };
  const reportOf = (e: Run): RunInfo => {
    const r = pisteReport(e, { difficulty: networks.difficulty, quality: ops.quality, status: (c) => openStatus.pisteAt(c.tiles[0]! % size, (c.tiles[0]! / size) | 0), runsAt: (tiles) => guestSim.exploration.runsAt(tiles) });
    const id = names.pisteId(e), t = e.poly[e.poly.length >> 1] ?? e.tiles[0]!, lg = runSettings.lastGroomedDay(id);
    return {
      ...r, id, name: names.pisteName(e), autoName: names.pisteAutoName(e), tileIdx: e.tiles, x: (t % size) + 0.5, y: ((t / size) | 0) + 0.5,
      closedByPlayer: runSettings.isClosed(id), groomMode: runSettings.groomMode(id), passesToday: runPasses(e), passesWeek: runSettings.passesWeek(id) + runPasses(e),
      groomedDaysAgo: lg === undefined ? null : Math.max(0, absDayNow() - lg), nodeFrom: e.from, nodeTo: e.to, course: courseOf(e), park: parkOf(e), lit: litOf(e),
    };
  };
  const pisteReportAt = (x: number, y: number): RunInfo | null => {
    const e = pisteEntryAt(x, y);
    return e ? reportOf(e) : null;
  };
  /** Every run (sorted by tile order of the network): the Runs list panel. */
  const runList = (): RunInfo[] => pisteIndex().list.map(reportOf);
  /** The MTB trails that can be (or are) a downhill course (0.8.2): red / black trails only, so the Runs tab is not a list of every footpath. Rows carry `mtb`. */
  const trailRows = (): Array<{ id: number; name: string; difficulty: number; lengthM: number; dropM: number; x: number; y: number; open: boolean; course: { on: boolean; can: boolean; text: string } }> => {
    const out = [];
    for (const r of mtbRunIndex.runs()) {
      if (r.synthetic || r.difficulty < RACE.minDifficulty) { if (!runSettings.isCourse(race.idOf(r))) continue; }
      const id = race.idOf(r), on = runSettings.isCourse(id), why = race.reasonFor(r), info = race.courses().find((c) => c.id === id), t = r.poly[r.poly.length >> 1] ?? r.tiles[0]!;
      const text = on ? (why ? `Downhill course, inactive: ${reasonText(why, true)}` : info?.blocked ? `Downhill course, not usable: ${info.blocked}` : `Downhill course · ${race.racersToday(true)} ${race.racersToday(true) === 1 ? 'rider' : 'riders'} today${race.bestMs(id) === null ? '' : ` · best ${fmtTime(race.bestMs(id)!)}`}`) : why ? reasonText(why, true) : 'Can be a downhill course';
      out.push({ id, name: info ? courseName(info) : `Trail ${(t % size)},${(t / size) | 0}`, difficulty: r.difficulty, lengthM: r.lengthM, dropM: r.dropM, x: (t % size) + 0.5, y: ((t / size) | 0) + 0.5, open: info ? info.open && !info.blocked : true, course: { on, can: on || why === null, text } });
    }
    // a marked course whose trail is gone stays in the list (inactive, with the reason) until it is unmarked or the trail is rebuilt
    for (const c of race.courses()) if (c.mtb && c.reason === 'gone') { const t = c.id - RACE.mtb.idBase; out.push({ id: c.id, name: courseName(c), difficulty: 1, lengthM: 0, dropM: 0, x: (t % size) + 0.5, y: ((t / size) | 0) + 0.5, open: false, course: { on: true, can: true, text: `Downhill course, inactive: ${reasonText('gone', true)}` } }); }
    return out;
  };
  const runById = (id: number): Run | undefined => pisteIndex().list.find((r) => names.pisteId(r) === id);
  const setRunClosed = (id: number, closed: boolean): boolean => {
    if (!runById(id)) return false;
    if (runSettings.setClosed(id, closed)) { openStatus.evaluate(); }
    return true;
  };
  const setRunGroomMode = (id: number, m: GroomMode): boolean => { if (!runById(id)) return false; runSettings.setGroomMode(id, m); return true; };
  const renameRun = (id: number, name: string): boolean => { const r = runById(id); if (r) names.renamePiste(r, name); return !!r; };

  /** One label anchor per run (mid centre-line tile) for the 'Runs' overlay and the Runs list. */
  const runLabels = (): Array<{ id: number; name: string; x: number; y: number; difficulty: number; lit: boolean }> => pisteIndex().list.map((r) => {
    const t = r.poly[r.poly.length >> 1] ?? r.tiles[0]!;
    return { id: names.pisteId(r), name: names.pisteName(r), x: (t % size) + 0.5, y: ((t / size) | 0) + 0.5, difficulty: r.difficulty, lit: runSettings.isLit(names.pisteId(r)) };
  });

  // ---- Resort goal chain (M5.1): hourly evaluation off the bus, read-only world adapter, grants via the `grant` ledger category ----
  const goalWorld = (): GoalWorld => ({
    buildings: () => buildings.all(),
    lifts: () => lifts.all().map((l) => ({ kind: l.kind, open: liftOpenForBusiness(l), x: l.bottom.x, y: l.bottom.y, stations: l.stations?.length ?? 2 })),
    // One entry per (connected piste, difficulty 1 green .. 4 black) with that difficulty's tile count: a goal like 'paint a green run' must not depend on which
    // difficulty happens to be the majority of a big connected network (the stored code is 0..3, hence the + 1).
    pistes: () => {
      const out: Array<{ difficulty: number; tiles: number; x: number; y: number }> = [];
      for (const p of pisteIndex().list) {
        if (p.disconnected || p.count < 4) continue;
        const per = [0, 0, 0, 0], first = [-1, -1, -1, -1];
        for (const t of p.tiles) { const d = Math.max(0, Math.min(3, networks.difficulty[t] ?? 0)); per[d]!++; if (first[d]! < 0) first[d] = t; }
        for (let d = 0; d < 4; d++) if (per[d]! > 0) out.push({ difficulty: d + 1, tiles: per[d]!, x: first[d]! % size, y: (first[d]! / size) | 0 });
      }
      return out;
    },
    trailTiles: () => { let n = 0; const a = networks.layers; for (let i = 0; i < a.length; i++) if (a[i]! & (NetLayer.Hike | NetLayer.Mtb)) n++; return n; },
    stars: () => rating.stars, money: () => game.money, debt: () => loans.totalDebt(),
    altFrac: (x, y) => (cond.altitude(x, y) - worldScale.baseWorld) / worldScale.reliefWorld,
    grant: (amount) => economy.earn('grant', amount),
  });
  const goals = new Goals(goalWorld, bus);
  if (sdef && sdef.unlocks !== 'career') goals.paused = true; // scenarios have their own objectives: no goal-chain grants (facts still count). Career scenarios keep the chain: resort levels need its chapters.

  // ---- Resort level + selective unlocks (M5.3): a pure function of stars / guests / profit / goal chapters, latched, evaluated daily ----
  const progression = new Progression({
    stars: () => rating.stars,
    guests: () => goals.facts.lifetime,
    peakDay: () => goals.facts.bestDay,
    profitMonths: () => goals.facts.profitMonths,
    chapters: () => goals.chapters.filter((c) => goals.chapterDone(c.id)).length,
    annualProfit: () => economy.reports().slice(-PROFIT_WINDOW_MONTHS).reduce((a, r) => a + r.net, 0),
    date: () => ({ year: game.date.year, day: game.date.day }),
  }, bus, cfg.mode);
  progressionRef = progression;
  // Scenario rules on the gate: disabled buildings, and (unlocks: [list]) every gated item that is not listed. Released once the player continues in sandbox.
  let scenarioRef: ScenarioRunner | null = null;
  let weddingRef: Wedding | null = null; // chapel weddings (built further down); read by the Wellness Retreat objectives
  if (sdef) {
    const list = Array.isArray(sdef.unlocks) ? sdef.unlocks : null;
    progression.extraLock = (kind, id) => {
      if (scenarioRef?.sandbox) return null;
      if (kind === 'building' && sdef.modifiers.disabledBuildings?.includes(id)) return 'Not available in this scenario';
      if (list && isGated(kind, id) && !list.includes(unlockKey(kind, id))) return 'Not available in this scenario';
      return null;
    };
  }

  // ---- Advisor (M5.1): Ranger Rudi's ranked advice; hourly/daily off the bus, read-only ----
  const advisor = new Advisor(bus);
  // Recap data (M5.1): last closed month + cash / stars at its start; saved as 'sessionMeta' (read-only listener, no sim effect)
  const session = new SessionMeta(bus, { money: () => game.money, stars: () => rating.stars, guests: () => economy.lastReport()?.guests ?? 0 });

  // ---- Daily stats + Resort of the Year reports (M5.3): read-only observers; saved as `stats` / `yearReports`. Day end = Economy.closeDay (after upkeep). ----
  const QUALITY_SCORE = [0, 1, 1, 0.6, 0.2, 0.35, 0.3]; // Q.None..Q.Slush surface score
  void Q;
  const stats = new StatsHistory({
    guests: () => ({ count: guestSim.store.count, happiness: avgHappiness() }),
    stars: () => rating.stars,
    cash: () => game.money, sustain: () => sustain.last()?.score ?? 0,
    today: () => game.date.year * 180 + game.date.day,
    day: () => economy.dayBuckets(),
    incidents: () => { const x = safety.incidents.stats(); return { created: x.created, resolved: x.resolved, hospitalised: x.hospitalised }; },
    runs: () => guestSim.runsCompleted,
    attacks: () => safety.wildlife.attacks,
    weather: () => ({ code: Math.max(0, WEATHER_CODES.indexOf(weather.current.kind)), temp: weather.current.valleyT }),
    queueMinutes: () => { const ls = lifts.all(); if (!ls.length) return 0; let t = 0; for (const l of ls) t += guestSim.queues.waitTicks(l.id, 0); return (t / ls.length) * GAME_MINUTES_PER_TICK; },
    isFamily: (id) => { const sl = guestSim.store.slotOf(id); return sl >= 0 && guestSim.store.type[sl] === GuestType.Family; },
    terrain: () => {
      // strided sample (prime step): ~1/7 of the map; piste tiles only
      const lay = networks.layers, n = lay.length, open = cond.skiOpen;
      let tiles = 0, ok = 0, snow = 0, qn = 0, qs = 0;
      for (let i = 0; i < n; i += 7) {
        if (!(lay[i]! & StatLayer.Ski)) continue;
        tiles++; snow += grid.snowDepth[i]!; if (open[i]) ok++;
        const st = ops.quality.at(i); if (st > 0) { qn++; qs += QUALITY_SCORE[st] ?? 0; }
      }
      return { snow: tiles ? snow / tiles : 0, skiable: tiles ? ok / tiles : 0, quality: qn ? qs / qn : 0 };
    },
  });
  stats.attach(bus);
  economy.onDayClosed(() => stats.captureDay());
  let levelHost: { progression?: { level?: number } } | null = null; // set once `sim` exists (Task 14 adds `sim.progression`)
  const yearReports: YearReports = new YearReports(stats, {
    mapSize: size, name: () => 'Your resort',
    level: () => levelHost?.progression?.level ?? null,
    goalsTotal: () => goals.view().completed,
    rivals: (y) => rivals.section(y),
    eco: () => (eco.enabled ? { policies: eco.activeCount(), certified: eco.certified, points: eco.points() } : null),
    venues: () => attractions.all().filter((a) => a.stats.revenue > 0).map((a) => ({ id: a.b.id, name: names.buildingName(a.b.id), revenue: a.stats.revenue })),
    ready: (r) => bus.emit('year:report', { year: r.year }),
  });
  yearReports.baselines = rivals; // awards compare against the neighbours (Task 23)

  // ---- Scenario runner (M5.3 Task 15): daily objective evaluation off the bus; read-only world adapter ----
  if (sdef) {
    const tilesOf = (mask: number): number => { let n = 0; const a = networks.layers; for (let i = 0; i < a.length; i++) if (a[i]! & mask) n++; return n; };
    const sw = (): ScenarioWorld => ({
      ...goalWorld(),
      facts: () => goals.facts,
      mtbTiles: () => tilesOf(NetLayer.Mtb), hikeTiles: () => tilesOf(NetLayer.Hike),
      highTrailTiles: () => {
        let n = 0; const a = networks.layers, N = size;
        for (let i = 0; i < a.length; i++) if ((a[i]! & (NetLayer.Hike | NetLayer.Mtb)) && (cond.altitude(i % N, (i / N) | 0) - worldScale.baseWorld) / worldScale.reliefWorld >= 0.66) n++;
        return n;
      },
      happiness: () => (guestSim.store.count ? avgHappiness() : -1),
      familyHappiness: () => { const st = guestSim.store; let n = 0, sum = 0; for (let i = 0; i < st.limit; i++) if (st.alive[i] && st.type[i] === GuestType.Family) { n++; sum += st.happiness[i]!; } return n ? sum / n : -1; },
      annualProfit: () => economy.reports().slice(-12).reduce((a, r) => a + r.net, 0),
      lastMonthNet: () => economy.lastReport()?.net ?? 0,
      incidents: (k) => { const x = safety.incidents.stats(); return k === 'created' ? x.created : k === 'hospitalised' ? x.hospitalised : k === 'severe' ? x.severe : safety.wildlife.attacks; },
      level: () => progression.level,
      openNow: () => lifts.all().some((l) => liftOpenForBusiness(l)) && openStatus.pisteStatuses().some((p) => p.open),
      season: () => seasonOf(game.date),
      isFamily: (id) => { const sl = guestSim.store.slotOf(id); return sl >= 0 && guestSim.store.type[sl] === GuestType.Family; },
      today: () => game.date.year * DAYS_PER_YEAR + game.date.day,
      // 0.10.0 content facts (Race Town, Freestyle Valley, Wellness Retreat): lifetime counters kept by the subsystems, or derived from the live world
      raceDaysHeld: () => raceDay.held,
      worldCupsHeld: () => events.history.worldCup ?? 0,
      raceCourses: (d) => race.courses().filter((c) => !c.mtb && c.valid && (d === undefined || c.run.difficulty === d)).length,
      snowParks: () => park.parks().filter((p) => p.valid).length,
      parkJamsHeld: () => parkJam.held,
      spaVisits: () => { let n = 0; for (const a of attractions.all()) if (a.b.type === 'spa') n += a.stats.served; return n; },
      hotSpringSpas: () => attractions.all().filter((a) => a.spec.kind === 'spa' && a.b.active && attractions.hotSpring(a)).length,
      weddingsHeld: () => weddingRef?.count ?? 0,
      startingLoanCleared: () => loans.startingCleared(),
      // 0.14.0 summer facts (Lakeside Summer)
      festivalsHeld: (id) => (events.history as Record<string, number>)[id] ?? 0,
      mtbCourses: (d) => race.courses().filter((c) => c.mtb && c.valid && (d === undefined || c.run.difficulty === d)).length,
      tourRiders: () => { let n = 0; for (const a of attractions.all()) if (a.spec.tour) n += tours.lifetimeRiders(a); return n; },
      // 0.15.0 night facts (After Work Hill)
      litRuns: () => night.litRuns().length,
      eveningRides: () => night.boardings,
      eveningIncome: () => night.ticketsIncome,
      eveningShare: () => night.eveningShare(),
      // 0.17.0 eco facts (A Breath of Fresh Air): the grid's last settled day + derived readings
      gridDay: () => ({ demand: energy.last.demand, applied: energy.last.applied }),
      sustainability: () => sustain.last()?.score ?? 0,
      forestLost: () => Math.round(1000 * (sustain.last()?.raw.treeLoss ?? 0)) / 10,
      railShare: () => Math.round(100 * (marketingRef?.railShare() ?? 0)),
      ecoCertified: () => eco.everCertifiedFlag,
      greenKinds: () => new Set(buildings.all().filter((b) => b.active && GENERATORS[b.type]).map((b) => GENERATORS[b.type]!.kind)).size,
    });
    scenarioRef = new ScenarioRunner(sdef, sw, bus);
  }

  // Achievements (M5.3 Task 16): a pure observer of the bus + read-only daily facts. Armed at the end (starter resorts / loads must not unlock things).
  const achievements = new Achievements(bus, {
    gameId: opts.gameId ?? `g${seed}`,
    runKind: () => (scenarioRef && !scenarioRef.sandbox ? 'scenario' : progression.mode),
    facts: () => {
      const r = yearReports.latest();
      return {
        // Phase 6 facts: lazy getters (this runs on every observed event; only the fact tracker of an unlocked-less achievement reads one)
        get railShare(): number { const n = guestSim.store.count, rail = guestSim.spawner.modeLoadOf(1), all = rail + guestSim.spawner.modeLoadOf(0) + guestSim.spawner.modeLoadOf(2); return n >= 30 && all > 0 ? Math.round((100 * rail) / all) : 0; },
        get viewsSeen(): number { let n = 0; for (const v of guestSim.decider.goals.viewpoints.visits.values()) if (v > 0) n++; return n; },
        get riverToSea(): number { return rivers.rivers.some((r) => r.source.kind === 'spring' && (r.sink.kind === 'lake' || r.sink.kind === 'edge')) ? 1 : 0; },
        get raftRides(): number { let n = 0; for (const a of attractions.all()) if (a.b.type === 'raftingBase') n += a.stats.served; return n; },
        /** Early riders on the best powder morning (weather stories, 0.11.0). */
        get firstTracks(): number { return wxStories.bestMorning; },
        /** Lifetime evening rides on lit runs (night skiing, 0.12.0). */
        get nightRides(): number { return night.boardings; },
        get powderHounds(): number { return events.active().some((e) => e.id === 'powder') && marketing.running().some((m) => m.id === 'powder') ? 1 : 0; },
        get concert(): number { return events.active().some((e) => e.id === 'mountainConcertSummer' || e.id === 'mountainConcertWinter') ? 1 : 0; },
        get racerLaps(): number { return race.total; },
        get parkTricks(): number { return park.tricks; },
        get spaVisits(): number { let n = 0; for (const a of attractions.all()) if (a.b.type === 'spa') n += a.stats.served; return n; },
        get museumVisits(): number { let n = 0; for (const a of attractions.all()) if (a.spec.indoor === 'museum') n += a.stats.served; return n; },
        get cheeseSold(): number { let n = 0; for (const a of attractions.all()) if (a.spec.indoor === 'dairy') n += a.stats.served; return n; },
        get tubingLaps(): number { let n = 0; for (const a of attractions.all()) if (a.spec.tubing) n += a.stats.served * TUBING.laps; return n; },
        get masked(): number { if (!events.carnivalOn() || rating.stars < CARNIVAL.trophyStars) return 0; const st = guestSim.store; let n = 0; for (let i = 0; i < st.limit; i++) if (st.alive[i] && costumed(st.id[i]!)) n++; return n; },
        get suites(): number { let m = 0; for (const a of attractions.all()) if (a.b.type === 'luxuryHotel') m = Math.max(m, attractions.rooms.occupied(a.id)); return m; },
        get summerShare(): number { if (!r || r.partial) return 0; let all = 0, s = 0; for (const x of r.months) { all += x.income; if (x.month >= 2 && x.month <= 5) s += x.income; } return all > 0 ? Math.round((100 * s) / all * 10) / 10 : 0; },
        stars: rating.stars, level: progression.level, guests: guestSim.store.count, money: game.money, festivals: nature.livestock.festivals,
        openLifts: lifts.all().filter((l) => liftOpenForBusiness(l)).length,
        report: r ? { year: r.year, partial: r.partial, profit: r.totals.profit, headline: r.headline.tier, awards: Object.fromEntries(r.awards.map((a) => [a.id, a.tier])) } : null,
      };
    },
  });
  // Rare high-country visitor: observer state (saved in the 'visitor' module, never in stateHash); the schedule is a pure function of (seed, year).
  const visitor = new Visitor({
    size, grid, seed, bus, forest: terrainInfo.forestDensity,
    now: () => absDay() * 1440 + game.date.minute,
    blocked: (i) => grid.occupancy.flags[i] !== 0 || (networks.layers[i] ?? 0) !== 0 || (networks.kind[i] ?? 0) !== 0,
    liftPoints: () => { const out: Array<{ x: number; y: number }> = []; for (const l of lifts.all()) { const a = l.bottom, b = l.top, n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 2)); for (let k = 0; k <= n; k++) out.push({ x: a.x + ((b.x - a.x) * k) / n, y: a.y + ((b.y - a.y) * k) / n }); } return out; },
    ranger: () => buildings.all().some((b) => b.active && b.type === 'rangerStation'),
    guests: (cb) => { const st = guestSim.store; for (let i = 0; i < st.limit; i++) if (st.alive[i]) cb(st.x[i]!, st.y[i]!, st.id[i]!); },
    nudge: (id, d) => { const st = guestSim.store, sl = st.slotOf(id); if (sl >= 0) st.happiness[sl] = Math.max(0, Math.min(1, st.happiness[sl]! + d)); },
  });
  visitor.enabled = opts.visitor !== false && opts.autoEvents !== false && !sdef;
  visitorRef = visitor;
  bus.on('time:hour', () => visitor.onHour());
  // Chapel weddings (0.7.1, docs/chapel.md): observer state (saved in the 'wedding' module); the schedule is a pure function of (seed, day). The party and its bell need a connected chapel.
  const wedding = new Wedding({
    seed, bus,
    now: () => absDay() * 1440 + game.date.minute,
    chapel: () => { const c = buildings.all().find((b) => b.type === 'chapel' && b.active); return c ? { x: c.x, y: c.y, w: c.w, h: c.h, rot: c.rot } : null; },
    origin: () => { const l = buildings.all().find((b) => b.type === 'baseLodge'); return l ? { x: l.x + l.w / 2, y: l.y + l.h / 2 } : null; },
    feastSites: () => buildings.all().filter((b) => b.active && WEDDING.feastTypes.includes(b.type)).map((b) => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 })),
    weather: () => weather.current.kind,
    earn: (a) => economy.earn('restaurants', a),
    inBounds: (x, y) => x > 2 && y > 2 && x < size - 2 && y < size - 2,
    route: (a, b) => routeOnPaths(networks.kind, networks.cross, size, a, b),
    log: (m) => console.debug(m),
  });
  weddingRef = wedding;
  // Scenarios keep the weddings off, except one whose objectives count them (Wellness Retreat, 0.10.0): the schedule is the same seeded plan, the only sim effect is the small feast income.
  wedding.enabled = opts.autoEvents !== false && (!sdef || sdef.objectives.some((o) => o.fact === 'weddings'));
  bus.on('time:hour', () => wedding.onHour());
  const resort = { name: resortNameOr(opts.resortName, seed) };
  const sim = {
    backcountry, tours, waterEnv, fishStock, anglingPlanner, waterBodies, achievements, rivals, sustain, energy, eco, landscape, landscapeEnv, rivers, riverEnv, flow,
    crossings,
    scenario: scenarioRef as ScenarioRunner | null,
    jumpToDay, trailRows, get mtbRuns() { return mtbRunIndex.runs(); }, courseName, pisteReportAt, renamePisteAt, runIndex, mtbRunIndex, runLabels, runSettings, night, setRunLit, race, raceDay, parkJam, parkName: parkNameOf, bookParkJam, bookRaceDay, setRunCourse, park, setRunPark, runList, setRunClosed, setRunGroomMode, renameRun,
    size, seed, grid, terrainInfo, props, genMs, game, bus, eventLog, registry, loop,
    pricing, priceApi, marketing, economy, buildings, env, coverage, refreshCoverage, networks, networkProvider, lifts,
    weather, cond, reservoirs, snow, openStatus, navWorld, guestWorld, guestSim, ops, safety, attractions,
    staff, staffUpgrades, events, stories, names, nature, leavers, rating, goals, progression, gate, advisor, session, stats, yearReports, loans, ticketing: ticketingRef, finance, liftOps, creditCtx, lodgeTouched, relief, closedDays,
    /** The resort name (M7.8, docs/schirmbar.md): observer state, saved in the 'resort' module (not part of the state hash). */
    resort, visitor, wedding, photoBuzz, weatherStories: wxStories,
    setResortName(raw: unknown): string { const n = resortNameOr(raw, seed); resort.name = n; return n; },
    /** The validated new-game options this game was created with (stored in the save, 'config' module). */
    config: cfg, difficulty: diff,
    /** Run `n` fixed ticks synchronously (tests/bench). */
    tick(n = 1): void { for (let i = 0; i < n; i++) { registry.update(game, ++simTick); natureRef?.update(simTick); } },
    /** Headless tick counter used by `tick()` (saved; the live game uses `loop.ticks`). */
    getSimTick: (): number => simTick,
    setSimTick: (n: number): void => { simTick = n; },
    state,
  };
  levelHost = sim as unknown as typeof levelHost;
  advisor.attach(sim);
  if (opts.fromSave) applySave(sim, opts.fromSave);
  else {
    if (cfg.starterResort) { // sandbox: pre-built resort is free (books reset, cash = the chosen starting cash)
      const cash = game.money;
      buildStarterResort(sim, {
        funds: 5_000_000,
        // a spring / summer / autumn start also gets an Alpine Farm (cows on the pastures); winter starts keep the classic resort (balance unchanged)
        extra: seasonOf(game.date) === 'winter' ? undefined : (kit) => {
          for (let k = 0; k < 4; k++) {
            const b = kit.placeConnected('alpineFarm', kit.lc.x + [-8, 8, 0, -12][k]!, kit.lc.y + [6, 6, 12, -4][k]!, 30, true);
            if (!b) return;
            if (!b.active) { kit.ensureRoad(b); kit.settle(); }
            if (b.active) return;
            buildings.remove(b.id); kit.report.placed['alpineFarm'] = Math.max(0, (kit.report.placed['alpineFarm'] ?? 1) - 1); kit.settle();
          }
        },
      });
      game.money = cash; economy.resetBooks();
      goals.silentSync(); // a pre-built resort is a gift: its goals are ticked off quietly (no grants)
    }
    if (sdef) {
      const spec = sdef.starter;
      if (typeof spec === 'object') { // a custom list of buildings, placed through the real placement APIs (free gift: the books start clean)
        const cash = game.money;
        buildStarterResort(sim, { funds: 5_000_000, lifts: spec.lift ? 1 : 0, ...(spec.lift ? { liftKinds: [spec.lift.kind as LiftKind], pisteDifficulties: [spec.lift.difficulty] } : {}), skipCore: true, extra: (kit) => {
          spec.buildings.forEach((type, i) => { kit.placeConnected(type, kit.lc.x + ((i % 3) - 1) * 9, kit.lc.y + 6 + Math.floor(i / 3) * 7, 22); });
        } });
        game.money = cash; economy.resetBooks();
      }
      if (spec === 'rescue') { // 0.13.0, Second Chance Peak: a worn, mis-priced resort; a free gift, the books start clean
        const cash = game.money;
        buildRescueResort(sim);
        game.money = cash; economy.resetBooks();
      }
      if (sdef.modifiers.startingDebt) {
        const d = game.date, sd = sdef.modifiers.startingDebt;
        loans.grantStartingDebt(sd.amount, sd.ratePct, sd.termMonths, { year: d.year, month: monthIndex(d) }, sd.deposit === false);
        if (sd.deposit !== false) economy.deposit(sd.amount, 'loan'); // deposit:false = the money is long spent (rescue)
      }
      if (sdef.modifiers.startRating !== undefined) rating.startScore = sdef.modifiers.startRating * 20;
    }
    if (cfg.startLoan) { const d = game.date; loans.take('starter', creditCtx(), { year: d.year, month: monthIndex(d) }); }
    scenarioRef?.begin(); // a NEW scenario game: its clock starts now (a loaded save restores its own start day)
  }
  if (!opts.deferAchievements) achievements.arm();
  return sim;
}
export type Sim = ReturnType<typeof createSim>;
