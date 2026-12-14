import { POWDER } from './marketing';

/**
 * Weather stories (0.11.0, docs/weather-events.md): short stories derived from the seeded Weather (no new RNG draw, no new weather state).
 * Every multiplier and cap lives here. Owner decisions 2026-12-08: an avalanche hold on a PISTE stays closed until it settles or is blasted
 * (no 'Open anyway'); the wind hold is derived from existing weather values; the yearly economy guard is +-5 % per seed / year
 * (`npm run analysis:weather`); a booked race / Park Jam / festival day hit by a hold moves one day later (or is refunded with a news line).
 */
export const STORY = {
  /** Powder v2: the clear or cloudy morning after a powder snowfall (`POWDER.minIntensity`). */
  powder: {
    minIntensity: POWDER.minIntensity,
    /** Days a snowfall stays 'fresh' while waiting for a clear / cloudy morning. */
    pendingDays: 2,
    /** At least this many days between two powder mornings. */
    cooldownDays: 7,
    arrivalMult: 1.10,
    /** One-off happiness lift of every guest on the powder morning. */
    cheer: 0.04,
    /** First tracks: boardings before `untilHour` pay `perRider` extra, capped per morning. */
    firstTracks: { untilHour: 9.5, perRider: 4, capPerMorning: 600 },
  },
  /** Thaw: a warm spell (anomaly) or rain on snow in winter / spring. */
  thaw: {
    startAnomaly: 4, startDays: 2, endAnomaly: 2, minDays: 2, maxDays: 6,
    /** Closure of the lowest third of a run: below the snowline + this many metres and thinner than `minDepth`. */
    snowlineMarginM: 100, lowFraction: 1 / 3, minDepth: 0.2,
    /** Thaw days per winter at most. */
    perWinter: 10,
    happiness: 0.03,
    reason: 'Thaw',
  },
  /** Avalanche hold on an uncovered piste (Patrol cover = never held; its blasting is the night work). */
  avalanche: {
    level: 4, maxDays: 2, perRunPerWinter: 4, coverShare: 0.5, reason: 'Avalanche danger',
  },
  /** Wind hold (winter, derived from the existing `wind` + kind values). */
  wind: {
    minWind: 0.3, frontMinWind: 0.2, from: 10, to: 14, aboveSnowlineM: 150, perWinter: 4,
    reason: 'Wind hold',
    /** Spa pull is raised while it blows (a `snowy` flag). */
    indoorSnowy: 1,
  },
  /** Bluebird: the first clear day after a wind or avalanche story. */
  bluebird: { arrivalMult: 1.05, withinDays: 4, perWinter: 6 },
  /** Daily closure refresh length (ticks; a day is 240). */
  closureTicks: 480,
} as const;

export type StoryId = 'powder' | 'thaw' | 'avalanche' | 'wind' | 'bluebird' | 'fog';
