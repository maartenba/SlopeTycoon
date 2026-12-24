import { C, PartBuilder, awning, chimney, doorway, flagPole, frameWin, signBoard, wallSlab } from '../common';

/**
 * Ski Museum (3 x 3, 0.18.0, docs/ski-museum.md): a small timber-and-stone house with a steep roof facing the village (door side +z). A stone plinth and corner stones, plank walls, a framed
 * arched door and a roundel window, a MUSEUM board (2:1, undistorted, readable at play zoom) beside the door, old wooden skis crossed on the gable, a sled and a rack of antique skis at the
 * front, a stone chimney and a small flag. Under 2,500 triangles; wood / stone / roof / glass / sign groups only (0 extra draw calls).
 */
export function skiMuseum(b: PartBuilder, w: number, h: number): void {
  const cz = -0.2, bw = 2.3, bd = 2.0, wallH = 0.8, fz = cz + bd / 2; // body z -1.2 .. 0.8, front wall at fz = 0.8
  b.box(0, 0, cz, bw + 0.24, 0.1, bd + 0.24, C.stone, 'stone'); // plinth
  b.box(0, 0.1, cz, bw, wallH, bd, C.cream); // walls (plaster)
  b.box(0, 0.1, cz, bw + 0.03, 0.22, bd + 0.03, C.wood); // timber plank band round the foot
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(sx * bw / 2, 0.1, cz + sz * bd / 2, 0.1, wallH, 0.1, C.dark); // corner posts
  b.box(0, 0.1 + wallH - 0.05, cz, bw + 0.04, 0.06, bd + 0.04, C.dark); // eaves beam
  const ry0 = 0.1 + wallH;
  b.gable(0, ry0, cz, bw + 0.36, bd + 0.4, 0.66, C.roofBrown, false);
  b.box(0, ry0 + 0.63, cz, 0.06, 0.05, bd + 0.44, C.dark, 'roof'); // ridge beam
  // front: arched door on the left, the board on the right, a roundel window above
  doorway(b, -0.62, fz, 's', 0.34, 0.56);
  b.box(0.52, 0.22, fz + 0.04, 1.1, 0.58, 0.05, C.dark); // board frame
  b.sign('MUSEUM', 0.52, 0.5, fz + 0.075, 1.0, 0.5, 0, '#2a4a6b', '#ffffff');
  for (const z of [cz - 0.35, cz + 0.45]) { frameWin(b, -bw / 2, 0.5, z, 'w', 0.2, 0, C.white); frameWin(b, bw / 2, 0.5, z, 'e', 0.2, 0, C.white); }
  wallSlab(b, 0, 0.5, cz - bd / 2, 'n', 0.5, 0.3, 0.05, 0.015, C.glass); // back pane
  signBoard(b, 'MUSEUM', 0.0, ry0 + 0.62, cz + 0.3, 1.0, 'x', '#2a4a6b'); // a board on the ridge facing +-x (the front board below covers +z)
  // old skis crossed on the gable, a pair of boots hung under them
  const gz = cz + (bd + 0.4) / 2 + 0.05;
  for (const s of [-1, 1]) b.box(0, ry0 + 0.14, gz, 0.045, 0.62, 0.03, s < 0 ? C.wood : C.dark, 'wood', { rz: s * 0.62 });
  b.box(0, ry0 + 0.1, gz + 0.015, 0.07, 0.07, 0.05, C.red, 'wood');
  // an old sled leaning at the front right, a rack of antique skis at the front left
  const sx = 0.95, sz = fz + 0.3;
  b.box(sx, 0.05, sz, 0.34, 0.03, 0.62, C.wood, 'wood'); // seat slats
  for (const d of [-1, 1]) b.box(sx + d * 0.14, 0.01, sz + 0.02, 0.03, 0.06, 0.7, C.dark, 'wood'); // runners
  b.box(sx, 0.07, sz + 0.34, 0.34, 0.03, 0.03, C.dark, 'wood'); // curled front
  b.box(-1.0, 0, fz + 0.3, 0.7, 0.05, 0.18, C.wood, 'wood'); // sleeper
  for (const x of [-1.3, -0.7]) b.box(x, 0, fz + 0.3, 0.05, 0.6, 0.05, C.dark, 'wood');
  b.box(-1.0, 0.56, fz + 0.3, 0.7, 0.04, 0.05, C.wood, 'wood');
  for (let i = 0; i < 4; i++) b.box(-1.18 + i * 0.12, 0.02, fz + 0.3, 0.035, 0.62, 0.025, i % 2 ? C.red : C.blue, 'wood', { rx: -0.12 });
  awning(b, -0.62, 0.66, fz + 0.12, 0.6, 0.26, C.blue, C.white);
  chimney(b, 0.85, ry0 + 0.1, cz - 0.5, 0.72);
  flagPole(b, -bw / 2 - 0.05, cz - bd / 2 - 0.02, 1.5, C.red, C.white, 0.1);
  void w; void h;
}
