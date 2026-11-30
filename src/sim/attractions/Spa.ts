import type { AttractionSpec } from './Attraction';
import { SPA } from '../../config/energy';
import { SPA_USE } from '../../config/spa';

/**
 * Thermal Spa (0.9.2, docs/spa.md): a day-guest and overnight-guest venue with a heated outdoor pool. `amenity 'pool'` = Seniors' pool appeal (config/guestTypes.ts) and the Wellness & Views
 * prerequisite read it like the Luxury Hotel's pool; no `poolSlots` (all 24 places are the spa's own). A visit is 13 ticks (78 game minutes), $22 (PRICE_TABLE), cools the tiredness and
 * lifts the mood (+0.04 + 0.06 pool bonus = +0.10). Appeal [solo, couple, family, vip, budget, adventure]: couples and VIPs love it, families and adventure guests hardly.
 */
export const SPA_SPECS: Record<string, AttractionSpec> = {
  spa: { kind: 'spa', serviceTicks: 13, slots: 24, effects: { fatigue: -0.4, happiness: 0.04 }, appeal: [0.1, 0.3, 0.08, 0.35, 0.05, 0.05], amenity: 'pool', poolHappiness: 0.06, hours: SPA_USE.hours },
};

export interface SpringPt { x: number; y: number }
/** Pure: is a spring (natural site or placed spring) within `SPA.springRadius` tiles of the footprint centre? Derived each time, never saved. */
export function spaNearSpring(b: { x: number; y: number; w: number; h: number }, springs: readonly SpringPt[]): boolean {
  const cx = b.x + b.w / 2, cy = b.y + b.h / 2, r2 = SPA.springRadius * SPA.springRadius;
  for (const s of springs) if ((s.x + 0.5 - cx) ** 2 + (s.y + 0.5 - cy) ** 2 <= r2) return true;
  return false;
}
