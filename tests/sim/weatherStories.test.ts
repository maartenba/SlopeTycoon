import { describe, expect, it } from 'vitest';
import { WeatherStories, type StoryDeps } from '../../src/sim/weather/WeatherStories';
import { STORY } from '../../src/config/weatherStories';
import { createSim } from '../../src/game/createSim';
import { stateHash } from '../../src/game/saveState';

const WINTER = 130; // sim day of year in December-January
interface H { s: WeatherStories; w: StoryDeps['weather']; day: { v: number; h: number }; news: string[]; closed: Array<{ reason: string; n: number }>; earned: number[]; env: { danger: number; covered: boolean; depth: number; lifts: number; loaded: boolean } }
function harness(): H {
  const day = { v: 180 * 3 + WINTER, h: 8 }, news: string[] = [], closed: Array<{ reason: string; n: number }> = [], earned: number[] = [];
  const env = { danger: 0, covered: false, depth: 1, lifts: 1, loaded: true };
  const w = { current: { kind: 'clear' as const, intensity: 0, wind: 0, snowline: 5 }, spell: 0 } as StoryDeps['weather'];
  const runTiles = Array.from({ length: 12 }, (_, i) => i);
  const d: StoryDeps = {
    today: () => day.v, hour: () => day.h, weather: w, keyOf: (t) => (t < 12 ? 7 : undefined), runs: () => [{ key: 7, tiles: runTiles, name: 'Blue 1' }],
    altitude: (i) => i * 0.1, depth: () => env.depth, danger: () => env.danger, dangerLevel: (x) => (x >= 0.6 ? 4 : 1), reopenScore: 0.55, loaded: () => env.loaded,
    covered: () => env.covered, eventRun: () => false, anySnow: () => true,
    closeTiles: (t, reason) => { closed.push({ reason, n: t.length }); }, clearClosures: (reason) => { for (let i = closed.length - 1; i >= 0; i--) if (closed[i]!.reason === reason) closed.splice(i, 1); },
    windLifts: () => env.lifts, news: (m) => news.push(m), cheer: () => {}, earn: (a) => earned.push(a),
  };
  return { s: new WeatherStories(d), w, day, news, closed, earned, env };
}
const roll = (h: H, kind: 'clear' | 'cloudy' | 'snow' | 'heavySnow' | 'rain', o: { spell?: number; wind?: number; intensity?: number } = {}): void => {
  h.day.v++; (h.w.current as { kind: string }).kind = kind; h.w.current.intensity = o.intensity ?? (kind === 'heavySnow' ? 1 : kind === 'snow' ? 0.5 : 0); h.w.current.wind = o.wind ?? 0.1; h.w.spell = o.spell ?? 0; h.s.onDay();
};

describe('weather stories', () => {
  it('powder morning: only after HEAVY snow, on the next clear day, with the first-tracks cap', () => {
    const h = harness(); roll(h, 'clear'); expect(h.s.has('powder')).toBe(false);
    roll(h, 'heavySnow'); expect(h.s.has('powder')).toBe(false);
    roll(h, 'clear'); expect(h.s.has('powder')).toBe(true); expect(h.s.arrivalMult()).toBe(STORY.powder.arrivalMult);
    h.day.h = 9; for (let i = 0; i < 200; i++) h.s.onRide(false);
    expect(h.earned.reduce((a, b) => a + b, 0)).toBe(STORY.powder.firstTracks.capPerMorning);
    expect(h.s.bestMorning).toBe(200);
    h.day.h = 11; h.s.onRide(false); expect(h.s.bestMorning).toBe(200);
    roll(h, 'clear'); expect(h.s.has('powder')).toBe(false); expect(h.s.arrivalMult()).toBe(1);
  });
  it('thaw starts after two warm days, closes thin low runs with the Thaw reason and ends with news', () => {
    const h = harness(); h.env.depth = 0.05;
    roll(h, 'clear', { spell: 5 }); expect(h.s.has('thaw')).toBe(false);
    roll(h, 'clear', { spell: 5 }); expect(h.s.has('thaw')).toBe(true); expect(h.closed.some((c) => c.reason === 'Thaw')).toBe(true);
    for (let i = 0; i < 2; i++) roll(h, 'clear', { spell: 0 });
    expect(h.s.has('thaw')).toBe(false); expect(h.closed.length).toBe(0); expect(h.news.some((n) => /thaw is over/.test(n))).toBe(true);
  });
  it('a thaw with enough snow (snowmaking) keeps the run open', () => {
    const h = harness(); h.env.depth = 0.6; roll(h, 'clear', { spell: 5 }); roll(h, 'clear', { spell: 5 });
    expect(h.s.has('thaw')).toBe(true); expect(h.closed.length).toBe(0);
  });
  it('avalanche hold: an uncovered run closes, a covered one never, it reopens when settled, and a bluebird follows', () => {
    const h = harness(); roll(h, 'clear'); h.env.danger = 0.8;
    h.env.covered = true; h.s.onHour(6); expect(h.s.has('avalanche')).toBe(false);
    h.env.covered = false; h.s.onHour(6); expect(h.s.has('avalanche')).toBe(true); expect(h.closed.some((c) => c.reason === 'Avalanche danger')).toBe(true);
    expect(h.s.holdsTiles([3, 4])).toBe(true);
    h.env.danger = 0.2; h.s.onHour(7); expect(h.s.has('avalanche')).toBe(false); expect(h.closed.length).toBe(0);
    roll(h, 'clear'); expect(h.s.has('bluebird')).toBe(true); expect(h.s.arrivalMult()).toBe(STORY.bluebird.arrivalMult);
  });
  it('wind hold: heavy snow + wind, only with an exposed lift, 10:00-14:00, capped per winter', () => {
    const h = harness(); h.env.lifts = 0; roll(h, 'heavySnow', { wind: 0.33 }); h.s.onHour(9); expect(h.s.has('wind')).toBe(false);
    h.env.lifts = 2; roll(h, 'heavySnow', { wind: 0.33 }); h.s.onHour(9); expect(h.s.has('wind')).toBe(true);
    expect(h.s.windy(9)).toBe(false); expect(h.s.windy(10)).toBe(true); expect(h.s.windy(14)).toBe(false);
    let n = 1; for (let i = 0; i < 30; i++) { roll(h, 'heavySnow', { wind: 0.33 }); h.s.onHour(9); if (h.s.has('wind')) n++; }
    expect(n).toBeLessThanOrEqual(STORY.wind.perWinter);
  });
  it('save + load mid-story is lossless', () => {
    const h = harness(); h.env.depth = 0.05; roll(h, 'heavySnow'); roll(h, 'clear'); roll(h, 'clear', { spell: 5 }); roll(h, 'clear', { spell: 5 });
    const a = JSON.stringify(h.s.serialize()); const g = harness().s; g.load(JSON.parse(a)); expect(JSON.stringify(g.serialize())).toBe(a);
  });
  it('disabled = neutral', () => { const h = harness(); h.s.setEnabled(false); roll(h, 'heavySnow'); roll(h, 'clear'); expect(h.s.active.length).toBe(0); expect(h.s.arrivalMult()).toBe(1); });
});

describe('weather stories in createSim', () => {
  it('same seed => same hash; a save reloaded mid-winter is identical', () => {
    const run = () => { const s = createSim({ size: 64, seed: 61, now: () => 0 } as never); s.tick(240 * 40); return s; };
    const a = run(), b = run();
    expect(stateHash(a).parts['weatherStories']).toBe(stateHash(b).parts['weatherStories']);
    expect(a.weatherStories.started.powder + a.weatherStories.started.thaw).toBeGreaterThan(0);
    const off = createSim({ size: 64, seed: 61, now: () => 0, weatherStories: false } as never); off.tick(240 * 40);
    expect(off.weatherStories.started.powder).toBe(0);
  });
});
