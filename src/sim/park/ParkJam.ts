import { PARK } from '../../config/park';
import { RACE_DAY } from '../../config/race';
import { SPONSORS, SPONSOR_BY_ID, type Sponsor } from '../../config/raceSponsors';
import { weekStartOf } from '../race/RaceDay';
import type { ParkInfo } from './SnowPark';

/**
 * Park Jam day (0.9.1, docs/snow-park.md "Park Jam day"). The player books a freestyle contest on one of the snow parks for a winter weekend: the same booking rules as a Club Race
 * (level 3, 2 days notice, Saturday / Sunday, winter, 10:00-14:00) and ONE EVENT DAY A WEEK SHARED with race days and the World Cup. During the jam the park is closed to the public
 * (reason "Park Jam"), existing guests walk to the foot of the park and watch (cap 40), a field of riders is judged (a seeded hash of seed, day, park, rider x the park's shape and
 * features: nothing from a shared RNG), the park's sponsor (the race sponsor pool) pays a flat sum, and at 14:00 the winner and the score go into the news and the run inspector.
 * A running Snowboard Park Jam PROMOTION (a marketing campaign, not this event) adds a few riders and spectators. Saved with the `snowPark` module (v2).
 */
export interface JamBooking { park: number; day: number; /** Moved one day later by a weather hold (once). */ moved?: boolean }
export interface JamResult { day: number; park: number; name: string; winner: string; score: number; field: number; spectators: number; sponsor: string | null; earned: number }
export interface JamSession { park: number; day: number; name: string; field: number; shape: number; features: number; pipe: boolean; sponsor: string | null; spectators: number[] }
export interface JamSaved { bookings?: JamBooking[]; session?: JamSession | null; results?: JamResult[]; sponsors?: Array<[number, string]>; /** Lifetime jams held (0.10.0, snowPark module v3). Written only when > 0; an older save loads with its `results` length. */ held?: number }

export interface ParkJamDeps {
  seed: number;
  day(): number;
  weekday(abs: number): number;
  inSeason(abs: number): boolean;
  gate?(minLevel: number): string | null;
  funds(): number;
  pay(amount: number): boolean;
  refund(amount: number): void;
  earn(category: 'recreation' | 'other', amount: number): void;
  parks(): readonly ParkInfo[];
  parkName(p: ParkInfo): string;
  /** A race day / World Cup booked, held or running in that Monday-Sunday week (the shared weekly limit), or the World Cup covers the day. */
  raceInWeek(weekStart: number): boolean;
  worldCupOn(abs: number): boolean;
  /** Sponsors already used by race courses (the pool is shared; a park prefers an unused one). */
  usedSponsors(): ReadonlySet<string>;
  /** The Snowboard Park Jam promotion is running. */
  campaign(): boolean;
  close(p: ParkInfo, ticks: number): void;
  send(p: ParkInfo, n: number, taken: ReadonlySet<number>): number[];
  fed(ids: readonly number[]): void;
  news(msg: string): void;
  /** Weather stories (0.11.0): an avalanche hold keeps this park closed (the booking moves one day later, once). */
  held?(p: ParkInfo): boolean;
}

const mix = (a: number, b: number, c: number, d: number): number => {
  let h = (Math.imul(a | 0, 0x9e3779b1) ^ Math.imul(b | 0, 0x85ebca6b) ^ Math.imul(c | 0, 0xc2b2ae35) ^ Math.imul(d | 0, 0x27d4eb2f)) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d) >>> 0; h = Math.imul(h ^ (h >>> 15), 0x846ca68b) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

/** Pure: the judges' score (0..100) of each rider of a field, best first. */
export function jamScores(seed: number, day: number, park: number, field: number, shape: number, features: number, pipe: boolean): number[] {
  const S = PARK.jam.score, base = S.base + S.shapeWeight * shape + S.perFeature * Math.min(S.maxFeatures, features) + (pipe ? S.pipe : 0);
  const out: number[] = [];
  for (let k = 0; k < field; k++) out.push(Math.min(100, Math.round((base - S.spread / 2 + S.spread * mix(seed, day, park, 200 + k)) * 10) / 10));
  return out.sort((a, b) => b - a);
}

export class ParkJam {
  bookings: JamBooking[] = [];
  session: JamSession | null = null;
  results: JamResult[] = [];
  /** Park Jam days held, ever (`results` is capped). */
  held = 0;
  private sponsors = new Map<number, string>();
  version = 0;
  constructor(private d: ParkJamDeps) {}

  sponsorOf(park: number): Sponsor | null { const id = this.sponsors.get(park); return id ? SPONSOR_BY_ID[id] ?? null : null; }
  jamOn(park?: number): boolean { return !!this.session && (park === undefined || this.session.park === park); }
  lastResult(park: number): JamResult | null { return this.results.find((r) => r.park === park) ?? null; }
  nextBooking(park: number): JamBooking | null { return this.bookings.find((b) => b.park === park) ?? null; }
  /** Is a jam booked, running or already held in the Monday-Sunday week starting at `weekStart` (the shared weekly limit)? */
  inWeek(weekStart: number): boolean {
    const wk = (day: number): number => weekStartOf(day, this.d.weekday(day));
    return this.bookings.some((b) => wk(b.day) === weekStart) || (!!this.session && wk(this.session.day) === weekStart) || this.results.some((r) => wk(r.day) === weekStart);
  }
  arrivalMult(): number { return this.session && this.session.day === this.d.day() ? PARK.jam.arrivalMult : 1; }
  capFor(): number { return Math.min(PARK.jam.maxSpectators, PARK.jam.spectators + (this.d.campaign() ? PARK.jam.campaignSpectators : 0)); }

  requirement(): string | null { return this.d.gate?.(RACE_DAY.minLevel) ?? null; }
  blocker(park: number, day: number): string | null {
    const p = this.d.parks().find((x) => x.id === park);
    if (!p) return 'Pick a snow park';
    if (!p.valid) return 'The park is inactive';
    const req = this.requirement(); if (req) return req;
    if (day < this.d.day() + RACE_DAY.leadDays) return `Needs ${RACE_DAY.leadDays} days notice`;
    const wd = this.d.weekday(day);
    if (!RACE_DAY.weekdays.includes(wd)) return 'Only on a Saturday or Sunday';
    if (!this.d.inSeason(day)) return 'Only in winter';
    if (this.d.worldCupOn(day)) return 'The World Cup is on that day';
    const ws = weekStartOf(day, wd);
    if (this.inWeek(ws) || this.d.raceInWeek(ws)) return 'One event day a week is enough';
    if (this.d.funds() < PARK.jam.cost) return 'Not enough cash';
    return null;
  }
  book(park: number, day: number): boolean {
    if (this.blocker(park, day) || !this.d.pay(PARK.jam.cost)) return false;
    this.bookings.push({ park, day }); this.bookings.sort((a, b) => a.day - b.day);
    this.assignSponsor(park); this.version++;
    return true;
  }
  cancel(park: number, day: number): boolean {
    const i = this.bookings.findIndex((b) => b.park === park && b.day === day);
    if (i < 0 || day <= this.d.day()) return false;
    this.bookings.splice(i, 1); this.d.refund(Math.round(PARK.jam.cost * PARK.jam.refund)); this.version++;
    return true;
  }
  private assignSponsor(park: number): void {
    if (this.sponsors.has(park)) return;
    const taken = new Set([...this.sponsors.values(), ...this.d.usedSponsors()]);
    let k = Math.floor(mix(this.d.seed, park, 0x7a, 11) * SPONSORS.length);
    for (let n = 0; n < SPONSORS.length; n++, k++) { const s = SPONSORS[k % SPONSORS.length]!; if (!taken.has(s.id)) { this.sponsors.set(park, s.id); return; } }
    this.sponsors.set(park, SPONSORS[k % SPONSORS.length]!.id);
  }

  onDay(): void {
    const t = this.d.day(), n = this.bookings.length;
    this.bookings = this.bookings.filter((b) => b.day >= t);
    if (this.session && this.session.day !== t) { this.session = null; this.version++; }
    if (this.bookings.length !== n) this.version++;
  }
  onHour(hour: number): void {
    const t = this.d.day();
    if (hour === RACE_DAY.from) this.start(t);
    else if (this.session && this.session.day === t && hour === RACE_DAY.to) this.finish();
    else if (this.session && this.session.day === t && RACE_DAY.spectatorHours.includes(hour)) this.topUp();
  }
  private start(t: number): void {
    this.session = null;
    const booking = this.bookings.find((b) => b.day === t); if (!booking) return;
    this.bookings = this.bookings.filter((b) => b !== booking); this.version++;
    const p = this.d.parks().find((x) => x.id === booking.park);
    if (p && p.valid && !p.open && this.d.held?.(p)) {
      const nd = t + 1;
      if (!booking.moved && RACE_DAY.weekdays.includes(this.d.weekday(nd)) && this.d.inSeason(nd) && !this.d.worldCupOn(nd) && !this.bookings.some((b) => b.day === nd)) {
        this.bookings.push({ park: booking.park, day: nd, moved: true }); this.bookings.sort((a, b) => a.day - b.day);
        this.d.news(`Avalanche danger keeps ${this.d.parkName(p)} closed: the Park Jam moves one day later.`);
        return;
      }
      this.d.refund(PARK.jam.cost);
      this.d.news(`Avalanche danger keeps ${this.d.parkName(p)} closed and the Park Jam cannot move to another day. The fee is refunded.`);
      return;
    }
    if (!p || !p.valid || !p.open) {
      this.d.refund(PARK.jam.cost);
      this.d.news(`${PARK.jam.cancelled}${p ? ` (${this.d.parkName(p)} is ${p.valid ? 'closed' : 'inactive'})` : ''}. The fee is refunded.`);
      return;
    }
    this.assignSponsor(p.id);
    const sp = this.sponsorOf(p.id), promo = this.d.campaign();
    const [lo, hi] = PARK.jam.field, field = lo + Math.floor(mix(this.d.seed, t, p.id, 3) * (hi - lo + 1)) + (promo ? PARK.jam.campaignField : 0);
    this.session = { park: p.id, day: t, name: this.d.parkName(p), field, shape: p.shape, features: p.features, pipe: !!p.pipe, sponsor: sp?.id ?? null, spectators: [] };
    this.d.close(p, (RACE_DAY.to - RACE_DAY.from) * 10);
    this.d.news(`${this.session.name} Park Jam day: ${field} riders are warming up. The park is closed to the public until ${RACE_DAY.to}:00.${sp ? ` Sponsored by ${sp.name}.` : ''}`);
    this.version++;
    this.topUp();
  }
  private topUp(): void {
    const s = this.session; if (!s) return;
    const p = this.d.parks().find((x) => x.id === s.park); if (!p) return;
    const room = Math.min(RACE_DAY.perWave, this.capFor() - s.spectators.length);
    if (room <= 0) return;
    const got = this.d.send(p, room, new Set(s.spectators));
    if (got.length) { s.spectators.push(...got); this.version++; }
  }
  private finish(): void {
    const s = this.session; if (!s) return;
    const scores = jamScores(this.d.seed, s.day, s.park, s.field, s.shape, s.features, s.pipe), score = scores[0] ?? 0;
    const wi = Math.floor(mix(this.d.seed, s.day, s.park, 9) * RACE_DAY.winners.length);
    const winner = `${String.fromCharCode(65 + Math.floor(mix(this.d.seed, s.day, s.park, 10) * 26))}. ${RACE_DAY.winners[wi]!}`;
    const sp = s.sponsor ? SPONSOR_BY_ID[s.sponsor] ?? null : null;
    const fees = s.field * PARK.jam.entryFee;
    this.d.earn('recreation', fees);
    if (sp) this.d.earn('other', sp.pay);
    const earned = fees + (sp?.pay ?? 0);
    this.held++;
    this.results.unshift({ day: s.day, park: s.park, name: s.name, winner, score, field: s.field, spectators: s.spectators.length, sponsor: s.sponsor, earned });
    if (this.results.length > PARK.jam.keepResults) this.results.length = PARK.jam.keepResults;
    this.d.fed(s.spectators);
    this.d.news(`${s.name} Park Jam day: ${winner} wins with ${score.toFixed(1)} points (${s.field} riders, ${s.spectators.length} spectators).${sp?.line ? ` ${sp.line}` : ''}`);
    this.session = null; this.version++;
  }

  serialize(): JamSaved | null {
    if (!this.bookings.length && !this.session && !this.results.length && !this.sponsors.size) return null;
    return { bookings: this.bookings.map((b) => ({ ...b })), session: this.session ? { ...this.session, spectators: [...this.session.spectators] } : null, results: this.results.map((r) => ({ ...r })), sponsors: [...this.sponsors].sort((a, b) => a[0] - b[0]), ...(this.held > 0 ? { held: this.held } : {}) };
  }
  load(d: JamSaved | null | undefined): void {
    this.bookings = (d?.bookings ?? []).map((b) => ({ ...b }));
    this.session = d?.session ? { ...d.session, spectators: [...d.session.spectators] } : null;
    this.results = (d?.results ?? []).map((r) => ({ ...r }));
    this.sponsors = new Map((d?.sponsors ?? []).filter(([, id]) => !!SPONSOR_BY_ID[id]));
    this.held = typeof d?.held === 'number' ? d.held : this.results.length;
    this.version++;
  }
  reset(): void { this.load(null); }
}
