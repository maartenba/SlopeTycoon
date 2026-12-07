// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';

describe('camera: what the shot harness relies on (0.10.2)', () => {
  const dom = document.createElement('div');
  it('the player zoom cap on a 64 map is 8, so a shot asking for zoom 9 and 22 clamps to the same framing until the harness lifts maxZoom', async () => {
    const { CameraController } = await import('@/render/CameraController');
    const a = new CameraController(dom, 64), b = new CameraController(dom, 64);
    a.zoom = 1; a.zoomBy(9); b.zoom = 1; b.zoomBy(22);
    expect(a.zoom).toBe(8); expect(b.zoom).toBe(8);
    a.maxZoom = Math.max(a.maxZoom, 64); b.maxZoom = Math.max(b.maxZoom, 64);
    a.zoom = 1; a.zoomBy(9); b.zoom = 1; b.zoomBy(22);
    expect(a.zoom).toBeCloseTo(9); expect(b.zoom).toBeCloseTo(22);
  });
  it('two different focus points / yaws / zooms give different frames (projection of a fixed world point)', async () => {
    const { CameraController } = await import('@/render/CameraController');
    const frame = (x: number, z: number, yaw: number, zoom: number): string => {
      const c = new CameraController(dom, 64); c.maxZoom = 64; c.target.set(x, 0, z); c.zoom = 1; c.zoomBy(zoom); c.yaw = yaw; c.update(0); c.camera.updateMatrixWorld(true); c.camera.updateProjectionMatrix();
      const p = new THREE.Vector3(30, 0, 30).project(c.camera); return `${p.x.toFixed(3)},${p.y.toFixed(3)}`;
    };
    const set = new Set([frame(10, 10, 0.5, 6), frame(40, 20, 0.5, 6), frame(10, 10, 2, 6), frame(10, 10, 0.5, 12)]);
    expect(set.size).toBe(4);
  });
});
