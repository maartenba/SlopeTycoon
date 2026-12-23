import { BUILDINGS, type BuildingDef } from '../../config/buildings';
import { EVENING } from '../../config/balance';
import { PRICE_TABLE, STAFF_WAGE_PER_DAY, type LedgerCategory } from '../../config/prices';
import type { WorldBuilding } from '../guests/GuestWorld';
import type { SeasonId } from '../../core/events';
import type { LodgingTier } from '../../config/prices';
import type { TourInfo } from './Tour';
import { CLIMB } from './Climbing';
import type { RentalStockInfo } from './Rental';
import { ZOO_FEED } from './PettingZoo';

/** Preference per guest type: [solo, couple, family, vip, budget, adventure]. */
export type Appeal = readonly [number, number, number, number, number, number];

export interface AttractionSpec {
  /** Free-form kind label (restaurant, rink, ...). */
  kind: string;
  /** Ticks one guest occupies a slot (10 ticks = 1 in-game hour). */
  serviceTicks: number;
  /** Simultaneous users; defaults to the catalog capacity. */
  slots?: number;
  /** Need effects applied when service completes. */
  effects: { hungerTo?: number; /** Snack: takes this much off the hunger (floor 0.05) instead of fixing it to a level (Coffee Stand, `hungerBy` 0.3: a cup and a bite, never the real meal). */ hungerBy?: number; fatigue?: number; happiness?: number; /** Comfort need: the urge is lowered to at most this (0 = fully relieved). Toilets 0, dining venues a little. */ urgeTo?: number };
  appeal: Appeal;
  /** Guests get ski/board/bike gear (rental). */
  grantsGear?: boolean;
  /** Only overnight guests may use it (lodging). */
  overnightOnly?: boolean;
  /** Overnight rooms (lodging); defaults to none. */
  rooms?: number;
  /** Lodging v2 (docs/lodging.md): price tier (nightly rate x tier multiplier, appeal vector shift). Absent = legacy (chalet / apartment: unchanged). */
  tier?: LodgingTier;
  /** Lodging v2: seasons in which the house takes guests; outside them it is "Closed for the season" (no check-ins). Absent = year-round. */
  seasonOpen?: readonly SeasonId[];
  /** Lodging v2 amenity. 'pool': `poolSlots` extra simultaneous `Using` places for overnight guests, `poolHappiness` bonus per visit. */
  amenity?: 'pool';
  poolSlots?: number;
  poolHappiness?: number;
  /** Campground: an evening campfire gathering (happiness for the campers, better with toilets nearby; the render burns a fire). */
  campfire?: boolean;
  /** Trekker beds (Mountain Hut): booked by multi-day hikers, separate from `rooms` (overnight resort guests). */
  beds?: number;
  /** Food / drink venue with evening opening hours (serves 08:00 - 23:00 winter / 22:30 summer; evening shift costs extra staff). */
  eveningShift?: boolean;
  /** Extra closed condition evaluated by the system, e.g. 'lake'. */
  extra?: 'lake';
  /** Climbing crag (Phase 6 Task 23, docs/climbing.md): the instructor is optional (no 'Closed: no staff'; half capacity without one). */
  optionalStaff?: boolean;
  /** Climbing crag: chance that a finished visit ends in a MINOR incident (twisted ankle, answered by the patrol), with / without the instructor on duty. */
  mishap?: { guided: number; unguided: number };
  /** Tour base (Phase 6 Task 5, docs/tours.md): TourDef id. Guests board in scheduled departures instead of one by one; see TourSystem. */
  tour?: string;
  /** Opening hours [from, to) for venues that are not an evening shift (Bakery 06:00 - 12:00, M7.4). Absent = whenever open. */
  hours?: readonly [number, number];
  /** Sky activity (M7.4, config/sky.ts): daylight + clear weather only; 'skydive' needs an active Grass Strip, 'glide' a Landing Field in reach. */
  sky?: 'skydive' | 'glide';
  /** Schirmbar (M7.8): winter-only slope bar with weather closures and the player's Closed switch (`schirmbarStatus`). Not a venue guests walk to: skiers stop mid-descent (`SCHIRMBAR_STOPS`). */
  schirmbar?: boolean;
  /** Hard cap on guests served per day (Schirmbar); absent = none. Saved in the stats (`today`, `todayDay`). */
  dailyCap?: number;
  /** Snow Tubing Park (0.16.0): winter-only, weather / thaw closures and the player's Closed switch (`tubingStatus`). */
  tubing?: boolean;
  /** Ski Museum / Cheese Dairy (0.18.0, config/indoor.ts): indoor village venues with a bad-weather pull and shared demand across copies. */
  indoor?: 'museum' | 'dairy';
  /** Tackle & bait hut (Phase 6 Task 49): a visit is a fishing trip (rod + bait extras, catches at the end; docs/anglers.md). */
  angling?: boolean;
}

export interface AttractionStats { /** Snow Tubing Park: paid sessions another system cut short (a guest pulled away mid-session: needs, injury). Absent elsewhere / when 0. */ cutShort?: number; /** Petting zoo: scoops of feed sold so far (docs/petting-zoo.md). Absent elsewhere / in old saves. */ fed?: number; /** Climbing crag: minor mishaps so far (patrol call-outs). Absent elsewhere. */ mishaps?: number; /** Tackle hut: fish caught so far. Absent elsewhere. */ catches?: number; /** Campground: evenings a campfire burned (inspector). */ fires?: number; /** Toilets: uses so far today and the absolute day they belong to (cleanliness). Absent elsewhere / in old saves. */ today?: number; todayDay?: number; /** Schirmbar: income of the day `todayDay` (inspector). Absent elsewhere. */ todayRev?: number; served: number; revenue: number; balked: number; reneged: number; turnedAway: number; nights: number; /** Revenue by in-game hour (24 buckets; restaurants / bars / terraces). Absent in old saves. */ hourly?: number[]; /** Restaurants (M7.2 food.surplus advice): days counted, the `served` mark of the day before and the moving average (about 10 days) of guests served per day. Absent elsewhere / in old saves. */ age?: number; servedMark?: number; recent?: number }

/** Plain data for the inspector / reports. */
export interface AttractionInfo {
  id: number; name: string; open: boolean; reason?: string;
  served: number; revenue: number; balked: number; reneged: number; nights: number;
  queue: number; users: number; capacity: number;
  /** Hour (0..23) with the most revenue so far, with its share (0..1); null without data / for non-venues. */
  busiestHour?: { hour: number; share: number } | null;
  price: number; maxPrice: number; billing: 'perUse' | 'perHour' | 'perNight'; unitPrice: number;
  staff: number; staffRequired: number; upkeepPerDay: number;
  /** Trekker beds (Mountain Hut): capacity, booked tonight, nights sold so far. */
  beds?: { total: number; used: number; sold: number };
  /** Campground: pitches, campers tonight, toilets within reach, evenings of fire. */
  camp?: { pitches: number; used: number; toilets: boolean; fires: number };
  /** Hotels (Small / Luxury, docs/hotels.md): rooms, occupied tonight, the nightly rate, and for the pool the guests in it, its places, the heating cost per day and whether it steams (filled by the page from the weather). */
  hotel?: { rooms: number; occupied: number; nightly: number; pool?: { users: number; slots: number; heatPerDay: number; steam: boolean } };
  /** Tour base: departures today, riders, next departure, route (TourSystem.info). */
  tour?: TourInfo;
  /** Tackle & bait hut (docs/anglers.md): Catch & release / Keep setting, fishing places, waters in reach with their stock, ice and noise state. */
  angling?: { keep: boolean; spots: number; piers: number; ice: boolean; noisy: boolean; catches: number; bodies: Array<{ key: string; name: string; kind: string; stock: number }> };
  /** Climbing crag: instructor on duty (guided) and the mishaps so far. */
  crag?: { guided: boolean; mishaps: number };
  /** Toilets (comfort need): guests served today and the per-day figure above which the block is overrun. */
  toilet?: { usesToday: number; perDay: number };
  /** Rental (docs/rental.md): skis / boards out vs in stock (pooled over the open rentals) and the shortages. */
  rental?: RentalStockInfo;
  /** Petting zoo (docs/petting-zoo.md): scoops of feed sold so far and the price of one. */
  zoo?: { fed: number; feedPrice: number };
  /** Thermal Spa (docs/spa.md): bathers now and the places, the heating cost a day, whether it steams, a Hot Spring Spa (a spring in reach) and how many spas share the guests. Filled by the page (weather). */
  spa?: { bathers: number; slots: number; heatPerDay: number; steam: boolean; hotSpring: boolean; spas: number };
  /** Schirmbar (docs/schirmbar.md): the player's switch, guests and income of today, the daily cap. */
  schirmbar?: { playerClosed: boolean; guestsToday: number; incomeToday: number; dailyCap: number };
  /** Snow Tubing Park (docs/snow-tubing.md): the player's switch, riders today, lifetime laps, tubes in the lanes, the ticket (3 laps). */
  tubing?: { playerClosed: boolean; ridersToday: number; laps: number; parks: number };
  /** Ski Museum / Cheese Dairy (docs/ski-museum.md, docs/cheese-dairy.md): visits / baskets today and in all, the bad-weather pull, the Alpine Farm label, the copies sharing the guests. */
  indoor?: { kind: 'museum' | 'dairy'; today: number; total: number; income: number; badWeather: boolean; farmCheese: boolean; almabtrieb: boolean; copies: number };
}

export interface InstanceSave { id: number; price: number; staff: number; stats: AttractionStats; open?: boolean; reason?: string; reported?: boolean; keep?: boolean; /** Schirmbar: closed by the player (additive; old saves have none). */ closed?: boolean }

/** Runtime state of one placed attraction: queue (FIFO with balking), service slots, price, staff, counters. */
export class Attraction {
  readonly def: BuildingDef;
  price: number;
  staff: number;
  /** Tackle hut setting: keep the catch (earns a little more, depletes the stock) instead of Catch & release (default). Saved only when true. */
  keep = false;
  /** Schirmbar: the player's Closed switch (saved only when true). */
  playerClosed = false;
  /** Tackle hut: fishing places right now (set by the system each tick); undefined = the catalog capacity. */
  slotsNow: number | undefined;
  /** Tackle hut inspector data (set by the attraction system). */
  anglingInfo: (() => AttractionInfo['angling'] | undefined) | undefined;
  /** Schirmbar inspector data (set by the attraction system). */
  schirmbarInfo: (() => AttractionInfo['schirmbar']) | undefined;
  /** Tubing park inspector data (set by the attraction system). */
  tubingInfo: (() => AttractionInfo['tubing']) | undefined;
  /** Museum / dairy inspector data (set by the attraction system). */
  indoorInfo: (() => AttractionInfo['indoor']) | undefined;
  /** Rental: stock of skis / boards (set by the attraction system). */
  rentalInfo: (() => RentalStockInfo) | undefined;
  /** Tour bases: inspector data (set by the attraction system). */
  tourInfo: (() => TourInfo | null) | undefined;
  /** Live price multiplier (markup % x seasonal schedule), set by the system; 1 = list price. */
  priceScale: () => number = () => 1;
  /** Hour-of-day price multiplier (evening drinks premium for venues); 1 = none. Set by the system. */
  hourScale: () => number = () => 1;
  open = true;
  reason: string | undefined;
  /** Last verdict reported through the bus (undefined = never). */
  reported: boolean | undefined;
  users: Array<{ id: number; end: number }> = [];
  queue: Array<{ id: number; since: number }> = [];
  stats: AttractionStats = { served: 0, revenue: 0, balked: 0, reneged: 0, turnedAway: 0, nights: 0 };

  constructor(readonly b: WorldBuilding, readonly spec: AttractionSpec) {
    this.def = BUILDINGS[b.type]!;
    this.price = PRICE_TABLE[b.type]?.price ?? 0;
    this.staff = this.def.staff;
  }

  get id(): number { return this.b.id; }
  get category(): LedgerCategory { return PRICE_TABLE[this.b.type]?.category ?? 'recreation'; }
  get billing(): 'perUse' | 'perHour' | 'perNight' { return PRICE_TABLE[this.b.type]?.billing ?? 'perUse'; }
  get maxPrice(): number { return PRICE_TABLE[this.b.type]?.max ?? 0; }

  baseCapacity(): number { return Math.max(1, (this.slotsNow ?? this.spec.slots ?? this.def.capacity) + (this.spec.amenity === 'pool' ? this.spec.poolSlots ?? 0 : 0)); }
  /** Staff ratio 0..1: understaffed attractions serve fewer guests at once. */
  staffFactor(): number {
    if (this.spec.optionalStaff && this.def.staff > 0) return CLIMB.unguidedShare + (1 - CLIMB.unguidedShare) * Math.min(1, this.staff / this.def.staff); // crag: runs without an instructor, at half capacity
    return this.def.staff > 0 ? Math.min(1, this.staff / this.def.staff) : 1;
  }
  /** Climbing crag: is an instructor on duty? */
  guided(): boolean { return this.def.staff > 0 && this.staff >= this.def.staff; }
  /** Simultaneous capacity after staffing. */
  capacity(): number { const f = this.staffFactor(); return f <= 0 ? 0 : Math.max(1, Math.floor(this.baseCapacity() * f)); }
  /** Extra staff beyond the requirement speed service up to +50 %. */
  serviceTime(): number {
    const req = this.def.staff;
    const speed = req > 0 && this.staff > req ? 1 + Math.min(0.5, 0.5 * (this.staff / req - 1)) : 1;
    return Math.max(1, Math.round(this.spec.serviceTicks / speed));
  }
  queueMax(): number { return Math.ceil(this.capacity() * 1.5) + 4; }
  /** Charge for one use (per-hour billing multiplies by service hours). */
  unitPrice(): number {
    const p = this.price * this.priceScale() * this.hourScale();
    return Math.round((this.billing === 'perHour' ? p * (this.spec.serviceTicks / 10) : p) * 100) / 100;
  }
  /** Daily upkeep including the wage of hired staff above/below the catalog requirement. */
  upkeepPerDay(): number { return Math.max(0, this.def.upkeep * (this.spec.eveningShift ? 1 + EVENING.staffCost : 1) + (this.staff - this.def.staff) * STAFF_WAGE_PER_DAY); }
  /** Credit revenue to its hour bucket. */
  recordRevenue(hour: number, amount: number): void { const h = (this.stats.hourly ??= new Array<number>(24).fill(0)); h[Math.floor(hour) % 24]! += amount; }
  busiestHour(): { hour: number; share: number } | null {
    const h = this.stats.hourly; if (!h) return null;
    const tot = h.reduce((a, b) => a + b, 0); if (tot <= 0) return null;
    let bi = 0; for (let i = 1; i < 24; i++) if (h[i]! > h[bi]!) bi = i;
    return { hour: bi, share: h[bi]! / tot };
  }
  get queueLength(): number { return this.queue.length; }
  get usersNow(): number { return this.users.length; }

  setPrice(p: number): void { this.price = Math.max(0, Math.min(this.maxPrice, p)); }
  setStaff(n: number): void { this.staff = this.def.staff === 0 ? 0 : Math.max(0, Math.min(this.def.staff * 2, Math.round(n))); }

  info(): AttractionInfo {
    return {
      id: this.id, name: this.def.name, open: this.open, reason: this.reason,
      served: this.stats.served, revenue: this.stats.revenue, balked: this.stats.balked, reneged: this.stats.reneged, nights: this.stats.nights,
      queue: this.queue.length, users: this.users.length, capacity: this.capacity(), busiestHour: this.busiestHour(),
      price: this.price, maxPrice: this.maxPrice, billing: this.billing, unitPrice: this.unitPrice(),
      staff: this.staff, staffRequired: this.def.staff, upkeepPerDay: this.upkeepPerDay(),
      ...(this.tourInfo ? { tour: this.tourInfo() ?? undefined } : {}),
      ...(this.spec.optionalStaff ? { crag: { guided: this.guided(), mishaps: this.stats.mishaps ?? 0 } } : {}),
      ...(this.spec.kind === 'zoo' ? { zoo: { fed: this.stats.fed ?? 0, feedPrice: ZOO_FEED.price } } : {}),
      ...(this.rentalInfo ? { rental: this.rentalInfo() } : {}),
      ...(this.schirmbarInfo ? { schirmbar: this.schirmbarInfo() } : {}),
      ...(this.tubingInfo ? { tubing: this.tubingInfo() } : {}),
      ...(this.indoorInfo ? { indoor: this.indoorInfo() } : {}),
      ...(this.anglingInfo ? { angling: this.anglingInfo() } : {}),
    };
  }

  save(): InstanceSave { return { id: this.b.id, price: this.price, staff: this.staff, stats: { ...this.stats, ...(this.stats.hourly ? { hourly: [...this.stats.hourly] } : {}) }, open: this.open, reason: this.reason, reported: this.reported, ...(this.keep ? { keep: true } : {}), ...(this.playerClosed ? { closed: true } : {}) }; }
  /** Queues / users are NOT restored (guests inside are released by the next membership check). */
  load(d: InstanceSave): void {
    this.price = d.price; this.staff = d.staff; this.stats = { ...d.stats, ...(d.stats.hourly ? { hourly: [...d.stats.hourly] } : {}) };
    if (d.open !== undefined) { this.open = d.open; this.reason = d.reason; this.reported = d.reported; }
    this.keep = d.keep === true;
    this.playerClosed = d.closed === true;
    this.queue = []; this.users = [];
  }
}

export const LOW: Appeal = [0.3, 0.3, 0.3, 0.3, 0.3, 0.3];
