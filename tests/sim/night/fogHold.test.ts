import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { WeatherStories, type StoryDeps } from '../../../src/sim/weather/WeatherStories';
import { FOG } from '../../../src/config/night';

const WINTER = 130;
function mk(over: Partial<{ fog: number; lifts: number; kind: string; wind: number }> = {}) {
  const day = { v: 180 * 3 + WINTER, h: 7 }, news: string[] = [];
  const w = { current: { kind: (over.kind ?? 'clear') as 'clear', intensity: 0, wind: over.wind ?? 0.1, snowline: 5, fog: over.fog ?? 0.6 }, spell: 0 } as StoryDeps['weather'];
  const env = { lifts: over.lifts ?? 1 };
  const d = {
    today: () => day.v, hour: () => day.h, weather: w, keyOf: () => undefined, runs: () => [], altitude: () => 0, depth: () => 1, danger: () => 0, dangerLevel: () => 1, reopenScore: 0.5,
    loaded: () => false, covered: () => false, eventRun: () => false, anySnow: () => true, closeTiles: () => {}, clearClosures: () => {}, windLifts: () => 0, fogLifts: () => env.lifts,
    news: (m: string) => news.push(m), cheer: () => {}, earn: () => {},
  } as StoryDeps;
  return { s: new WeatherStories(d), day, news, w, env };
}
const morning = (h: ReturnType<typeof mk>): void => { h.s.onDay(); h.s.onHour(FOG.from - 1); };

const SHARE = FOG.share;
describe('fog hold', () => {
  beforeEach(() => { (FOG as { share: number }).share = 100; }); // every thick-fog day counts in these tests; the share hash has its own test below
  afterEach(() => { (FOG as { share: number }).share = SHARE; });
  it('a thick fog morning closes the upper lifts 08:00-11:00 and expires the next day', () => {
    const h = mk(); morning(h);
    expect(h.s.has('fog')).toBe(true);
    expect(h.s.foggy(7)).toBe(false); expect(h.s.foggy(8)).toBe(true); expect(h.s.foggy(10)).toBe(true); expect(h.s.foggy(11)).toBe(false);
    expect(h.news.some((n) => /fog/i.test(n))).toBe(true);
    h.day.v++; h.s.onDay(); expect(h.s.has('fog')).toBe(false);
  });
  it('thin fog, no high lift, or a wind day never closes anything', () => {
    let h = mk({ fog: 0.15 }); morning(h); expect(h.s.has('fog')).toBe(false);
    h = mk({ lifts: 0 }); morning(h); expect(h.s.has('fog')).toBe(false);
    h = mk({ kind: 'heavySnow', wind: 0.5 }); (h.w.current as { intensity: number }).intensity = 1; morning(h); expect(h.s.has('fog')).toBe(false);
  });
  it('fog lifts at 11:00: the arrivals of the rest of the day are x lateMult, with one news line', () => {
    const h = mk(); morning(h);
    h.day.h = 9; expect(h.s.arrivalMult()).toBe(1);
    h.day.h = FOG.to; h.s.onHour(FOG.to); expect(h.s.arrivalMult()).toBe(FOG.lateMult);
    expect(h.news.some((n) => /fog has lifted/i.test(n))).toBe(true);
    h.day.v++; h.s.onDay(); expect(h.s.arrivalMult()).toBe(1);
  });
  it('only a share of the fog days becomes a fog morning (a hash of the day, no RNG)', () => {
    (FOG as { share: number }).share = 55;
    let n = 0; const h = mk();
    for (let i = 0; i < 40; i++) { h.day.v += 7; h.day.h = 7; h.s.onDay(); h.s.onHour(FOG.from - 1); if (h.s.has('fog')) n++; }
    expect(n).toBeGreaterThan(5); expect(n).toBeLessThan(40);
  });
  it('at most three fog mornings a winter', () => {
    const h = mk(); let n = 0;
    for (let i = 0; i < 10; i++) { morning(h); if (h.s.has('fog')) n++; h.day.v++; }
    expect(n).toBe(FOG.perWinter); expect(FOG.perWinter).toBe(3);
  });
  it('serialises the fog count only once it has happened', () => {
    const h = mk({ fog: 0 }); h.s.onDay(); expect(JSON.stringify(h.s.serialize())).not.toContain('fog');
    const g = mk(); morning(g); expect(JSON.stringify(g.s.serialize())).toContain('"fog"');
  });
});
