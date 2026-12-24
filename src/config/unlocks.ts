/**
 * Career unlocks (M5.3, Task 14): the SHORT list of items gated by resort level (D2 = selective). Everything not listed here is ALWAYS available:
 * the starter chain (road, footpath, piste, T-bar, chair2/chair4/chair4d, lodge, ticket office, parking, ski school, Ski Patrol Hub, First-Aid Hut,
 * first restaurant), terraforming and tree planting, and the Ranger Station (a goal needs it before level 3). Rationale per item: docs/progression.md.
 * Sandbox ignores this table. The tutorial runs with `unlockAll`.
 */
import { BUILDINGS } from './buildings';
import { LIFTS, type LiftKind } from './lifts';
import { CAMPAIGNS } from './marketing';
import { levelName } from './progression';

export type UnlockKind = 'building' | 'lift' | 'campaign' | 'landscape';
export interface UnlockDef { kind: UnlockKind; id: string; level: number }

export const UNLOCKS: readonly UnlockDef[] = [
  // Level 2 (Local favourite): bigger detachable lifts.
  { kind: 'lift', id: 'chair6', level: 2 },
  { kind: 'lift', id: 'gondola6', level: 2 },
  // Level 2: wind power (the solar array, nursery, recycling and biomass are always open; the Advisor suggests the solar array).
  { kind: 'building', id: 'windTurbine', level: 2 },
  // Level 2: the summer quad tours (Phase 6 Task 22; an optional motorised extra: no goal or Advisor rule needs it).
  { kind: 'building', id: 'quadBase', level: 2 },
  // Winter tours (Phase 6 Task 31): optional extras, no goal / advisor build action needs them.
  { kind: 'building', id: 'sleighStable', level: 2 },
  { kind: 'building', id: 'snowshoeHut', level: 2 },
  { kind: 'building', id: 'snowscooterBase', level: 3 },
  // Sled runs (Phase 7 M7.3): the rental hut at level 2, the dearer alpine coaster at level 3; optional extras, nothing in a goal / advisor build action needs them.
  { kind: 'building', id: 'sledRental', level: 2 },
  { kind: 'building', id: 'alpineCoaster', level: 3 },
  // Level 2: the Tackle & bait hut (Phase 6 Task 49; angling is optional: no goal or Advisor rule needs it; the fishing pier needs the hut first).
  { kind: 'building', id: 'tackleHut', level: 2 },
  // Level 2: the climbing crag (Phase 6 Task 23; needs a rock face, an optional adventure extra: no goal or Advisor rule needs it).
  { kind: 'building', id: 'crag', level: 2 },
  // Level 3: the water tours (Phase 6 Task 24; optional summer adventure extras that need a river / steep stream: no goal or Advisor rule needs them).
  { kind: 'building', id: 'raftingBase', level: 3 },
  { kind: 'building', id: 'canyoningBase', level: 3 },
  // Level 2: digging ponds (the rest of the Landscape drawer is always available).
  { kind: 'landscape', id: 'pond', level: 2 },
  // Level 2: digging rivers + placing springs (Phase 6, like ponds; no goal or Advisor rule needs a river).
  { kind: 'landscape', id: 'river', level: 2 },
  // Level 2: the treehouse (Phase 6 Task 21; a hiker / family extra that needs a forest: no goal or Advisor rule needs it; the viewpoint platform is never gated).
  { kind: 'building', id: 'treehouse', level: 2 },
  // M7.4 (docs/m74-buildings.md): optional visitor services and sky activities; no goal or Advisor build action requires them (Pizzeria and Bakery are cheap and always open).
  { kind: 'building', id: 'touristOffice', level: 2 },
  { kind: 'building', id: 'launchRamp', level: 2 },
  // 0.7.1 (docs/chapel.md): the Chapel, village charm and Saturday weddings; optional, no goal or Advisor build action requires it.
  { kind: 'building', id: 'chapel', level: 2 },
  // M7.8 (docs/schirmbar.md): the Schirmbar, an optional winter slope bar; no goal or Advisor build action requires it.
  // 0.8.0 (docs/race-course.md): Start Hut + Timing Hut (owner decision 2026-11-16: level 3; the World Cup stays level 4); no goal or Advisor build action requires them.
  { kind: 'building', id: 'startHut', level: 3 },
  { kind: 'building', id: 'timingHut', level: 3 },
  { kind: 'building', id: 'schirmbar', level: 2 },
  // Level 2 (owner decision 2026-12-22; docs/snow-tubing.md): the Snow Tubing Park, a winter family venue. Optional: no goal or Advisor build action requires it (Rudi only opens the drawer).
  { kind: 'building', id: 'tubingPark', level: 2 },
  // Level 3 / level 2 (owner decisions 2026-12-23; docs/ski-museum.md, docs/cheese-dairy.md): the Ski Museum and the Cheese Dairy. Optional: no goal or Advisor build action requires them (Rudi only opens the drawer).
  { kind: 'building', id: 'skiMuseum', level: 3 },
  { kind: 'building', id: 'cheeseDairy', level: 2 },
  { kind: 'building', id: 'landingField', level: 2 },
  { kind: 'building', id: 'grassStrip', level: 3 },
  { kind: 'building', id: 'skydiveCentre', level: 3 },
  // Level 3: the Small Hotel (Phase 6 Task 27; an optional lodging tier: chalets and apartments still house everybody, no goal or Advisor rule needs it).
  { kind: 'building', id: 'smallHotel', level: 3 },
  // Level 3: backcountry routes (Phase 6 Task 32; winter ski-touring / off-piste extra, no goal or Advisor rule needs it: the Advisor only WARNS about routes you built).
  { kind: 'landscape', id: 'backcountry', level: 3 },
  // Snow park (0.9.0, docs/snow-park.md; owner decision 2026-11-24): marking a run as a park, and the Halfpipe beside it, at level 3. Never needed by a goal / Advisor build action (the Stunt Park stays open).
  { kind: 'landscape', id: 'snowPark', level: 3 },
  { kind: 'building', id: 'halfpipe', level: 3 },
  // Level 3: the suspension footbridge (Phase 6 Task 46; a hiker attraction, nothing a goal or Advisor rule needs; regular bridges are always available).
  { kind: 'landscape', id: 'suspension', level: 3 },
  // Level 3 (Regional name): the heavy transport.
  { kind: 'lift', id: 'funicular', level: 3 },
  // Level 3: the high-speed six-seat chair (Phase 6, Task 47; no goal or Advisor rule needs it).
  { kind: 'lift', id: 'chair6d', level: 3 },
  // Level 3: the big solar plant (small hydro needs a stream and $11k: self-limiting, always open).
  { kind: 'building', id: 'solarPlant', level: 3 },
  // Level 4 (Alpine destination): rescue by air and the biggest cabins / chairs.
  { kind: 'building', id: 'ecoCentre', level: 4 },
  // Level 4: the Luxury Hotel with its heated pool (Phase 6 Task 27; VIP lodging, optional: no goal or Advisor rule needs it).
  { kind: 'building', id: 'luxuryHotel', level: 4 },
  // Level 4, same as the Luxury Hotel (owner decision 2026-11-30; docs/spa.md): the Thermal Spa. Optional: no goal or Advisor build action requires it (Wellness & Views accepts it as its pool).
  { kind: 'building', id: 'spa', level: 4 },
  { kind: 'building', id: 'helipad', level: 4 },
  { kind: 'lift', id: 'gondola10', level: 4 },
  { kind: 'lift', id: 'chair8b', level: 4 },
  // Level 5 (International resort): the glamorous end.
  { kind: 'lift', id: 'cablecar', level: 5 },
  { kind: 'building', id: 'altiport', level: 5 },
  { kind: 'campaign', id: 'vip', level: 5 },
  // Level 5 (0.12.1, owner decision 2026-12-15; docs/medical-centre.md): the Medical Centre, a wide-radius first-aid post. Optional: Rudi suggests it for a big resort with thin patrol cover, no goal needs it.
  { kind: 'building', id: 'medicalCentre', level: 5 },
];


/**
 * The explicit counterpart of UNLOCKS (M7.1 contract, tests/repo/buildingContract.test.ts): every building / lift / campaign NOT listed in UNLOCKS is listed here with the reason it is
 * always available. A new item must land in exactly one of the two tables, so "forgot to decide" cannot happen. Keys are `kind:id` (see `key`).
 */
const OPEN = (kind: UnlockKind, reason: string, ids: readonly string[]): Array<[string, string]> => ids.map((id) => [`${kind}:${id}`, reason]);
export const ALWAYS_AVAILABLE: Readonly<Record<string, string>> = Object.fromEntries([
  ...OPEN('building', 'starter chain (the tutorial and the first goals build it)', ['baseLodge', 'lodge', 'cafe', 'shop', 'rental', 'ticketOffice', 'parking', 'skiSchoolHQ', 'patrolHub', 'firstAid', 'chalet', 'toilets', 'warningSign']),
  ...OPEN('building', 'needed by a goal, an Advisor rule or a campaign prerequisite (gating it could deadlock the chapter chain)', ['rangerStation', 'apartment', 'magicCarpet', 'kidsGround', 'playground', 'groomerGarage', 'liftWorkshop', 'snowcatOutpost', 'reservoir', 'snowCannon', 'trainStation', 'shuttleDepot', 'stuntPark', 'adventurePark', 'campground', 'pettingZoo', 'viewpoint', 'coffeeStand']),
  ...OPEN('building', 'cheap restaurant extra (M7.4): smaller and cheaper than the Lodge, self-limiting; never needs a gate', ['pizzeria', 'bakery']),
  ...OPEN('building', 'cheap, self-limiting or terrain-limited extra (a water, ice or farm site; small upkeep): never needs a gate', ['mountainHut', 'apresBar', 'boatRental', 'beach', 'iceRink', 'heatedTerrace', 'alpineFarm', 'fishingPier']),
  ...OPEN('building', 'green-energy starter: the Advisor suggests the solar array; hydro needs a stream; the rest are small, capped extras (docs/energy.md)', ['solarArray', 'smallHydro', 'biomassHeating', 'treeNursery', 'recyclingCentre']),
  ...OPEN('lift', 'starter lifts (T-bar, chairs and the bubble six-pack are open from level 1)', ['tbar', 'chair2', 'chair4', 'chair4d', 'chair6b']),
  ...OPEN('campaign', 'basic marketing: each campaign has its own prerequisites (buildings, season) that act as the gate', ['families', 'budget', 'summer', 'brand', 'train', 'parkJam', 'hikeBike', 'festival', 'carnival', 'summerCamp', 'angler', 'wellness', 'school', 'powder']),
]);

export const key = (kind: UnlockKind, id: string): string => `${kind}:${id}`;
const BY_KEY = new Map(UNLOCKS.map((u) => [key(u.kind, u.id), u.level]));

/** Level at which an item unlocks (1 = always available). */
export const unlockLevel = (kind: UnlockKind, id: string): number => BY_KEY.get(key(kind, id)) ?? 1;
export const isGated = (kind: UnlockKind, id: string): boolean => unlockLevel(kind, id) > 1;
/** Items that unlock exactly at `level`. */
export const unlocksAt = (level: number): UnlockDef[] => UNLOCKS.filter((u) => u.level === level);

export function unlockName(kind: UnlockKind, id: string): string {
  if (kind === 'building') return BUILDINGS[id]?.name ?? id;
  if (kind === 'lift') return LIFTS[id as LiftKind]?.name ?? id;
  if (kind === 'landscape') return id === 'pond' ? 'Ponds & lakes (Landscape)' : id === 'river' ? 'Rivers & springs (Landscape)' : id === 'suspension' ? 'Suspension footbridges (Paths & trails)' : id === 'backcountry' ? 'Backcountry routes (Pistes & trails)' : id === 'snowPark' ? 'Snow park (Pistes & trails)' : id;
  return CAMPAIGNS.find((c) => c.id === id)?.name ?? id;
}
export const unlockIcon = (kind: UnlockKind, id: string): string => (kind === 'campaign' ? CAMPAIGNS.find((c) => c.id === id)?.icon ?? '📣' : kind === 'lift' ? '🚡' : kind === 'landscape' ? '💧' : '🏗️');

/** Text shown in tooltips / ghost tips / disabled buttons: 'Unlocks at level 3: Regional name'. */
export const lockedReason = (level: number): string => `Unlocks at level ${level}: ${levelName(level)}`;

/** The check the validators use (placement, lifts, marketing). `null` = available. Implemented by `sim/progression/Progression`. */
export interface UnlockGate { locked(kind: UnlockKind, id: string): string | null }
