import { describe, expect, it } from 'vitest';
import { DEFAULT_RENDER_SCALE, GUARD_SECONDS, MAX_PIXEL_RATIO, RENDER_SCALES, RENDER_SCALE_KEY, RenderScaleGuard, loadRenderScale, saveRenderScale, scaledPixelRatio } from '../../src/render/renderScale';

describe('render scale (0.10.1)', () => {
  it('1x never changes the pixel ratio; higher scales multiply it up to the ceiling', () => {
    for (const b of [1, 1.5, 2, 3]) expect(scaledPixelRatio(b, '1x')).toBe(b);
    expect(scaledPixelRatio(1, '2x')).toBe(2);
    expect(scaledPixelRatio(1.5, '1.5x')).toBeCloseTo(2.25);
    expect(scaledPixelRatio(2, '2x')).toBe(MAX_PIXEL_RATIO);
    expect(DEFAULT_RENDER_SCALE).toBe('1x');
    expect(RENDER_SCALES).toEqual(['1x', '1.5x', '2x']);
  });
  it('persists and falls back to 1x on junk', () => {
    const m = new Map<string, string>(); const st = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
    expect(loadRenderScale(st)).toBe('1x');
    saveRenderScale(st, '2x'); expect(m.get(RENDER_SCALE_KEY)).toBe('2x'); expect(loadRenderScale(st)).toBe('2x');
    m.set(RENDER_SCALE_KEY, '9x'); expect(loadRenderScale(st)).toBe('1x');
    expect(loadRenderScale(null)).toBe('1x');
  });
  it('the perf guard fires only for a raised scale that stays slow', () => {
    const g = new RenderScaleGuard(); let fired = false;
    for (let t = 0; t < GUARD_SECONDS + 1; t += 0.5) fired ||= g.feed(10, 0.5, '1x');
    expect(fired).toBe(false);
    for (let t = 0; t < GUARD_SECONDS - 1; t += 0.5) expect(g.feed(10, 0.5, '2x')).toBe(false);
    g.feed(60, 0.5, '2x'); // recovery resets the timer
    let n = 0; for (let t = 0; t < GUARD_SECONDS + 1; t += 0.5) if (g.feed(10, 0.5, '2x')) n++;
    expect(n).toBe(1);
  });
});

import { clampPixelRatio, MAX_BUFFER_AREA } from '../../src/render/renderScale';
describe('clampPixelRatio (iOS drawing-buffer cap)', () => {
  it('keeps the ratio when the buffer fits', () => { expect(clampPixelRatio(3, 390, 844)).toBe(3); });
  it('lowers it so the buffer stays under the area and side limits', () => {
    const r = clampPixelRatio(3, 1366, 1024, 4096, 4_000_000);
    expect(1366 * r * 1024 * r).toBeLessThanOrEqual(4_000_000 + 1);
    expect(clampPixelRatio(3, 2000, 900, 4096) * 2000).toBeLessThanOrEqual(4096);
    expect(clampPixelRatio(3, 3000, 3000) ** 2 * 9e6).toBeLessThanOrEqual(MAX_BUFFER_AREA + 1);
  });
  it('ignores a zero size', () => { expect(clampPixelRatio(2, 0, 0)).toBe(2); });
});
