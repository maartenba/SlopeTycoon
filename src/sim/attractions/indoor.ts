import type { WeatherKind } from '../../core/events';
import { BAD_DAY_ARRIVALS, INDOOR_PULL, MUSEUM, DAIRY } from '../../config/indoor';
import type { AttractionSpec } from './Attraction';

/**
 * Ski Museum + Cheese Dairy (0.18.0): the pure helpers. No state, no RNG draw.
 * Appeal [solo, couple, family, vip, budget, adventure]: the museum suits couples and families, the dairy couples, VIPs and families.
 */
export const INDOOR_SPECS: Record<string, AttractionSpec> = {
  skiMuseum: { kind: 'museum', serviceTicks: MUSEUM.serviceTicks, slots: MUSEUM.capacity, effects: { happiness: 0.08, fatigue: -0.03 }, appeal: [0.18, 0.28, 0.32, 0.14, 0.2, 0.07], indoor: 'museum', hours: MUSEUM.hours },
  cheeseDairy: { kind: 'dairy', serviceTicks: DAIRY.serviceTicks, slots: DAIRY.capacity, effects: { hungerBy: 0.15, happiness: 0.06 }, appeal: [0.18, 0.45, 0.4, 0.36, 0.22, 0.09], indoor: 'dairy', hours: DAIRY.hours },
};

export interface IndoorWeather {
  kind: WeatherKind; fog: number;
  /** Weather stories running today (thaw, wind hold, avalanche hold, fog morning). */
  thaw?: boolean; wind?: boolean; avalanche?: boolean; foggy?: boolean;
}

/** Pull of the indoor venues today: `INDOOR_PULL.bad` on a bad-weather day (rain, storm, heavy snow, fog, a thaw / wind / avalanche story), else 1; never above the cap. */
export function indoorPull(w: IndoorWeather): number {
  const bad = w.kind === 'rain' || w.kind === 'storm' || w.kind === 'heavySnow' || w.fog >= INDOOR_PULL.fog || !!w.thaw || !!w.wind || !!w.avalanche || !!w.foggy;
  return bad ? Math.min(INDOOR_PULL.cap, INDOOR_PULL.bad) : 1;
}
/** The dairy feels half of the pull. */
export const dairyPull = (pull: number): number => 1 + (pull - 1) * INDOOR_PULL.dairyShare;

/** Arrivals factor of the day: `1 + min(cap, perMuseum x museums)` on a rain or storm day, else exactly 1 (also exactly 1 without a museum). */
export function badDayArrivals(kind: WeatherKind, museums: number): number {
  if (museums <= 0 || !BAD_DAY_ARRIVALS.kinds.includes(kind)) return 1;
  return 1 + Math.min(BAD_DAY_ARRIVALS.cap, BAD_DAY_ARRIVALS.perMuseum * museums);
}

/** Pure: an Alpine Farm within the dairy's radius (centre to centre) counts as its milk supplier in summer. */
export function dairyNearFarm(b: { x: number; y: number; w: number; h: number }, farms: ReadonlyArray<{ x: number; y: number; w: number; h: number }>): boolean {
  const cx = b.x + b.w / 2, cy = b.y + b.h / 2, r2 = DAIRY.farmRadius * DAIRY.farmRadius;
  for (const f of farms) if ((f.x + f.w / 2 - cx) ** 2 + (f.y + f.h / 2 - cy) ** 2 <= r2) return true;
  return false;
}
