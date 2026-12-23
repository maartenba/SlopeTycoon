import { BUILDINGS, type BuildingDef } from '@/config/buildings';
import { LIFTS, nominalThroughput, type LiftKind } from '@/config/lifts';
import { describeRules } from '@/sim/PlacementRules';
import type { SeasonId } from '@/core/events';
import { usableFrom, type SeasonTag } from './seasonOrder';
import { BRIDGES, type BridgeKind } from '@/config/bridges';

/** Sub-tabs of the Buildings drawer. */
export type BuildingTab = 'services' | 'kids' | 'safety' | 'recreation' | 'transport' | 'utilities' | 'energy';
export const BUILDING_TABS: ReadonlyArray<{ id: BuildingTab; label: string; icon: string }> = [
  { id: 'services', label: 'Services', icon: '🍽️' },
  { id: 'kids', label: 'Ski School & Kids', icon: '🎿' },
  { id: 'safety', label: 'Safety & Ops', icon: '⛑️' },
  { id: 'recreation', label: 'Recreation', icon: '🎡' },
  { id: 'transport', label: 'Transport Hubs', icon: '🚉' },
  { id: 'utilities', label: 'Utilities', icon: '💧' },
  { id: 'energy', label: 'Energy', icon: '⚡' },
];

const CATEGORY_TAB: Record<string, BuildingTab> = {
  core: 'services', services: 'services', lodging: 'services',
  kids: 'kids', safety: 'safety', operations: 'safety',
  recreation: 'recreation', water: 'recreation',
  transport: 'transport', snow: 'utilities', misc: 'utilities', energy: 'energy',
};
/** Per-id overrides of the category mapping (kept minimal). */
const ID_TAB: Record<string, BuildingTab> = { parking: 'transport', shuttleDepot: 'transport', campground: 'recreation' };

/** Every catalog id maps to exactly one tab (override, else its category, else utilities). */
export function buildingTab(def: Pick<BuildingDef, 'id' | 'category'>): BuildingTab {
  return ID_TAB[def.id] ?? CATEGORY_TAB[def.category] ?? 'utilities';
}
export function buildingsInTab(tab: BuildingTab): BuildingDef[] {
  return Object.values(BUILDINGS).filter((d) => buildingTab(d) === tab);
}

import { LIFT_FALLBACK_ICONS } from './liftIcons';
export const BUILDING_ICONS: Record<string, string> = {
  mountainHut: '🏔️', apresBar: '🍻', baseLodge: '🏠', lodge: '🍲', cafe: '☕', shop: '🛍️', rental: '🎿', chalet: '🏡', apartment: '🏢', ticketOffice: '🎫', toilets: '🚻', quadBase: '🏍️', sleighStable: '🐴', snowshoeHut: '🥾', snowscooterBase: '🛷', sledRental: '⛄', alpineCoaster: '🎢', crag: '🧗', raftingBase: '🛶', canyoningBase: '🪢', parking: '🅿️',
  skiSchoolHQ: '🏫', magicCarpet: '🧒', kidsGround: '⛷️', playground: '🛝', patrolHub: '⛑️', rangerStation: '🐻', firstAid: '🩹', medicalCentre: '🏥', helipad: '🚁',
  groomerGarage: '🚜', liftWorkshop: '🛠️', snowcatOutpost: '🛻', warningSign: '⚠️', iceRink: '⛸️', heatedTerrace: '🔥', stuntPark: '🏂', adventurePark: '🧗',
  alpineFarm: '🐄', boatRental: '🚣', beach: '🏖️', trainStation: '🚆', altiport: '🛩️', shuttleDepot: '🚌', reservoir: '💧', snowCannon: '❄️',
  smallHotel: '🏨', luxuryHotel: '🏩', coffeeStand: '🥤', schirmbar: '🍹', pizzeria: '🍕', bakery: '🥐', touristOffice: 'ℹ️', chapel: '⛪', spa: '♨️', tubingPark: '🛟', skiMuseum: '🎿', cheeseDairy: '🧀', startHut: '🚩', halfpipe: '🏂', timingHut: '⏱️', grassStrip: '🛩️', skydiveCentre: '🪂', launchRamp: '🪁', landingField: '🛬', campground: '⛺', pettingZoo: '🐐', viewpoint: '🔭', treehouse: '🌳', tackleHut: '🎣', fishingPier: '🪝', solarArray: '☀️', solarPlant: '🔆', windTurbine: '🌬️', smallHydro: '💦', biomassHeating: '🪵', treeNursery: '🌱', recyclingCentre: '♻️', ecoCentre: '🌿',
};
export const LIFT_ICONS: Record<LiftKind, string> = LIFT_FALLBACK_ICONS;

const DESCRIPTIONS: Record<string, string> = {
  baseLodge: 'Resort core: tickets, lockers and the heart of the village.',
  lodge: 'Restaurant and lounge; feeds hungry skiers.',
  cafe: 'Quick coffee and snacks.',
  shop: 'Gear, souvenirs and sunscreen.',
  rental: 'Rent skis, boards and bikes.',
  chalet: 'Small guest lodging.',
  apartment: 'Large lodging block for many guests.',
  ticketOffice: 'Sells lift passes away from the lodge.',
  toilets: 'Free toilets. Guests who need one walk to the nearest; busy pistes and the village want one in reach.',
  parking: 'Car park for day visitors.',
  skiSchoolHQ: 'Lessons for beginners. Unlocks kids facilities.',
  magicCarpet: 'Gentle conveyor for first-timers.',
  kidsGround: 'Snow play area for children.',
  playground: 'Snow-free play area for children.',
  patrolHub: 'Ski patrol base. Unlocks first aid and helipad.',
  rangerStation: 'Wildlife management: rangers haze or relocate bears that scare guests, bear-proof bins. Works best near trails.',
  firstAid: 'Treats injured guests within its radius.',
  medicalCentre: 'Treats minor and major injuries on site across a wide area. Needs a Patrol Hub.',
  helipad: 'Air rescue for remote accidents.',
  groomerGarage: 'Houses piste groomers.',
  liftWorkshop: 'Crews for lift repairs and inspections: faster, cheaper fixes than a contractor.',
  snowcatOutpost: 'Extends grooming coverage.',
  warningSign: 'Warns skiers of hazards nearby.',
  iceRink: 'Skating when it is cold.',
  heatedTerrace: 'Warm outdoor seating.',
  stuntPark: 'Jumps and rails on snow.',
  adventurePark: 'Summer ropes course and zip-lines.',
  crag: 'Summer rock climbing at the foot of a natural rock face (needs steep bare rock within 3 tiles). Guided climbs; a rare twisted ankle brings out the patrol.',
  raftingBase: 'Summer guided raft runs downstream on a river or stream with brisk flow (3 tiles from the base). Rapids thrill the guests; the water runs low in late summer and freezes in winter. Quiet: neutral for sustainability.',
  canyoningBase: 'Summer guided descents of a steep stream through rock: abseils and water slides. Needs a steep drop and rock walls within 3 tiles of the base.',
  sleighStable: 'Winter only: a horse-drawn sleigh with six seats rides out and back along the road or footpath next to it. Quiet; couples, families and seniors love it. Closes in storms.',
  snowshoeHut: 'Winter only: guided snowshoe walks (8 guests) along the hiking trail touching the hut. Quiet and cheap. Cancelled in storms and when the snow is unstable on the route.',
  sledRental: 'Winter only: a toboggan run for everybody. Paint a gentle downhill Sled run from the hut (Recreation > Sled run); eight sleds leave every hour. A lift that carries sleds halves the ride. Families, couples and school groups love it; not on steep ground.',
  alpineCoaster: 'Summer only: a steel-rail alpine coaster. Lay the Coaster rail down a slope from the station; two-seat cars on a brake. A dearer ticket and a dearer build; closes in the wind.',
  snowscooterBase: 'Winter only: guided snowscooter tours (6 scooters) on a road, footpath or hiking trail next to it, never on a piste. Loud: scares wildlife and costs a little sustainability.',
  quadBase: 'Summer guided quad rides along the roads and footpaths next to it. Loud: scares wildlife and costs a little sustainability.',
  alpineFarm: 'Cows, sheep and goats graze the alpine pastures in summer; the farm shop attracts families; restaurants near farms earn more.',
  tackleHut: 'Anglers\' base: rents rods ($8), sells day tickets and bait. Fishes every lake, pond or river within 20 tiles; set Catch & release or Keep. Place it within 3 tiles of water beside a path.',
  fishingPier: 'A jetty with four fishing places for the tackle huts in reach. Needs a Tackle & Bait Hut first; sits on a lake or pond shore.',
  smallHotel: '40 rooms over a lobby restaurant, open all year: standard prices and a steady stream of guests. Needs a road. Unlocks at level 3.',
  luxuryHotel: '30 suites and a heated outdoor pool that steams in the cold. VIPs and couples book it first; the pool heating costs energy that solar, wind and hydro can offset. Needs a road. Unlocks at level 4.',
  pizzeria: 'Wood-oven pizza for families and budget guests: a real meal at $9, 20 places, open into the evening. Cheaper and smaller than the Lodge, so it adds to it instead of replacing it. Needs a road or a footpath.',
  bakery: 'Rolls and coffee from 06:00 to 12:00. Guests grab breakfast on the way; lodgings within 9 tiles get a small Facilities bonus. Needs a footpath or a road.',
  touristOffice: 'One per resort: maps, tips and a friendly desk. Always +6% arrivals while it is open. Needs a road or a footpath.',
  startHut: 'The starting hut of a race course: a gate, a bench and a rack of skis, beside the top of a red or black run or bike trail. Mark the run as a race course (a trail becomes a downhill course) and racers or downhillers come to train.',
  halfpipe: 'A snow halfpipe beside a snow park run (mark the run as a snow park first). Freestylers on that park drop in for a few extra tricks and pay a little more; the snowcat shapes it with the park. Winter only.',
  timingHut: 'The finish of a race course: a timing hut with a board beside the foot of a red or black run or bike trail. Racers and downhillers pay a small course fee; the board shows the best time of the day.',
  skiMuseum: 'A small timber museum of old skis, sleds and photographs. A quiet indoor visit for $8, open all year and busier on stormy days, and a few more guests arrive on a rainy day. Seniors, school classes and families like it. Several museums share the same guests.',
  cheeseDairy: 'A dairy with a shop counter on a road: a basket of cheese for $11, open all year, busier on bad-weather days. Next to an Alpine Farm it sells farm cheese in summer, and better still at the Almabtrieb. Several dairies share the same guests.',
  tubingPark: 'A winter family venue: three groomed lanes down a gentle snowy slope and a built-in carpet back up. $12 for three laps, daylight only. It needs snow on the lanes and closes in storms, heavy snow, rain, high wind, fog and a thaw. Families, kids and couples love it, seniors only watch. Several parks share the same guests.',
  spa: 'A timber bath house with a steaming outdoor pool, open all year and busiest on cold winter evenings: $22 a visit, 24 places. Seniors, couples and VIPs love it. The heating costs energy that solar, wind and hydro can offset. Within 3 tiles of a spring it becomes a Hot Spring Spa: cheaper to heat, a little more popular, and the water turns mineral green. Several spas share the same guests, so a second one earns less than the first.',
  chapel: 'A small whitewashed mountain chapel, one per resort. A touch of village charm for the rating, and now and then (most often on a summer Saturday) a wedding: the bell rings, the party stays two hours, then celebrates at a lodge nearby. Needs level ground beside a footpath or a road.',
  grassStrip: 'A cheap mown airfield with a windsock (not the Altiport). The jump plane of the Skydive Centre takes off from it; one per resort, flat ground, a road or a footpath.',
  skydiveCentre: 'Tandem jumps for $95: adventure seekers and VIPs love them. Needs the Grass Strip. Daylight and clear weather only; fog, wind, rain and snow close it.',
  launchRamp: 'Hang gliding and paragliding from high ground: a trail, footpath or piste edge leads up. Needs a Landing Field lower down within 45 tiles. Daylight and clear weather only.',
  landingField: 'A flat meadow in the valley where the gliders touch down. Pairs with every Launch Ramp within 45 tiles that stands at least 3 units higher.',
  coffeeStand: 'A tiny kiosk for a quick coffee and a bite, beside a piste, a footpath or a trail. Cheap, open all year; food only (toilets are the comfort fix).',
  schirmbar: 'A domed umbrella bar on the slope, winter only. No road, path or power: put it beside a piste or a lift station and skiers stop for a drink on the way down, with apres-ski music nearby. It opens in good weather only (storms, heavy snow, rain, fog and high wind close it) and you can close it yourself. The banner carries your resort name.',
  campground: 'Summer only: 16 tent and caravan pitches around a campfire. Cheap nights for budget and adventure guests; toilets nearby make a better evening. Reached by a footpath or hiking trail.',
  pettingZoo: 'Summer family attraction: goats, sheep, rabbits and a donkey in a fenced pen. Small entry ticket; closed in snow. Needs a footpath.',
  viewpoint: 'A timber platform with a railing and a telescope. Hikers walk to it for the view (best on a ridge or high ground), stop for a look and leave happier; it is a spot in Photo mode. Beside a hiking trail, a footpath or a piste.',
  treehouse: 'A wooden house up in the trees with a rope bridge. Needs forest around it (6 trees within 3 tiles) and keeps them. A hiker and family favourite with a view; reached by a hiking trail or footpath.',
  mountainHut: 'Mid-mountain café: hot drinks and soup beside a piste (or on a path or trail). Reached from the piste edge, so guests stop mid-descent.',
  apresBar: 'Cosy bar with a terrace: the winter evening crowd (16:00-22:00) gathers here. Needs a road or a footpath.',
  boatRental: 'Summer lake boats; must touch a lake.',
  beach: 'Summer lakeside beach; must touch a lake.',
  trainStation: 'Brings guests by rail.',
  altiport: 'Short runway for small aircraft.',
  shuttleDepot: 'Runs buses to distant buildings.',
  reservoir: 'Water storage for snowmaking.',
  snowCannon: 'Makes snow in cold weather; needs water.',
  solarArray: 'Ground-mounted solar field: cuts the energy bill by day, less in winter snow and cloud. Output is capped at 60% of the resort demand.',
  solarPlant: 'Big solar plant (about 4x an array) for large resorts. Same 60% cap: more panels cannot make energy free.',
  windTurbine: 'Exposed high ground only. Spins in the wind, shuts down in storms. Small landscape cost to the scenery.',
  smallHydro: 'Run-of-river turbine on a stream bank: steady day and night, strongest in spring melt, trickle in winter.',
  biomassHeating: 'Burns timber from the trees you clear plus forestry residue: a small offset on the energy bill.',
  treeNursery: 'Raises saplings: replanting costs 40% less and replants count against the forest you cleared.',
  recyclingCentre: 'Sorts waste and composts: a small bonus to the Sustainability score.',
  ecoCentre: 'Visitor and education centre. Opens the Eco programme: policies that raise the Sustainability score by a lot, with running costs.',
};
export const BUILDING_DESCRIPTIONS: Readonly<Record<string, string>> = DESCRIPTIONS;
export const LIFT_DESCRIPTIONS: Record<LiftKind, string> = {
  tbar: 'Cheap drag lift for short, gentle slopes.',
  chair2: 'Slow fixed-grip double chair: cheap, short lines.',
  chair4: 'Workhorse fixed-grip quad; carries bikes in summer.',
  chair4d: 'Detachable quad: faster line, gentle loading.',
  chair6: 'Detachable six-pack: high capacity, quick and comfortable.',
  chair6d: 'High-speed six-seat: more riders per chair than a quad, a longer loading cycle. Mid-stations allowed.',
  chair6b: 'Six-pack with a weather bubble: comfortable, copes with wind.',
  chair8b: 'Eight-seat bubble chair: top chairlift capacity.',
  gondola6: 'Fast enclosed 6-person cabins, long runs, wind tolerant.',
  gondola10: 'Large 10-person cabins: high capacity, very comfortable.',
  cablecar: 'Huge cabins across steep terrain.',
  funicular: 'Rail-borne lift for moderate slopes.',
};

const BRIDGE_OF_KEY: Partial<Record<string, BridgeKind>> = { path: 'footbridge', road: 'roadBridge', hike: 'hikeBridge', mtb: 'mtbBridge' };
export interface NetworkItem { key: 'path' | 'road' | 'rail' | 'ski' | 'mtb' | 'hike' | 'backcountry' | 'sled' | 'coaster'; name: string; icon: string; costPerTile: number; desc: string; group: 'paths' | 'pistes' }
export const NETWORK_ITEMS: NetworkItem[] = [
  { key: 'path', name: 'Footpath', icon: '🚶', costPerTile: 20, desc: 'Walkway connecting buildings to the village.', group: 'paths' },
  { key: 'road', name: 'Road', icon: '🛣️', costPerTile: 60, desc: 'Road for buses and cars. Connects to the road entry.', group: 'paths' },
  { key: 'rail', name: 'Rail', icon: '🚂', costPerTile: 100, desc: 'Railway line from the rail entry.', group: 'paths' },
  { key: 'ski', name: 'Ski piste', icon: '⛷️', costPerTile: 0, desc: 'Paint skiable runs. Difficulty follows slope unless overridden.', group: 'pistes' },
  { key: 'mtb', name: 'MTB trail', icon: '🚵', costPerTile: 0, desc: 'Summer mountain-bike trail.', group: 'pistes' },
  { key: 'hike', name: 'Hiking trail', icon: '🥾', costPerTile: 0, desc: 'Summer hiking trail.', group: 'pistes' },
  { key: 'backcountry', name: 'Backcountry route', icon: '🚩', costPerTile: 15, desc: 'Winter ski-touring and off-piste route, marked with flag poles. Closes by itself at avalanche danger 4.', group: 'pistes' },
  { key: 'sled', name: 'Sled run', icon: '🛷', costPerTile: 22, desc: 'Winter toboggan run (Rodelbahn): a narrow, gentle downhill track from a Sled Rental hut. Not too steep, not flat.', group: 'pistes' },
  { key: 'coaster', name: 'Alpine coaster', icon: '🎢', costPerTile: 85, desc: 'Summer steel-rail coaster track from an Alpine Coaster station. Steeper ground is fine, the cars brake.', group: 'pistes' },
];

/** Placement-rule lines: PlacementRules.describeRules (rules audit); catalog-derived fallback if it yields nothing. */
export function ruleLines(typeId: string): string[] {
  const out = describeRules(typeId);
  return out.length ? out : catalogRules(typeId);
}

export function catalogRules(typeId: string): string[] {
  const d = BUILDINGS[typeId];
  if (!d) return [];
  const out: string[] = [];
  out.push(d.needsFlat ? 'Needs flat ground (or auto-flatten)' : 'Tolerates uneven ground');
  if (d.lakeAdjacent) out.push('Must touch a lake');
  if (d.streamAdjacent) out.push('Must touch a stream');
  else if (d.allowOnWater === false) out.push('Not on water');
  if (d.waterSource) out.push('Needs a Reservoir or lake nearby');
  if (d.shuttleDependent) out.push('Needs a shuttle depot or to be within walking distance of the lodge');
  if (d.minAltitude !== undefined) out.push(`Altitude ≥ ${d.minAltitude}`);
  if (d.maxAltitude !== undefined) out.push(`Altitude ≤ ${d.maxAltitude}`);
  const need: Record<string, string> = { snow: 'Works on snow', snowFree: 'Needs snow-free ground', cold: 'Cold season only', warm: 'Warm season only' };
  for (const n of d.needs ?? []) out.push(need[n] ?? n);
  if (d.serviceRadius) out.push(`Service radius ${d.serviceRadius} tiles`);
  return out;
}

export interface InfoModel {
  id: string;
  title: string;
  desc: string;
  icon: string;
  /** [label, value] pairs: cost, upkeep, footprint... */
  stats: Array<[string, string]>;
  reqs: Array<{ text: string; ok: boolean }>;
  rules: string[];
  /** Career level lock ('Unlocks at level 4: Alpine destination'): shown right under the title (M5.3), so it is never scrolled out of the popover. */
  note?: string;
}

const LEVEL_NOTE = /^Unlocks at level \d/;
const money = (n: number): string => '$' + Math.round(n).toLocaleString('en-US');

/** Season relevance of lifts (winter-only drag lifts vs bike-capable chairs/gondolas) and network tools (pistes winter, MTB/hiking summer). */
export const liftSeason = (k: LiftKind): SeasonTag => (LIFTS[k].carriesBikes ? 'all' : 'winter');
export const networkSeason = (key: NetworkItem['key']): SeasonTag => (key === 'ski' || key === 'backcountry' || key === 'sled' ? 'winter' : key === 'mtb' || key === 'hike' || key === 'coaster' ? 'summer' : 'all');
/** 'Mostly used from summer on' hint line for an off-season item; null when usable now. */
export function seasonHint(tag: SeasonTag, season: SeasonId | undefined): string | null {
  const u = season ? usableFrom(tag, season) : null;
  return u ? `Mostly used from ${u} on; you can build it any time` : null;
}

/** One-line note for the Pistes & Trails drawer: trails and pistes can always be built (plan ahead); they are only used in their season. null = nothing to say. */
export function trailSeasonNote(season: SeasonId | undefined): string | null {
  if (season === 'winter') return 'Trails can be built any time; bikers and hikers use them once the snow is gone.';
  if (season === 'summer') return 'Ski pistes can be painted any time, even on bare ground; they open for skiers once there is snow.';
  return null;
}

export interface BuildingInfoCtx {
  /** Lock reasons from Dependencies.canPlace (empty = unlocked). */
  locked(type: string): string[];
  cost(type: string): number;
  multiplier(): number;
  season?: SeasonId;
}
export function buildingInfo(id: string, ctx: BuildingInfoCtx): InfoModel | null {
  const d = BUILDINGS[id];
  if (!d) return null;
  const lock = ctx.locked(id);
  const m = ctx.multiplier();
  const cost = ctx.cost(id);
  const reqs = d.requires.map((r) => ({ text: BUILDINGS[r]?.name ?? r, ok: !lock.some((l) => l.includes(BUILDINGS[r]?.name ?? r)) }));
  for (const l of lock) if (!reqs.some((r) => l.includes(r.text))) reqs.push({ text: l, ok: false });
  const costTxt = m !== 1 ? `${money(cost)} (was ${money(d.cost)}, ${m < 1 ? `season −${Math.round((1 - m) * 100)}%` : `season +${Math.round((m - 1) * 100)}%`})` : money(cost);
  return {
    id, title: d.name, desc: DESCRIPTIONS[id] ?? '', icon: BUILDING_ICONS[id] ?? d.name.charAt(0),
    stats: [['Cost', costTxt], ['Upkeep', `${money(d.upkeep)}/day`], ['Footprint', `${d.w}×${d.h}`], ...(d.staff ? [['Staff', String(d.staff)] as [string, string]] : []), ...(d.capacity ? [['Capacity', String(d.capacity)] as [string, string]] : [])],
    note: lock.find((l) => LEVEL_NOTE.test(l)), reqs: reqs.filter((r) => !LEVEL_NOTE.test(r.text)), rules: [...(seasonHint(d.season, ctx.season) ? [seasonHint(d.season, ctx.season)!] : []), ...ruleLines(id)],
  };
}
export function liftInfo(kind: LiftKind, costPer100m: number, season?: SeasonId, lock: readonly string[] = []): InfoModel {
  const d = LIFTS[kind];
  return {
    id: kind, title: d.name, desc: LIFT_DESCRIPTIONS[kind], icon: LIFT_ICONS[kind],
    stats: [['Cost', `${money(costPer100m)} / 100 m`], ['Max length', `${d.maxLength} tiles`], ['Max gradient', `${Math.round(d.maxGradient * 100)}%`], ['Speed', `${d.speed} tiles/s`], ['Capacity', `${d.capacityPerCarrier}/carrier`],
      ...(d.reversible ? [] : [['Throughput', `≈${Math.round(nominalThroughput(d, 40))}/h (40-tile line)`] as [string, string]]), ['Stations', `${money(d.stationCost)} each`], ['Energy', `${money(d.energyPerHour)}/h running`],
      ['Comfort', `${Math.round(d.comfort * 100)}%`], ['Wind limit', `${Math.round(d.windTolerance * 100)}%`], ['Grips', d.detachable ? 'detachable' : 'fixed'], ['Bubble', d.bubble ? 'yes' : 'no'], ['Bikes', d.carriesBikes ? 'yes' : 'no'], ['Sleds', d.carriesSleds ? 'yes' : 'no']],
    note: lock.find((l) => LEVEL_NOTE.test(l)), reqs: lock.filter((l) => !LEVEL_NOTE.test(l)).map((text) => ({ text, ok: false })), rules: [...(seasonHint(liftSeason(kind), season) ? [seasonHint(liftSeason(kind), season)!] : []), 'Click bottom station, then top station', 'Stations need flat ground (or auto-flatten)'],
  };
}
export function networkInfo(it: NetworkItem, pisteCost: number, season?: SeasonId, lock?: string | null): InfoModel {
  const c = it.costPerTile || pisteCost, h = seasonHint(networkSeason(it.key), season);
  const bk = BRIDGE_OF_KEY[it.key], sp = bk ? BRIDGES[bk] : null;
  const stats: Array<[string, string]> = [['Cost', `${money(c)}/tile`]];
  if (sp) stats.push(['Over water', `${sp.label} ${money(sp.costPerTile)}/tile, max ${sp.maxSpan}`]);
  const rules = [...(h ? [h] : []), ...(it.key === 'path' || it.key === 'road' || it.key === 'rail' ? ['Drag to draw; R flips the L-corner'] : ['Drag to paint with the brush'])];
  if (sp) rules.push(`Drag across water${it.key === 'path' || it.key === 'road' ? ' or a gap' : ''}: a ${sp.label.toLowerCase()} is built for you`);
  if (it.key === 'sled' || it.key === 'coaster') {
    return { id: it.key, title: it.name, desc: it.desc, icon: it.icon, stats: [...stats, ['Rides from', it.key === 'sled' ? 'Sled Rental' : 'Alpine Coaster station']], reqs: [], rules: [...(h ? [h] : []), 'Start next to the hut / station, a footpath, a lift station or an existing run', it.key === 'sled' ? `Gentle downhill only: up to a red gradient, never flat (Too steep for sleds)` : 'Steeper ground is fine, but not a cliff', 'Not on water or buildings; a lift that carries sleds beside both ends halves the ride'] };
  }
  if (it.key === 'backcountry') {
    return { id: it.key, title: it.name, desc: it.desc, icon: it.icon, stats, reqs: [], note: lock && LEVEL_NOTE.test(lock) ? lock : undefined, rules: [...(h ? [h] : []), 'Start next to a lift top, a hut, a piste end or a hiking trail', 'Not on water or buildings', 'Avalanche danger 1-5 from the snowpack: closed at 4 and 5 (you can override, at your own risk)', 'Patrol cover lowers the danger and the risk'] };
  }
  if (it.key !== 'ski' && it.key !== 'rail') rules.push(it.key === 'road' ? 'Crosses rails at a level crossing' : 'Crosses rails: level crossing or bridge (Cross rails)');
  return { id: it.key, title: it.name, desc: it.desc, icon: it.icon, stats, reqs: [], rules };
}

/** Auto-flatten tooltip. */
export const AUTO_FLATTEN_TIP = 'Level the ground under the footprint automatically. You pay for the terraforming on top of the build cost; the exact flatten cost is shown on the ghost when known. Shortcut: F';
