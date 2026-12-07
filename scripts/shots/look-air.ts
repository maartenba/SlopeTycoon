/* 0.10.1 freestyle air look: a freestyler clearly mid-air over a kicker (the site `snow-park` setup, but the loop waits for a rider over a kicker, not a box).
 * vite-node scripts/shots/look-air.ts <out> [zoom=11] [yaw=0.785] [minH=1.0] [w=1600] [h=1000] */
import { readFileSync } from 'node:fs';
import { launch, shot, startServer } from '../lib/harness';
const out = process.argv[2] ?? 'look-air', zoom = Number(process.argv[3] ?? 11), yaw = Number(process.argv[4] ?? 0.785398), minH = Number(process.argv[5] ?? 1.0), W = Number(process.argv[6] ?? 1600), H = Number(process.argv[7] ?? 1000);
const man = JSON.parse(readFileSync('site/shots.json', 'utf8')) as { shots: Array<{ id: string; shot: Record<string, unknown> }> };
const base = man.shots.find((s) => s.id === 'snow-park')!.shot;
const pre0 = String(base.pre);
const head = pre0.slice(0, pre0.indexOf('let best=null;') + 'let best=null;'.length);
const tail = `for(let k=0;k<6000;k++){if(k%120===0)gAll();s.loop.advance(1);pv.update(0.5);if(k<200)continue;let top=0,cand=null;for(let i=0;i<st.limit;i++)if(st.alive[i]&&st.type[i]===16&&pv.airFor(st.x[i],st.y[i],st.id[i],out)&&!out.slide&&out.h>top){top=out.h;cand={x:st.x[i],z:st.y[i]}}if(top>=${minH}){best=cand;break}}
s.loop.setSpeed(0);window.__park=!!best;const m=p[p.length>>1];const pt=best||{x:(m%n)+0.5,z:((m/n)|0)+0.5};focus(${zoom},${yaw},pt);await new Promise(r=>setTimeout(r,2500));setTimeout(()=>{const cam=s.renderer.camera,V=cam.position.constructor,pp=new V(best.x,s.grid.getCorner(Math.round(best.x),Math.round(best.z))*0.5,best.z).project(cam),tp=new V(s.renderer.controls.target.x,s.renderer.controls.target.y,s.renderer.controls.target.z).project(cam);console.log("[air] proj rider "+pp.x.toFixed(2)+","+pp.y.toFixed(2)+" target "+tp.x.toFixed(2)+","+tp.y.toFixed(2)+" camzoom "+cam.zoom);console.log("[air] cand "+JSON.stringify(best)+" shadowPos "+s.guestRenderer.airShadow.instanceMatrix.array[12].toFixed(1)+","+s.guestRenderer.airShadow.instanceMatrix.array[14].toFixed(1)+" tgt "+s.renderer.controls.target.x.toFixed(1)+","+s.renderer.controls.target.z.toFixed(1)+" "+!!best+JSON.stringify(out)+" shadow "+s.guestRenderer.airShadow.count+" "+s.guestRenderer.airShadow.visible+" "+s.guestRenderer.group.visible)},600)})()`;
const srv = await startServer(); const br = await launch();
try {
  const r = await shot(br, srv.url, { ...base, target: undefined, pre: head + '\n' + tail, w: W, h: H, out } as never);
  for (const l of r.logs.filter((x) => /\[air\]/.test(x)).slice(0, 4)) console.log(l);
  console.log(r.file, r.errors.filter((e) => !/GL Driver|toNonIndexed/.test(e)));
} finally { await br.close(); srv.stop(); }
