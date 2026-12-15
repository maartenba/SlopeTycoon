import * as THREE from 'three';
import type { Grid } from '@/world/Grid';
import { surfaceHeightAt } from '@/render/meshes/Paths';
import type { GraphicsQuality } from '@/config/balance';

/**
 * Floodlight masts of the lit runs (0.12.0, docs/night-skiing.md). `floodlightViews()` is the one sim -> view mapping (main.ts and the tests):
 * a plain list of masts. THREE merged meshes = 3 draw calls for every mast of every lit run: wood (pole + arm), glass (lamp heads, emissive with the night uniform)
 * and light (the additive pools on the snow + a faint cone on High). Rebuilt only when the lit set or the quality tier changes. World-space only (the pool's falloff is a
 * small radial texture on its own UVs): no gl_FragCoord noise, no PointLights. Tiers: Low = pole + rounded head (30 tris a mast, no pools), Med = + arm + pool (50), High = + cone (58).
 */
export interface FloodlightView { x: number; y: number; /** unit direction towards the run centre line (the lamp leans over the piste) */ dx: number; dy: number }
export interface MastLike { x: number; y: number; cx: number; cy: number }
export type FloodTier = 'low' | 'med' | 'high';
export const tierOf = (q: GraphicsQuality): FloodTier => (q === 'low' ? 'low' : q === 'high' ? 'high' : 'med');
/** Triangles per mast by tier (the budget numbers in docs/perf.md; a test pins them). */
export const MAST_TRIS: Record<FloodTier, number> = { low: 30, med: 50, high: 58 };
/** Hard cap on masts (one in three runs lit, ~every 4 tiles). */
export const MAST_CAP = 160;
const POOL_R = 2.6, POLE_H = 2.1;

/** One sim -> view mapping: every lamp faces the centre-line point its mast stands beside. */
export function floodlightViews(masts: readonly MastLike[]): FloodlightView[] {
  return masts.slice(0, MAST_CAP).map((m) => { let dx = m.cx - m.x, dy = m.cy - m.y; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l; return { x: m.x, y: m.y, dx, dy }; });
}

function radialTexture(): THREE.Texture {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  if (g) {
    const gr = g.createRadialGradient(32, 32, 1, 32, 32, 31);
    gr.addColorStop(0, 'rgba(255,214,150,0.9)'); gr.addColorStop(0.45, 'rgba(255,200,120,0.45)'); gr.addColorStop(1, 'rgba(255,200,120,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

const colorBox = (w: number, h: number, d: number, x: number, y: number, z: number, hex: number, ry = 0): THREE.BufferGeometry => {
  const g = new THREE.BoxGeometry(w, h, d).toNonIndexed(); g.deleteAttribute('uv');
  g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(1, 1, 1)));
  const c = new THREE.Color(hex), n = g.getAttribute('position').count, arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return g;
};
/** 0.12.2 rounded lamp housing: a squashed six-sided dome (a flat lit face below, a rounded shoulder, a small cap on top) = 18 triangles, instead of a square 12-triangle box. */
const lampHead = (x: number, y: number, z: number, ry: number, hex: number): THREE.BufferGeometry => {
  const seg = 6, rx = 0.17, rz = 0.22, pos: number[] = [];
  const ring = (a: number, r: number, h: number): [number, number, number] => { const c = Math.cos(a) * rx * r, d = Math.sin(a) * rz * r; return [x + c * Math.cos(ry) + d * Math.sin(ry), y + h, z - c * Math.sin(ry) + d * Math.cos(ry)]; };
  for (let k = 0; k < seg; k++) {
    const a0 = (k / seg) * Math.PI * 2, a1 = ((k + 1) / seg) * Math.PI * 2;
    const b0 = ring(a0, 1, -0.05), b1 = ring(a1, 1, -0.05), t0 = ring(a0, 0.62, 0.05), t1 = ring(a1, 0.62, 0.05), c = ring(0, 0, 0.09);
    pos.push(...b0, ...t0, ...b1, ...b1, ...t0, ...t1); // shoulder
    pos.push(...t0, ...c, ...t1); // cap
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.computeVertexNormals();
  const col = new THREE.Color(hex), n = pos.length / 3, arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { arr[i * 3] = col.r; arr[i * 3 + 1] = col.g; arr[i * 3 + 2] = col.b; }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return g;
};
function merge(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry(); let n = 0;
  for (const p of parts) n += p.getAttribute('position').count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), uv = new Float32Array(n * 2);
  let o = 0;
  for (const p of parts) {
    const c = p.getAttribute('position').count;
    pos.set(p.getAttribute('position').array as Float32Array, o * 3);
    if (p.getAttribute('normal')) nor.set(p.getAttribute('normal').array as Float32Array, o * 3);
    if (p.getAttribute('color')) col.set(p.getAttribute('color').array as Float32Array, o * 3); else col.fill(1, o * 3, (o + c) * 3);
    if (p.getAttribute('uv')) uv.set(p.getAttribute('uv').array as Float32Array, o * 2);
    o += c;
  }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}

export class Floodlights {
  readonly group = new THREE.Group();
  readonly wood: THREE.Mesh; readonly glass: THREE.Mesh; readonly light: THREE.Mesh;
  private glassMat = new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true, emissive: 0xff9f3a, emissiveIntensity: 0 });
  private lightMat: THREE.MeshBasicMaterial;
  private tier: FloodTier = 'med';
  private views: FloodlightView[] = [];
  private night = 0;
  /** Triangles drawn (all three meshes), for tests / the perf doc. */
  tris = 0;

  constructor(private grid: Grid) {
    const empty = (): THREE.BufferGeometry => new THREE.BufferGeometry();
    this.wood = new THREE.Mesh(empty(), new THREE.MeshLambertMaterial({ vertexColors: true }));
    this.glass = new THREE.Mesh(empty(), this.glassMat);
    this.lightMat = new THREE.MeshBasicMaterial({ map: typeof document !== 'undefined' ? radialTexture() : null, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, opacity: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, fog: false });
    this.light = new THREE.Mesh(empty(), this.lightMat);
    for (const m of [this.wood, this.glass, this.light]) { m.frustumCulled = false; this.group.add(m); }
    this.light.renderOrder = 3;
    this.group.visible = false;
  }

  setNight(n: number): void {
    this.night = Math.min(1, Math.max(0, n));
    this.glassMat.emissiveIntensity = 1.1 * this.night; // 0.12.2: was 2.2, a softer glow
    this.lightMat.opacity = 0.42 * this.night;
    this.light.visible = this.tier !== 'low' && this.night > 0.02;
  }
  setQuality(q: GraphicsQuality): void { const t = tierOf(q); if (t !== this.tier) { this.tier = t; this.build(); } }
  get count(): number { return this.views.length; }

  set(views: readonly FloodlightView[]): void { this.views = [...views]; this.build(); }

  private h(x: number, z: number): number { return surfaceHeightAt(this.grid, x, z); }

  private build(): void {
    const wood: THREE.BufferGeometry[] = [], glass: THREE.BufferGeometry[] = [], light: THREE.BufferGeometry[] = [];
    const tier = this.tier;
    for (const v of this.views) {
      const y0 = this.h(v.x, v.y), ry = Math.atan2(v.dx, v.dy);
      wood.push(colorBox(0.09, POLE_H, 0.09, v.x, y0 + POLE_H / 2, v.y, 0x6b6e75));
      const hx = v.x + v.dx * 0.28, hz = v.y + v.dy * 0.28;
      if (tier !== 'low') wood.push(colorBox(0.05, 0.05, 0.34, v.x + v.dx * 0.14, y0 + POLE_H - 0.02, v.y + v.dy * 0.14, 0x6b6e75, ry));
      glass.push(lampHead(hx, y0 + POLE_H + 0.03, hz, ry, 0xf0d596));
      if (tier === 'low') continue;
      // the pool of light on the snow: a 2 x 2 patch (8 triangles) draped on the surface, offset a little towards the piste
      const cx = v.x + v.dx * 1.3, cz = v.y + v.dy * 1.3, pos: number[] = [], uvs: number[] = [];
      const grid2: Array<[number, number, number, number]> = [];
      for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { const u = i / 2, w = j / 2, px = cx + (u - 0.5) * 2 * POOL_R, pz = cz + (w - 0.5) * 2 * POOL_R; grid2.push([px, this.h(px, pz) + 0.14, pz, 0]); uvs.push(u, w); }
      const idx = (i: number, j: number): number => j * 3 + i;
      const tri: number[] = [];
      for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) tri.push(idx(i, j), idx(i + 1, j), idx(i, j + 1), idx(i + 1, j), idx(i + 1, j + 1), idx(i, j + 1));
      const pg = new THREE.BufferGeometry(), pp: number[] = [], pu: number[] = [];
      for (const t of tri) { pp.push(grid2[t]![0], grid2[t]![1], grid2[t]![2]); pu.push(uvs[t * 2]!, uvs[t * 2 + 1]!); }
      pg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pp), 3)); pg.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(pu), 2));
      pg.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(pp.length).fill(0), 3));
      void pos; light.push(pg);
      if (tier === 'high') { // a faint cone from the lamp head down to the pool's rim: 8 triangles, UVs fade it from the centre colour to nothing
        const ax = hx, ay = y0 + POLE_H, az = hz, n = 4, cp: number[] = [], cu: number[] = [];
        for (let k = 0; k < n; k++) {
          const a0 = (k / n) * Math.PI * 2, a1 = ((k + 1) / n) * Math.PI * 2;
          const x0 = cx + Math.cos(a0) * 1.1, z0 = cz + Math.sin(a0) * 1.1, x1 = cx + Math.cos(a1) * 1.1, z1 = cz + Math.sin(a1) * 1.1;
          cp.push(ax, ay, az, x0, this.h(x0, z0) + 0.14, z0, x1, this.h(x1, z1) + 0.14, z1, ax, ay, az, x1, this.h(x1, z1) + 0.14, z1, x0, this.h(x0, z0) + 0.14, z0);
          for (let q = 0; q < 2; q++) cu.push(0.5, 0.2, 0.5, 0.02, 0.5, 0.02);
        }
        const cg = new THREE.BufferGeometry();
        cg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(cp), 3)); cg.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(cu), 2));
        cg.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(cp.length).fill(0), 3));
        light.push(cg);
      }
    }
    const set = (m: THREE.Mesh, parts: THREE.BufferGeometry[]): void => { m.geometry.dispose(); m.geometry = merge(parts); m.visible = parts.length > 0; for (const p of parts) p.dispose(); };
    set(this.wood, wood); set(this.glass, glass); set(this.light, light);
    this.tris = [this.wood, this.glass, this.light].reduce((a, m) => a + m.geometry.getAttribute('position').count / 3, 0);
    this.group.visible = this.views.length > 0;
    this.light.visible = this.tier !== 'low' && this.night > 0.02 && light.length > 0;
  }

  dispose(): void { for (const m of [this.wood, this.glass, this.light]) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } }
}
