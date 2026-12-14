import { DAYS_PER_YEAR, TILE_METRES } from '../../config/balance';
import { STORY, type StoryId } from '../../config/weatherStories';
import { FOG } from '../../config/night';
import type { WeatherKind } from '../../core/events';

/**
 * Weather stories (0.11.0, docs/weather-events.md). Pure functions of the seeded Weather + the snow, danger and cover that already exist:
 * NO Rng draw, no new weather state. Part of the simulation (and of stateHash through the `weatherStories` save module).
 * One active closure story at a time: Avalanche > Thaw > Wind.
 */
export interface StoryRun { key: number; tiles: readonly number[]; name: string }
export interface ActiveStory { id: StoryId; start: number; until: number; keys?: number[] }
export interface StoryLine { id: StoryId; text: string }

export interface StoryDeps {
  /** Absolute day (year x 180 + day). */
  today(): number;
  hour(): number;
  weather: { current: { kind: WeatherKind; intensity: number; wind: number; snowline: number; fog?: number }; spell: number };
  /** The persistent run id (`StoryRun.key`) of the piste run owning a tile. */
  keyOf(tile: number): number | undefined;
  /** Piste runs (the same list OpenStatus evaluates). */
  runs(): ReadonlyArray<StoryRun>;
  /** World altitude (y) of a tile, snow depth (m) of a tile. */
  altitude(i: number): number;
  depth(i: number): number;
  /** Danger score of the tiles (the avalanche model) and its 1..5 level. */
  danger(tiles: readonly number[]): number;
  dangerLevel(score: number): number;
  reopenScore: number;
  /** The slope is loaded (fresh snow): the hourly danger review only runs then, or while a hold is on. */
  loaded(): boolean;
  /** Patrol cover of the run (>= half its tiles). */
  covered(tiles: readonly number[]): boolean;
  /** Is a race / Park Jam booked or running on this run today (Thaw leaves it alone while it has snow)? */
  eventRun(tiles: readonly number[]): boolean;
  /** Something with snow on the ground (rain-on-snow trigger). */
  anySnow(): boolean;
  closeTiles(tiles: number[], reason: string, ticks: number): void;
  clearClosures(reason: string): void;
  /** Lifts a wind hold would stop (chairs / gondolas whose top is high; the concert gondola excluded). */
  windLifts(): number;
  /** Lifts a fog hold would stop (chairs / gondolas whose top is above the fog layer; the concert gondola excluded). Optional: absent = 0. */
  fogLifts?(): number;
  news(msg: string): void;
  cheer(amount: number): void;
  earn(amount: number): void;
}

const winterKey = (abs: number): number => Math.floor(abs / DAYS_PER_YEAR);
const doy = (abs: number): number => ((abs % DAYS_PER_YEAR) + DAYS_PER_YEAR) % DAYS_PER_YEAR;
/** Sim days of year: winter = Dec..Mar (month index >= 8 of the sim year, which starts in April), spring = first two months. */
const isWinter = (abs: number): boolean => Math.floor(doy(abs) / 15) >= 8;
const isSpring = (abs: number): boolean => Math.floor(doy(abs) / 15) < 2;

interface Counts { thaw: number; wind: number; bluebird: number; powder: number; ava: Record<number, number>; /** Fog mornings this winter (0.12.0; absent = 0 so saves and hashes without fog are unchanged). */ fog?: number }
const fresh = (): Counts => ({ thaw: 0, wind: 0, bluebird: 0, powder: 0, ava: {} });

export class WeatherStories {
  active: ActiveStory[] = [];
  private winter = -1;
  private counts: Counts = fresh();
  private prev = { day: -1, kind: 'clear' as WeatherKind, intensity: 0 };
  private warmDays = 0;
  private powderPending = -1;
  private lastPowder = -1e9;
  private bluebirdDue = -1;
  /** Wind: derived on the day roll, becomes a story at 09:00 when a lift would be held. */
  private windToday = -1;
  private ft = { day: -1, riders: 0, paid: 0 };
  /** Most early riders on one powder morning, lifetime (the *First tracks* achievement). */
  bestMorning = 0;
  /** Stories started, lifetime (stats / tests). */
  readonly started: Record<StoryId, number> = { powder: 0, thaw: 0, avalanche: 0, wind: 0, bluebird: 0, fog: 0 };
  version = 0;

  constructor(private d: StoryDeps, private enabled = true) {}

  setEnabled(on: boolean): void { this.enabled = on; }
  get isEnabled(): boolean { return this.enabled; }

  // ---------- queries ----------
  has(id: StoryId, day = this.d.today()): boolean { return this.active.some((a) => a.id === id && day >= a.start && day < a.until); }
  get(id: StoryId): ActiveStory | undefined { return this.active.find((a) => a.id === id); }
  /** Arrival multiplier (exactly 1 with nothing on). */
  arrivalMult(): number {
    if (!this.enabled) return 1;
    return (this.has('powder') ? STORY.powder.arrivalMult : 1) * (this.has('bluebird') ? STORY.bluebird.arrivalMult : 1) * (this.has('fog') && this.d.hour() >= FOG.to ? FOG.lateMult : 1);
  }
  /** A wind hold is on right now (10:00-14:00 of a held day). */
  windy(hour = this.d.hour()): boolean { return this.enabled && this.has('wind') && hour >= STORY.wind.from && hour < STORY.wind.to; }
  /** A fog hold is on right now (08:00-11:00 of a fog morning). */
  foggy(hour = this.d.hour()): boolean { return this.enabled && this.has('fog') && hour >= FOG.from && hour < FOG.to; }
  /** Is this run (any of these tiles) on an avalanche hold? */
  holdsTiles(tiles: readonly number[]): boolean {
    const a = this.get('avalanche');
    if (!a?.keys) return false;
    const t0 = tiles[0];
    if (t0 === undefined) return false;
    const k = this.d.keyOf(t0);
    return k !== undefined && a.keys.includes(k);
  }
  /** Early riders of today's powder morning. */
  firstTracks(): { riders: number; paid: number } { return this.ft.day === this.d.today() ? { riders: this.ft.riders, paid: this.ft.paid } : { riders: 0, paid: 0 }; }
  /** UI: one line per running story. */
  lines(): StoryLine[] {
    const t = this.d.today(), out: StoryLine[] = [];
    for (const a of this.active) if (t >= a.start && t < a.until) out.push({ id: a.id, text: this.lineOf(a) });
    return out;
  }
  private lineOf(a: ActiveStory): string {
    switch (a.id) {
      case 'powder': return 'Powder morning: fresh tracks';
      case 'thaw': return 'Thaw: the low runs are melting';
      case 'avalanche': return 'Avalanche danger: uncovered runs on hold';
      case 'wind': return `Wind hold: top lifts ${STORY.wind.from}:00-${STORY.wind.to}:00`;
      case 'bluebird': return 'Bluebird day';
      case 'fog': return `Fog: the upper lifts are closed ${FOG.from}:00-${FOG.to}:00`;
    }
  }

  // ---------- time ----------
  onDay(): void {
    const t = this.d.today(), w = this.d.weather.current;
    if (!this.enabled) { this.prev = { day: t, kind: w.kind, intensity: w.intensity }; return; }
    const wk = winterKey(t);
    if (wk !== this.winter) { this.winter = wk; this.counts = fresh(); }
    const wasPrev = this.prev;
    const before = this.active.length;
    // expire finished stories
    const ended = this.active.filter((a) => t >= a.until);
    this.active = this.active.filter((a) => t < a.until);
    for (const a of ended) {
      if (a.id === 'thaw') { this.d.clearClosures(STORY.thaw.reason); this.d.news('The thaw is over: the lower runs are skiable again wherever snow is left.'); }
      if (a.id === 'avalanche') { this.d.clearClosures(STORY.avalanche.reason); this.bluebirdDue = t; }
      if (a.id === 'wind') this.bluebirdDue = t;
    }
    const winter = isWinter(t);
    // ---- powder morning: the clear / cloudy morning after a powder snowfall
    if (winter && wasPrev.day === t - 1 && wasPrev.kind === 'heavySnow' && wasPrev.intensity >= STORY.powder.minIntensity) this.powderPending = t;
    if (this.powderPending >= 0 && t - this.powderPending > STORY.powder.pendingDays) this.powderPending = -1;
    if (winter && this.powderPending >= 0 && (w.kind === 'clear' || w.kind === 'cloudy') && t - this.lastPowder >= STORY.powder.cooldownDays) {
      this.powderPending = -1; this.lastPowder = t; this.counts.powder++;
      this.begin('powder', t, t + 1);
      this.d.cheer(STORY.powder.cheer);
      this.d.news('Fresh tracks! Yesterday\'s snow is untouched this morning. Skiers are queueing for the first lifts.');
    }
    // ---- bluebird: the first clear day after a wind / avalanche story
    if (winter && this.bluebirdDue >= 0) {
      if (t - this.bluebirdDue > STORY.bluebird.withinDays) this.bluebirdDue = -1;
      else if (w.kind === 'clear' && !this.has('powder') && !this.has('avalanche') && this.counts.bluebird < STORY.bluebird.perWinter) {
        this.bluebirdDue = -1; this.counts.bluebird++;
        this.begin('bluebird', t, t + 1);
        this.d.news('Bluebird day: not a cloud in the sky. Everyone wants to be out on the snow.');
      }
    }
    // ---- thaw
    const warmSeason = winter || isSpring(t);
    this.warmDays = warmSeason && this.d.weather.spell >= STORY.thaw.startAnomaly ? this.warmDays + 1 : 0;
    const th = this.get('thaw');
    if (!th && warmSeason && !this.has('avalanche') && this.counts.thaw < STORY.thaw.perWinter
      && (this.warmDays >= STORY.thaw.startDays || (w.kind === 'rain' && this.d.anySnow()))) {
      this.begin('thaw', t, t + STORY.thaw.maxDays);
      this.d.news('A warm spell: the snow is melting on the lower runs. Snowmaking can hold the base.');
    } else if (th && t - th.start >= STORY.thaw.minDays && this.d.weather.spell < STORY.thaw.endAnomaly && w.kind !== 'rain') {
      this.active = this.active.filter((a) => a !== th);
      this.d.clearClosures(STORY.thaw.reason);
      this.d.news('The thaw is over: the lower runs are skiable again wherever snow is left.');
    }
    if (this.get('thaw')) { this.counts.thaw++; if (this.has('avalanche')) this.d.clearClosures(STORY.thaw.reason); else this.refreshThaw(); }
    // ---- wind: derive the day (it becomes a story at 09:00 if a top lift would be held)
    this.windToday = -1;
    if (winter && this.counts.wind < STORY.wind.perWinter && w.kind !== 'storm' && w.kind !== 'rain'
      && ((w.kind === 'heavySnow' && w.wind >= STORY.wind.minWind) || (wasPrev.day === t - 1 && wasPrev.kind === 'heavySnow' && w.wind >= STORY.wind.frontMinWind))) this.windToday = t;
    // ---- an avalanche hold: the closure is refreshed daily (the hourly review ends it)
    const av = this.get('avalanche');
    if (av) this.refreshAvalanche();
    this.prev = { day: t, kind: w.kind, intensity: w.intensity };
    if (this.active.length !== before) this.version++;
  }

  onHour(hour: number): void {
    if (!this.enabled) return;
    const t = this.d.today();
    if (!isWinter(t)) return;
    if (hour === STORY.wind.from - 1 && this.windToday === t && !this.has('avalanche') && !this.has('thaw') && this.counts.wind < STORY.wind.perWinter && this.d.windLifts() > 0) {
      this.counts.wind++;
      this.begin('wind', t, t + 1);
      this.d.news(`Strong wind: the top chairlifts and gondolas go on hold from ${STORY.wind.from}:00 until about ${STORY.wind.to}:00. Lower lifts keep running.`);
    }
    if (hour === FOG.from - 1 && !this.has('fog') && this.windToday !== t && (this.d.weather.current.fog ?? 0) >= FOG.closeAt && (Math.imul(t + 7919, 2654435761) >>> 0) % 100 < FOG.share && (this.counts.fog ?? 0) < FOG.perWinter && (this.d.fogLifts?.() ?? 0) > 0) {
      this.counts.fog = (this.counts.fog ?? 0) + 1;
      this.begin('fog', t, t + 1);
      this.d.news(`Thick fog: the upper chairlifts and gondolas stay closed until about ${FOG.to}:00. Lower lifts keep running.`);
    }
    if (hour === FOG.to && this.has('fog')) this.d.news('The fog has lifted: clear skies and the upper lifts are running again. Late arrivals are heading up the mountain.');
    if (hour >= 5 && (this.d.loaded() || this.get('avalanche'))) this.reviewAvalanche(t);
  }

  /** A boarding (lift-pass hook): first-tracks bonus on a powder morning. */
  onRide(foot: boolean): void {
    if (!this.enabled || foot || !this.has('powder')) return;
    const t = this.d.today(), F = STORY.powder.firstTracks;
    if (this.d.hour() >= F.untilHour) return;
    if (this.ft.day !== t) this.ft = { day: t, riders: 0, paid: 0 };
    this.ft.riders++;
    if (this.ft.riders > this.bestMorning) this.bestMorning = this.ft.riders;
    if (this.ft.paid < F.capPerMorning) { const a = Math.min(F.perRider, F.capPerMorning - this.ft.paid); this.ft.paid += a; this.d.earn(a); }
  }

  // ---------- internals ----------
  private begin(id: StoryId, start: number, until: number, keys?: number[]): void {
    this.active.push({ id, start, until, ...(keys ? { keys } : {}) });
    this.started[id]++; this.version++;
  }

  /** Close the low part of every run that is too thin right now. */
  private refreshThaw(): void {
    this.d.clearClosures(STORY.thaw.reason);
    const T = STORY.thaw, line = this.d.weather.current.snowline + T.snowlineMarginM / TILE_METRES;
    for (const r of this.d.runs()) {
      if (r.tiles.length < 6 || this.holdsTiles(r.tiles)) continue;
      const sorted = [...r.tiles].sort((a, b) => this.d.altitude(a) - this.d.altitude(b));
      const low = sorted.slice(0, Math.max(3, Math.ceil(sorted.length * T.lowFraction)));
      let alt = 0, dep = 0;
      for (const i of low) { alt += this.d.altitude(i); dep += this.d.depth(i); }
      alt /= low.length; dep /= low.length;
      if (alt >= line || dep >= T.minDepth) continue;
      if (dep >= 0.15 && this.d.eventRun(r.tiles)) continue; // a booked course keeps its race while it still has some snow
      this.d.closeTiles([...r.tiles], T.reason, STORY.closureTicks);
    }
  }

  private reviewAvalanche(t: number): void {
    const A = STORY.avalanche;
    const cur = this.get('avalanche');
    const held = new Set<number>(cur?.keys ?? []);
    const next: number[] = [];
    let started = false;
    for (const r of this.d.runs()) {
      if (r.tiles.length < 6) continue;
      const score = this.d.danger(r.tiles);
      if (held.has(r.key)) { if (score >= this.d.reopenScore) next.push(r.key); continue; }
      if (this.d.dangerLevel(score) < A.level || this.d.covered(r.tiles)) continue;
      if ((this.counts.ava[r.key] ?? 0) >= A.perRunPerWinter) continue;
      this.counts.ava[r.key] = (this.counts.ava[r.key] ?? 0) + 1;
      next.push(r.key); started = true;
      this.d.news(`Avalanche danger on ${r.name}: closed until the slope settles. Patrol cover would let your team blast it at night.`);
    }
    if (!next.length) { if (cur) this.endAvalanche(); return; }
    if (cur) { cur.keys = next; if (started) cur.until = Math.max(cur.until, t + A.maxDays); }
    else { this.begin('avalanche', t, t + A.maxDays, next); this.d.clearClosures(STORY.thaw.reason); }
    this.refreshAvalanche();
    this.version++;
  }
  private refreshAvalanche(): void {
    const a = this.get('avalanche'); if (!a?.keys) return;
    this.d.clearClosures(STORY.avalanche.reason);
    const keys = new Set(a.keys);
    for (const r of this.d.runs()) if (keys.has(r.key)) this.d.closeTiles([...r.tiles], STORY.avalanche.reason, STORY.closureTicks);
  }
  private endAvalanche(): void {
    this.d.clearClosures(STORY.avalanche.reason);
    this.active = this.active.filter((a) => a.id !== 'avalanche');
    this.bluebirdDue = this.d.today(); this.version++;
    this.d.news('The avalanche danger has eased: the closed runs are open again.');
    if (this.get('thaw')) this.refreshThaw();
  }

  // ---------- save ----------
  /** `null` while pristine (a resort where nothing ever happened saves exactly as before). */
  serialize(): unknown {
    if (!this.active.length && this.winter < 0 && this.prev.day < 0) return null;
    return {
      v: 1, winter: this.winter, counts: { ...this.counts, ava: { ...this.counts.ava } }, prev: { ...this.prev }, warmDays: this.warmDays,
      pending: this.powderPending, lastPowder: this.lastPowder, due: this.bluebirdDue, windToday: this.windToday,
      active: this.active.map((a) => ({ ...a, ...(a.keys ? { keys: [...a.keys] } : {}) })), ft: { ...this.ft }, best: this.bestMorning, started: Object.fromEntries(Object.entries(this.started).filter(([k, v]) => k !== 'fog' || v > 0)),
    };
  }
  load(d: unknown): void {
    this.reset();
    const s = d as Record<string, any> | null; // eslint-disable-line @typescript-eslint/no-explicit-any
    if (!s || typeof s !== 'object') return;
    this.winter = typeof s.winter === 'number' ? s.winter : -1;
    this.counts = { ...fresh(), ...(s.counts ?? {}), ava: { ...(s.counts?.ava ?? {}) } };
    if (s.prev) this.prev = { day: s.prev.day ?? -1, kind: s.prev.kind ?? 'clear', intensity: s.prev.intensity ?? 0 };
    this.warmDays = s.warmDays ?? 0; this.powderPending = s.pending ?? -1; this.lastPowder = s.lastPowder ?? -1e9; this.bluebirdDue = s.due ?? -1; this.windToday = s.windToday ?? -1;
    this.active = ((s.active ?? []) as ActiveStory[]).map((a) => ({ ...a, ...(a.keys ? { keys: [...a.keys] } : {}) }));
    if (s.ft) this.ft = { day: s.ft.day ?? -1, riders: s.ft.riders ?? 0, paid: s.ft.paid ?? 0 };
    this.bestMorning = s.best ?? 0;
    for (const k of Object.keys(this.started) as StoryId[]) this.started[k] = s.started?.[k] ?? 0;
  }
  reset(): void {
    this.active = []; this.winter = -1; this.counts = fresh(); this.prev = { day: -1, kind: 'clear', intensity: 0 }; this.warmDays = 0; this.powderPending = -1;
    this.lastPowder = -1e9; this.bluebirdDue = -1; this.windToday = -1; this.ft = { day: -1, riders: 0, paid: 0 }; this.bestMorning = 0;
    for (const k of Object.keys(this.started) as StoryId[]) this.started[k] = 0;
    this.version++;
  }
}
