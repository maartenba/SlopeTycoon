/* 0.13.1 red crosses at dusk / night: focus a first-aid post / patrol hub of the starter resort (TYPE=firstAid|patrolHub), any hour / zoom / yaw / quality.
 * vite-node scripts/shots/look4-cross.ts <prefix> [hour=20.5] [zoom=5.5] [yaw=0] [seed=61] [size=64]  -> .weave/shots/<prefix>.png */
import { launch, shot, startServer } from '../lib/harness';
const [prefix = 'look4-cross', hour = '20.5', zoom = '5.5', yaw = '0', seed = '61', size = '64'] = process.argv.slice(2);
const TYPE = process.env.TYPE ?? 'firstAid';
const EVAL = `(()=>{const s=__slope;const st=document.createElement('style');st.textContent='#ui,st-toast{display:none!important}';document.head.appendChild(st);
s.populateDemo('medium');const b=s.buildings.all().find(q=>q.type==='${TYPE}');console.log('[stats] '+(b?b.type+' '+b.x+','+b.y:'none'));if(!b)return;if(${process.env.AMB ? 1 : 0}){s.ambulances.update(s.game.date.tick);if(${process.env.HIDEB?1:0}){s.trees.group.visible=false;for(const q of s.buildings.all()){const gg=s.buildingsView.get(q.id);if(gg)gg.visible=false;}}if(${process.env.MOVE?1:0}){s.ambulances.group.position.x+=${process.env.MOVE??0};}const bx=new s.THREE.Box3().setFromObject(s.ambulances.group);const ct=bx.getCenter(new s.THREE.Vector3());console.log('[stats] amb '+ct.x+','+ct.z+' empty '+bx.isEmpty());if(!bx.isEmpty()){const c=s.renderer.controls;c.target.set(ct.x,ct.y,ct.z);c.yaw=${Number(yaw)};if(c.update)c.update(1);return;}}const c=s.renderer.controls;c.target.set(b.x+1+${process.env.OX??0},s.grid.getCorner(b.x,b.y)*0.5,b.y+1+${process.env.OY??0});c.yaw=${Number(yaw)};if(c.update)c.update(1);})()`;
const srv = await startServer(); const br = await launch();
try {
  const r = await shot(br, srv.url, { w: 1400, h: 900, size: Number(size), seed: Number(seed), start: 'winter', hour: Number(hour), zoom: Number(zoom), ticks: 30, evalJs: EVAL, out: prefix, local: { 'slope.quality': process.env.Q ?? 'high' } } as never);
  for (const l of r.logs) if (l.includes('[stats]')) console.log(l);
  console.log(r.file, r.errors.filter((e) => !/GL Driver/.test(e)).length, 'errors');
} finally { await br.close(); srv.stop(); }
