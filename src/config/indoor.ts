/**
 * Ski Museum + Cheese Dairy (0.18.0, docs/ski-museum.md, docs/cheese-dairy.md; owner decisions 2026-12-23): two small indoor village venues that draw more
 * guests on bad-weather days. Every number lives here; the sim, the render and the docs read it. The economy guard (`npm run analysis:roi`) keeps both
 * buildings out of the money-machine range, with one copy and with several.
 */
import type { WeatherKind } from '../core/events';

/** Bad-weather pull of the indoor venues: guests already in the resort. A multiplier (1 = nothing); never above `cap`. */
export const INDOOR_PULL = {
  /** Rain, storm, heavy snow, a fog morning, a wind hold, an avalanche hold, a thaw: the day outdoors is poorer, the indoors is busier. */
  bad: 1.6,
  cap: 1.8,
  /** The dairy feels half of it (a shop counter, not a visit): `1 + (pull - 1) x dairyShare`. */
  dairyShare: 0.5,
  /** Fog counts from this value (the same threshold as the park / Schirmbar closures). */
  fog: 0.5,
} as const;

/**
 * Arrivals on a bad-weather day (owner choice 2026-12-23: bad weather ALSO brings a few extra guests, not only a shift): each open museum adds
 * `perMuseum` to the arrival rate, capped at `cap` for the whole resort (1 museum +1.5 %, 2 or more +3 %). It applies only on rain and storm days, whose
 * base arrival rate is 0.6 and 0.25 of a clear day (`Spawner` WEATHER_RATE), so a bad day never beats a good one. A pure function of the weather kind and the
 * number of active museums: no state, no RNG draw; exactly 1 without a museum (every other world keeps its hash).
 */
export const BAD_DAY_ARRIVALS = { perMuseum: 0.015, cap: 0.03, kinds: ['rain', 'storm'] as readonly WeatherKind[] } as const;

/** Ski Museum: 3 x 3, level 3, $12,000, $8 a visit, year-round 09:00-18:00. */
export const MUSEUM = {
  serviceTicks: 12, capacity: 24,
  hours: [9, 18] as readonly [number, number],
  /** Added to the activity score (a quiet treat, never the default idle stop; tuned with `npm run analysis:roi`); plus `weather` x (pull - 1) on a bad day. */
  pull: 0, weather: 0.8,
  /** Several museums share the same guests: each one's pull is divided by `1 + crowd x (n - 1)` (1 = untouched, 2 = 0.8, 3 = 0.71). */
  crowd: 0.25,
  /** Heating of the old house, energy dollars a day per active museum in winter / spring / autumn (summer none). Counted as demand, so green power offsets it. */
  energyPerDay: 1.0,
  /** Facilities facet bonus (points out of 100) while at least one museum is active, capped OVERALL together with the dairy `facilities` (0 without either). */
  facilities: 1.0,
  /** Lifetime visits for the Rainy day out achievement. */
  achievementVisits: 1000,
} as const;

/** Cheese Dairy: 4 x 3, level 2, $8,500, $11 a basket, year-round 08:00-19:00, on a road. */
export const DAIRY = {
  serviceTicks: 5, capacity: 16,
  hours: [8, 19] as readonly [number, number],
  /** Guests pick the best-scoring activity, so the dairy must not be starved by the museum on a bad day: its weather term is 0.6 of the museum's (the dairy FEELS half the pull in `dairyPull`, this is the score). */
  pull: 0, weather: 0.5,
  crowd: 0.25,
  /** An Alpine Farm within this many tiles in summer: farm cheese, +15 % appeal (derived each call, never saved). */
  farmRadius: 12, farmAppeal: 1.15,
  /** The Almabtrieb window (autumn): the cheese sells 25 % better. */
  almabtriebAppeal: 1.25,
  /** The cold room, energy dollars a day per active dairy (all year, counted as demand). */
  energyPerDay: 0.8,
  facilities: 1.0,
  /** Lifetime baskets for the Say cheese achievement. */
  achievementSold: 2000,
} as const;
/** Both buildings' Facilities terms together never exceed this many points. */
export const INDOOR_FACILITIES_CAP = 1.5;

export const INDOOR_REASON = { player: 'Closed by you' } as const;

export const museumCrowd = (n: number): number => (n <= 1 ? 1 : 1 / (1 + MUSEUM.crowd * (n - 1)));
export const dairyCrowd = (n: number): number => (n <= 1 ? 1 : 1 / (1 + DAIRY.crowd * (n - 1)));
