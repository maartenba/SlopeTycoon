import type { SeasonId, WeatherKind } from '../core/events';
import { ICE_FISHING } from './balance';

/**
 * Guest-type framework (Phase 6, Task 9; docs/guest-types.md).
 *
 * The six CORE types (solo, couple, family, vip, budget, adventure; indices 0..5) keep their hand-tuned tables in Spawner / Marketing / the attraction
 * specs and are untouched. EXTRA types (index 6+) are plain data rows in `GUEST_TYPE_DEFS`: season shares, a minimum resort level, required buildings,
 * a weather response, an appeal profile (by attraction kind or id, falling back to a core column), a marketing segment, group / budget / overnight
 * numbers and look hooks (top colour, gear, outfit). The list is EMPTY by default and the spawner always runs the v2 path (`Spawner.typesV2`, on in `createSim`), so an empty list is a no-op until a milestone adds a type (then re-record goldens).
 *
 * Config module: no sim / render imports (only event id types).
 */
export const CORE_TYPE_NAMES = ['solo', 'couple', 'family', 'vip', 'budget', 'adventure'] as const;
export type CoreTypeName = (typeof CORE_TYPE_NAMES)[number];
export const CORE_TYPE_COUNT = CORE_TYPE_NAMES.length;

/** Gear a type uses on snow: `ski` / `board` override the per-guest ~30 % boarder cosmetic; undefined keeps it. */
export type TypeGear = 'ski' | 'board';
export interface TypeLook {
  /** Cloth-palette index (0..15) favoured for the top (about half of the guests wear it, like the core types). */
  top?: number;
  /** Share (0..1) of the type's guests wearing `top` (default 0.45, like the core types); the rest wear random colours. Small niche types use a higher share so they read in a crowd. */
  topShare?: number;
  /** Legend / impostor colour (hex). Defaults to the fallback core type colour. */
  colour?: number;
  /** Snow gear override. */
  gear?: TypeGear;
  /** Forced outfit regardless of season (0 warm, 1 summer, 2 swim); undefined = by season / state. */
  outfit?: number;
  /** Always a helmet (any season): mountain bikers. */
  helmet?: boolean;
  /** Head-wear forced for the type (HairStyle value); anglers favour caps / sun hats. */
  hat?: number;
  /** Age class forced for `ageShare` (default 1) of the type's guests (Age value, 3 = senior: grey / white hair). Kids of a school group stay children (the family system says so). */
  age?: number;
  ageShare?: number;
  /** No helmet in winter (hair, beanie or hat instead): seniors, so the grey / white hair reads. */
  noHelmet?: boolean;
  /** Share (0..1) of the type's guests in a beanie instead of a helmet in winter (snowboarders). */
  beanie?: number;
  /** Always carries a backpack (ski tourers: skins, shovel, probe). */
  pack?: boolean;
}

/** Per-type need multipliers (Phase 6 Task 29; Needs.tickNeeds). Core types and omitted keys = 1, bit for bit. */
export interface TypeNeeds {
  /** Fatigue growth multiplier (seniors tire quickly). */
  fatigue?: number;
  /** Comfort-need urge growth multiplier (seniors need the toilet more often). */
  urge?: number;
}

export interface GuestTypeDef {
  /** Stable key (saved nowhere: the SoA stores the index = CORE_TYPE_COUNT + position in the list). Lower-case. */
  id: string;
  /** Singular label for inspectors / legends. */
  label: string;
  /** Relative arrival weight per season, in the same units as `TYPE_MIX` (core weights sum to 1). Missing / 0 = never that season. */
  seasons: Partial<Record<SeasonId, number>>;
  /** Minimum resort level (Career); Sandbox / open games count as max. */
  minLevel: number;
  /** The type appears only while at least one of these building ids is placed and active (any-of). Omitted = no requirement. */
  requires?: readonly string[];
  /** Core type whose behaviour and appeal column it inherits where nothing more specific is given (`coreOf`). */
  fallback: CoreTypeName;
  /** Marketing segment: campaigns, price elasticity and the arrival log treat the type like this core type. Defaults to `fallback`. */
  segment?: CoreTypeName;
  /** Arrival multiplier by weather kind (default 1). */
  weather?: Partial<Record<WeatherKind, number>>;
  /** Appeal 0..1.5 per attraction kind (`AttractionSpec.kind`) or building id; wins over the fallback column. */
  appeal?: Readonly<Record<string, number>>;
  group?: readonly [number, number];
  budget?: readonly [number, number];
  /** Probability of staying overnight when lodging is free. */
  overnight?: number;
  /** Skill distribution [beginner, intermediate, advanced, expert] (sums to 1); omitted = the fallback type's. */
  skill?: readonly [number, number, number, number];
  look?: TypeLook;
  /** Activity preference in percent [hike, bike]; the rest skis. Omitted = the fallback type's (`prefFor`). */
  pref?: readonly [number, number];
  /** Calendar gate evaluated on top of the season share (weekdays only, low season ...). Absent = no restriction. Needs the calendar fields of `ActiveCtx`; a context without them fails the gate. */
  when?: (c: ActiveCtx) => boolean;
  /** Arrival weight multiplier on weekdays (Mon-Fri) / weekend days (default 1). */
  dayMult?: { weekday?: number; weekend?: number };
  /** `requires` for one season only (replaces `requires` in that season): a school group needs a snow kids venue in winter, a summer one in summer. */
  requiresIn?: Partial<Record<SeasonId, readonly string[]>>;
  /** Need multipliers (fatigue, urge). */
  needs?: TypeNeeds;
  /** Highest skill the type ever reaches (0..3). Seniors stop at intermediate: they take green / blue / red pistes, never black. */
  maxSkill?: number;
  /** Multiplier on the hiking-goal bonus of viewpoints (default 1). */
  viewBonus?: number;
  /** Building ids this type picks for a meal when one is open (falls back to every venue); seniors take the terrace / the café. */
  foodPrefer?: readonly string[];
  /** Extra score of the 'eat' goal (a coffee and cake stop even without hunger). */
  eatBonus?: number;
  /** Arrives as a supervised kids group: `adults` adult(s) (the lowest ids) and the rest children, handled by the Families system (school groups). */
  kidGroup?: { adults: number };
  /**
   * Snowboarder (Phase 6 Task 33): the type is CARVED OUT of the core draw instead of added on top, so the arrival volume does not change. In the listed seasons a core arrival
   * of one of the `from` types becomes this type with probability `share[season]` (a stateless hash stream, nothing saved; `level` / `requires` / `when` gates and the `types`
   * campaign multiplier apply). `seasons` of such a type stays empty (it adds no weight of its own).
   */
  convert?: { from: readonly CoreTypeName[]; share: Partial<Record<SeasonId, number>> };
  /** Dislikes flat stretches and catwalks (Task 33): happiness lost per run = `flatHit` x the flat share of the run; the lift choice loses `flatPick` x flat share, gains `widePick` x width. */
  flats?: { flatHit: number; flatPick: number; widePick: number };
  /** Ski tourer (Task 34): skins up along a backcountry route (or one lift, then up), never at danger >= `TOURER_MAX_DANGER`. */
  tourer?: boolean;
  /** Photographer (docs/photographers.md): comes for the light, goes to the best viewpoint in the golden hour / on a special-sky day; arrival weight follows `PhotoLight.arrivalMult`. */
  photographer?: boolean;
  /** Racer (0.8.0, docs/race-course.md): trains laps on a race course (the via pick is forced onto it), skis faster, ignores slope stops, leaves after a few laps. */
  racer?: boolean;
  /** Downhiller (0.8.2, docs/race-course.md "Downhill course"): a mountain biker who trains laps on a downhill course (the trail goal is forced onto it), leaves after a few laps. */
  downhiller?: boolean;
  /** Freestyler (0.9.0, docs/snow-park.md): laps the player's snow park (the via pick is forced onto it), throws airs, wears the park, leaves after a few laps. */
  freestyler?: boolean;
}

/**
 * Pseudo building ids a type may list in `requires` (conditions the spawner computes from the world, not placed buildings):
 * `@mtbBikeLift` = a rideable MTB trail AND an open bike-capable lift (Mountain biker).
 * `@fishing` = an open Tackle & bait hut with fishable water (and fish) in reach (Angler).
 */
export const COND_MTB_BIKE_LIFT = '@mtbBikeLift';
export const COND_FISHING = '@fishing';
/** `@backcountryRoute` = at least one open backcountry route with an avalanche danger below `TOURER_MAX_DANGER` (Ski tourer). */
export const COND_BACKCOUNTRY = '@backcountryRoute';
/** A ski tourer never goes out at this danger level or higher, even when the route is open (the override that opens a route does not apply to them). */
export const TOURER_MAX_DANGER = 4;
/** `@sledRun` = an open Sled Rental with a safe run (winter); `@coaster` = an open Alpine Coaster (summer): the Sledder (M7.3, docs/sled-runs.md). */
export const COND_SLED = '@sledRun';
export const COND_COASTER = '@coaster';

/** Type index of the Senior (CORE_TYPE_COUNT + 2) and their pace on foot (0.82 of a normal guest; skiing is not slowed; docs/guest-types.md). */
export const SENIOR_TYPE = 8;
export const SENIOR_WALK = 0.82;
/** Type index of the Racer (CORE_TYPE_COUNT + 8; 0.8.0). */
export const RACER_TYPE = 14;
/** Type index of the Downhiller (0.8.2). */
export const DOWNHILLER_TYPE = 15;
/** Type index of the Freestyler (0.9.0). */
export const FREESTYLER_TYPE = 16;
/** Type index of the Snowboarder (Task 33; they prefer a snow park a little when one is open). */
export const SNOWBOARDER_TYPE = 10;

/**
 * The extra types the game ships, in index order (index = CORE_TYPE_COUNT + position; NEVER reorder, append only).
 * 6 = Mountain biker (Phase 6 Task 25), 7 = Angler (Task 42), 8 = Senior, 9 = School group (Task 29), 10 = Snowboarder (Task 33), 11 = Ski tourer (Task 34), 12 = Sledder (M7.3), 13 = Photographer, 14 = Racer (0.8.0), 15 = Downhiller (0.8.2), 16 = Freestyler (0.9.0).
 */
export const SHIPPED_TYPES: readonly GuestTypeDef[] = [
  {
    id: 'mtb', label: 'Mountain biker', seasons: { summer: 0.18 }, minLevel: 1, requires: [COND_MTB_BIKE_LIFT], fallback: 'adventure', segment: 'adventure',
    weather: { rain: 0.4, storm: 0.1, cloudy: 0.9 },
    // Loves the bike park and the MTB trails (trail goals come from `pref`), rents gear, eats out; ignores snow-only and lodging-heavy things.
    appeal: { adventure: 1.3, rental: 0.9, restaurant: 0.7, bar: 0.8, terrace: 0.7, hike: 0.5, shop: 0.4, kidsGround: 0.1, playground: 0.1, carpet: 0.05, rink: 0.1, stunt: 0.2, beach: 0.5, boats: 0.4 },
    group: [1, 3], budget: [220, 420], overnight: 0.35, skill: [0.05, 0.3, 0.45, 0.2], pref: [5, 88],
    look: { top: 3, topShare: 0.85, colour: 0x9acd32, helmet: true, outfit: 1 },
  },
  {
    // Calm, solo / couple, low spend but steady, long dwell (the hut visit is ~7 game hours). Anchored on a Tackle & bait hut: no open hut with fish = weight 0.
    // Summer is the main season, spring / autumn at half, winter only with ice fishing (frozen lakes and ponds; ICE_FISHING).
    id: 'angler', label: 'Angler', seasons: { summer: 0.1, spring: 0.05, autumn: 0.05, winter: ICE_FISHING ? 0.06 : 0 }, minLevel: 2, requires: [COND_FISHING], fallback: 'solo', segment: 'solo',
    weather: { rain: 0.6, storm: 0.1, snow: 0.8, heavySnow: 0.5 },
    // Loves the hut and quiet water; likes a meal; hates the noisy and the sporty.
    appeal: { angling: 1.5, tackleHut: 1.5, beach: 0.7, boats: 0.6, restaurant: 0.7, bar: 0.5, terrace: 0.6, hike: 0.5, farm: 0.5, shop: 0.4, adventure: 0.15, rink: 0.2, stunt: 0.05, playground: 0.1, kidsGround: 0.1, carpet: 0.05, tour: 0.1 },
    group: [1, 2], budget: [100, 200], overnight: 0.25, pref: [25, 0],
    look: { top: 5, topShare: 0.8, colour: 0x1fa59a, hat: 7 }, // teal jacket, cap
  },
  {
    // Slow, comfortable, well-off: short days (tire fast), the toilet more often, a long coffee on the terrace, the viewpoint, a nap; never a black run.
    // Mostly on weekdays and in the quiet seasons. Gate: level 2 and somewhere to sit / relieve themselves (terrace, café or toilets).
    id: 'senior', label: 'Senior', seasons: { winter: 0.05, spring: 0.05, summer: 0.04, autumn: 0.06 }, minLevel: 2, requires: ['heatedTerrace', 'cafe', 'toilets'], fallback: 'couple', segment: 'couple',
    weather: { rain: 0.5, storm: 0.1, snow: 0.8, heavySnow: 0.5 }, dayMult: { weekday: 1.4, weekend: 0.7 },
    // `pool` = a lodging with the pool amenity (Luxury Hotel); `tour` = sleigh / guided tours (M6.5); the viewpoint is a hiking goal (`viewBonus`), not an attraction.
    appeal: { museum: 0.5, dairy: 0.5, tubing: 0.4, heatedTerrace: 1.5, terrace: 1.5, cafe: 1.4, restaurant: 1.0, pool: 1.5, lodging: 0.9, tour: 1.3, zoo: 0.8, farm: 0.8, beach: 0.6, boats: 0.7, shop: 0.7, hike: 0.3, bar: 0.3, rink: 0.3, carpet: 0.1, kidsGround: 0.1, playground: 0.1, adventure: 0.05, stunt: 0.05, climbing: 0.05 },
    group: [1, 2], budget: [350, 650], overnight: 0.55, skill: [0.45, 0.55, 0, 0], maxSkill: 1, pref: [25, 0],
    needs: { fatigue: 1.5, urge: 2 }, viewBonus: 1.5, foodPrefer: ['heatedTerrace', 'cafe'], eatBonus: 0.35,
    look: { top: 15, topShare: 0.6, colour: 0xb39ddb, age: 3, ageShare: 0.9, noHelmet: true }, // brown cardigans, grey / white hair
  },
  {
    // A class on a day trip: 1 teacher + 8-15 children arriving by coach, weekdays only, outside the holidays, in the low season (Dec 1-8, January) and in summer. They are a kids group of the
    // Families system (one teacher, the kids go to the ski school / kids ground / playground / petting zoo). Cheap day: small budgets, no overnight stay.
    id: 'school', label: 'School group', seasons: { winter: 0.02, summer: 0.015 }, minLevel: 2, fallback: 'family', segment: 'budget',
    requiresIn: { winter: ['skiSchoolHQ', 'kidsGround', 'magicCarpet', 'tubingPark'], summer: ['playground', 'pettingZoo', 'campground'] },
    when: (c) => c.weekday !== undefined && c.weekday < 5 && !c.holiday && (c.season === 'summer' || c.month === 0 || (c.month === 11 && (c.dom ?? 99) <= 8)),
    weather: { rain: 0.5, storm: 0.05, heavySnow: 0.6 },
    appeal: { museum: 0.42, tubing: 1.4, skiSchoolHQ: 1.4, carpet: 1.4, kidsGround: 1.4, playground: 1.4, zoo: 1.2, rink: 0.9, beach: 0.7, farm: 0.7, restaurant: 0.4, shop: 0.3, bar: 0, adventure: 0.2, stunt: 0.2 },
    group: [9, 16], budget: [70, 130], overnight: 0, pref: [10, 10], kidGroup: { adults: 1 },
    look: { top: 1, topShare: 1, colour: 0xf08a24 }, // matching orange bibs
  },
  {
    // Phase 6 Task 33 (docs/guest-types.md "Snowboarder"): the former cosmetic ~30 % boarders, now a type. Carved OUT of solo / couple / budget / adventure arrivals (about 30 % of all arrivals in
    // winter, 40 % of those four in the shoulder seasons), so the volume is unchanged. They love the Stunt Park, wide pistes and renting a board; they sulk on flats and catwalks.
    id: 'snowboarder', label: 'Snowboarder', seasons: {}, minLevel: 1, fallback: 'adventure', segment: 'adventure',
    convert: { from: ['solo', 'couple', 'budget', 'adventure'], share: { winter: 0.42, spring: 0.4, autumn: 0.375 } },
    appeal: { tubing: 0.1, stunt: 1.5, rental: 0.7, bar: 0.7, adventure: 0.6, restaurant: 0.5, rink: 0.4, kidsGround: 0.05, playground: 0.05, carpet: 0.05 },
    group: [1, 3], budget: [160, 330], overnight: 0.4, skill: [0.15, 0.3, 0.35, 0.2], pref: [3, 4],
    flats: { flatHit: 0.1, flatPick: 1.4, widePick: 0.4 },
    look: { top: 9, topShare: 0.55, colour: 0xa24bd1, gear: 'board', beanie: 0.7 }, // purple jackets, beanies, a board
  },
  {
    // Phase 6 Task 34 (docs/guest-types.md "Ski tourer"): winter / spring, only while an open backcountry route below danger 4 exists. Skins up (a hike along the route, or one lift and then up), low lift spend,
    // loves a mountain hut. Never goes at danger >= 4 even if the route is open (decided in `Decider`, checked at the goal list). Small, bright and recognisable.
    id: 'tourer', label: 'Ski tourer', seasons: { winter: 0.04, spring: 0.025 }, minLevel: 2, requires: [COND_BACKCOUNTRY], fallback: 'adventure', segment: 'adventure', tourer: true,
    weather: { rain: 0.3, storm: 0, heavySnow: 0.6, snow: 0.9, cloudy: 0.95 },
    appeal: { tubing: 0.1, mountainHut: 1.5, hut: 1.5, restaurant: 0.5, terrace: 0.5, cafe: 0.6, rental: 0.1, shop: 0.2, stunt: 0.05, rink: 0.05, kidsGround: 0.05, playground: 0.05, carpet: 0.05, bar: 0.4 },
    group: [1, 3], budget: [100, 190], overnight: 0.3, skill: [0, 0.1, 0.4, 0.5], pref: [8, 0],
    look: { top: 0, topShare: 0.85, colour: 0xe53935, gear: 'ski', pack: true }, // red shells, a backpack, touring skis
  },
  {
    // Phase 7 M7.3 (docs/sled-runs.md, docs/guest-types.md "Sledder"): comes for the toboggan run in winter and for the alpine coaster in summer; needs an OPEN Sled Rental with a safe run (or an open Alpine Coaster).
    // Beginner skiers at best (they ride the sled, the lift and the hut); low-key spend, loves a hot drink afterwards, hates nothing in particular. Other types also ride the sled run through the tour appeal column.
    id: 'sledder', label: 'Sledder', seasons: { winter: 0.06, summer: 0.04 }, minLevel: 2, fallback: 'couple', segment: 'budget',
    requiresIn: { winter: [COND_SLED], summer: [COND_COASTER] },
    weather: { rain: 0.5, storm: 0.05, heavySnow: 0.7, cloudy: 0.95 },
    appeal: { tubing: 1.0, sledRental: 1.5, alpineCoaster: 1.5, tour: 0.6, terrace: 0.8, cafe: 0.8, restaurant: 0.7, bar: 0.4, kidsGround: 0.4, playground: 0.5, rink: 0.6, shop: 0.5, rental: 0.05, stunt: 0.05, adventure: 0.5, carpet: 0.3 },
    group: [2, 5], budget: [90, 190], overnight: 0.25, skill: [0.85, 0.15, 0, 0], maxSkill: 1, pref: [10, 0],
    look: { top: 8, topShare: 0.7, colour: 0xff7043, beanie: 0.85 }, // bright orange jackets, bobble hats
  },
  {
    // Photographer (docs/photographers.md): comes for the light, not the skiing. Needs a Viewpoint or a Treehouse; arrives with a bias to the golden hour and flocks to a viewpoint on a special-sky day or an inversion morning,
    // stays for the light window (30-60 game minutes), takes photos, then a hot drink. Avoids storms, rain and heavy snow. Small spend, a camera on a strap and a beret.
    id: 'photographer', label: 'Photographer', seasons: { winter: 0.05, spring: 0.05, summer: 0.05, autumn: 0.06 }, minLevel: 2, requires: ['viewpoint', 'treehouse'], fallback: 'solo', segment: 'solo', photographer: true,
    weather: { rain: 0.15, storm: 0, heavySnow: 0.2, snow: 0.8, cloudy: 0.8 },
    appeal: { heatedTerrace: 1.3, terrace: 1.2, cafe: 1.2, mountainHut: 1.3, hut: 1.3, restaurant: 0.5, coffeeStand: 1.0, bar: 0.4, rental: 0.2, shop: 0.4, stunt: 0.2, adventure: 0.1, rink: 0.1, kidsGround: 0.05, playground: 0.05, carpet: 0.05 },
    group: [1, 2], budget: [90, 170], overnight: 0.3, skill: [0.45, 0.4, 0.15, 0], maxSkill: 2, pref: [0, 0],
    foodPrefer: ['heatedTerrace', 'cafe', 'mountainHut'], eatBonus: 0.5,
    look: { top: 6, topShare: 0.8, colour: 0x6a8f7b, hat: 9, noHelmet: true }, // sage jackets, a beret and a camera on a strap
  },
  {
    // 0.8.0 (docs/race-course.md): trains on the player's race course on winter days; needs an open, valid course (pseudo id `@raceCourse`). Fast, expert, few words: a course fee a day, lunch at a lodge, no slope bars.
    // The arrival weight is scaled by the courses' quality (`Spawner.raceDemand`) and capped per course.
    id: 'racer', label: 'Racer', seasons: { winter: 0.06 }, minLevel: 3, requires: ['@raceCourse'], fallback: 'adventure', segment: 'adventure', racer: true,
    weather: { rain: 0.2, storm: 0, heavySnow: 0.4, snow: 0.9 },
    appeal: { tubing: 0.1, restaurant: 0.8, terrace: 0.5, cafe: 0.5, lodging: 0.6, rental: 0.1, bar: 0.4, stunt: 0.3, adventure: 0.4, kidsGround: 0.02, playground: 0.02, carpet: 0.02, rink: 0.1 },
    group: [1, 3], budget: [180, 360], overnight: 0.35, skill: [0, 0, 0.3, 0.7], pref: [2, 0],
    look: { top: 2, topShare: 0.9, colour: 0xf2c14e, gear: 'ski', helmet: true }, // yellow race bibs, helmets (`top` indexes CLOTH_COLORS: 2 = yellow)
  },
  {
    // 0.8.2 (docs/race-course.md "Downhill course"): the summer twin of the Racer. Trains laps on the player's downhill course (a MTB trail with a Start Hut and a Timing Hut), needs an open bike lift
    // and an open, valid course (pseudo id `@mtbCourse`). Always on the bike, full-face helmet, a course fee a day (plus the trail pass), lunch where there is one.
    id: 'downhiller', label: 'Downhiller', seasons: { summer: 0.05 }, minLevel: 3, requires: ['@mtbCourse'], fallback: 'adventure', segment: 'adventure', downhiller: true,
    weather: { rain: 0.3, storm: 0, cloudy: 0.9 },
    appeal: { adventure: 0.9, rental: 0.6, restaurant: 0.7, bar: 0.7, terrace: 0.6, shop: 0.3, kidsGround: 0.02, playground: 0.02, carpet: 0.02, rink: 0.05, stunt: 0.2, beach: 0.3, boats: 0.2 },
    group: [1, 3], budget: [200, 380], overnight: 0.35, skill: [0, 0, 0.3, 0.7], pref: [0, 100],
    look: { top: 1, topShare: 0.9, colour: 0xf08a24, helmet: true, outfit: 1 }, // orange jerseys (`top` indexes CLOTH_COLORS: 1 = orange), helmets, the summer outfit
  },
  {
    // 0.9.0 (docs/snow-park.md): rides the player's snow park on winter days; needs an open, valid park (pseudo id `@snowPark`). Skiers AND boarders (the render picks by hash), bright jackets, helmets.
    // The arrival weight is scaled by the parks' shape (`Spawner.parkDemand`) and capped per park.
    id: 'freestyler', label: 'Freestyler', seasons: { winter: 0.05 }, minLevel: 3, requires: ['@snowPark'], fallback: 'adventure', segment: 'adventure', freestyler: true,
    weather: { rain: 0.2, storm: 0, heavySnow: 0.4, snow: 0.9 },
    appeal: { tubing: 0.1, stunt: 1.2, rental: 0.6, bar: 0.9, adventure: 0.6, restaurant: 0.5, terrace: 0.5, cafe: 0.4, kidsGround: 0.02, playground: 0.02, carpet: 0.02, rink: 0.2 },
    group: [1, 4], budget: [150, 300], overnight: 0.35, skill: [0, 0.1, 0.45, 0.45], pref: [2, 0],
    look: { top: 10, topShare: 0.8, colour: 0xd63fa0, helmet: true, beanie: 0.3 }, // magenta jackets, helmets; skis OR board by hash (GuestRenderer) (`top` indexes CLOTH_COLORS: 10 = magenta, 0xd63fa0)
  },
];
/** Extra types, in index order (index = CORE_TYPE_COUNT + position). Starts as the shipped list; tests may reset / register more. */
export const GUEST_TYPE_DEFS: GuestTypeDef[] = [...SHIPPED_TYPES];

/** Register an extra type (tests, mods, later milestones that prefer code over the table). Returns its type index. */
export function registerGuestType(def: GuestTypeDef): number {
  const at = GUEST_TYPE_DEFS.findIndex((d) => d.id === def.id);
  if (at >= 0) { GUEST_TYPE_DEFS[at] = def; return CORE_TYPE_COUNT + at; }
  GUEST_TYPE_DEFS.push(def);
  return CORE_TYPE_COUNT + GUEST_TYPE_DEFS.length - 1;
}
/** Remove every extra type again (test hygiene). */
export function resetGuestTypes(): void { GUEST_TYPE_DEFS.length = 0; }
/** Back to the shipped list (test hygiene after `resetGuestTypes`). */
export function restoreShippedTypes(): void { GUEST_TYPE_DEFS.length = 0; GUEST_TYPE_DEFS.push(...SHIPPED_TYPES); }

export const guestTypeCount = (): number => CORE_TYPE_COUNT + GUEST_TYPE_DEFS.length;
export const extraDef = (type: number): GuestTypeDef | undefined => (type >= CORE_TYPE_COUNT ? GUEST_TYPE_DEFS[type - CORE_TYPE_COUNT] : undefined);
const idx = (n: CoreTypeName): number => CORE_TYPE_NAMES.indexOf(n);

/** Core type a type behaves like (identity for the core types, the fallback for extras, solo for unknown values). */
export function coreOf(type: number): number {
  if (type < CORE_TYPE_COUNT) return type;
  const d = extraDef(type);
  return d ? idx(d.fallback) : 0;
}
/** Marketing segment index (0..5) of a type. */
export function segmentIndex(type: number): number {
  if (type < CORE_TYPE_COUNT) return type;
  const d = extraDef(type);
  return d ? idx(d.segment ?? d.fallback) : 0;
}
export const segmentKey = (type: number): CoreTypeName => CORE_TYPE_NAMES[segmentIndex(type)]!;
/** Stable key of a type ('solo' ... 'adventure', then the extra ids). */
export function typeKey(type: number): string { return type < CORE_TYPE_COUNT ? CORE_TYPE_NAMES[type]! : extraDef(type)?.id ?? 'guest'; }
/** Display label ("Solo", ..., extra label). Core labels are the capitalised key, as the UI always showed. */
export function typeLabel(type: number): string {
  if (type < CORE_TYPE_COUNT) { const k = CORE_TYPE_NAMES[type]!; return k === 'vip' ? 'VIP' : k[0]!.toUpperCase() + k.slice(1); }
  return extraDef(type)?.label ?? 'Guest';
}
/** Every type index in order (core + extras). */
export function allTypes(): number[] { return Array.from({ length: guestTypeCount() }, (_, i) => i); }

export interface ActiveCtx {
  season: SeasonId; level: number; hasBuilding: (id: string) => boolean; weather?: WeatherKind;
  /** Calendar (the spawner fills them from the date): weekday 0 = Monday .. 6 = Sunday, real month 0 = January, day of month 1..15, public / school holiday (marketing HOLIDAYS). */
  weekday?: number; month?: number; dom?: number; holiday?: boolean;
}
/** Arrival weight of an extra type right now (0 = not eligible): season share x weather. Level / requirement gates apply first. */
export function extraWeight(def: GuestTypeDef, c: ActiveCtx): number {
  const share = def.seasons[c.season] ?? 0;
  if (share <= 0 || c.level < def.minLevel) return 0;
  const req = def.requiresIn?.[c.season] ?? def.requires;
  if (req && req.length && !req.some((r) => c.hasBuilding(r))) return 0;
  if (def.when && !def.when(c)) return 0;
  const dm = def.dayMult && c.weekday !== undefined ? (c.weekday < 5 ? def.dayMult.weekday : def.dayMult.weekend) ?? 1 : 1;
  return share * dm * (c.weather ? def.weather?.[c.weather] ?? 1 : 1);
}

/** Share (0..1) of the `from` core arrivals that become this type right now (0 = none): season share x level / requirement / calendar gates. */
export function convertShare(def: GuestTypeDef, c: ActiveCtx): number {
  const share = def.convert?.share[c.season] ?? 0;
  if (share <= 0 || c.level < def.minLevel) return 0;
  const req = def.requiresIn?.[c.season] ?? def.requires;
  if (req && req.length && !req.some((r) => c.hasBuilding(r))) return 0;
  if (def.when && !def.when(c)) return 0;
  return share;
}
/** Gear a type is known by (`look.gear`): the snow gear it rents / owns. */
export const gearOfType = (type: number): TypeGear | undefined => (type < CORE_TYPE_COUNT ? undefined : extraDef(type)?.look?.gear);

/** Appeal of an attraction (kind / id / explicit core columns) for a type. Core types read their column untouched. */
export function appealFor(spec: { kind: string; appeal: readonly number[] }, buildingId: string | undefined, type: number): number | undefined {
  if (type < CORE_TYPE_COUNT) return spec.appeal[type];
  const d = extraDef(type);
  if (!d) return spec.appeal[0];
  const own = d.appeal;
  if (own) { const am = (spec as { amenity?: string } | undefined)?.amenity; const v = (buildingId !== undefined ? own[buildingId] : undefined) ?? (am ? own[am] : undefined) ?? own[spec.kind]; if (v !== undefined) return v; }
  return spec.appeal[idx(d.fallback)];
}
