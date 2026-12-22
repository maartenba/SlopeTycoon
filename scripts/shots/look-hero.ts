/* 0.10.2 hero shot: ONE freestyler clearly mid-air over a kicker with its ground shadow. The scene is the site `snow-park` setup; the sim runs until a Skiing freestyler exists,
 * the sim runs in real time until the renderer draws an air shadow small enough to mean a high hop (scale <= minK), then the sim is frozen on that very frame and the camera is put on the shadow. Nothing is placed or staged.
 * vite-node scripts/shots/look-hero.ts <out> [zoom=20] [yaw=2.3] [minH=0.5] [w=1600] [h=900] [isolation=3] [lift=0.5] [clearance=0]
 * clearance: reject a rider closer than this many tiles to any building or lift tile (0.15.x: the old candidate always sat between the lodge and the lift base). SEED=n overrides the map seed. */
import { readFileSync } from 'node:fs';
import { launch, shot, startServer } from '../lib/harness';
const out = process.argv[2] ?? 'look2-hero', zoom = Number(process.argv[3] ?? 20), yaw = Number(process.argv[4] ?? 2.3), minH = Number(process.argv[5] ?? 0.5), W = Number(process.argv[6] ?? 1600), H = Number(process.argv[7] ?? 900), iso = Number(process.argv[8] ?? 3), lift = Number(process.argv[9] ?? 0.5), clr = Number(process.argv[10] ?? 0); // lift: raise the camera target by this share of the air height so rider AND shadow are framed
const man = JSON.parse(readFileSync('site/shots.json', 'utf8')) as { shots: Array<{ id: string; shot: Record<string, unknown> }> };
const base = man.shots.find((s) => s.id === 'snow-park')!.shot;
const pre0 = String(base.pre);
const head = pre0.slice(0, pre0.indexOf('let best=null;') + 'let best=null;'.length);
const tail = `
const obs=[];for(const b of sim.buildings.all())if(b.type!==\x27halfpipe\x27)obs.push([b.x,b.y]);for(const l of sim.lifts.all())for(const t of l.tiles)obs.push([t%n,(t/n)|0]);const clear=(c)=>${clr}<=0||!obs.some(o=>Math.hypot(o[0]-c.x,o[1]-c.z)<${clr});const ga=s.guestRenderer.airShadow;let at='none',tries=0;
for(let k=0;k<14000&&tries<12;k++){if(k%120===0)gAll();if(s.loop.paused)s.loop.setSpeed(1);s.loop.advance(1);pv.update(0.5);if(k<200)continue;let top=0,cand=null;for(let i=0;i<st.limit;i++)if(st.alive[i]&&st.type[i]===16&&pv.airFor(st.x[i],st.y[i],st.id[i],out)&&!out.slide&&out.h>top){top=out.h;cand={x:st.x[i],z:st.y[i]}}if(top<${minH}||!cand||!clear(cand))continue;{let near=0;for(let i=0;i<st.limit;i++)if(st.alive[i]&&Math.hypot(st.x[i]-cand.x,st.y[i]-cand.z)<${iso})near++;if(near>1)continue}tries++;s.loop.setSpeed(0);focus(${zoom},${yaw},cand);await new Promise(r=>setTimeout(r,900));if(ga.count>0){const a=ga.instanceMatrix.array;focus(${zoom},${yaw},{x:a[12],z:a[14]});s.renderer.controls.target.y+=top*${lift};at='h '+top.toFixed(2)+' '+a[12].toFixed(2)+','+a[14].toFixed(2)+' k '+a[0].toFixed(2)+' tries '+tries;break}}
console.log('[hero] shadow '+ga.count+' at '+at);await new Promise(r=>setTimeout(r,2500));return 'ok'})()`;
const srv = await startServer(); const br = await launch();
try {
  const r = await shot(br, srv.url, { ...base, ...(process.env.SEED ? { seed: Number(process.env.SEED) } : {}), target: undefined, pre: head + '\n' + tail, w: W, h: H, out } as never);
  for (const l of r.logs.filter((x) => /\[hero\]/.test(x)).slice(0, 4)) console.log(l);
  console.log(r.file, r.errors.filter((e) => !/GL Driver|toNonIndexed/.test(e)));
} finally { await br.close(); srv.stop(); }
