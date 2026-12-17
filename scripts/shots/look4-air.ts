/* 0.13.1 jump shadow: one skier is forced mid-air (guestRenderer.air hook, h=H) over snow, camera on it: rider AND its soft shadow in one frame.
 * vite-node scripts/shots/look4-air.ts <prefix> [zoom=14] [yaw=0.785] [h=2.4] [seed=61]  -> .weave/shots/<prefix>.png */
import { launch, shot, startServer } from '../lib/harness';
const [prefix = 'look4-air', zoom = '14', yaw = '0.785', H = '2.4', seed = '61'] = process.argv.slice(2);
const EVAL = `(()=>{const s=__slope;const st=document.createElement('style');st.textContent='#ui,st-toast{display:none!important}';document.head.appendChild(st);
s.populateDemo('medium');s.spawnGuests(150,'skiers');s.loop.advance(400);s.loop.setSpeed(0);
const g=s.guestSim.store;let pick=-1,best=1e9;for(let i=0;i<g.limit;i++){if(!g.alive[i])continue;const d=Math.hypot(g.x[i]-s.grid.size/2,g.y[i]-s.grid.size/2);const mm=g.moveMode?g.moveMode[i]:g.mode[i];if(g.state[i]===0&&mm>0&&d<best){best=d;pick=i;}}console.log('[stats] modes '+[...new Set([...Array(g.limit).keys()].filter(i=>g.alive[i]&&g.state[i]===0).map(i=>g.moveMode?g.moveMode[i]:g.mode[i]))]);
if(pick<0){console.log('[stats] no guest');return;}g.type[pick]=16;const id=g.id[pick];console.log('[stats] pick '+pick+' '+g.x[pick].toFixed(1)+','+g.y[pick].toFixed(1));
s.guestRenderer.air=(x,y,gid,out)=>{if(gid!==id)return false;out.h=${Number(H)};out.spin=0.4;out.slide=false;return true;};
const c=s.renderer.controls;c.target.set(g.x[pick],s.grid.getCorner(Math.round(g.x[pick]),Math.round(g.y[pick]))*0.5+0.5,g.y[pick]);c.yaw=${Number(yaw)};if(c.update)c.update(1);})()`;
const srv = await startServer(); const br = await launch();
try {
  const r = await shot(br, srv.url, { w: 1400, h: 900, size: 64, seed: Number(seed), hour: 12, zoom: Number(zoom), ticks: 30, evalJs: EVAL, out: prefix, local: { 'slope.quality': 'high' } } as never);
  for (const l of r.logs) if (l.includes('[stats]')) console.log(l);
  console.log(r.file, r.errors.filter((e) => !/GL Driver/.test(e)).length, 'errors');
} finally { await br.close(); srv.stop(); }
