/**
 * Thermal Spa tuning (0.9.2, docs/spa.md; owner decisions 2026-11-30). Numbers are starting points; the economy guard (`npm run analysis:roi`) keeps the spa out of the
 * top third, with one spa and with several.
 */
export const SPA_USE = {
  /** Guest pull on top of the type appeal: x fatigue, x cold (0 summer .. 1 deep winter), x the evening window. Added to the activity score (never drawn from the rng). */
  fatiguePull: 0.3, coldPull: 0.25, eveningPull: 0.3,
  /** Added to the spa's activity score (a spa is a treat, never the default idle stop: the ice rink's 0.6 evening base is too eager for a $22 visit). */
  offset: -0.2,
  /** The après window (hours): the pull is doubled here. */
  eveningFrom: 15.5, eveningTo: 20,
  /** Steady daytime level (opening to `eveningFrom`): some bathers all day, not an empty pool. */
  dayBase: 0.25,
  /** Opening hours. */
  hours: [9, 22] as readonly [number, number],
  /** A Hot Spring Spa (a spring within `SPA.springRadius` tiles) is this much more popular. */
  springAppeal: 1.15,
  /** Several spas share the same guests: each one's pull is divided by `1 + crowd x (spas - 1)` (1 spa = untouched, 2 = 0.87, 3 = 0.77). */
  crowd: 0.15,
  /** More spas draw more guests (a wellness quarter): each guest's score gains `group x (1 - 1 / spas)` (2 spas +0.5 x group / 2 ...): diminishing, so a second spa earns less than the first but is no big loss. */
  group: 0.65,
  /** Cold factor by season (winter coldest); snow / storm weather adds `snowCold`. */
  coldBySeason: { winter: 1, autumn: 0.55, spring: 0.55, summer: 0.1 } as Readonly<Record<string, number>>,
  snowCold: 0.3,
  /** Facilities facet bonus (points, out of 100) while at least one spa is active: capped OVERALL, never per spa (0 without a spa, so a world without one is bit-identical). */
  facilities: 2,
} as const;

/** Pure: how much the guest demand for each spa is divided when `n` spas stand (1 = no change). */
export const spaCrowd = (n: number): number => (n <= 1 ? 1 : 1 / (1 + SPA_USE.crowd * (n - 1)));
