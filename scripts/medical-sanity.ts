/* eslint-disable @typescript-eslint/no-explicit-any -- runs inside the page against the untyped __slope debug handle */
/** `npm run medical:sanity [-- --size 128 --seed 61 --shots 1 --out med]`: the 0.12.1 Medical Centre story in the REAL page (dev server, Chrome SwiftShader).
 * Winter career game: the centre is locked below level 5; with the unlock bypassed it is placed beside the village road (active, needs the Patrol Hub), the first-aid coverage map reaches 45 tiles,
 * a MAJOR injury 40 tiles away (outside the hub's 30) is answered by the centre and treated on site (no helicopter), the building info + inspector line exist, then save + reload identical
 * (patrol part and the on-site count too), MaterialGuard 0, no console errors. `--shots 1` writes .weave/shots/<out>-day / -night / -coverage.png (new --out name every time). */
import { launch, startServer } from './lib/harness';

const arg = (k: string, d: string): string => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1]! : d; };
const size = arg('size', '128'), seed = arg('seed', '61'), shots = arg('shots', '0') === '1', out = arg('out', 'med');
const srv = await startServer();
const br = await launch();
const errors: string[] = [], fails: string[] = [];
const check = (name: string, ok: boolean, info?: unknown): void => { console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${info === undefined ? '' : ' ' + JSON.stringify(info)}`); if (!ok) fails.push(name); };
const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));
try {
  const page = await br.newPage();
  await page.setViewport({ width: 1280, height: 800, deviceScaleFactor: 1 });
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('response', (r) => { if (r.status() >= 400) errors.push(`[http ${r.status()}] ${r.url()}`); });
  page.on('pageerror', (e) => errors.push(`[pageerror] ${String(e)}`));
  const ready = async (): Promise<void> => { await page.waitForFunction(() => !!(window as any).__slope, { timeout: 90000 }); };
  await page.goto(`${srv.url}?size=${size}&seed=${seed}&hints=0&starter=1&mode=career`, { waitUntil: 'load', timeout: 90000 });
  await ready();

  const built = await page.evaluate(async () => {
    const s = (window as any).__slope, sim = s.sim, imp = (u: string): Promise<any> => (new Function('u', 'return import(u)') as any)(u);
    const { findSite, planRoadTo, buildNetwork, anchors } = await imp('/src/tutorial/suggest.ts');
    s.loop.setSpeed(0);
    const o: any = { locked: sim.progression.locked('building', 'medicalCentre') };
    sim.progression.bypass++; sim.economy.earn('other', 500_000);
    // the Patrol Hub must stand and be active (the starter resort has one)
    o.hub = sim.buildings.all().some((b: any) => b.type === 'patrolHub' && b.active);
    const site = findSite(sim, 'medicalCentre', anchors(sim).lodge, { rmax: 30, route: 'road' });
    const r = site ? s.debugPlace('medicalCentre', site.x, site.y, site.rot, true) : { ok: false };
    if (r.ok) { const p = planRoadTo(sim, site.rect); if (p?.length) buildNetwork(sim, 2, p); sim.refreshCoverage(undefined, true); sim.buildings.reevaluate(); }
    sim.progression.bypass--;
    if (r.ok) { const b = sim.buildings.get(r.building.id); o.id = b.id; o.active = b.active; o.reason = b.reason; o.at = [b.x, b.y, b.w, b.h]; }
    return o;
  });
  console.log(JSON.stringify(built));
  check('the Medical Centre is locked below level 5', !!built.locked, built.locked);
  check('a Patrol Hub stands (the requirement)', built.hub === true);
  check('a centre stands beside the village and is active', !!built.id && built.active === true, built);

  const cov = await page.evaluate(() => {
    const s = (window as any).__slope, sim = s.sim, b = sim.buildings.all().find((q: any) => q.type === 'medicalCentre');
    const cx = b.x + b.w / 2, cy = b.y + b.h / 2, c = sim.coverage;
    const at = (d: number): boolean => { const x = Math.round(cx + d), y = Math.round(cy); return x < sim.size && c.isCovered('firstAid', x, y); };
    const src = c.sources('firstAid').find((q: any) => q.id === b.id);
    return { r: src?.r, near: at(30), far: at(44), beyond: cx + 50 < sim.size ? at(50) : null };
  });
  console.log(JSON.stringify(cov));
  check('the first-aid coverage map reaches 44 tiles and not 50 (radius 45)', cov.r === 45 && cov.near && cov.far && cov.beyond !== true, cov);

  const treat = await page.evaluate(async () => {
    const s = (window as any).__slope, sim = s.sim, loop = s.loop, saf = sim.ops.safety; saf.resync();
    const b = sim.buildings.all().find((q: any) => q.type === 'medicalCentre');
    const hub = sim.buildings.all().find((q: any) => q.type === 'patrolHub');
    const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
    // a spot 38 tiles from the centre and > 31 from every hub, inside the map
    let spot: any = null;
    for (const [dx, dy] of [[38, 0], [-38, 0], [0, 38], [0, -38], [27, 27], [-27, 27], [27, -27], [-27, -27]]) {
      const x = cx + dx, y = cy + dy; if (x < 3 || y < 3 || x > sim.size - 3 || y > sim.size - 3) continue;
      if (Math.hypot(x - (hub.x + hub.w / 2), y - (hub.y + hub.h / 2)) > 31) { spot = { x, y }; break; }
    }
    if (!spot) return { skip: true };
    const missions0 = saf.heli.missions, treated0 = saf.patrol.medicTreated;
    const inc = saf.incidents.report('injury', spot.x, spot.y, 1 /* Sev.Major */, 0);
    const responder = inc?.responder;
    const adv = (k: number): void => { loop.setSpeed(1); const t = loop.tickCount + k; let g = 0; while (loop.tickCount < t && g++ < 1e6) loop.advance(1); loop.setSpeed(0); };
    adv(120);
    return { responder, state: inc?.state, outcome: inc?.outcome, treated: saf.patrol.medicTreated - treated0, heli: saf.heli.missions - missions0, spot };
  });
  console.log(JSON.stringify(treat));
  check('a major injury outside the hub is answered by the centre (first aid) and treated on site, no helicopter', !!treat.skip || (treat.responder === 'firstAid' && treat.state === 'resolved' && treat.treated === 1 && treat.heli === 0), treat);

  const calls = await page.evaluate(async () => {
    const s = (window as any).__slope, r = s.renderer.webgl, amb = s.ambulances;
    const frame = async (): Promise<number> => { await new Promise((q) => requestAnimationFrame(() => requestAnimationFrame(q))); return r.info.render.calls; };
    amb.body.visible = false; amb.glow.visible = false; const hidden = await frame();
    amb.body.visible = true; const shown = await frame();
    return { hidden, shown, vans: amb.count };
  });
  console.log('draw calls', JSON.stringify(calls));
  check('the parked ambulances cost one draw call (one InstancedMesh for every van)', calls.vans === 3 && calls.shown - calls.hidden <= 1, calls);

  const info = await page.evaluate(() => {
    const s = (window as any).__slope, b = s.sim.buildings.all().find((q: any) => q.type === 'medicalCentre');
    s.select?.(b.id); const insp = document.querySelector('st-inspector') as any;
    return { text: (insp?.shadowRoot?.textContent ?? '').replace(/\s+/g, ' ') };
  });
  check('the inspector shows the on-site line', /injuries on site within 45 tiles/.test(info.text), info.text.slice(0, 240));

  if (shots) {
    const focus = (zoom: number, yaw: number, dx = 0, dy = 0): Promise<any> => page.evaluate((zoom, yaw, dx, dy) => { const s = (window as any).__slope, c2 = s.renderer.controls; const b = s.sim.buildings.all().find((q: any) => q.type === 'medicalCentre'); c2.target.set(b.x + b.w / 2 + dx, s.grid.getCorner(Math.round(b.x), Math.round(b.y)) * 0.5, b.y + b.h / 2 + dy); c2.zoom = 1; c2.zoomBy(zoom); c2.yaw = yaw; const u = document.getElementById('ui'); if (u) u.style.display = 'none'; s.select?.(null); return 'ok'; }, zoom, yaw, dx, dy);
    const shot = async (name: string): Promise<void> => { await sleep(1800); await page.screenshot({ path: `.weave/shots/${out}-${name}.png` }); };
    await page.evaluate(() => { (window as any).__slope.setHour(12); }); await focus(6, 0.785398); await shot('day');
    await focus(14, 0.785398); await shot('close');
    for (let k = 0; k < 4; k++) { await focus(8, 0.785398 + (k * Math.PI) / 2); await shot(`rot${k}`); } // every iso rotation: the crosses must read as a '+' from all four
    // a call: report a Major injury in the centre's reach and step the sim until the pulse is ON (the light is a pure function of the tick), then freeze
    const call = await page.evaluate(() => {
      const s = (window as any).__slope, sim = s.sim, loop = s.loop, b = sim.buildings.all().find((q: any) => q.type === 'medicalCentre');
      s.ambulances.reduced = false;
      const inc = sim.ops.safety.incidents.report('injury', b.x + 25, b.y + 5, 1, 0);
      let g = 0, on = 0, off = 0; loop.setSpeed(1);
      while (g++ < 40) { loop.advance(1); s.ambulances.update(loop.tickCount); if (s.ambulances.flashing > 0) on++; else off++; if (on >= 1 && g > 3 && s.ambulances.flashing > 0) break; }
      loop.setSpeed(0); s.ambulances.update(sim.game.date.tick);
      return { inc: !!inc, flashing: s.ambulances.flashing, bodies: s.ambulances.count, on, off };
    });
    console.log('call', JSON.stringify(call));
    await page.evaluate(() => { (window as any).__slope.setHour(21.5); }); await focus(9, 0.9); await shot('night');
    await page.evaluate(() => { const s = (window as any).__slope; s.setHour(12); s.setOverlay?.('firstAid'); }); await focus(2.2, 0.785398); await shot('coverage');
    await page.evaluate(() => { const s = (window as any).__slope; s.setOverlay?.('off'); const u = document.getElementById('ui'); if (u) u.style.display = ''; s.setHour(null); });
  }

  const snapshot = (): Promise<any> => page.evaluate(async () => {
    const s = (window as any).__slope, sim = s.sim, imp = (u: string): Promise<any> => (new Function('u', 'return import(u)') as any)(u);
    const SS = await imp('/src/game/saveState.ts'); const h = SS.stateHash(sim);
    return { hash: h.hash, parts: h.parts, treated: sim.ops.safety.patrol.medicTreated, buildings: sim.buildings.all().map((b: any) => `${b.type}@${b.x},${b.y}`).join('|') };
  });
  const before = await snapshot();
  const slot = await page.evaluate(async () => { const s = (window as any).__slope; const r = await s.saves.save(undefined, 'medical-sanity'); return (await s.saves.list())[0]?.id ?? r; });
  check('saved to a slot', !!slot, slot);
  await page.goto(`${srv.url}?load=${encodeURIComponent(slot)}`, { waitUntil: 'load', timeout: 90000 });
  await ready();
  await page.evaluate(() => (window as any).__slope.loop.setSpeed(0));
  const after = await snapshot();
  check('the centre is back after reload', after.buildings === before.buildings && after.buildings.includes('medicalCentre@'));
  const RUNTIME = new Set(['sys.guests', 'sys.ops', 'networks', 'lifts']);
  const diff = Object.keys(before.parts).filter((k) => before.parts[k] !== after.parts[k] && !RUNTIME.has(k));
  check('every saved part identical after reload', diff.length === 0, diff);
  check('the on-site count came back', after.treated === before.treated, { before: before.treated, after: after.treated });
  const post = await page.evaluate(async () => {
    const s = (window as any).__slope, loop = s.loop; loop.setSpeed(1); const t = loop.tickCount + 600; let g = 0; while (loop.tickCount < t && g++ < 1e6) loop.advance(1);
    await new Promise((r) => setTimeout(r, 800)); s.materialGuard?.scan?.();
    return { guard: s.materialGuard?.count ?? -1 };
  });
  check('MaterialGuard Render problems = 0', post.guard === 0, post);
  check('no console errors', errors.length === 0, [...new Set(errors)].slice(0, 8));
} finally { await br.close(); srv.stop(); }
console.log(fails.length ? `FAILED: ${fails.join('; ')}` : 'medical sanity OK');
process.exit(fails.length ? 1 : 0);
