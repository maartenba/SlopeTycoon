/**
 * Per-run player settings (docs/runs.md), keyed by the PERSISTENT run id (`Names.pisteId`): manual open / close and the grooming priority.
 * Weekly traffic history lives next to it but is saved in an observer module (`runStats`): it never feeds back into the simulation.
 */
export type GroomMode = 'auto' | 'first' | 'skip';
export const GROOM_MODES: readonly GroomMode[] = ['auto', 'first', 'skip'];
export const GROOM_MODE_LABEL: Record<GroomMode, string> = { auto: 'Auto', first: 'Groom first', skip: 'Do not groom' };

export interface RunSettingsData { closed: number[]; groom: Array<[number, GroomMode]>; /** Race courses (0.8.0, docs/race-course.md): persistent run ids. Absent while there is none (saves and hashes of resorts without a course are unchanged). */ course?: number[]; /** Snow parks (0.9.0, docs/snow-park.md): persistent run ids. Absent while there is none. */ park?: number[]; /** Floodlit runs (0.12.0, docs/night-skiing.md): persistent run ids. Absent while there is none. */ lit?: number[] }

export class RunSettings {
  private closedSet = new Set<number>();
  private groomMap = new Map<number, GroomMode>();
  private courseSet = new Set<number>();
  private parkSet = new Set<number>();
  private litSet = new Set<number>();
  /** Bumps on every change (caches). */
  version = 0;
  /** Daily peak passes of the last 7 days per run id (oldest first). Observer-only. */
  private history = new Map<number, number[]>();
  private todayPeak = new Map<number, number>();
  private lastGroomed = new Map<number, number>();
  noteGroomed(id: number, absDay: number): void { this.lastGroomed.set(id, absDay); }
  /** Absolute day a snowcat last groomed any tile of the run (undefined: never). */
  lastGroomedDay(id: number): number | undefined { return this.lastGroomed.get(id); }

  isClosed(id: number): boolean { return this.closedSet.has(id); }
  setClosed(id: number, closed: boolean): boolean {
    if (closed === this.closedSet.has(id)) return false;
    if (closed) this.closedSet.add(id); else this.closedSet.delete(id);
    this.version++;
    return true;
  }
  isCourse(id: number): boolean { return this.courseSet.has(id); }
  setCourse(id: number, on: boolean): boolean {
    if (on === this.courseSet.has(id)) return false;
    if (on) this.courseSet.add(id); else this.courseSet.delete(id);
    this.version++;
    return true;
  }
  courseIds(): number[] { return [...this.courseSet].sort((a, b) => a - b); }
  isPark(id: number): boolean { return this.parkSet.has(id); }
  setPark(id: number, on: boolean): boolean {
    if (on === this.parkSet.has(id)) return false;
    if (on) this.parkSet.add(id); else this.parkSet.delete(id);
    this.version++;
    return true;
  }
  parkIds(): number[] { return [...this.parkSet].sort((a, b) => a - b); }
  isLit(id: number): boolean { return this.litSet.has(id); }
  setLit(id: number, on: boolean): boolean {
    if (on === this.litSet.has(id)) return false;
    if (on) this.litSet.add(id); else this.litSet.delete(id);
    this.version++;
    return true;
  }
  litIds(): number[] { return [...this.litSet].sort((a, b) => a - b); }
  groomMode(id: number): GroomMode { return this.groomMap.get(id) ?? 'auto'; }
  setGroomMode(id: number, m: GroomMode): boolean {
    if (m === this.groomMode(id)) return false;
    if (m === 'auto') this.groomMap.delete(id); else this.groomMap.set(id, m);
    this.version++;
    return true;
  }
  /** Forget settings of runs that no longer exist. Returns true when something was dropped. */
  prune(live: ReadonlySet<number>): boolean {
    let changed = false;
    for (const id of [...this.closedSet]) if (!live.has(id)) { this.closedSet.delete(id); changed = true; }
    for (const id of [...this.groomMap.keys()]) if (!live.has(id)) { this.groomMap.delete(id); changed = true; }
    for (const id of [...this.courseSet]) if (!live.has(id)) { this.courseSet.delete(id); changed = true; }
    for (const id of [...this.parkSet]) if (!live.has(id)) { this.parkSet.delete(id); changed = true; }
    for (const id of [...this.litSet]) if (!live.has(id)) { this.litSet.delete(id); changed = true; }
    for (const id of [...this.history.keys()]) if (!live.has(id)) this.history.delete(id);
    for (const id of [...this.lastGroomed.keys()]) if (!live.has(id)) this.lastGroomed.delete(id);
    if (changed) this.version++;
    return changed;
  }

  /** Record today's running peak for a run (call as often as you like; the day's value is the maximum). */
  notePasses(id: number, passes: number): void { if (passes > (this.todayPeak.get(id) ?? 0)) this.todayPeak.set(id, passes); }
  /** Day boundary: push today's peak into the 7-day ring. */
  rollDay(live: Iterable<number>): void {
    for (const id of live) {
      const h = this.history.get(id) ?? [];
      h.push(this.todayPeak.get(id) ?? 0);
      while (h.length > 7) h.shift();
      this.history.set(id, h);
    }
    this.todayPeak.clear();
  }
  /** Passes over the last 7 completed days (sum of daily peaks). */
  passesWeek(id: number): number { let s = 0; for (const v of this.history.get(id) ?? []) s += v; return s; }

  serialize(): RunSettingsData { return { closed: [...this.closedSet].sort((a, b) => a - b), groom: [...this.groomMap].sort((a, b) => a[0] - b[0]), ...(this.courseSet.size ? { course: this.courseIds() } : {}), ...(this.parkSet.size ? { park: this.parkIds() } : {}), ...(this.litSet.size ? { lit: this.litIds() } : {}) }; }
  load(d: Partial<RunSettingsData> | undefined): void {
    this.closedSet = new Set(d?.closed ?? []);
    this.groomMap = new Map((d?.groom ?? []).filter(([, m]) => GROOM_MODES.includes(m)));
    this.courseSet = new Set(d?.course ?? []);
    this.parkSet = new Set(d?.park ?? []);
    this.litSet = new Set(d?.lit ?? []);
    this.version++;
  }
  serializeStats(): { history: Array<[number, number[]]>; today: Array<[number, number]>; groomed: Array<[number, number]> } { return { history: [...this.history].sort((a, b) => a[0] - b[0]), today: [...this.todayPeak].sort((a, b) => a[0] - b[0]), groomed: [...this.lastGroomed].sort((a, b) => a[0] - b[0]) }; }
  loadStats(d: { history?: Array<[number, number[]]>; today?: Array<[number, number]>; groomed?: Array<[number, number]> } | undefined): void {
    this.history = new Map(d?.history ?? []); this.todayPeak = new Map(d?.today ?? []); this.lastGroomed = new Map(d?.groomed ?? []);
  }
  reset(): void { this.load(undefined); this.loadStats(undefined); }
}
