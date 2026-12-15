/**
 * Night skiing + fog lift closures (0.12.0, docs/night-skiing.md). Every number lives here.
 * Owner decisions 2026-12-14 ("go with defaults"): the fast-night warp is unchanged; Floodlit is a RUN setting with automatic masts;
 * the latest close is 21:00 and at most one run in three can be lit; evening skiers are staying day guests plus overnight / apres guests
 * (no new arrival wave); fog closes only chairs / gondolas whose top is above the fog layer, 08:00-11:00, at most 5 mornings a winter, a wind hold wins.
 */
export const NIGHT = {
  /** Resort level needed to floodlight a run (the same wording as the other career gates). */
  level: 2,
  /** 'Auto' evening hours (0.12.3): a lift with day hours on daylight stays open until this hour in winter when a lit run starts at its top. */
  autoClose: 20,
  /** A mast every this many centre-line tiles, alternating sides, 1.3 tiles from the centre line. */
  mastSpacing: 4, mastOffset: 1.3,
  /** One-off install per mast ($); turning the run off again refunds `refundShare`. */
  mastCost: 120, refundShare: 0.5,
  /** At most one lit run per this many runs (and always at least one). */
  runsPerLit: 3,
  /** A run needs a centre line at least this long (tiles). */
  minPoly: 6,
  /** A lit run starts within this many tiles of the lift's top station. */
  topReach: 3,
  /** Night hours choices for a lift (close hour); 0 = off. Winter only. */
  hours: [0, 19, 20, 21] as readonly number[],
  maxClose: 21,
  /** Draw per mast while lit (kW); billed as energy dollars at the grid price from dusk to the last night lift close. */
  kwPerMast: 1.2,
  /** Extra hourly staff cost of a lift running its night hours (share of its energy-per-hour is NOT used: a flat dollar amount, the EVENING venue +35 % idea). */
  staffPerLiftHour: 3,
  /** Share (%) of staying DAY guests who ski the evening (hash of id + day, no RNG). */
  stayShare: 35,
  /** Share (%) of OVERNIGHT guests who ski the evening before their venue visits. */
  overnightShare: 35,
  /** Evening ticket: a share of the day ticket, charged at the first evening boarding of a staying day guest. Overnight guests' passes already cover it. */
  ticketShare: 0.78,
  /** Evening-ticket income is capped at this share of the day's lift income. */
  capShare: 0.12,
  /** Score bonus of the ski option for an evening skier after the day guests' leave hour (offsets the fatigue term, x (1 + fatigue)). */
  skiPull: 0.9,
  /** Evening skiers' happiness lift per boarding in the lights. */
  cheer: 0.03,
  /** Rating: + this per lit run, capped (a +bonus on Facilities / Variety, winter only). */
  ratingPerRun: 0.02, ratingCap: 0.04,
  /** The groomers keep off a lit run until its night lifts have stopped plus this many hours. */
  groomAfterH: 0.5,
  /** The reason a run shows after dusk while night lifts run and it is not lit. */
  darkReason: 'Dark: not floodlit',
} as const;

export const FOG = {
  /** The sim `Weather.current.fog` at or above this closes the high lifts (only the 0.6 fog days). */
  closeAt: 0.5,
  /** Morning window of the closure (hours). */
  from: 8, to: 11,
  /** The fog layer's top = base height + this share of the relief (base = lowest ground, relief = highest minus lowest). */
  layerShare: 0.4,
  /** Fog mornings per winter at most (owner 2026-12-14: milder, max 3). */
  perWinter: 3,
  /** Share (%) of fog days that really become a fog morning: a hash of the absolute day, no RNG (owner 2026-12-14: about one a winter). */
  share: 55,
  /** 'Fog lifts': from the end of the closure the arrivals of the day are x this (guests who would have come arrive late; the arrival window is shorter, so it only recovers part of it). */
  lateMult: 1.3,
  reason: 'Fog: no visibility',
} as const;
