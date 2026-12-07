/* 0.10.2 by-eye Render scale comparison: the same village frame at 1x and 2x. vite-node scripts/shots/look-scale.ts <prefix> [zoom=14] */
import { launch, shot, startServer } from '../lib/harness';
const prefix = process.argv[2] ?? 'look2-scale', zoom = Number(process.argv[3] ?? 14);
const srv = await startServer(); const br = await launch();
try {
  for (const sc of ['1x', '2x']) {
    const r = await shot(br, srv.url, { size: 64, seed: 61, start: 'winter', hour: 12, zoom, target: 'lodge', yaw: 0.6, w: 1400, h: 900, extra: 'starter=1&mode=career&hints=0', local: { 'slope.renderScale': sc }, evalJs: `{const r=__slope.renderer,o=r.setRenderScale.bind(r);r.setRenderScale=()=>o('${sc}');r.setRenderScale('${sc}');console.log('[scale] now '+r.renderScale+' ratio '+r.webgl.getPixelRatio())}`, out: `${prefix}-${sc}` } as never);
    console.log(sc, r.file, r.logs.filter((l) => /\[scale\]|clamped/.test(l)).join(' '));
  }
} finally { await br.close(); srv.stop(); }
