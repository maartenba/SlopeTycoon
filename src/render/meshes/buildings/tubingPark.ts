import { C, PartBuilder, flagPole, signBoard, ticketHut, tubeRack } from '../common';

/** Lane centres across the 4-wide footprint (x). The carpet runs along the +x edge. Shared with the tube view (render/attractions/TubingTubes.ts). */
export const TUBING_LANE_X = [-1.3, -0.5, 0.3] as const;
export const TUBING_CARPET_X = 1.45;
/** Lane run along z: from the top (-z) to the runout (+z); the booth stands at the low +z end. */
export const tubingRun = (h: number): { top: number; bottom: number } => ({ top: -h / 2 + 0.55, bottom: h / 2 - 1.25 });

/**
 * Snow Tubing Park (0.16.0, docs/snow-tubing.md): a 4 x 8 winter venue lying on the fall line (the mesh sits on the footprint's best-fit plane like the Magic Carpet: local +z is the LOW end).
 * Three groomed lanes between blue-grey banked berms, an orange foam end berm across the runout, a conveyor carpet along the +x edge with chevrons, a start platform with flags at the top and a ticket booth
 * with a red roof at the bottom. Tubes and riders are the instanced TubingTubes layer, not part of this mesh. Three groups only (stone = snow lanes + berms, wood = rails / platform / belt, roof = booth roof).
 */
export function tubingPark(b: PartBuilder, w: number, h: number): void {
  const { top, bottom } = tubingRun(h), len = bottom - top, mid = (top + bottom) / 2;
  const laneW = 0.72;
  // the snow bed under everything (a thin slab that also hides the terrain seam)
  b.box(-0.3, 0, (top - 0.55 + h / 2 - 0.1) / 2, 3.2, 0.05, h / 2 - 0.1 - top + 0.55, 0xe9f1fa, 'stone');
  // a snow skirt under the bed so the low edge of a slope never floats (the mesh lies on the best-fit plane, like the Magic Carpet; ground under it varies by up to 2 half-steps)
  b.box(-0.3, -0.5, (top - 0.55 + h / 2 - 0.1) / 2, 3.1, 0.5, h / 2 - 0.1 - top + 0.45, 0xdfe9f4, 'stone');
  // groomed lanes: slightly raised light strips with a darker corduroy line down the middle
  for (const x of TUBING_LANE_X) {
    b.box(x, 0.05, mid, laneW, 0.03, len, 0xf6fbff, 'stone');
    b.box(x, 0.08, mid, 0.06, 0.012, len - 0.2, 0xa9c4e0, 'stone');
  }
  // banked berms between and beside the lanes (blue-grey so the lanes read on white snow)
  for (const x of [-1.7, -0.9, -0.1, 0.7]) b.box(x, 0.05, mid, 0.14, 0.22, len, 0x8fb0d4, 'stone');
  // foam end berm across the three lanes at the bottom of the runout
  b.box(-0.5, 0.05, bottom + 0.22, 2.6, 0.3, 0.26, C.orange, 'wood');
  b.box(-0.5, 0.35, bottom + 0.22, 2.6, 0.04, 0.3, C.yellow, 'wood');
  // the carpet: belt, kerbs, chevrons, drive housing at the top, return pulley at the bottom
  const cx = TUBING_CARPET_X;
  b.box(cx, 0.05, mid, 0.5, 0.1, len + 0.6, C.black, 'wood');
  for (let i = 0; i < 12; i++) b.box(cx, 0.16, top - 0.2 + 0.12 + i * ((len + 0.5) / 12), 0.38, 0.012, 0.07, i % 2 ? C.yellow : C.red, 'wood');
  for (const dx of [-0.31, 0.31]) { b.box(cx + dx, 0.05, mid, 0.05, 0.2, len + 0.6, C.blue, 'wood'); }
  b.box(cx, 0.05, top - 0.35, 0.56, 0.34, 0.34, C.grey, 'stone');
  b.cyl(cx, 0.1, bottom + 0.35, 0.09, 0.5, C.dark, 'stone', 8, { rz: Math.PI / 2 });
  // start platform and flags at the top
  b.box(-0.5, 0.05, top - 0.3, 2.9, 0.14, 0.45, C.wood, 'wood');
  flagPole(b, -1.85, top - 0.35, 0.8, C.red, C.orange, 0.19);
  flagPole(b, 0.85, top - 0.35, 0.8, C.blue, C.yellow, 0.19);
  // ticket booth at the bottom: a small alpine ticket hut (pitched overhanging roof, serving window with counter and awning, shutters, side door) and a rack of waiting tubes
  const bz = bottom + 0.95;
  ticketHut(b, 1.1, bz);
  // 0.18.0: the TUBING sign is readable at play zoom. The old 0.54 x 0.16 board was squeezed onto a 2:1 texture (squashed glyphs, a few pixels high) and faced away from most views. Now a real 2:1 board:
  // one on two posts on the booth's roof ridge facing +-z (every one of the four iso views sees one of its faces). It is a back-to-back pair of planes (the sign material is double sided,
  // so a single plane would read mirrored from behind). The board is 1.3 x 0.65 (was 0.54 x 0.16).
  signBoard(b, 'TUBING', 1.1, 1.0, bz, 1.3, 'z', '#2c5a96', '#ffffff');
  tubeRack(b, -1.55, -0.45, bz);
}

