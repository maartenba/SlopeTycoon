import { Rng } from '../core/Rng';
import type { AudioEngine } from './AudioEngine';
import type { SfxName, Sfx } from './Sfx';
import type { NodeLike, ParamLike } from './backend';
import type { NodeScope } from './synth';
import type { SeasonId, WeatherKind } from '../core/events';
import { PROX } from '../config/audioProximity';
import { BarMusic } from './BarMusic';
import type { MusicHandoff } from './musicHold';
import { SAMPLE_RATES } from '../config/audioSamples';
import { apresLevel, natureGain, pondLevel, streamLevels } from './proximity';

export interface AmbienceState {
  season: SeasonId;
  weather: WeatherKind;
  /** Fractional hour of day 0..24. */
  hour: number;
  /** Today's sunrise / sunset hours (defaults 6.5 / 18.5, the equinox). */
  sunrise?: number;
  sunset?: number;
  /** Visible world height in tiles (camera.top - camera.bottom): small = zoomed in. */
  zoom: number;
  /** Camera target altitude, 0 (valley) .. 1 (summit). */
  altitude: number;
  /** Weather wind 0..1. */
  wind: number;
  /** Water tiles near the camera target, 0..1. */
  water: number;
  /** Guests within the listening radius. */
  crowd: number;
  /** Active-lift proximity 0..1 (1 = camera at a running lift). */
  lifts: number;
  /** Buildings (village) proximity 0..1. */
  buildings: number;
  /** Thermal Spa proximity 0..1 (0.9.2): the nearest OPEN spa; absent / 0 = none. Drives the lapping layer at PROX.spa.level of the pond level, even under winter ice. */
  spa?: number;
  /** Snow Tubing Park proximity 0..1 (0.16.0): the nearest OPEN park with riders; absent / 0 = none. Lifts the crowd murmur to PROX.tubing.level (quiet, only zoomed in like the crowd). */
  tubing?: number;
  /** Chapel proximity 0..1 (0.7.1). Present only while a connected chapel exists: the village hour chime then sounds from the chapel instead of from any building. Absent = the old behaviour. */
  chapel?: number;
  /** Cows near the camera. */
  cows: number;
  /** Snowcat grooming proximity 0..1 (0 = none active). */
  snowcat: number;
  /** Rescue helicopter proximity 0..1 (0 = none airborne). */
  heli: number;
  /** Quad tour proximity 0..1 (0 = no quad out; Phase 6 Task 22). Optional: absent = 0. */
  quad?: number;
  /** Horse sleigh proximity 0..1 (0 = no sleigh out; Phase 6 Task 31). Optional: absent = 0. */
  sleigh?: number;
  /** Working farm tractor proximity 0..1 (0 = none out near the listener; summer farm vehicles, docs/farm-work.md). Optional: absent = 0. */
  tractor?: number;
  /** Campfire proximity 0..1 (0 = no open campground near the listener; Phase 6 Task 19). Optional: absent = 0. */
  campfire?: number;
  /** Mountain concert proximity 0..1 (0 = no concert running near the listener; Task 41). Optional: absent = 0. */
  concert?: number;
  /** Carnival proximity 0..1 (0 = no Carnival parade running near the listener; M7.4). Optional: absent = 0. */
  carnival?: number;
  /** Snow cannon proximity 0..1 (0 = no cannon running near the listener; samples: mach-cannon). Optional: absent = 0. */
  cannon?: number;
  /** Walk mode: forest wind shelter 0..1 (0 = open ground, 1 = >= SHELTER.fullTrunks tree trunks within SHELTER.radius tiles). Only the walker's near-field view sets it. */
  shelter?: number;
  /** Tiles to the nearest stream / river tile within PROX.stream.reach (absent / Infinity = none). Sampled only while zoomed in. */
  streamDist?: number;
  /** Flow class (0 calm, 1 brisk, 2 rapids) of that nearest stream tile. Absent = brisk. */
  streamCls?: number;
  /** River / stream / pond ice (global freeze): water goes silent. */
  iceFrozen?: boolean;
  /** Proximity 0..1 (PROX.stations) to the stations / line of the nearest running gondola / cable car / funicular. Optional: absent = 0 (the per-kind recorded beds stay silent). */
  gondola?: number; cablecar?: number; funicular?: number;
  /** Sum of the OPEN Apres-Ski bars' proximity levels 0..1, already capped (0 = no open bar in reach; the zoom window is applied in the mix). */
  apres?: number;
}

/** Forest wind shelter: standing among trunks takes the edge off the wind bed. */
export const SHELTER = {
  /** Trunks within `radius` tiles of the walker for the full effect. */
  fullTrunks: 10, radius: 6,
  /** Wind bed reduction at full shelter (30 %). */
  windCut: 0.3,
} as const;
/** Pure: shelter 0..1 from a trunk count (linear up to SHELTER.fullTrunks). */
export const shelterFromTrunks = (n: number): number => Math.min(1, Math.max(0, n / SHELTER.fullTrunks));

export const LAYER_IDS = ['wind', 'rain', 'leaves', 'crickets', 'insects', 'crowd', 'lift', 'water', 'stream', 'rapids', 'apres', 'snowcat', 'heli', 'quad', 'sleigh', 'tractor', 'campfire', 'concert', 'carnival', 'muffled', 'cannon'] as const;
export type LayerId = (typeof LAYER_IDS)[number];
export const ONESHOT_IDS = ['birds', 'cowbells', 'bells', 'clanks', 'drips', 'creaks'] as const;
export type OneShotId = (typeof ONESHOT_IDS)[number];
export type AmbienceMix = Record<LayerId | OneShotId, number>;

/** Tunable constants (documented in docs/audio.md). */
export const AMB = {
  /** Zoom (visible tiles) at which a view counts as fully 'close' / fully 'far'. */
  closeZoom: 10, farZoom: 60,
  /** Walk mode (Task 12): the listener is the walker, which counts as a very close view (zoom proxy). Crowd / lift / birds / water are then at their near-field levels; the probe radius shrinks to ~8 tiles around the walker. */
  walkZoom: 6,
  /** Max one-shot rates per second at intensity 1. */
  rates: { birds: 0.8, cowbells: 0.15, clanks: 0.08, drips: 0.8, creaks: 0.1 } as const,
  /**
   * Village hour chime (owner "faint beep / honk very often" report, 2026-11-06). A game hour is only 6.25 s at 1x, and ANY building counts as the village, so the chime used to sound 1-3 strikes every
   * 6 s in daytime (measured 27-36 a minute at speed 3, `npm run audio:census`). Now: at most one chime every `minGapSec` (audio clock, so game speed does not change it), at most `maxStrikes`
   * strikes, only with the camera really in the village (`minBells` of the 0..1 buildings x zoom level; was 0.15). Before: no gap, 3 strikes, 0.15.
   */
  church: { minGapSec: 60, maxStrikes: 2, minBells: 0.3 } as const,
  /** Per-layer ceiling (linear gain on the ambience bus). */
  layerMax: { wind: 0.2, rain: 0.245, leaves: 0.2, crickets: 0.05, insects: 0.05, crowd: 0.2, lift: 0.16, water: 0.08, stream: 0.17, rapids: 0.14, apres: PROX.apres.murmurMax, snowcat: 0.16, heli: 0.2, quad: 0.045, sleigh: 0.03, tractor: 0.04, campfire: 0.035, concert: 0.04, carnival: 0.036, muffled: 0.175, cannon: 0.06 } as Record<LayerId, number>,
  /** Layer crossfade time constant (s). */
  fadeTc: 0.9,
};

const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));
/** Smooth bump: 1 between (a,b), ramping over `ramp` hours either side (no wrap). */
const window = (h: number, a: number, b: number, ramp = 1): number => clamp01(Math.min((h - (a - ramp)) / ramp, ((b + ramp) - h) / ramp));

/** Pure: game + camera state -> target gains (0..1) for the loop layers and intensities for the one-shot generators. */
export function ambienceMix(s: AmbienceState): AmbienceMix {
  const close = clamp01((AMB.farZoom - s.zoom) / (AMB.farZoom - AMB.closeZoom)), far = 1 - close;
  const h = ((s.hour % 24) + 24) % 24;
  const sr = s.sunrise ?? 6.5, ss = s.sunset ?? 18.5; // windows follow the sun (defaults reproduce the original fixed hours)
  const day = window(h, sr + 1, ss), dawn = window(h, sr - 1, sr + 2), dusk = window(h, ss - 0.5, ss + 3.5), night = 1 - window(h, sr - 1, ss + 3, 1.5);
  const winter = s.season === 'winter', summer = s.season === 'summer', spring = s.season === 'spring', autumn = s.season === 'autumn';
  const storm = s.weather === 'storm', rain = s.weather === 'rain', snowy = s.weather === 'snow' || s.weather === 'heavySnow';
  const wet = storm ? 1 : rain ? 0.7 : 0;
  const quiet = snowy ? 0.6 : 1; // snowfall softens everything
  const alt = clamp01(s.altitude), wind01 = clamp01(s.wind);

  const wind = clamp01(0.16 + 0.38 * alt + 0.45 * wind01 + (storm ? 0.3 : 0) + far * 0.1 + (winter || autumn ? 0.08 : 0)) * (snowy && !storm ? 0.75 : 1) * (night > 0.5 ? 0.85 : 1) * (1 - SHELTER.windCut * clamp01(s.shelter ?? 0));
  const muffled = clamp01((winter ? 0.4 : 0) + (snowy ? 0.45 : 0)) * (0.6 + 0.4 * close);
  const birdSeason = summer ? 0.8 : spring ? 0.65 : autumn ? 0.15 : 0.02;
  const nat = natureGain(close); // M-audio: nature is quiet in general and only comes forward when zoomed in (PROX.nature)
  const birds = clamp01(birdSeason * (0.45 * day + 0.55 * dawn)) * (1 - wet) * nat * quiet;
  const warm = summer ? 1 : spring || autumn ? 0.25 : 0;
  const crickets = clamp01(warm * clamp01(dusk * 0.9 + night * 0.7)) * (1 - wet) * nat;
  const insects = summer ? day * close * nat * (1 - wet) * 0.8 : 0;
  const rainL = wet * (0.7 + 0.3 * close);
  const leaves = autumn ? clamp01(0.25 + wind01) * nat * (1 - wet * 0.5) : 0;
  const crowdLevel = Math.max(1 - Math.exp(-Math.max(0, s.crowd) / 30), (s.tubing ?? 0) * PROX.tubing.level);
  const crowd = crowdLevel * (0.5 + 0.5 * close) * (1 - 0.8 * night) * quiet;
  const lift = clamp01(s.lifts) * (0.2 + 0.8 * close) * (1 - 0.5 * night);
  const iced = s.iceFrozen ?? winter; // pond lapping: silent under winter ice (the probe passes the real global freeze)
  const water = Math.max(pondLevel(s.water, s.zoom, iced) * (spring ? 1 : 0.8), (s.spa ?? 0) * PROX.spa.level * pondLevel(1, s.zoom, false)); // + an open spa (never frozen)
  const { brook: stream, rush: rapids } = streamLevels({ dist: s.streamDist, cls: s.streamCls, zoom: s.zoom, frozen: s.iceFrozen ?? false }) ;
  const apres = apresLevel(s.apres ?? 0, s.zoom) * (1 - wet * 0.3);
  const snowcat = clamp01(s.snowcat) * night * (0.4 + 0.6 * close);
  const heli = clamp01(s.heli) * (0.5 + 0.5 * close);
  const quad = clamp01(s.quad ?? 0) * (0.25 + 0.75 * close) * (1 - wet * 0.5); // a distant, very quiet motor drone while a quad tour is out
  // Campfire: a quiet crackle near an open campground, only while the fire burns (about 18:30-22:30), well below the crickets and the crowd
  const campfire = clamp01(s.campfire ?? 0) * Math.pow(close, 1.3) * window(h, 18.5, 22.5, 1) * (1 - wet);
  // Mountain concert: a faint distant music bed + crowd murmur while an event runs (the probe only reports a stage while a concert is on), camera near, daytime to late evening, damped by rain
  const concert = clamp01(s.concert ?? 0) * Math.pow(close, 1.2) * window(h, 11, 23, 1) * (1 - wet * 0.5) * quiet;
  // Carnival (M7.4): a distant, quiet brass oompah while the parade walks (10:00 - 16:00) and the camera is near; damped by rain
  const carnival = clamp01(s.carnival ?? 0) * Math.pow(close, 1.2) * window(h, 10, 16, 0.5) * (1 - wet * 0.5) * quiet;
  const cannon = clamp01(s.cannon ?? 0) * (0.3 + 0.7 * close) * (1 - wet * 0.3); // a running snow cannon: a steady hiss, only close by
  const sleigh = clamp01(s.sleigh ?? 0) * (0.25 + 0.75 * close) * (1 - wet * 0.6); // faint bells, only while a sleigh is out and the camera is near
  const tractor = clamp01(s.tractor ?? 0) * Math.pow(close, 1.4) * day * (1 - wet); // a working tractor: a low putt-putt, only with the camera close (zoomed in) and by day
  const cowSeason = summer ? 1 : spring || autumn ? 0.4 : 0;
  const cowbells = cowSeason * (1 - Math.exp(-Math.max(0, s.cows) / 3)) * close * nat * day * (1 - wet);
  const bells = clamp01(s.chapel ?? s.buildings) * day * close; // the village chime comes from the chapel when there is one (0.7.1)
  const clanks = lift * 0.9;
  const drips = spring ? close * nat * clamp01(0.3 + day) * (1 - wet * 0.5) * 0.6 : 0;
  const creaks = winter ? close * (0.3 + 0.5 * night) * quiet : 0;
  return { wind, rain: rainL, leaves, crickets, insects, crowd, lift, water, stream, rapids, apres, snowcat, heli, quad, sleigh, tractor, campfire, concert, carnival, muffled, cannon, birds, cowbells, bells, clanks, drips, creaks };
}

/** Extra bed gates that are not layers of the synth mix (per-kind lift beds near stations, the queue crowd near a busy lift base / the village, the bar crowd). Pure; `SamplePlayer.updateBeds` turns them into slot gains. */
export function bedExtras(s: AmbienceState, mix: AmbienceMix): Partial<Record<'gondola' | 'cableCar' | 'funicular' | 'crowdQueue' | 'barCrowd', number>> {
  const close = clamp01((AMB.farZoom - s.zoom) / (AMB.farZoom - AMB.closeZoom));
  const h = ((s.hour % 24) + 24) % 24, sr = s.sunrise ?? 6.5, ss = s.sunset ?? 18.5;
  const night = 1 - window(h, sr - 1, ss + 3, 1.5);
  const shape = (0.2 + 0.8 * close) * (1 - 0.5 * night); // the lift layer's zoom / night shaping
  return {
    gondola: clamp01(s.gondola ?? 0) * shape, cableCar: clamp01(s.cablecar ?? 0) * shape, funicular: clamp01(s.funicular ?? 0) * shape,
    crowdQueue: mix.crowd * clamp01(1.5 * Math.max(clamp01(s.lifts), clamp01(s.buildings))),
    barCrowd: mix.apres,
  };
}

type Builder = (s: NodeScope) => void;
const link = (...n: NodeLike[]): void => { for (let i = 0; i < n.length - 1; i++) n[i]!.connect(n[i + 1]!); };
/** Slow LFO modulating `param` by +-depth. */
function lfo(s: NodeScope, hz: number, depth: number, param: ParamLike, type = 'sine'): void {
  const o = s.osc(type, hz), g = s.gain(depth);
  o.connect(g); g.connect(param as unknown as NodeLike);
}
/** Natural-feeling slow drift: several sine LFOs at unrelated rates (no single audible period), summed on `param`. */
function wander(s: NodeScope, param: ParamLike, parts: ReadonlyArray<readonly [number, number]>): void { for (const [hz, depth] of parts) lfo(s, hz, depth, param); }

/**
 * Layer recipes: built once, then only their out-gain moves. Node counts are tiny (see tests budget).
 * Design rules (see docs/audio.md): noise beds only (no tonal oscillators, no resonant filters: every Q <= 1), every modulation is a slow sine or a sum of
 * unrelated slow sines (never square / sawtooth gates: they click), two noise reads at unrelated rates so the 9 s loop never shows, nothing narrow above 5 kHz.
 */
const LAYER_BUILDERS: Record<LayerId, Builder> = {
  wind: (s) => {
    const a = s.noiseSrc('pink'), b = s.noiseSrc('brown', 0.83), bg = s.gain(0.7), lp = s.filter('lowpass', 620, 0), hp = s.filter('highpass', 60, 0), gust = s.gain(0.55);
    wander(s, lp.frequency, [[0.043, 110], [0.071, 60]]); wander(s, gust.gain, [[0.037, 0.16], [0.071, 0.1], [0.13, 0.05]]);
    a.connect(lp); b.connect(bg); bg.connect(lp); link(lp, hp, gust, s.out);
  },
  rain: (s) => { const a = s.noiseSrc('pink'), b = s.noiseSrc('pink', 1.37), bg = s.gain(0.8), hp = s.filter('highpass', 700, 0), lp = s.filter('lowpass', 5200, 0), g = s.gain(0.9); wander(s, g.gain, [[0.09, 0.06], [0.17, 0.04]]); a.connect(hp); b.connect(bg); bg.connect(hp); link(hp, lp, g, s.out); },
  leaves: (s) => { const a = s.noiseSrc('pink'), b = s.noiseSrc('pink', 0.71), bg = s.gain(0.8), hp = s.filter('highpass', 1400, 0), lp = s.filter('lowpass', 4200, 0), gust = s.gain(0.5); wander(s, gust.gain, [[0.13, 0.25], [0.21, 0.15], [0.47, 0.06]]); a.connect(hp); b.connect(bg); bg.connect(hp); link(hp, lp, gust, s.out); },
  // Crickets: two raspy voices (band-limited noise, not a pure tone: the old 4.3 kHz sine beeped), smooth sine pulse trains (no hard gates = no clicks) in slow phrases; very quiet.
  crickets: (s) => {
    for (const [hz, pulse, phrase, rate] of [[3900, 19, 1.1, 1], [4400, 23, 0.8, 0.9]] as const) {
      const n = s.noiseSrc('pink', rate), bp = s.filter('bandpass', hz, 4), amp = s.gain(0.5), gate = s.gain(0.5), lp = s.filter('lowpass', 5200, 0), mk = s.gain(5);
      lfo(s, pulse, 0.5, amp.gain); lfo(s, phrase, 0.5, gate.gain); link(n, bp, mk, amp, gate, lp, s.out);
    }
  },
  // Meadow air: the old narrow 6.2 kHz Q 9 whine is gone; a faint, slowly breathing mid-high hush.
  insects: (s) => { const a = s.noiseSrc('pink'), bp = s.filter('bandpass', 2400, 0.5), lp = s.filter('lowpass', 3800, 0), g = s.gain(0.5); wander(s, g.gain, [[0.11, 0.25], [0.23, 0.15]]); link(a, bp, lp, g, s.out); },
  // Crowd: formant-shaped murmur (three broad bands), amplitude drifting at syllable-ish rates; low level.
  crowd: (s) => {
    const n0 = s.noiseSrc('pink'), n2 = s.noiseSrc('pink', 0.77), ng = s.gain(0.8), n = s.gain(1), sum = s.gain(0.6), lp = s.filter('lowpass', 3000, 0);
    n0.connect(n); n2.connect(ng); ng.connect(n);
    wander(s, sum.gain, [[0.4, 0.15], [3.1, 0.1], [4.7, 0.07]]);
    for (const [f, q, g] of [[350, 1.6, 1], [900, 1.8, 0.8], [2300, 2, 0.3]] as const) { const bp = s.filter('bandpass', f, q), gg = s.gain(g); n.connect(bp); link(bp, gg, sum); }
    link(sum, lp, s.out);
  },
  // Lift: low sheave rumble from filtered noise (the old 48 Hz saw hummed tonally).
  lift: (s) => { const n = s.noiseSrc('brown'), nf = s.filter('lowpass', 220, 0), hp = s.filter('highpass', 40, 0), m = s.noiseSrc('pink', 0.9), mf = s.filter('bandpass', 650, 0.6), mg = s.gain(0.3), g = s.gain(0.8); wander(s, g.gain, [[0.8, 0.06], [0.31, 0.05]]); link(n, nf, hp, g); link(m, mf, mg, g); g.connect(s.out); },
  // Water: pink noise in three broad bands, each drifting on its own slow rate (babble without a pitch).
  water: (s) => {
    const n0 = s.noiseSrc('pink'), n2 = s.noiseSrc('pink', 1.21), n = s.gain(1), sum = s.gain(0.7), lp = s.filter('lowpass', 4200, 0);
    n0.connect(n); n2.connect(n);
    for (const [f, q, g, hz] of [[450, 0.7, 0.8, 0.55], [1300, 0.9, 0.6, 0.93], [3000, 1, 0.25, 1.7]] as const) { const bp = s.filter('bandpass', f, q), gg = s.gain(g); wander(s, gg.gain, [[hz, 0.22], [hz * 0.37, 0.12]]); n.connect(bp); link(bp, gg, sum); }
    link(sum, lp, s.out);
  },
  // Stream (PROX.stream): a brook = pink noise in three broad bands whose levels bubble on fast, unrelated sines (never a gate: no clicks); no pitch, no resonance.
  stream: (s) => {
    const n0 = s.noiseSrc('pink', 0.9), n2 = s.noiseSrc('pink', 1.33), n = s.gain(1), sum = s.gain(0.7), lp = s.filter('lowpass', 3600, 0);
    n0.connect(n); n2.connect(n);
    for (const [f, q, g, hz, depth] of [[380, 0.7, 0.8, 0.9, 0.2], [1100, 0.9, 0.55, 3.3, 0.3], [2600, 1, 0.3, 6.1, 0.35]] as const) { const bp = s.filter('bandpass', f, q), gg = s.gain(g); wander(s, gg.gain, [[hz, depth * g], [hz * 0.43, depth * g * 0.5]]); n.connect(bp); link(bp, gg, sum); }
    link(sum, lp, s.out);
  },
  // Rapids: a broader, brighter hiss with a slow surge (rushing water over stones).
  rapids: (s) => { const a = s.noiseSrc('pink', 1.1), b = s.noiseSrc('white', 0.6), bg = s.gain(0.12), hp = s.filter('highpass', 500, 0), lp = s.filter('lowpass', 5000, 0), g = s.gain(0.7); wander(s, g.gain, [[0.23, 0.16], [0.61, 0.1], [1.7, 0.05]]); a.connect(hp); b.connect(bg); bg.connect(hp); link(hp, lp, g, s.out); },
  // Apres bar murmur (PROX.apres): crowd babble + a rare-glass shimmer band; the music itself is BarMusic.ts. Quiet (ceiling 0.05).
  apres: (s) => {
    const n0 = s.noiseSrc('pink', 0.8), n2 = s.noiseSrc('pink', 1.17), n = s.gain(1), sum = s.gain(0.6), lp = s.filter('lowpass', 2600, 0);
    n0.connect(n); n2.connect(n);
    wander(s, sum.gain, [[0.5, 0.15], [2.3, 0.12], [5.1, 0.08]]);
    for (const [f, q, g] of [[320, 1.4, 1], [850, 1.6, 0.9], [1900, 1.8, 0.4]] as const) { const bp = s.filter('bandpass', f, q), gg = s.gain(g); n.connect(bp); link(bp, gg, sum); }
    link(sum, lp, s.out);
  },
  // Snowcat: engine rumble + a throb, noise only.
  snowcat: (s) => { const n = s.noiseSrc('brown'), f = s.filter('lowpass', 150, 0), hp = s.filter('highpass', 35, 0), m = s.noiseSrc('pink', 0.8), mf = s.filter('bandpass', 300, 0.7), mg = s.gain(0.3), g = s.gain(0.8); wander(s, g.gain, [[6.5, 0.1], [0.4, 0.05]]); link(n, f, hp, g); link(m, mf, mg, g); g.connect(s.out); },
  // Quad tour: low-passed brown noise with a slow irregular throb (a distant 4-stroke), kept far below the other beds.
  quad: (s) => { const n = s.noiseSrc('brown'), f = s.filter('lowpass', 170, 0), hp = s.filter('highpass', 50, 0), m = s.noiseSrc('pink', 0.77), mf = s.filter('bandpass', 260, 0.6), mg = s.gain(0.25), g = s.gain(0.7); wander(s, g.gain, [[9.5, 0.12], [0.5, 0.07]]); link(n, f, hp, g); link(m, mf, mg, g); g.connect(s.out); },
  // Farm tractor (docs/farm-work.md): a diesel putt-putt = low-passed brown noise + a mid band, amplitude pulsed at ~6 Hz (sub-audible LFO, never an oscillator tone); ceiling 0.04.
  tractor: (s) => { const n = s.noiseSrc('brown'), f = s.filter('lowpass', 210, 0), hp = s.filter('highpass', 45, 0), m = s.noiseSrc('pink', 0.83), mf = s.filter('bandpass', 330, 0.6), mg = s.gain(0.22), g = s.gain(0.7); wander(s, g.gain, [[6.1, 0.2], [3.05, 0.08], [0.37, 0.05]]); link(n, f, hp, g); link(m, mf, mg, g); g.connect(s.out); },
  // Sleigh bells: a soft high shimmer of band-limited noise that jingles on two unrelated fast sines (never a gate); the quietest layer (ceiling 0.03).
  sleigh: (s) => { const a = s.noiseSrc('pink', 1.3), bp = s.filter('bandpass', 3300, 1), g = s.gain(0.5); wander(s, g.gain, [[7.3, 0.3], [11.9, 0.15]]); link(a, bp, g, s.out); },
  // Campfire: band-passed pink noise whose level pops irregularly (two unrelated fast sines, never a gate: no clicks); very quiet and only 8 nodes (the whole bed is node-budgeted).
  campfire: (s) => {
    const a = s.noiseSrc('pink'), bp = s.filter('bandpass', 2600, 0.7), crack = s.gain(0.5);
    wander(s, crack.gain, [[9.1, 0.3], [3.7, 0.15]]);
    link(a, bp, crack, s.out);
  },
  // Mountain concert (Task 41): a distant music bed = pink noise through three broad band-passes on a G major triad (196 / 294 / 700 Hz, Q 1: noise only, no oscillator tone, no resonance),
  // a faint murmur band, slow sine drift; the ceiling is 0.04 (one of the quietest layers). ~11 nodes (the whole bed is node-budgeted).
  concert: (s) => {
    const n = s.noiseSrc('pink', 0.93), sum = s.gain(0.8), lp = s.filter('lowpass', 2200, 0);
    wander(s, sum.gain, [[0.19, 0.18], [0.41, 0.1]]);
    for (const f of [196, 294, 700] as const) { const bp = s.filter('bandpass', f, 1); link(n, bp, sum); }
    link(sum, lp, s.out);
  },
  // Carnival (M7.4): a faint brass bed = pink noise through two broad band-passes (a low tuba note and a horn) pulsed at the oompah beat (about 1.9 Hz); noise only, ceiling 0.036.
  carnival: (s) => {
    const n = s.noiseSrc('pink', 0.9), sum = s.gain(0.7), lp = s.filter('lowpass', 1800, 0);
    wander(s, sum.gain, [[1.9, 0.32], [0.23, 0.1]]);
    for (const f of [130, 392] as const) { const bp = s.filter('bandpass', f, 1.2); link(n, bp, sum); }
    link(sum, lp, s.out);
  },
  // Snow cannon (samples: mach-cannon): the synth twin is a steady high-passed air hiss with a slow surge; noise only, ceiling 0.06.
  cannon: (s) => { const a = s.noiseSrc('white', 0.9), hp = s.filter('highpass', 900, 0), lp = s.filter('lowpass', 6000, 0), g = s.gain(0.6); wander(s, g.gain, [[0.17, 0.12], [0.53, 0.06]]); link(a, hp, lp, g, s.out); },
  heli: (s) => { const n = s.noiseSrc('pink'), lp = s.filter('lowpass', 450, 0), chop = s.gain(0.55); wander(s, chop.gain, [[8.5, 0.28], [0.3, 0.08]]); link(n, lp, chop, s.out); },
  muffled: (s) => { const n = s.noiseSrc('brown'), hp = s.filter('highpass', 35, 0), f = s.filter('lowpass', 250, 0); link(n, hp, f, s.out); },
};

/** Hour-chime strikes for the village church. */
export function churchStrikes(hour: number, sunrise = 7, sunset = 19): number { return hour < sunrise + 1 || hour > sunset + 1 ? 0 : Math.min(3, ((hour + 11) % 12) + 1); }

/** Cosmetic-only randomness (never feeds the simulation), seeded from the clock so sessions differ. */
function defaultRng(): () => number { const r = new Rng((Date.now() ^ 0x5bd1e995) >>> 0); return () => r.next(); }

export class Ambience {
  private layers: Partial<Record<LayerId, NodeScope>> = {};
  private built = false;
  mix: AmbienceMix | null = null;
  lastState: AmbienceState | null = null;
  /** liftPan for clanks (-1..1). */
  liftPan = 0;
  /** Audio-clock time of the last church chime (the rate cap `AMB.church.minGapSec`). */
  private lastChime = -1e9;
  /** Bar music player (src/audio/BarMusic.ts). */
  readonly apres: BarMusic;

  constructor(private engine: AudioEngine, private sfx: Sfx, private rng: () => number = defaultRng(), handoff?: MusicHandoff, barOpts?: ConstructorParameters<typeof BarMusic>[2]) { this.apres = new BarMusic(engine, handoff, barOpts); }

  get layerCount(): number { return Object.keys(this.layers).length; }

  private ensureBuilt(): void {
    if (this.built || !this.engine.running) return;
    this.built = true;
    for (const id of LAYER_IDS) { const l = this.engine.createLayer('ambience', LAYER_BUILDERS[id]); if (l) this.layers[id] = l; }
  }

  /** Throttled (≈10 Hz) update. `dt` = seconds since the previous call. Allocation-light: no nodes are created here. */
  update(s: AmbienceState, dt: number): AmbienceMix {
    const mix = ambienceMix(s);
    this.mix = mix; this.lastState = s;
    if (!this.engine.running) return mix;
    this.ensureBuilt();
    const t = this.engine.now();
    // Recorded beds (SamplePlayer) take over from the synthesised layers as far as their buffers are ready (coverage); with no samples every scale is 1 (the synth alone, as before).
    const sp = this.sfx.samples, cov = sp ? sp.updateBeds(mix, s, AMB.layerMax, AMB.fadeTc, bedExtras(s, mix)) : {};
    for (const id of LAYER_IDS) this.layers[id]?.out.gain.setTargetAtTime(mix[id] * AMB.layerMax[id] * (sp ? sp.synthScale(id, cov) : 1), t, AMB.fadeTc);
    this.apres.update(mix.apres); // bar-music groove while an open bar is near and the camera is close; the game music is STOPPED meanwhile (MusicHandoff, hysteresis)
    const roll = (id: keyof typeof AMB.rates, sfx: SfxName, base: number, tag?: string): void => {
      const rate = mix[id] * AMB.rates[id];
      if (rate > 0.001 && this.rng() < rate * dt) this.sfx.play(sfx, { pitch: base * (0.85 + this.rng() * 0.4), pan: (this.rng() * 2 - 1) * 0.7, gain: (0.5 + 0.5 * mix[id]) * (id === 'birds' ? PROX.nature.chirpGain : 1), ...(tag ? { tag } : {}) });
    };
    // Bird calls (samples): a snow partridge by default, now and then a gull in the warm seasons; the synth chirp ignores the tag. A rare night bird on warm nights (the crickets' hours).
    roll('birds', 'birdChirp', 1, (s.season === 'summer' || s.season === 'spring') && this.rng() < 0.2 ? 'gull' : 'partridge');
    if (mix.crickets > 0.05 && sp?.roleReady('birdChirp', 'night') && this.rng() < SAMPLE_RATES.nightBird * mix.crickets * dt) this.sfx.play('birdChirp', { pitch: 0.95 + this.rng() * 0.1, pan: (this.rng() * 2 - 1) * 0.7, gain: 0.5 * PROX.nature.chirpGain, tag: 'night' });
    else if (mix.crickets > 0.05 && sp && !sp.roleReady('birdChirp', 'night')) sp.load(['bird-night-01']);
    // Extra one-shots (samples only; the synth beds carry the sound until their pools are decoded): leaves rustle in autumn, pond lapping, sleigh bells, thunder in a storm.
    if (sp) {
      const r = (role: 'rustle' | 'lap' | 'sleighBell', lvl: number, rate: number): void => { if (lvl > 0.02 && this.rng() < lvl * rate * dt) sp.playExtra(role, { pitch: 0.92 + this.rng() * 0.16, pan: (this.rng() * 2 - 1) * 0.6, gain: 0.4 + 0.6 * Math.min(1, lvl) }); };
      r('rustle', mix.leaves, SAMPLE_RATES.rustle); r('lap', mix.water, SAMPLE_RATES.lap); r('sleighBell', mix.sleigh, SAMPLE_RATES.sleighBell);
    }
    if (s.weather === 'storm' && this.rng() < SAMPLE_RATES.thunderStorm * dt) this.sfx.play('thunder', { pitch: 0.9 + this.rng() * 0.2, pan: (this.rng() * 2 - 1) * 0.5, gain: 0.6 + this.rng() * 0.4 });
    roll('cowbells', 'cowbell', 1); roll('drips', 'drip', 1); roll('creaks', 'creak', 1);
    const cr = mix.clanks * AMB.rates.clanks;
    if (cr > 0.001 && this.rng() < cr * dt) this.sfx.play('clank', { pitch: 0.8 + this.rng() * 0.3, pan: this.liftPan, gain: 0.2 + 0.5 * mix.clanks });
    return mix;
  }

  /** Called on `time:hour`: the village church strikes during the day when near buildings. */
  onHour(hour: number): void {
    if (!this.mix || this.mix.bells < AMB.church.minBells) return;
    const now = this.engine.now();
    if (now - this.lastChime < AMB.church.minGapSec) return;
    const n = Math.min(AMB.church.maxStrikes, churchStrikes(hour, this.lastState?.sunrise, this.lastState?.sunset));
    if (n > 0) this.lastChime = now;
    for (let i = 0; i < n; i++) this.sfx.play('churchBell', { delay: i * 1.8, gain: 0.4 + 0.6 * this.mix.bells });
  }

  /** A wedding bell (0.7.1): the chapel's synthesised bell, `AMB.church.maxStrikes` strikes at most, never closer than `minGapSec` to the last chime, only with the camera really at the chapel. */
  weddingBell(): void {
    const s = this.lastState;
    if (!s || s.chapel === undefined) return;
    const close = clamp01((AMB.farZoom - s.zoom) / (AMB.farZoom - AMB.closeZoom)), lvl = clamp01(s.chapel) * close;
    if (lvl < AMB.church.minBells) return;
    const now = this.engine.now();
    if (now - this.lastChime < AMB.church.minGapSec) return;
    this.lastChime = now;
    for (let i = 0; i < AMB.church.maxStrikes; i++) this.sfx.play('churchBell', { delay: i * 1.8, gain: 0.4 + 0.6 * lvl });
  }

  dispose(): void { this.apres.dispose(); for (const id of LAYER_IDS) this.layers[id]?.dispose(); this.layers = {}; this.built = false; }
}
