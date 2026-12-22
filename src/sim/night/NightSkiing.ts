import { NIGHT } from '../../config/night';
import type { Run } from '../../world/Runs';
import type { RunSettings } from '../RunSettings';

/**
 * Night skiing (0.12.0, docs/night-skiing.md). A LIT run is a property of a RUN (`RunSettings.isLit`, saved in the `runs` module), exactly like a snow park:
 * no tile layer, no building. The masts are derived (never saved) as a pure function of the run's centre line. This system also owns the small
 * evening bookkeeping (the evening-ticket income against its daily cap, mast energy, night-shift staff cost) and the hash-based evening skier test.
 * No RNG anywhere: eligibility is a hash of (guest id, day).
 */
export type LitReason = 'locked' | 'gone' | 'shape' | 'tooMany' | 'money';
export const LIT_REASONS: Record<LitReason, string> = {
  locked: 'Floodlights unlock at resort level 2.',
  gone: 'That run no longer exists.',
  shape: 'This run is too short or has no clear line to light.',
  tooMany: 'At most one run in three can be floodlit.',
  money: 'Not enough cash for the masts.',
};

export interface Mast { x: number; y: number; run: number; /** the centre-line point the mast stands beside (the lamp faces it) */ cx: number; cy: number }

export interface NightDeps {
  size: number;
  runs(): readonly Run[];
  runId(r: Run): number;
  settings: RunSettings;
  /** A tile a mast must not stand on (water, a building, a lift): optional. */
  blocked?(tile: number): boolean;
  /** Level gate: null = open, else the reason. */
  gate(): string | null;
  /** Pay / refund the one-off mast cost (dollars). `pay` returns false when the cash is short. */
  pay(amount: number): boolean;
  refund(amount: number): void;
}

/** The masts of a run (pure): every `mastSpacing` centre-line tiles, alternating sides of the line. */
export function mastPositions(run: Run, size: number, blocked?: (tile: number) => boolean): Mast[] {
  const poly = run.poly, out: Mast[] = [];
  if (poly.length < NIGHT.minPoly) return out;
  let side = 1;
  for (let k = 2; k < poly.length - 1; k += NIGHT.mastSpacing) {
    const a = poly[Math.max(0, k - 1)]!, b = poly[Math.min(poly.length - 1, k + 1)]!, c = poly[k]!;
    let dx = (b % size) - (a % size), dy = ((b / size) | 0) - ((a / size) | 0);
    const len = Math.hypot(dx, dy) || 1; dx /= len; dy /= len;
    const cx = (c % size) + 0.5, cy = ((c / size) | 0) + 0.5;
    const x = cx - dy * NIGHT.mastOffset * side, y = cy + dx * NIGHT.mastOffset * side;
    side = -side;
    const tx = Math.floor(x), ty = Math.floor(y);
    if (tx < 0 || ty < 0 || tx >= size || ty >= size) continue;
    if (blocked && blocked(ty * size + tx)) continue;
    out.push({ x, y, run: run.index, cx, cy });
  }
  return out;
}

const hash = (id: number, salt: number): number => (Math.imul(id + salt, 2654435761) >>> 0) % 100;
/** Does this guest ski the evening on a lit run? Deterministic in (id, day, overnight); no RNG. */
export function nightSkier(id: number, day: number, overnight: boolean, stayShare: number = NIGHT.stayShare): boolean {
  return hash(id + day * 31, 15485863) < (overnight ? NIGHT.overnightShare : stayShare);
}

export class NightSkiing {
  /** Evening-ticket dollars taken today (cap bookkeeping) and lifetime. */
  private todayDay = -1; private todayTickets = 0; private todayLifts = 0;
  tickets = 0; ticketsIncome = 0;
  /** Cap on the evening ticket as a share of the day's lift income. `NIGHT.capShare` (Career); a scenario may raise it (`modifiers.night.capShare`, set by createSim, never saved). */
  capShare: number = NIGHT.capShare;
  /** The evening ticket as a share of the day ticket: `NIGHT.ticketShare`; a scenario may change it (`modifiers.night.ticketShare`, set by createSim, never saved). */
  ticketShare: number = NIGHT.ticketShare;
  /** Evening-ticket dollars of the running month and the share (percent of the lift income) of the last closed month (0.15.0, the scenario fact `eveningShare`). */
  private monthTickets = 0; private lastShare = 0;
  /** Lifetime cost of lighting ($): masts installed (net of refunds) + the energy + night-shift staff settled each day. Statistics / the economy guard. */
  costTotal = 0;
  /** Guests who paid today's evening ticket (cleared on the day roll). */
  private paid = new Set<number>();
  /** Evening-ticket dollars taken on the day the cap last looked at. */
  dayTickets(): number { return this.todayTickets; }
  hasPaid(id: number): boolean { return this.paid.has(id); }
  markPaid(id: number): void { this.paid.add(id); }
  /** Mast energy ($) and night-shift staff ($) booked since the last settlement. */
  private energyAcc = 0; private staffAcc = 0;
  /** Lifetime evening boardings and the best evening (the achievement). */
  boardings = 0; bestEvening = 0; private eveningRides = 0; private eveningDay = -1;
  /** Bumps whenever a lit run is switched (render / UI caches). */
  version = 0;
  private cache: { key: string; runs: readonly Run[]; masts: Mast[]; byRun: Map<number, Mast[]> } | null = null;

  constructor(private d: NightDeps) {}

  /** How many runs may be lit given the number of runs there are. */
  maxLit(): number { return Math.max(1, Math.floor(this.d.runs().length / NIGHT.runsPerLit)); }

  reasonFor(r: Run): LitReason | null {
    if (r.loop || r.synthetic || r.poly.length < NIGHT.minPoly) return 'shape';
    return null;
  }
  costOf(r: Run): number { return mastPositions(r, this.d.size, this.d.blocked).length * NIGHT.mastCost; }

  /** Switch a run's floodlights. On is refused with the reason; off refunds half the masts. */
  setLit(id: number, on: boolean): { ok: boolean; reason?: LitReason; cost?: number } {
    const r = this.d.runs().find((x) => this.d.runId(x) === id);
    const s = this.d.settings;
    if (!on) {
      if (!s.isLit(id)) return { ok: true };
      const refund = r ? Math.round(this.costOf(r) * NIGHT.refundShare) : 0;
      s.setLit(id, false); if (refund > 0) { this.d.refund(refund); this.costTotal -= refund; }
      this.version++; return { ok: true, cost: -refund };
    }
    if (s.isLit(id)) return { ok: true };
    if (!r) return { ok: false, reason: 'gone' };
    if (this.d.gate()) return { ok: false, reason: 'locked' };
    const why = this.reasonFor(r);
    if (why) return { ok: false, reason: why };
    if (s.litIds().length >= this.maxLit()) return { ok: false, reason: 'tooMany' };
    const cost = this.costOf(r);
    if (cost > 0 && !this.d.pay(cost)) return { ok: false, reason: 'money' };
    s.setLit(id, true); this.costTotal += cost; this.version++;
    return { ok: true, cost };
  }

  private structure(): { masts: Mast[]; byRun: Map<number, Mast[]> } {
    const runs = this.d.runs(), key = `${this.d.settings.version}`;
    if (this.cache && this.cache.key === key && this.cache.runs === runs) return this.cache;
    const masts: Mast[] = [], byRun = new Map<number, Mast[]>();
    for (const r of runs) {
      const id = this.d.runId(r);
      if (!this.d.settings.isLit(id)) continue;
      const m = mastPositions(r, this.d.size, this.d.blocked);
      byRun.set(id, m); for (const x of m) masts.push(x);
    }
    this.cache = { key, runs, masts, byRun };
    return this.cache;
  }
  /** Every mast of every lit run (the render view reads this). */
  masts(): readonly Mast[] { return this.structure().masts; }
  mastsOf(id: number): readonly Mast[] { return this.structure().byRun.get(id) ?? []; }
  litRuns(): Run[] { const ids = new Set(this.d.settings.litIds()); return this.d.runs().filter((r) => ids.has(this.d.runId(r))); }
  litCount(): number { return this.d.settings.litIds().length; }
  isLit(id: number): boolean { return this.d.settings.isLit(id); }
  /** Does a lit run start within reach of this top station (2 x 2 tiles at x, y)? */
  litAtTop(top: { x: number; y: number }): boolean {
    const N = this.d.size, R = NIGHT.topReach;
    for (const r of this.litRuns()) {
      for (let k = 0; k < Math.min(5, r.poly.length); k++) {
        const t = r.poly[k]!, tx = t % N, ty = (t / N) | 0;
        if (tx >= top.x - R && tx <= top.x + 1 + R && ty >= top.y - R && ty <= top.y + 1 + R) return true;
      }
    }
    return false;
  }
  /** Is this tile on a lit run? */
  tileLit(tile: number): boolean { for (const r of this.litRuns()) if (r.tiles.includes(tile)) return true; return false; }

  /** Rating bonus (facets), winter only (the caller gates the season). */
  ratingBonus(): number { return Math.min(NIGHT.ratingCap, NIGHT.ratingPerRun * this.litCount()); }

  // ---------- evening money ----------
  /** The evening ticket a staying day guest pays at the first evening boarding, capped at a share of today's lift income. Returns what was actually charged (0 = capped). */
  ticketFor(dayPrice: number, today: number, liftIncomeToday: number): number {
    this.roll(today);
    this.todayLifts = Math.max(this.todayLifts, liftIncomeToday);
    const want = Math.round(dayPrice * this.ticketShare * 100) / 100;
    const room = this.capShare * Math.max(liftIncomeToday, this.todayLifts) - this.todayTickets;
    if (want <= 0 || room < want) return 0;
    this.todayTickets += want; this.monthTickets += want; this.tickets++; this.ticketsIncome += want;
    return want;
  }
  /** Month close hook: the share of the closed month's lift income that came from evening tickets (percent). */
  closeMonth(liftIncome: number): void { this.lastShare = liftIncome > 0 ? (this.monthTickets / liftIncome) * 100 : 0; this.monthTickets = 0; }
  /** Evening tickets as a share (percent) of the last closed month's lift income. */
  eveningShare(): number { return this.lastShare; }
  /** A boarding during the night hours (count for the achievement). */
  noteRide(today: number): void {
    if (this.eveningDay !== today) { this.eveningDay = today; this.eveningRides = 0; }
    this.eveningRides++; this.boardings++;
    if (this.eveningRides > this.bestEvening) this.bestEvening = this.eveningRides;
  }
  private roll(day: number): void { if (this.todayDay !== day) { this.todayDay = day; this.todayTickets = 0; this.todayLifts = 0; this.paid.clear(); } }
  /** Day roll hook. */
  newDay(day: number): void { this.roll(day); }
  addEnergy(d: number): void { this.energyAcc += d; }
  addStaff(d: number): void { this.staffAcc += d; }
  /** Daily settlement: what the lit hours cost (energy dollars, staff dollars); resets. */
  settle(): { energy: number; staff: number } { const r = { energy: this.energyAcc, staff: this.staffAcc }; this.costTotal += r.energy + r.staff; this.energyAcc = 0; this.staffAcc = 0; return r; }
  /** Peek (UI): today's accumulating costs. */
  accrued(): { energy: number; staff: number } { return { energy: this.energyAcc, staff: this.staffAcc }; }

  // ---------- save ----------
  /** null while pristine (nothing lit, nothing sold). */
  serialize(): unknown {
    if (!this.tickets && !this.boardings && !this.energyAcc && !this.staffAcc && !this.d.settings.litIds().length) return null;
    return { v: 1, td: this.todayDay, tt: this.todayTickets, tl: this.todayLifts, t: this.tickets, ti: this.ticketsIncome, ea: this.energyAcc, sa: this.staffAcc, b: this.boardings, be: this.bestEvening, er: this.eveningRides, ed: this.eveningDay, pd: [...this.paid].sort((a, b) => a - b), ct: this.costTotal, ...(this.monthTickets ? { mt: this.monthTickets } : {}), ...(this.lastShare ? { ls: this.lastShare } : {}) };
  }
  load(d: unknown): void {
    this.reset();
    const s = d as (Record<string, number> & { pd?: number[] }) | null;
    if (!s || typeof s !== 'object') return;
    this.todayDay = s.td ?? -1; this.todayTickets = s.tt ?? 0; this.todayLifts = s.tl ?? 0; this.tickets = s.t ?? 0; this.ticketsIncome = s.ti ?? 0;
    this.energyAcc = s.ea ?? 0; this.staffAcc = s.sa ?? 0; this.boardings = s.b ?? 0; this.bestEvening = s.be ?? 0; this.eveningRides = s.er ?? 0; this.eveningDay = s.ed ?? -1; this.paid = new Set(s.pd ?? []); this.costTotal = s.ct ?? 0; this.monthTickets = s.mt ?? 0; this.lastShare = s.ls ?? 0;
  }
  reset(): void {
    this.todayDay = -1; this.todayTickets = 0; this.todayLifts = 0; this.tickets = 0; this.ticketsIncome = 0; this.energyAcc = 0; this.staffAcc = 0;
    this.boardings = 0; this.bestEvening = 0; this.eveningRides = 0; this.eveningDay = -1; this.paid.clear(); this.costTotal = 0; this.monthTickets = 0; this.lastShare = 0; this.cache = null; this.version++;
  }
}
