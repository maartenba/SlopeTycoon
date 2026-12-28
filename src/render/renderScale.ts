/**
 * Render scale (0.10.1): Settings > Graphics > Render scale 1x / 1.5x / 2x. It multiplies the quality tier's pixel ratio (supersampling), which halves the
 * shimmer of building and lift edges while the camera moves. Default 1x = the old behaviour exactly. Render only, never saved in a game.
 */
export const RENDER_SCALES = ['1x', '1.5x', '2x'] as const;
export type RenderScale = (typeof RENDER_SCALES)[number];
export const RENDER_SCALE_KEY = 'slope.renderScale';
export const DEFAULT_RENDER_SCALE: RenderScale = '1x';
/** Hard ceiling on the final pixel ratio (3 x 3 = 9 pixels per CSS pixel is already more than any phone-class GPU should do). */
export const MAX_PIXEL_RATIO = 3;
/** Frame rate under which a raised scale is dropped back to 1x, sustained for `GUARD_SECONDS`. */
export const GUARD_FPS = 22;
export const GUARD_SECONDS = 6;

export const scaleValue = (s: RenderScale): number => (s === '2x' ? 2 : s === '1.5x' ? 1.5 : 1);
export const isRenderScale = (v: unknown): v is RenderScale => (RENDER_SCALES as readonly string[]).includes(v as string);
/** Pixel ratio with the scale applied: `base` (the tier's ratio) x scale, never above MAX_PIXEL_RATIO and never below `base`. */
export function scaledPixelRatio(base: number, s: RenderScale): number { return Math.max(base, Math.min(MAX_PIXEL_RATIO, base * scaleValue(s))); }

export function loadRenderScale(st: Pick<Storage, 'getItem'> | null): RenderScale {
  try { const v = st?.getItem(RENDER_SCALE_KEY); return isRenderScale(v) ? v : DEFAULT_RENDER_SCALE; } catch { return DEFAULT_RENDER_SCALE; }
}
export function saveRenderScale(st: Pick<Storage, 'setItem'> | null, s: RenderScale): void { try { st?.setItem(RENDER_SCALE_KEY, s); } catch { /* storage unavailable */ } }

/** Perf guard: feed it the measured fps every half second; returns true once when a raised scale ran under GUARD_FPS for GUARD_SECONDS (the host then drops to 1x). */
export class RenderScaleGuard {
  private low = 0;
  feed(fps: number, dt: number, s: RenderScale, paused = false): boolean {
    if (s === '1x' || paused || fps <= 0) { this.low = 0; return false; }
    this.low = fps < GUARD_FPS ? this.low + dt : 0;
    if (this.low >= GUARD_SECONDS) { this.low = 0; return true; }
    return false;
  }
}

/** iOS Safari caps a canvas at 16,777,216 px (4096 x 4096); beyond it the buffer is partly or not drawn. Stay well under it. */
export const MAX_BUFFER_AREA = 16_000_000;
/** Largest pixel ratio <= `ratio` whose drawing buffer (w x h CSS px) fits `maxDim` per side and MAX_BUFFER_AREA; never below 1 unless the CSS size itself is over the limits. */
export function clampPixelRatio(ratio: number, w: number, h: number, maxDim = 4096, maxArea = MAX_BUFFER_AREA): number {
  if (!(w > 0) || !(h > 0)) return ratio;
  const byDim = maxDim / Math.max(w, h), byArea = Math.sqrt(maxArea / (w * h));
  return Math.max(0.25, Math.min(ratio, byDim, byArea));
}
