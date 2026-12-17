/* 0.13.1 natural lake views: the Kth biggest natural lake, any quality (Q), season, yaw, zoom, seed, size. Trees stay visible unless HIDE=1.
 * vite-node scripts/shots/look4-lake.ts <prefix> [start=summer] [yaw=0] [zoom=7] [seed=61] [size=64]  (K=0 env picks the lake)  -> .weave/shots/<prefix>.png */
import { launch, shot, startServer } from '../lib/harness';
const [prefix = 'look4-lake', start = 'summer', yaw = '0', zoom = '7', seed = '61', size = '64'] = process.argv.slice(2);
const K = Number(process.env.K ?? 0), HOUR = Number(process.env.HOUR ?? 12);
const EVAL = `(()=>{const s=__slope;s.loop.setSpeed(0);const st=document.createElement('style');st.textContent='#ui,st-toast{display:none!important}';document.head.appendChild(st);${process.env.HIDE === '1' ? 's.trees.group.visible=false;' : ''}
const g=s.grid,N=g.size,L=[...s.terrainInfo.lakes].sort((a,b)=>b.tileIdx.length-a.tileIdx.length);console.log('[stats] lakes '+L.map(l=>l.tileIdx.length).join(','));const l=L[${K}];if(!l)return;let sx=0,sy=0;for(const ti of l.tileIdx){sx+=ti%N;sy+=(ti/N)|0;}const cx=sx/l.tileIdx.length+0.5+${process.env.OX ?? 0},cy=sy/l.tileIdx.length+0.5+${process.env.OY ?? 0};
const c=s.renderer.controls;c.target.set(cx,l.level*0.5,cy);c.yaw=${Number(yaw)};if(c.update)c.update(1);${process.env.PERF ? `const R=s.renderer,gl=R.webgl,tm=(n)=>{gl.render(R.scene,R.camera);{const cx=gl.getContext();cx.readPixels(0,0,1,1,cx.RGBA,cx.UNSIGNED_BYTE,new Uint8Array(4));}const t=performance.now();for(let i=0;i<n;i++){gl.render(R.scene,R.camera);}{const cx=gl.getContext();cx.readPixels(0,0,1,1,cx.RGBA,cx.UNSIGNED_BYTE,new Uint8Array(4));}return (performance.now()-t)/n;};const res={};for(let rep=0;rep<3;rep++){for(const on of [false,true]){s.water.setReflections(on);gl.render(R.scene,R.camera);gl.render(R.scene,R.camera);const ms=tm(12);res[on]=Math.min(res[on]??1e9,ms);}}gl.render(R.scene,R.camera);console.log('[stats] frame ms off '+res[false].toFixed(2)+' on '+res[true].toFixed(2)+' calls '+gl.info.render.calls+' tris '+gl.info.render.triangles);s.water.setReflections(true);` : ''}})()`;
const srv = await startServer(); const br = await launch();
try {
  const r = await shot(br, srv.url, { w: 1400, h: 900, size: Number(size), seed: Number(seed), start: start === 'winter' ? undefined : start, hour: HOUR, zoom: Number(zoom), ticks: 30, evalJs: EVAL, out: prefix, local: { 'slope.quality': process.env.Q ?? 'high' } } as never);
  for (const l of r.logs) if (l.includes('[stats]')) console.log(l);
  console.log(r.file, r.errors.filter((e) => !/GL Driver/.test(e)).length, 'errors');
} finally { await br.close(); srv.stop(); }
