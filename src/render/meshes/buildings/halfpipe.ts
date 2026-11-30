import * as THREE from 'three';
import { C, PartBuilder, flagPole } from '../common';

/**
 * Halfpipe (0.9.0, docs/snow-park.md): a 3 x 8 snow channel (one extruded U profile: ~70 triangles), orange coping on blue-grey walls and a steel-blue floor (0.9.1 contrast), two flags at the top and a small start platform.
 * Three groups only (snow = stone layer, coping + flags = wood, the platform = wood). The channel runs along z.
 */
export function halfpipe(b: PartBuilder, w: number, h: number): void {
  const half = w / 2 - 0.08, len = h - 0.3, wallH = 0.7, steps = 8, flat = 0.28;
  // profile in (x, y): the snow block with a U cut into it; the walls curve up from the flat bottom (a quarter circle-ish ease)
  const s = new THREE.Shape();
  s.moveTo(-half - 0.12, 0);
  s.lineTo(half + 0.12, 0);
  s.lineTo(half + 0.12, wallH);
  for (let i = steps; i >= 0; i--) {
    const t = i / steps; // 1 at the lip .. 0 at the bottom
    s.lineTo(flat + (half - flat) * t, 0.06 + (wallH - 0.06) * (t * t));
  }
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    s.lineTo(-(flat + (half - flat) * t), 0.06 + (wallH - 0.06) * (t * t));
  }
  s.lineTo(-half - 0.12, wallH);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: len, bevelEnabled: false });
  g.translate(0, 0, -len / 2);
  // 0.9.1 contrast: the walls are a cool blue-grey (not the white of the snow around), the floor a darker steel blue, the coping a wide orange bar, a dark kerb under each outer wall: it reads as a channel on white snow.
  b.add(g, 'stone', 0x7e9fc6, 0, 0, 0);
  b.box(0, 0.065, 0, flat * 2 + 0.16, 0.03, len - 0.04, 0x2c5a96, 'wood'); // the floor top sits 0.015 above the extruded floor (0.06): no coplanar faces
  // vertical steel-blue strips where the floor meets the walls: vertical faces keep their colour under the roof-snow shader (upward faces all turn white), so the channel reads from the iso camera
  for (const sx of [-1, 1]) b.box(sx * (flat + 0.02), 0.11, 0, 0.04, 0.14, len - 0.1, 0x2c5a96, 'wood');
  // coping: a blue bar along each lip
  for (const sx of [-1, 1]) {
    b.box(sx * (half + 0.0), wallH - 0.015, 0, 0.16, 0.07, len + 0.06, 0xf08a24, 'wood');
    b.box(sx * (half + 0.13), 0.04, 0, 0.06, 0.1, len + 0.1, 0x3a4a63, 'wood'); // dark kerb along the foot of the outer wall
  }
  // start platform + flags at the top (-z end), a dark tube rail
  b.box(0, 0, -len / 2 - 0.05, w - 0.5, 0.1, 0.18, C.wood, 'wood');
  flagPole(b, -half - 0.1, -len / 2, 0.8, C.red, C.orange);
  flagPole(b, half + 0.1, -len / 2, 0.8, C.blue, C.yellow);
}
