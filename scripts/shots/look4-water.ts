/* 0.13.1 water reflections: a dug pond + stream, any quality (Q=high|med|low), season, yaw. vite-node scripts/shots/look4-water.ts <prefix> [start=winter] [yaw=0] [zoom=12] [seed=5] [size=128]  -> .weave/shots/<prefix>.png */
import { launch, shot, startServer } from '../lib/harness';
const [prefix = 'wedge-x', start = 'winter', yaw = '0', zoom = '12', seed = '5', size = '128'] = process.argv.slice(2);
const TT = Number(process.env.TT ?? 2);
// dig a pond + a one-tile stream (landscape tool), hide the UI and trees, aim at the centroid of the TT tiles
const EVAL = `(()=>{const s=__slope,L=s.landscapeDebug;s.loop.setSpeed(0);const st=document.createElement('style');st.textContent='#ui,st-toast{display:none!important}';document.head.appendChild(st);
if(${process.env.HIDE==='1'?1:0})s.trees.group.visible=false;const p=L.find(4,0)||L.find(3,0);if(p){console.log('[stats] dig '+L.dig(p.x,p.y,4));for(let i=0;i<30;i++){const r=L.find(3,i);if(r&&Math.abs(r.x-p.x)>=3&&Math.abs(r.x-p.x)<=5&&Math.abs(r.y-p.y)>=3&&Math.abs(r.y-p.y)<=6){console.log('[stats] dig2 '+L.dig(r.x,r.y,3));break;}}}
const g=s.grid,N=g.size,W=[];for(let y=1;y<N-1;y++)for(let x=1;x<N-1;x++)if(g.tileType[y*N+x]===${TT})W.push([x,y]);console.log('[stats] tiles '+W.length);if(!W.length)return;
const t=W[W.length>>1];let sx=0,sy=0,n=0;for(const w of W)if(Math.hypot(w[0]-t[0],w[1]-t[1])<9){sx+=w[0];sy+=w[1];n++;}const cx=sx/n,cy=sy/n;const c=s.renderer.controls;c.target.set(cx+0.5+${process.env.OX??0},g.getCorner(Math.round(cx),Math.round(cy))*0.5,cy+0.5+${process.env.OY??0});c.yaw=${Number(yaw)};if(${process.env.DUMP?1:0}){for(let y=Math.round(cy)-6;y<=Math.round(cy)+1;y++){let row='';for(let x=Math.round(cx)-6;x<=Math.round(cx)+6;x++){const t=g.tileType[y*N+x];if(t===2||t===6){const cc=g.getCorners(x,y);row+=(t===6?'S':'W')+'['+cc.join(',')+'] ';}else row+='.'.padEnd(1)+' ';}console.log('[stats] '+(y)+' '+row);}console.log('[stats] c '+cx+' '+cy);}if(c.update)c.update(1);})()`;
const srv = await startServer(); const br = await launch();
try {
  const r = await shot(br, srv.url, { w: 1400, h: 900, size: Number(size), seed: Number(seed), start: start === 'winter' ? undefined : start, hour: 12, zoom: Number(zoom), ticks: 30, evalJs: EVAL, out: prefix, local: { 'slope.quality': process.env.Q ?? 'high' } } as never);
  for (const l of r.logs) if (l.includes('[stats]')) console.log(l);
  console.log(r.file, r.errors.filter((e) => !/GL Driver/.test(e)).length, 'errors');
} finally { await br.close(); srv.stop(); }
