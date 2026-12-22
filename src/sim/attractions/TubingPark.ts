import type { AttractionSpec } from './Attraction';
import type { SeasonId, WeatherKind } from '../../core/events';
import { TUBING, TUBING_REASON } from '../../config/tubing';

/**
 * Snow Tubing Park (0.16.0, docs/snow-tubing.md): a $12 ticket for three laps down groomed lanes. Appeal [solo, couple, family, vip, budget, adventure]:
 * families love it, couples and budget guests like it. No injury roll (supervised), no new RNG draw. Snow on the lanes is the generic `needs: ['snow']` check;
 * `tubingStatus` adds the season, the weather, a thaw and (the daylight window is the spec's `hours`, like the Bakery)  the player's switch.
 */
export const TUBING_SPECS: Record<string, AttractionSpec> = {
  tubingPark: { kind: 'tubing', serviceTicks: TUBING.serviceTicks, slots: TUBING.capacity, effects: { fatigue: 0.04, happiness: 0.1 }, appeal: [0.3, 0.7, 1.4, 0.2, 0.8, 0.4], tubing: true, hours: TUBING.hours },
};

export interface TubingInput {
  season: SeasonId;
  weather: { kind: WeatherKind; wind: number; fog: number };
  /** A thaw story is running (the low snow is melting). */
  thaw: boolean;
  playerClosed: boolean;
}
export interface TubingVerdict { open: boolean; reason?: string }

/** The ONE open / closed rule of the park (besides snow on the lanes and staff). Pure: no state, no RNG. Closed means no new sessions; riders finish theirs. */
export function tubingStatus(i: TubingInput): TubingVerdict {
  if (i.playerClosed) return { open: false, reason: TUBING_REASON.player };
  if (i.season !== 'winter') return { open: false, reason: TUBING_REASON.season };
  const w = i.weather;
  if (w.kind === 'storm') return { open: false, reason: TUBING_REASON.storm };
  if (w.kind === 'heavySnow') return { open: false, reason: TUBING_REASON.heavySnow };
  if (w.kind === 'rain') return { open: false, reason: TUBING_REASON.rain };
  if (i.thaw) return { open: false, reason: TUBING_REASON.thaw };
  if (w.wind > TUBING.maxWind) return { open: false, reason: TUBING_REASON.wind };
  if (w.fog >= TUBING.maxFog) return { open: false, reason: TUBING_REASON.fog };
  return { open: true };
}
