import { TUBING } from './tubing';
import { MUSEUM, DAIRY } from './indoor';
import { FOREST_SITE, type ViewpointSpec } from './viewpoints';

export type BuildingCategory =
  | 'core' | 'services' | 'lodging' | 'kids' | 'safety' | 'operations'
  | 'snow' | 'water' | 'recreation' | 'transport' | 'misc' | 'energy';

/** How a building must be connected. Missing access never blocks placement: the building is inactive ('Not connected'). */
export type AccessKind = 'road' | 'path' | 'rail+path' | 'pisteEdge' | 'trail' | 'none';
/** forbid: not on piste tiles; allow: on or off; edge: not ON a piste tile, meant to sit beside one. */
export type PisteRule = 'forbid' | 'allow' | 'edge';
export type SlopeKind = 'any' | 'flat' | 'gentleSlope';
/** default: auto-flatten is ON by default (toggle off allowed); optional: off by default; never: terrain is never touched. */
export type AutoFlattenPolicy = 'default' | 'optional' | 'never';

export interface SiteRule {
  /** Max corner spread across the footprint (half-steps) tolerated without flattening. Infinity = any slope. */
  maxSlope: number;
  slopeKind: SlopeKind;
  autoFlatten: AutoFlattenPolicy;
  /** never: no water tiles; lakeEdge: dry footprint touching a lake; shallow: may overlap lake tiles (never streams). */
  onWater: 'never' | 'lakeEdge' | 'shallow';
  /** Footprint may sit on Rock tiles. */
  allowRock?: boolean;
  /** Custom reason shown when the slope rule fails (default 'Too steep'). */
  slopeMessage?: string;
  /** 0.9.1: the mesh lies on the footprint's best-fit plane (pitch + roll) instead of a flat pad with a plinth, like the Magic Carpet (the Halfpipe rides the fall line). */
  follow?: boolean;
  /** Tubing Park: the footprint's long axis must RISE this many half-steps [min, max] from the local +z end (the runout / booth) to the top, cross-slope <= 1; refused with 'The lanes must run downhill: rotate it' when the ground falls the other way. Absent = the standard gentle-slope band. */
  fallLine?: { riseMin: number; riseMax: number };
  /** Mean footprint corner height bounds (half-steps). */
  minAltitude?: number;
  maxAltitude?: number;
  /**
   * Needs forest around it (treehouse): at least `minTrees` real trees within `radius` tiles of the footprint (Chebyshev ring, footprint included).
   * Refused with 'Needs forest around it'. `keepTrees` (default true): the trees under the footprint and around it are NOT felled when placing.
   * Without tree data in the placement env the rule cannot be judged and passes.
   */
  forest?: { minTrees: number; radius: number; keepTrees?: boolean };
  /**
   * Needs a rock face nearby (Climbing Crag, Phase 6 Task 23): at least `minTiles` bare Rock tiles with a corner spread >= `minSpread` half-steps
   * within `radius` tiles of the footprint. Refused with 'Needs a steep rock face nearby'.
   */
  nearRock?: { minTiles: number; radius: number; minSpread: number };
  /**
   * Water tour base (Rafting / Canyoning, Phase 6 Task 24): the tour def's water requirements (config/tours.ts `water`) must hold for a route from this footprint
   * (a put-in within `putIn` tiles, enough brisk flow / steep drop, a gorge) on the NOMINAL flow of the rivers and streams. Refused with the def's `need` message.
   */
  nearWaterway?: true;
}

/** Chimney top in building-local mesh coordinates: x/z from the footprint centre, y above ground (before rotation). Drives winter wood-fire smoke. */
export interface ChimneySpec { x: number; y: number; z: number }

export type NeedCondition = 'snow' | 'snowFree' | 'cold' | 'warm';
/** When a building is useful: all year, ski season (winter), summer season, or on snow-free ground (spring to autumn: 'shoulder'). Drives the drawer ordering. */
export type SeasonUse = 'all' | 'winter' | 'summer' | 'shoulder';

export interface BuildingDef {
  id: string;
  name: string;
  category: BuildingCategory;
  w: number;
  h: number;
  cost: number;
  upkeep: number; // per day
  requires: string[]; // prerequisite building ids (hard unlock)
  access: AccessKind;
  /** Alternative accesses: satisfied if ANY of access/altAccess holds. */
  altAccess?: AccessKind[];
  pisteRule: PisteRule;
  site: SiteRule;
  /** Max simultaneous instances (e.g. one Base Lodge). */
  maxCount?: number;
  /** May stand on rail tiles (Train Station: the platform sits on the end of the line; the rail stays in Networks, drawn under the platform). */
  overRail?: boolean;
  /** Neutral ghost tip shown while access is missing. */
  placeTip?: string;
  lakeAdjacent?: boolean; // must touch lake tile (derived from site.onWater === 'lakeEdge')
  /** Must touch a stream tile (small hydro). Evaluated like the lake rule: breaking it makes the building inactive. */
  streamAdjacent?: boolean;
  /** @deprecated derived from `site` for older UI code; use `site` / describeRules(). */
  needsFlat: boolean;
  /** @deprecated derived: site.onWater === 'shallow'. */
  allowOnWater?: boolean;
  /** @deprecated mirrors site.minAltitude / site.maxAltitude. */
  minAltitude?: number;
  maxAltitude?: number;
  meshBuilder: string;
  needs?: NeedCondition[];
  /** Season relevance (see SeasonUse): sorts the Buildings drawer, never blocks placement. */
  season: SeasonUse;
  staff: number;
  capacity: number;
  /** Conditional dependency: active via depot or walking distance (see Dependencies). */
  shuttleDependent?: boolean;
  /** Needs a Reservoir or natural lake nearby instead of strict `requires`. */
  waterSource?: boolean;
  /** Service radius in tiles (euclidean, from footprint centre). See sim/Coverage. */
  serviceRadius?: number;
  /** Which coverage map this building feeds ('pipe' = reservoir pipe range, no map). */
  coverageKind?: 'firstAid' | 'patrol' | 'grooming' | 'snowmaking' | 'warning' | 'heli' | 'wildlife' | 'pipe';
  /** Chimney top offset (see ChimneySpec). Only buildings with a wood fire / stove have one. */
  chimney?: ChimneySpec;
  /** Steam vent above a heated pool (Luxury Hotel, docs/hotels.md): where the white steam rises (building-local, like `chimney`); the render emits it while the air is below `POOL.steamBelow`. */
  steam?: ChimneySpec;
  /** Viewpoint POI (Phase 6 Task 6, docs/viewpoints.md): hikers choose it as a goal, stop longer, gain happiness; a photo-mode spot. */
  viewpoint?: ViewpointSpec;
}

type SiteIn = Partial<SiteRule>;
interface Rules { access: AccessKind; pisteRule?: PisteRule; site?: SiteIn; altAccess?: AccessKind[]; maxCount?: number; overRail?: boolean; placeTip?: string }

const FLAT: SiteRule = { maxSlope: 1, slopeKind: 'flat', autoFlatten: 'default', onWater: 'never' };

/** Season relevance per id where the needs don't say it (winter operations, summer attractions); else derived from `needs`. */
const SEASON_OVERRIDE: Record<string, SeasonUse> = {
  apresBar: 'winter', schirmbar: 'winter', skiSchoolHQ: 'winter', groomerGarage: 'winter', snowcatOutpost: 'winter', halfpipe: 'winter',
  playground: 'shoulder', campground: 'summer', pettingZoo: 'summer',
};
function seasonFor(id: string, needs: NeedCondition[] | undefined): SeasonUse {
  const o = SEASON_OVERRIDE[id];
  if (o) return o;
  if (needs?.some((n) => n === 'snow' || n === 'cold')) return 'winter';
  if (needs?.some((n) => n === 'warm' || n === 'snowFree')) return 'summer';
  return 'all';
}

function b(id: string, name: string, category: BuildingCategory, w: number, h: number, cost: number, upkeep: number, rules: Rules, extra: Partial<BuildingDef> = {}): BuildingDef {
  const site: SiteRule = { ...FLAT, ...rules.site };
  return {
    id, name, category, w, h, cost, upkeep, requires: [], meshBuilder: id, staff: 0, capacity: 0, season: seasonFor(id, extra.needs),
    access: rules.access, altAccess: rules.altAccess, pisteRule: rules.pisteRule ?? 'forbid', site, maxCount: rules.maxCount, overRail: rules.overRail, placeTip: rules.placeTip,
    lakeAdjacent: site.onWater === 'lakeEdge' ? true : undefined,
    needsFlat: site.slopeKind === 'flat' && site.maxSlope <= 1, allowOnWater: site.onWater === 'shallow', minAltitude: site.minAltitude, maxAltitude: site.maxAltitude,
    ...extra,
  };
}

const HUT: SiteIn = { maxSlope: 2, slopeKind: 'any', autoFlatten: 'optional', allowRock: true };
const ANY: SiteIn = { maxSlope: Infinity, slopeKind: 'any', autoFlatten: 'never', allowRock: true };

export const BUILDINGS: Record<string, BuildingDef> = Object.fromEntries([
  b('baseLodge', 'Base Lodge', 'core', 4, 3, 8000, 40, { access: 'road', maxCount: 1 }, { staff: 4, capacity: 200, chimney: { x: -1.4, y: 1.8, z: -0.5 } }),
  b('lodge', 'Lodge/Restaurant', 'services', 4, 3, 6000, 30, { access: 'road' }, { staff: 3, capacity: 120, chimney: { x: 1.2, y: 1.7, z: -0.5 } }),
  b('cafe', 'Café', 'services', 2, 2, 2500, 12, { access: 'path', altAccess: ['pisteEdge'] }, { staff: 1, capacity: 30, chimney: { x: 0, y: 1.4, z: -0.1 } }),
  // Mid-mountain café (own mesh): reachable by a path or simply next to a piste.
  b('mountainHut', 'Mountain Hut', 'services', 2, 2, 3500, 14, { access: 'pisteEdge', altAccess: ['path', 'trail'], pisteRule: 'edge', site: HUT }, { staff: 1, capacity: 24, chimney: { x: 0.35, y: 1.25, z: -0.35 } }),
  // Après-Ski Bar: cosy timber bar with a terrace; the evening crowd magnet (winter 16:00-22:00). Road or path access.
  b('apresBar', 'Après-Ski Bar', 'services', 4, 3, 7000, 24, { access: 'road', altAccess: ['path'] }, { staff: 4, capacity: 70, chimney: { x: 1.25, y: 1.8, z: -0.45 } }),
  b('shop', 'Shop', 'services', 2, 2, 2000, 10, { access: 'path' }, { staff: 1, capacity: 20 }),
  b('rental', 'Rental', 'services', 3, 2, 3000, 15, { access: 'road' }, { staff: 2, capacity: 40 }),
  b('chalet', 'Chalet', 'lodging', 3, 3, 5000, 20, { access: 'path' }, { capacity: 12, chimney: { x: -0.7, y: 1.8, z: -0.5 } }),
  b('apartment', 'Apartment', 'lodging', 3, 4, 9000, 30, { access: 'path' }, { capacity: 40, chimney: { x: 1.0, y: 2.9, z: -0.7 } }),
  b('skiSchoolHQ', 'Ski School HQ', 'kids', 3, 3, 6000, 25, { access: 'path' }, { staff: 3, capacity: 30 }),
  b('magicCarpet', 'Magic Carpet', 'kids', 1, 6, 3000, 10, { access: 'path', altAccess: ['pisteEdge'], pisteRule: 'allow', site: { maxSlope: 2, slopeKind: 'gentleSlope', autoFlatten: 'never' } }, { requires: ['skiSchoolHQ'], needs: ['snow'], capacity: 10 }),
  b('kidsGround', 'Kids Ground', 'kids', 4, 4, 2500, 8, { access: 'path', site: { maxSlope: 2, slopeKind: 'any', autoFlatten: 'optional' } }, { requires: ['skiSchoolHQ'], needs: ['snow'], capacity: 25 }),
  b('playground', 'Playground', 'kids', 3, 3, 1800, 6, { access: 'path' }, { requires: ['skiSchoolHQ'], needs: ['snowFree'], capacity: 25 }),
  b('patrolHub', 'Ski Patrol Hub', 'safety', 3, 2, 4000, 20, { access: 'road', altAccess: ['path', 'trail'] }, { staff: 2, serviceRadius: 30, coverageKind: 'patrol' }),
  b('firstAid', 'First-Aid Hut', 'safety', 2, 2, 1800, 8, { access: 'none', pisteRule: 'edge', site: HUT }, { requires: ['patrolHub'], staff: 1, serviceRadius: 18, coverageKind: 'firstAid' }),
  // Medical Centre (0.12.1, docs/medical-centre.md): a big first-aid post. Level 5, needs a Patrol Hub; treats minor AND major injuries on site within 45 tiles (critical cases still go by sled or helicopter).
  b('medicalCentre', 'Medical Centre', 'safety', 4, 3, 16000, 48, { access: 'road', altAccess: ['path'] }, { requires: ['patrolHub'], staff: 3, serviceRadius: 45, coverageKind: 'firstAid' }),
  b('helipad', 'Helipad', 'safety', 3, 3, 7000, 30, { access: 'none' }, { requires: ['patrolHub'], staff: 1, serviceRadius: 64, coverageKind: 'heli' }),
  // Ranger Station: wildlife management (hazing, relocation, bear-proof bins). Works alone; better inside Ski Patrol coverage (shared dispatch, not required).
  b('rangerStation', 'Ranger Station', 'safety', 4, 3, 9000, 25, { access: 'road', altAccess: ['path', 'trail'], site: { maxSlope: 2, slopeKind: 'any', autoFlatten: 'default' } }, { staff: 2, serviceRadius: 35, coverageKind: 'wildlife', chimney: { x: -1.15, y: 1.5, z: -0.6 } }),
  b('groomerGarage', 'Groomer Garage', 'operations', 3, 3, 5000, 20, { access: 'road' }, { staff: 2 }),
  b('liftWorkshop', 'Lift Maintenance Workshop', 'operations', 3, 3, 6000, 25, { access: 'road' }, { staff: 2 }),
  b('snowcatOutpost', 'Snowcat Outpost', 'operations', 2, 2, 3000, 12, { access: 'none', site: HUT }, { requires: ['groomerGarage'], staff: 1, serviceRadius: 28, coverageKind: 'grooming' }),
  b('reservoir', 'Reservoir', 'snow', 4, 4, 7000, 15, { access: 'none' }, { staff: 1, serviceRadius: 24, coverageKind: 'pipe' }),
  b('snowCannon', 'Snowmaking Cannon', 'snow', 1, 1, 800, 5, { access: 'none', pisteRule: 'allow', site: ANY }, { waterSource: true, needs: ['cold'], serviceRadius: 10, coverageKind: 'snowmaking' }),
  b('boatRental', 'Boat Rental', 'water', 2, 2, 2500, 10, { access: 'path', site: { maxSlope: 2, onWater: 'lakeEdge', autoFlatten: 'optional' } }, { waterSource: true, needs: ['warm'], staff: 1 }),
  b('beach', 'Beach', 'water', 4, 3, 3000, 8, { access: 'path', site: { onWater: 'lakeEdge' } }, { waterSource: true, needs: ['warm'], capacity: 40 }),
  b('iceRink', 'Ice Rink', 'recreation', 5, 4, 5000, 18, { access: 'path' }, { needs: ['cold'], capacity: 40 }),
  b('heatedTerrace', 'Heated Terrace', 'recreation', 3, 3, 3500, 14, { access: 'path' }, { needs: ['cold'], capacity: 30, chimney: { x: 0, y: 1.3, z: -0.9 } }),
  b('stuntPark', 'Stunt Park', 'recreation', 6, 4, 9000, 25, { access: 'path', altAccess: ['pisteEdge'], pisteRule: 'allow' }, { needs: ['snow'], capacity: 30 }),
  b('adventurePark', 'Adventure Park', 'recreation', 6, 6, 9000, 25, { access: 'path', altAccess: ['trail'] }, { needs: ['snowFree'], capacity: 60 }),
  b('trainStation', 'Train Station', 'transport', 4, 2, 10000, 30, { access: 'rail+path', maxCount: 1, overRail: true, placeTip: 'Place the station on the end of a rail line, with a footpath next to it' }, { shuttleDependent: true, capacity: 150 }),
  b('altiport', 'Altiport', 'transport', 8, 3, 15000, 40, { access: 'road', maxCount: 1, site: { slopeMessage: 'Runway must be flat' } }, { shuttleDependent: true, capacity: 60 }),
  b('shuttleDepot', 'Shuttle Bus Depot', 'transport', 3, 3, 4000, 20, { access: 'road' }, { staff: 2 }),
  b('warningSign', 'Warning Sign', 'safety', 1, 1, 100, 0, { access: 'none', pisteRule: 'allow', site: ANY }, { serviceRadius: 8, coverageKind: 'warning' }),
  b('parking', 'Parking', 'services', 5, 4, 3000, 8, { access: 'road' }, { capacity: 80 }),
  // Alpine Farm: barn + shop + fenced pasture. Shop is a summer family attraction; its cheese/milk lifts restaurant income a little. Cows/sheep/goats graze the meadows (sim/nature/Livestock).
  b('alpineFarm', 'Alpine Farm', 'recreation', 6, 5, 7000, 20, { access: 'path', altAccess: ['road', 'trail'], site: { maxSlope: 2, slopeKind: 'any', autoFlatten: 'optional' } }, { needs: ['snowFree'], staff: 1, capacity: 30, chimney: { x: -2.3, y: 1.7, z: -1.6 } }),
  // ---- Energy group (item F, docs/energy.md): generators feed the resort grid (sim/Energy), capped so energy is never free; nursery + recycling are the other green parts ----
  // Solar array: ground-mounted field; a footpath or road for maintenance. Gentle slopes only (panels sit on frames).
  b('solarArray', 'Solar Array', 'energy', 3, 2, 6500, 1.5, { access: 'path', altAccess: ['road'], site: { maxSlope: 2, slopeKind: 'any', autoFlatten: 'optional' } }, {}),
  b('solarPlant', 'Solar Plant', 'energy', 5, 4, 16000, 4, { access: 'road', altAccess: ['path'], site: { maxSlope: 2, slopeKind: 'any', autoFlatten: 'optional' } }, {}),
  // Wind turbine: exposed ground only (the upper third of the terrain); tall, slim, spins with the wind, shuts down in a storm.
  b('windTurbine', 'Wind Turbine', 'energy', 2, 2, 10000, 3, { access: 'path', altAccess: ['road'], site: { maxSlope: 3, slopeKind: 'any', autoFlatten: 'optional', minAltitude: 20, allowRock: true } }, {}),
  // Small hydro: must stand on a stream bank (the stream stays free: never ON the water). Seasonal flow.
  b('smallHydro', 'Small Hydro', 'energy', 3, 2, 11000, 3, { access: 'path', altAccess: ['road'], site: { maxSlope: 3, slopeKind: 'any', autoFlatten: 'optional', allowRock: true } }, { streamAdjacent: true }),
  // Biomass heating: burns timber from cleared trees (and forestry residue); wood-fire smoke from the stack.
  b('biomassHeating', 'Biomass Heating', 'energy', 3, 3, 5000, 1.5, { access: 'road' }, { chimney: { x: 0.9, y: 2.3, z: -0.6 } }),
  b('treeNursery', 'Tree Nursery', 'energy', 3, 3, 3000, 2.5, { access: 'path', altAccess: ['road'], site: { maxSlope: 2, slopeKind: 'any', autoFlatten: 'optional' } }, {}),
  b('recyclingCentre', 'Recycling & Compost Centre', 'energy', 3, 2, 2500, 2, { access: 'road', altAccess: ['path'] }, {}),
  // Eco Centre (docs/eco.md): level-4 education centre; hosts the Eco programme (policies with running costs and a bounded sustainability payoff).
  b('ecoCentre', 'Eco Centre', 'energy', 4, 3, 20000, 18, { access: 'road', altAccess: ['path'], maxCount: 1, site: { maxSlope: 2, slopeKind: 'any', autoFlatten: 'optional' } }, {}),
  // Toilets (Phase 6 Task 7, docs/comfort.md): 1x1 hut on a path, a trail or beside a piste; free to use, small upkeep. Restores the comfort need.
  b('toilets', 'Toilets', 'services', 1, 1, 600, 3, { access: 'path', altAccess: ['trail', 'pisteEdge'], pisteRule: 'edge', site: HUT }, { capacity: 4, placeTip: 'Place toilets beside a path, a trail or a piste' }),
  // Campground (Phase 6 Task 19, docs/campground.md): budget summer lodging with a campfire as the centrepiece. Hikers pitch tents: footpath or trail (+25% upkeep when supplied on foot only). Lodging v2: seasonOpen summer, tier budget.
  b('campground', 'Campground', 'lodging', 5, 4, 3500, 8, { access: 'path', altAccess: ['trail'], site: { maxSlope: 2, slopeKind: 'any', autoFlatten: 'optional' } }, { capacity: 16, chimney: { x: 0.05, y: 0.42, z: 0.17 }, placeTip: 'Place the campground beside a footpath or hiking trail, on gentle ground' }),
  // Petting zoo (Phase 6 Task 20, docs/petting-zoo.md): 3x3 fenced pen with goats, sheep, rabbits and a donkey; a summer family attraction on a footpath. Standalone (no farm needed).
  b('pettingZoo', 'Petting Zoo', 'recreation', 3, 3, 3000, 10, { access: 'path', site: { maxSlope: 2, slopeKind: 'any', autoFlatten: 'optional' } }, { needs: ['snowFree'], staff: 1, capacity: 20 }),
  // Quad Base (Phase 6 Task 22, docs/quads.md): garage + fuel pump + staging yard of the guided summer quad tours. The ride runs on the attached road / footpath tiles (config/tours.ts).
  b('quadBase', 'Quad Base', 'recreation', 3, 2, 6500, 25, { access: 'road', altAccess: ['path'], site: { maxSlope: 2, slopeKind: 'any', autoFlatten: 'default' }, placeTip: 'Place the quad base beside a road or footpath: the tour rides out along it' }, { needs: ['snowFree'], staff: 2, capacity: 8 }),
  // Tackle & bait hut (Phase 6 Task 49, docs/anglers.md): the anglers' base. Rents rods, sells day tickets and bait; fishes every water body within FISH.radius (lake, pond, stream, dug river).
  b('tackleHut', 'Tackle & Bait Hut', 'recreation', 2, 2, 1800, 6, { access: 'path', altAccess: ['trail'], site: HUT, placeTip: 'Place the tackle hut within 3 tiles of a lake, pond or river, beside a footpath' }, { staff: 1, capacity: 8 }),
  // Fishing pier (Phase 6 Task 49): 1x2 timber jetty off a lake / pond shore; four fishing places for the huts within reach. Needs a Tackle & bait hut first.
  b('fishingPier', 'Fishing Pier', 'water', 1, 2, 400, 1, { access: 'none', site: { maxSlope: 2, onWater: 'lakeEdge', autoFlatten: 'optional' }, placeTip: 'Place the pier on a lake or pond shore' }, { requires: ['tackleHut'], capacity: 4 }),
  // Viewpoint (Phase 6 Task 21, docs/viewpoints.md): a timber platform with a railing and a telescope on high ground. A hiker destination (view score, longer stop, happiness) and a photo-mode spot; no staff, never gated. Trail, footpath or piste edge.
  b('viewpoint', 'Viewpoint', 'recreation', 2, 2, 1500, 2, { access: 'trail', altAccess: ['path', 'pisteEdge'], pisteRule: 'edge', site: { maxSlope: 3, slopeKind: 'any', autoFlatten: 'optional', allowRock: true } }, { viewpoint: {}, placeTip: 'Place the viewpoint on high ground beside a hiking trail, a footpath or a piste' }),
  // Treehouse (Phase 6 Task 21): a wooden house in the trees with a rope bridge. Needs forest around it (6+ trees within 3 tiles), keeps the trees, never flattens. Trail or footpath. A slightly weaker view than a ridge platform (weight 0.8) but a family favourite.
  b('treehouse', 'Treehouse', 'recreation', 2, 2, 2500, 4, { access: 'trail', altAccess: ['path'], pisteRule: 'forbid', site: { maxSlope: 2, slopeKind: 'any', autoFlatten: 'never', allowRock: false, forest: { minTrees: FOREST_SITE.minTrees, radius: FOREST_SITE.radius, keepTrees: true } } }, { viewpoint: { weight: 0.8 }, placeTip: 'Place the treehouse in the forest: it needs at least 6 trees within 3 tiles' }),
  // Climbing Crag (Phase 6 Task 23, docs/climbing.md): the base hut of a natural rock face. Needs 3+ steep bare-rock tiles within 3 tiles (SiteRule.nearRock), a trail or footpath to it; summer only.
  b('crag', 'Climbing Crag', 'recreation', 2, 2, 4500, 14, { access: 'trail', altAccess: ['path'], site: { maxSlope: 2, slopeKind: 'any', autoFlatten: 'optional', nearRock: { minTiles: 3, radius: 3, minSpread: 2 } }, placeTip: 'Place the crag hut at the foot of a rock face, beside a trail or footpath' }, { needs: ['snowFree'], staff: 1, capacity: 8 }),
  // Rafting Base (Phase 6 Task 24, docs/water-tours.md): boathouse + raft rack at a river put-in. Needs a river or stream with brisk flow within 3 tiles (SiteRule.nearWaterway), a road or footpath; the rafts run downstream (config/tours.ts).
  b('raftingBase', 'Rafting Base', 'recreation', 3, 2, 5500, 22, { access: 'road', altAccess: ['path'], site: { maxSlope: 2, slopeKind: 'any', autoFlatten: 'optional', nearWaterway: true }, placeTip: 'Place the rafting base beside a road or footpath, within 3 tiles of a river or stream with brisk flow' }, { needs: ['snowFree'], staff: 2, capacity: 8 }),
  // Canyoning Base (Phase 6 Task 24): guided descents of a steep rocky stream. Needs a steep stream with rock walls within 3 tiles, a trail or footpath.
  b('canyoningBase', 'Canyoning Base', 'recreation', 2, 2, 4800, 18, { access: 'trail', altAccess: ['path'], site: { maxSlope: 2, slopeKind: 'any', autoFlatten: 'optional', nearWaterway: true }, placeTip: 'Place the canyoning base beside a trail or footpath, within 3 tiles of a steep stream through rock' }, { needs: ['snowFree'], staff: 2, capacity: 6 }),
  // Small Hotel (Phase 6 Task 27, docs/hotels.md): 40 rooms (standard tier x1) over a lobby restaurant, road access, open all year. Level 3 in Career.
  b('smallHotel', 'Small Hotel', 'lodging', 5, 4, 24000, 55, { access: 'road', placeTip: 'Place the hotel beside a road on flat ground' }, { staff: 2, capacity: 40, chimney: { x: 1.5, y: 2.7, z: -0.55 } }),
  // Luxury Hotel (Phase 6 Task 27): 30 suites (luxury tier x2.5), VIPs' first choice, a heated outdoor pool with steam in the cold. Road access, open all year. Level 4 in Career.
  b('luxuryHotel', 'Luxury Hotel', 'lodging', 6, 6, 48000, 90, { access: 'road', placeTip: 'Place the hotel beside a road on flat ground; the pool deck faces south' }, { staff: 4, capacity: 30, steam: { x: 1.3, y: 0.15, z: 1.55 } }),
  // Coffee Stand (Phase 6 Task 28, docs/coffee-stand.md): a 1x1 kiosk beside a piste, a footpath or a trail; a quick cup and a bite (food only: the toilets are the comfort source). All year.
  b('coffeeStand', 'Coffee Stand', 'services', 1, 1, 1200, 4, { access: 'pisteEdge', altAccess: ['path', 'trail'], pisteRule: 'edge', site: HUT, placeTip: 'Place the coffee stand beside a piste, a footpath or a trail' }, { staff: 1, capacity: 4, chimney: { x: 0.18, y: 0.94, z: -0.1 } }),
  // Schirmbar (M7.8, docs/schirmbar.md): a 2 x 2 domed umbrella bar anywhere on the slopes (beside a piste or a lift station, never ON a piste tile or in water): no road, path or power, winter only, opens in good weather.
  b('schirmbar', 'Schirmbar', 'services', 2, 2, 1500, 5, { access: 'none', pisteRule: 'edge', site: { maxSlope: 3, slopeKind: 'any', autoFlatten: 'optional' } }, { staff: 1, capacity: 8 }),
  // Winter tours (Phase 6 Task 31, docs/winter-tours.md). The ride runs on the attached tiles (config/tours.ts); all three are winter only.
  b('sleighStable', 'Sleigh Stable', 'recreation', 4, 3, 5500, 12, { access: 'road', altAccess: ['path'], site: { maxSlope: 2, slopeKind: 'any', autoFlatten: 'default' }, placeTip: 'Place the stable beside a road or footpath: the horse sleigh drives out along it' }, { needs: ['snow'], staff: 1, capacity: 6 }),
  b('snowshoeHut', 'Snowshoe Hut', 'recreation', 2, 2, 2800, 10, { access: 'trail', altAccess: ['path'], site: { maxSlope: 2, slopeKind: 'any', autoFlatten: 'default' }, placeTip: 'Place the hut at the start of a hiking trail: the guided walks follow it' }, { needs: ['snow'], staff: 1, capacity: 8 }),
  b('snowscooterBase', 'Snowscooter Base', 'recreation', 3, 2, 9000, 30, { access: 'road', altAccess: ['path', 'trail'], site: { maxSlope: 2, slopeKind: 'any', autoFlatten: 'default' }, placeTip: 'Place the base beside a road, footpath or trail: the scooters ride out along it, never over a piste' }, { needs: ['snow'], staff: 2, capacity: 6 }),
  // ---- M7.4 (docs/m74-buildings.md) ----
  // Pizzeria: a cheap, family / budget evening restaurant with a wood oven (smoke). Fewer places and a lower price than the Lodge: it never replaces it.
  b('pizzeria', 'Pizzeria', 'services', 2, 2, 4800, 16, { access: 'road', altAccess: ['path'], placeTip: 'Place the pizzeria beside a road or a footpath' }, { staff: 1, capacity: 20, chimney: { x: 0.55, y: 1.5, z: -0.4 } }),
  // Bakery: a 1x2 morning shop (06:00-12:00): a roll and a coffee; breakfast for the lodgings nearby gives a small Facilities bonus (config/visitorServices.ts).
  b('bakery', 'Bakery', 'services', 1, 2, 2200, 7, { access: 'path', altAccess: ['road'], placeTip: 'Place the bakery beside a footpath or a road, ideally near the lodgings' }, { staff: 1, capacity: 6, chimney: { x: 0.2, y: 1.1, z: -0.4 } }),
  // Tourist Office: one per resort, always +6 % arrivals while open (owner decision, config/visitorServices.ts).
  b('touristOffice', 'Tourist Office', 'services', 2, 2, 3500, 12, { access: 'road', altAccess: ['path'], maxCount: 1, placeTip: 'Place the tourist office beside a road or a footpath: one per resort' }, { staff: 1 }),
  // Thermal Spa (0.9.2, docs/spa.md; owner decisions 2026-11-30): a bath house with a steaming outdoor pool, open all year, busiest on cold evenings. Several may stand (the guest demand is shared, see config/spa.ts); within `SPA.springRadius` tiles of a spring it becomes a Hot Spring Spa. Nothing requires it.
  b('spa', 'Thermal Spa', 'services', 3, 4, 26000, 70, { access: 'path', altAccess: ['road'], placeTip: 'Place the spa on level ground beside a footpath or a road: the pool deck faces the way you are looking. Within 3 tiles of a spring it becomes a Hot Spring Spa' }, { staff: 3, capacity: 24, steam: { x: 0, y: 0.15, z: 0.85 } }),
  // Chapel (0.7.1, docs/chapel.md): a 2 x 3 whitewashed mountain chapel, one per resort. Village charm (+scenery, capped) and now and then a Saturday wedding (config/wedding.ts). Nothing requires it.
  b('chapel', 'Chapel', 'services', 2, 3, 4200, 8, { access: 'path', altAccess: ['road'], maxCount: 1, site: { maxSlope: 2, slopeKind: 'any', autoFlatten: 'default', slopeMessage: 'The chapel needs level ground' }, placeTip: 'Place the chapel on level ground beside a footpath or a road: the door faces the way you are looking' }, {}),
  // Race course (0.8.0, docs/race-course.md): a Start Hut beside the top and a Timing Hut (with the board) beside the foot of a red or black run; mark the run as a course in its inspector / the Runs tab.
  b('startHut', 'Start Hut', 'recreation', 1, 1, 6000, 12, { access: 'pisteEdge', altAccess: ['path', 'trail'], pisteRule: 'edge', site: HUT, placeTip: 'Place the Start Hut beside the top of a red or black run or trail' }, { staff: 1 }),
  b('timingHut', 'Timing Hut', 'recreation', 2, 1, 14000, 30, { access: 'pisteEdge', altAccess: ['path', 'trail'], pisteRule: 'edge', site: HUT, placeTip: 'Place the Timing Hut beside the foot of a red or black run or trail' }, { staff: 1 }),
  // Halfpipe (0.9.0, docs/snow-park.md): a 3 x 8 snow pipe beside a snow park run (within 3 tiles of it); the park's freestylers pay a little more and throw more tricks. Shaped by the park's groomer pass. Winter only.
  b('halfpipe', 'Halfpipe', 'recreation', 3, 8, 12000, 22, { access: 'pisteEdge', altAccess: ['path'], pisteRule: 'edge', site: { maxSlope: 8, slopeKind: 'any', autoFlatten: 'default', follow: true, slopeMessage: 'The halfpipe needs a gentle slope' }, placeTip: 'Place the Halfpipe beside a snow park run: it needs a park within 3 tiles to count' }, { staff: 1 }),
  // Snow Tubing Park (0.16.0, docs/snow-tubing.md; owner decisions 2026-12-22): 4 x 8, three groomed lanes down the fall line (the booth and runout at the low +z end, rotate with R) and a built-in carpet back up. Level 2, $9,500, $12 for three laps; several parks share demand.
  b('tubingPark', 'Snow Tubing Park', 'recreation', 4, 8, 9500, 28, { access: 'path', altAccess: ['road'], placeTip: 'Place the park down a gentle snowy slope with the booth at the bottom (rotate with R) and a footpath beside it: tubes slide down three lanes, the carpet brings them back', site: { maxSlope: 4, slopeKind: 'gentleSlope', autoFlatten: 'never', fallLine: { riseMin: TUBING.riseMin, riseMax: TUBING.riseMax }, slopeMessage: 'Needs a gentle snowy slope' } }, { needs: ['snow'], staff: 2, capacity: TUBING.capacity }),
  // Ski Museum (0.18.0, docs/ski-museum.md; owner decisions 2026-12-23): a quiet indoor visit, open all year, busier on bad-weather days. Level 3, $12,000, $8 a visit; several copies share the guests. Optional: no goal or Advisor build action requires it.
  b('skiMuseum', 'Ski Museum', 'recreation', 3, 3, 12000, 22, { access: 'path', altAccess: ['road'], pisteRule: 'forbid', site: { maxSlope: 2, slopeKind: 'flat', autoFlatten: 'optional', onWater: 'never' }, placeTip: 'Place the museum in the village beside a footpath or a road: an indoor visit that fills up on stormy days' }, { staff: 1, capacity: MUSEUM.capacity }),
  // Cheese Dairy (0.18.0, docs/cheese-dairy.md; owner decisions 2026-12-23): a dairy with a shop counter on a road, open all year, $11 a basket. Next to an Alpine Farm it sells farm cheese in summer. Level 2, $8,500; several copies share the guests.
  b('cheeseDairy', 'Cheese Dairy', 'services', 4, 3, 8500, 24, { access: 'road', altAccess: ['path'], pisteRule: 'forbid', site: { maxSlope: 2, slopeKind: 'flat', autoFlatten: 'optional', onWater: 'never' }, placeTip: 'A dairy with a shop counter beside a road. Near an Alpine Farm it sells farm cheese in summer' }, { staff: 2, capacity: DAIRY.capacity }),
  // Grass Strip (owner decision: a cheap airfield, NOT the Altiport): a flat mown strip with a windsock, the plane's base for the Skydive Centre.
  b('grassStrip', 'Grass Strip', 'transport', 7, 2, 6000, 10, { access: 'road', altAccess: ['path'], maxCount: 1, site: { maxSlope: 2, slopeMessage: 'The strip must be flat' }, placeTip: 'Place the grass strip on flat ground beside a road or a footpath: the jump plane takes off from it' }, {}),
  // Skydive Centre: office + hangar beside the strip; daytime jumps in clear weather ($95 a jump). Needs the Grass Strip.
  b('skydiveCentre', 'Skydive Centre', 'recreation', 3, 2, 7000, 25, { access: 'road', altAccess: ['path'], placeTip: 'Place the skydive centre beside a road or footpath, near the grass strip' }, { requires: ['grassStrip'], staff: 2, capacity: 4 }),
  // Launch Ramp (hang gliding / paragliding): high ground, reached by a trail, footpath or piste edge; flights end on a Landing Field in the valley.
  b('launchRamp', 'Launch Ramp', 'recreation', 2, 2, 3500, 8, { access: 'trail', altAccess: ['path', 'pisteEdge'], pisteRule: 'edge', site: { maxSlope: 3, slopeKind: 'any', autoFlatten: 'optional', allowRock: true, minAltitude: 14 }, placeTip: 'Place the launch ramp on high ground beside a trail, a footpath or a piste; flights need a Landing Field lower down' }, { staff: 1, capacity: 4 }),
  b('landingField', 'Landing Field', 'recreation', 4, 4, 1500, 3, { access: 'path', altAccess: ['road'], placeTip: 'Place the landing field on flat ground in the valley, within 45 tiles of a launch ramp' }, {}),
  // Sled runs + alpine coaster (Phase 7 M7.3, docs/sled-runs.md): rental hut / station at the end of a painted run (Layer.Sled / Layer.Coaster, a tour base in config/tours.ts). Sleds: winter, needs snow; coaster: summer.
  b('sledRental', 'Sled Rental', 'recreation', 3, 2, 4200, 14, { access: 'path', altAccess: ['road'], site: { maxSlope: 2, slopeKind: 'any', autoFlatten: 'default' }, placeTip: 'Place the hut at the foot of a gentle slope beside a footpath, then paint the sled run from it' }, { needs: ['snow'], staff: 1, capacity: 8 }),
  b('alpineCoaster', 'Alpine Coaster', 'recreation', 4, 3, 38000, 60, { access: 'road', altAccess: ['path'], site: { maxSlope: 2, slopeKind: 'any', autoFlatten: 'default' }, placeTip: 'Place the station beside a road or footpath, then lay the coaster rail from it down a slope' }, { staff: 2, capacity: 12 }),
  b('ticketOffice', 'Ticket Office', 'services', 2, 2, 2000, 10, { access: 'path' }, { staff: 1 }),
].map((d) => [d.id, d]));
