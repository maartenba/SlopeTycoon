import { C, PartBuilder, awning, doorway, frameWin, signBoard, wallSlab } from '../common';

/**
 * Cheese Dairy (4 x 3, 0.18.0, docs/cheese-dairy.md): a white-walled dairy with a green roof (door side +z): a shop counter with a striped awning and a stack of cheese wheels in the window on the
 * right, a CHEESE board (2:1, undistorted), a big cheese wheel on the gable, milk churns by the door and a covered delivery bay with crates and a hand cart on the left. Under 2,500 triangles.
 */
function wheel(b: PartBuilder, x: number, y0: number, z: number, r: number, hgt: number): void { b.cyl(x, y0, z, r, hgt, C.yellow, 'wood', 10); b.cyl(x, y0 + hgt, z, r * 0.96, 0.012, 0xf6dd8a, 'wood', 10); }
function churn(b: PartBuilder, x: number, z: number): void {
  b.cyl(x, 0, z, 0.11, 0.3, C.grey, 'stone', 10);
  b.cyl(x, 0.3, z, 0.075, 0.1, C.grey, 'stone', 10);
  b.cyl(x, 0.4, z, 0.1, 0.03, C.dark, 'stone', 10);
  b.box(x, 0.12, z + 0.1, 0.1, 0.04, 0.03, C.dark, 'stone');
}
export function cheeseDairy(b: PartBuilder, w: number, h: number): void {
  const cx = 0.25, cz = -0.35, bw = 2.9, bd = 1.8, wallH = 0.78, fz = cz + bd / 2; // body x -1.2 .. 1.7, z -1.25 .. 0.55
  b.box(cx, 0, cz, bw + 0.2, 0.08, bd + 0.2, C.stone, 'stone'); // plinth
  b.box(cx, 0.08, cz, bw, wallH, bd, C.white);
  b.box(cx, 0.08, cz, bw + 0.03, 0.14, bd + 0.03, C.stone, 'stone'); // tiled foot
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(cx + sx * bw / 2, 0.08, cz + sz * bd / 2, 0.09, wallH, 0.09, C.wood);
  const ry0 = 0.08 + wallH;
  b.gable(cx, ry0, cz, bd + 0.4, bw + 0.36, 0.5, C.roofGreen, true);
  b.box(cx, ry0 + 0.47, cz, bw + 0.4, 0.05, 0.06, C.dark, 'roof');
  // shop counter on the right: wide serving window, counter shelf, striped awning, cheese wheels on the shelf and in the window
  const kx = 0.95;
  b.box(kx, 0.22, fz - 0.005, 1.1, 0.4, 0.04, C.dark);
  b.box(kx, 0.25, fz + 0.01, 1.0, 0.33, 0.03, C.glass);
  b.box(kx, 0.2, fz + 0.12, 1.2, 0.05, 0.22, C.wood, 'wood'); // counter shelf
  wheel(b, kx - 0.35, 0.25, fz + 0.12, 0.1, 0.07); wheel(b, kx - 0.35, 0.32, fz + 0.12, 0.08, 0.06); wheel(b, kx, 0.25, fz + 0.12, 0.09, 0.08); wheel(b, kx + 0.35, 0.25, fz + 0.12, 0.11, 0.07);
  awning(b, kx, 0.62, fz + 0.12, 1.3, 0.34, C.red, C.white);
  // door on the left of the counter, a window, the board and a cheese wheel on the gable
  doorway(b, 0.05, fz, 's', 0.32, 0.54, C.wood, C.white);
  frameWin(b, -0.65, 0.42, fz, 's', 0.22, 0.07, C.white, 0x4f6f8f);
  signBoard(b, 'CHEESE', cx + 0.3, ry0 + 0.45, cz, 1.2, 'z', '#2d6a3e'); // a board on the ridge facing +-z, readable from every view
  b.cyl(cx + bw / 2 + 0.2, ry0 + 0.02, cz, 0.2, 0.06, C.yellow, 'wood', 12, { rz: Math.PI / 2 }); // a big cheese wheel on the east gable
  b.cyl(cx + bw / 2 + 0.24, ry0 + 0.02, cz, 0.04, 0.05, C.dark, 'wood', 6, { rz: Math.PI / 2 });
  for (const z of [cz - 0.3, cz + 0.3]) { frameWin(b, cx - bw / 2, 0.4, z, 'w', 0.2, 0, C.white); frameWin(b, cx + bw / 2, 0.4, z, 'e', 0.2, 0, C.white); }
  wallSlab(b, cx, 0.45, cz - bd / 2, 'n', 0.6, 0.3, 0.05, 0.015, C.glass);
  // churns by the door
  churn(b, -0.35, fz + 0.3); churn(b, -0.1, fz + 0.4); churn(b, 0.15, fz + 0.3);
  // delivery bay on the left (-x): a lean-to roof on posts, a crate stack and a hand cart
  const bx = -1.65;
  b.box(bx, 0, cz + 0.1, 0.7, 0.07, 1.2, C.wood, 'wood');
  for (const sz of [-0.5, 0.7]) b.box(bx - 0.28, 0.07, cz + sz - 0.0, 0.06, 0.78, 0.06, C.dark);
  b.box(bx - 0.12, 0.84, cz + 0.1, 0.8, 0.05, 1.3, C.roofGreen, 'roof', { rz: 0.15 });
  for (let i = 0; i < 3; i++) b.box(bx - 0.1, 0.07 + i * 0.12, cz - 0.15, 0.3, 0.11, 0.3, i % 2 ? C.wood : C.sand, 'wood');
  b.box(bx - 0.1, 0.1, cz + 0.55, 0.36, 0.05, 0.5, C.wood, 'wood'); // hand cart
  for (const sz of [0.38, 0.72]) b.cyl(bx + 0.1, 0.04, cz + sz, 0.07, 0.03, C.black, 'stone', 8, { rz: Math.PI / 2 });
  void w; void h;
}
