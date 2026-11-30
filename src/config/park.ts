/**
 * Snow park and Freestylers (0.9.0, docs/snow-park.md). A RUN (docs/runs.md) is marked as a snow park by the player (level 3, no building); the features (kickers, boxes, rails)
 * are placed automatically along its centre line; the snowcat SHAPES it (a groom pass on its tiles) and the riders wear it. A Halfpipe building beside a park run adds a pipe.
 * All numbers live here.
 */
export type ParkReason = 'shape' | 'difficulty' | 'length' | 'tooMany' | 'noGroomer' | 'gone';
export type FeatureKind = 'kickerS' | 'kickerM' | 'kickerL' | 'box' | 'rail';

export const PARK = {
  /** Run difficulty 1 green .. 4 black: blue or harder. */
  minDifficulty: 2,
  /** Minimum length of the run in metres. */
  minLengthM: 100,
  /** Parks that count (more can be marked: the extra ones are refused). */
  maxParks: 2,
  /** A snowcat garage must exist (shaping needs a groomer). */
  needsGarage: true,
  /** Features: centre-line tiles between two features by run difficulty, the first tiles / last tiles left clear, the cycle of kinds by difficulty. */
  spacing: { 2: 4, 3: 3, 4: 3 } as Record<number, number>,
  clearStart: 2, clearEnd: 2,
  cycle: {
    2: ['kickerS', 'box', 'kickerS', 'rail'],
    3: ['kickerM', 'rail', 'kickerM', 'box', 'kickerL'],
    4: ['kickerL', 'rail', 'kickerM', 'kickerL', 'box'],
  } as Record<number, readonly FeatureKind[]>,
  /**
   * Airs (0.9.1: higher, longer, a visible arc; render only). A rider climbs the kicker ramp, leaves at the LIP and flies `span` tiles along the run: height = rise x (1 - t) + peak x 4t(1 - t),
   * `t` 0..1 over the flight, so it starts at the lip height and lands on the snow with no pop; `peak` = extra height above the lip (world units; a rider is ~0.5 tall, 1 tile = 1 unit),
   * `spin` = half turns over the flight. A box / rail is ridden ON TOP (height = its rise, eased on and off over `slideEase` tiles, the rider turned sideways).
   */
  air: { kickerS: 0.9, kickerM: 1.4, kickerL: 2.0, box: 0, rail: 0 } as Record<FeatureKind, number>,
  span: { kickerS: 3, kickerM: 4, kickerL: 5, box: 0, rail: 0 } as Record<FeatureKind, number>,
  rise: { kickerS: 0.35, kickerM: 0.6, kickerL: 0.9, box: 0.4, rail: 0.4 } as Record<FeatureKind, number>,
  spin: { kickerS: 0, kickerM: 1, kickerL: 2, box: 0, rail: 0 } as Record<FeatureKind, number>,
  slideEase: 0.5,
  /** A rider off the centre line by more than `airSide[0]` tiles loses the air gradually, none beyond `airSide[1]`. */
  airSide: [0.9, 1.8] as readonly [number, number],
  /** Footprint (world units, along the run x across) of each feature: the overlap test against buildings / decor (matches the meshes in ParkView). */
  size: { kickerS: [1.3, 1.1], kickerM: [1.7, 1.4], kickerL: [2.1, 1.7], box: [1.4, 0.7], rail: [2.0, 0.3] } as Record<FeatureKind, readonly [number, number]>,
  /** A feature affects a rider within this many tiles (render airs). */
  reach: 1.6,
  /** Shape 0..1: the start value of a fresh park, the daily decay, the wear of a lap, the gain of one groomed tile is `1 / (shapeShare x tiles)`. */
  shape: { start: 0.6, daily: 0.06, lap: 0.004, shapeShare: 0.6, worn: 0.4 },
  /** Dollars per Freestyler and day (first lap of the day) and per lap through a Halfpipe beside the park. */
  fee: 16, pipeFee: 4,
  /** Freestylers alive at once per park, and the laps they train (inclusive range, seeded per guest). */
  maxPerPark: 10,
  laps: [4, 8] as readonly [number, number],
  /** Arrival demand: `quality = floor + (1 - floor) x shape`, halved while worn; a Halfpipe adds this much. */
  qualityFloor: 0.35, wornDemand: 0.5, pipeDemand: 0.25,
  /** Injury roll multiplier of a Freestyler (airs are risky): base, plus this much x (1 - shape) (so a worn park is rougher). Never deaths. */
  injury: { base: 1.5, worn: 1.6 },
  /** Snowboarders prefer a park run a little when one is open (a via score bonus; 0 without a park, nothing changes). */
  boarderBonus: 0.45,
  /** The Halfpipe building counts for a park when its footprint is within this many tiles of one of the park's tiles. */
  pipeReach: 3,
  /** Share of the park's own shaping a Halfpipe shares: it is cut by the same groomer pass (a pipe beside a worn park is worn too). */
  pipeTricks: 2,
  /** Pseudo building id the spawner computes (an open, valid park). */
  cond: '@snowPark',
  typeId: 'freestyler',
  /** Achievement threshold: tricks thrown (each lap counts the features of its park, at most 6). */
  tricksAchievement: 100,
  maxTricksPerLap: 6,
  reasons: {
    shape: 'Needs a single clear run, not a loop',
    difficulty: 'Needs a blue, red or black run',
    length: 'Needs a run of at least 100 m',
    tooMany: 'Two snow parks is the limit',
    noGroomer: 'Needs a Groomer Garage to shape it',
    gone: 'The run is gone',
  } as Record<ParkReason, string>,
  /** Park Jam day (0.9.1, docs/snow-park.md "Park Jam day"): a freestyle contest the player books on a park, built on the race-day rules (config/race.ts RACE_DAY: weekend, winter, hours 10-14, 2 days notice, level 3, one EVENT DAY a week SHARED with race days). */
  jam: {
    cost: 2_500,
    /** Refund share on a cancel before the day. */
    refund: 0.8,
    /** Riders in the field (inclusive range), +campaignField while the Snowboard Park Jam promotion is running. */
    field: [14, 22] as readonly [number, number], campaignField: 4,
    /** Entry fee per rider (income `recreation`). A Saturday is worth more than the day's prize pool: the guard is `earnCapVsSaturday`. */
    entryFee: 10,
    /** Spectators (existing guests walking to the park foot): cap, +campaignSpectators with the promotion; hard ceiling 40. */
    spectators: 16, campaignSpectators: 4, maxSpectators: 40,
    /** Spectators are drawn from this many tiles around the foot of the park. */
    radius: 40,
    /** A Park Jam day draws a few more arrivals, like a Club Race. */
    arrivalMult: 1.1,
    /** Judged score 0..100 of the winner: base + shape x shapeWeight + features x perFeature (max maxFeatures) + pipe + the best of the field's seeded variation (spread). */
    score: { base: 48, shapeWeight: 22, perFeature: 2, maxFeatures: 8, pipe: 6, spread: 16 },
    keepResults: 6,
    /** Economy guard: a Park Jam day (fees + sponsor) may not earn more than this multiple of a normal Saturday (checked by `analysis:park -- --jam 1`). */
    earnCapVsSaturday: 1.5,
    /** Closed-reason text shown on the run while the jam is on. */
    reason: 'Park Jam',
    cancelled: 'Park Jam cancelled',
    /** Cosmetic riders of the field drawn on the park while the jam runs (shared instanced mesh with the pipe riders: no extra draw call). */
    drawRiders: 10,
  },
} as const;
