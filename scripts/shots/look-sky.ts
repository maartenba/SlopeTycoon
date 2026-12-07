/* 0.10.1 sky look: vite-node scripts/shots/look-sky.ts <prefix> [q=high] [hour=12] */
import { launch, shot, startServer } from '../lib/harness';
const prefix = process.argv[2] ?? 'look-sky', q = process.argv[3] ?? 'high', hour = Number(process.argv[4] ?? 12);
const EV = `(async()=>{const s=__slope;s.view.setQuality('${q}');s.renderer.setRenderScale('${process.env.RS ?? '1x'}');const st=document.createElement('style');st.textContent='#ui,st-toast{display:none!important}';document.head.appendChild(st);s.loop.setSpeed(0);await new Promise(x=>setTimeout(x,1500));})()`;
const srv = await startServer(); const br = await launch();
try {
  const r = await shot(br, srv.url, { w: 1400, h: 700, size: 64, seed: 5, start: 'summer', hour, zoom: Number(process.env.ZOOM ?? 1.4), ticks: 5, evalJs: EV, out: prefix } as never);
  console.log(r.file, r.errors.filter((e) => !/GL Driver/.test(e)).length, 'errors');
} finally { await br.close(); srv.stop(); }
