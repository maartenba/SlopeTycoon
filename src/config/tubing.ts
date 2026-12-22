/**
 * Snow Tubing Park (0.16.0, docs/snow-tubing.md; owner decisions 2026-12-22). One building, 4 x 8, three groomed lanes down the fall line with a built-in carpet
 * back up. A winter family venue: level 2, $9,500, $12 for three laps. Every number lives here; the sim, the render and the docs read it.
 */
export const TUBING = {
  /** Lanes in the footprint (also the tubes sliding at once in the view). */
  lanes: 3,
  /** Laps a ticket buys. Lifetime laps = guests served x laps. */
  laps: 3,
  /** Ticks one session occupies a place (10 ticks = 1 hour: three laps with the carpet ride, about 1 hour). */
  serviceTicks: 10,
  /** Places at once (3 lanes x 6 riders in the cycle). */
  capacity: 18,
  /** Daylight only: lanes are not lit (floodlights are for runs). */
  hours: [9, 17] as readonly [number, number],
  /** Closed above this wind (calm days draw 0..0.35, a storm 1) or at least this fog. */
  maxWind: 0.3, maxFog: 0.5,
  /** Slope: the footprint (long axis) must RISE between `riseMin` and `riseMax` half-steps from the runout (+z end, the booth) to the top, cross-slope <= 1. Half-step = 0.5 world units. */
  riseMin: 2, riseMax: 4,
  /** Several parks share the same guests: each one's pull is divided by `1 + crowd x (parks - 1)` (1 park = untouched, 2 = 0.8, 3 = 0.71). */
  crowd: 0.25,
  /** Added to the park's activity score (a daytime family treat: the type appeal still decides who goes; tuned with `npm run analysis:roi`). */
  pull: 2.0,
  /** Carpet motor, energy dollars a winter day per active park (counted as demand, so solar / wind / hydro offset it). */
  energyPerDay: 1.5,
  /** Facilities facet bonus (points out of 100) while at least one park is active, capped overall (0 without a park, so other worlds are bit-identical). */
  facilities: 1.5,
  /** Lifetime laps for the Tube time achievement. */
  achievementLaps: 1000,
} as const;

/** Why the park is shut: the strings the inspector shows. */
export const TUBING_REASON = {
  season: 'Closed for the season (winter only)',
  player: 'Closed by you',
  storm: 'Closed: storm', heavySnow: 'Closed: heavy snow', rain: 'Closed: rain', wind: 'Closed: high wind', fog: 'Closed: fog',
  thaw: 'Closed: thaw',
} as const;

/** Pure: how much the guest demand for each park is divided when `n` parks stand (1 = no change). */
export const tubingCrowd = (n: number): number => (n <= 1 ? 1 : 1 / (1 + TUBING.crowd * (n - 1)));
