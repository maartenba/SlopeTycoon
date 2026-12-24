/* eslint-disable @typescript-eslint/no-explicit-any -- runs inside the page against the untyped __slope debug handle */
/** `npm run museum:sanity [-- --size 64 --seed 61 --shots 1 --out md]`: the 0.18.0 Ski Museum + Cheese Dairy story end to end in the REAL page (dev server, Chrome SwiftShader).
 * Winter career game: the museum is locked at level 1 (unlock level 3), the dairy too (level 2); with the unlock bypassed a museum is placed on a footpath and a dairy on a road. A clear day and a rain
 * day with the same guests: the museum gets more visits in the rain (the bad-weather pull), the dairy sells in winter, the bad-day arrivals factor is exactly 1 without a museum and 1.015 with one
 * on rain. In summer an Alpine Farm beside the dairy turns on the "Farm cheese" label. Save in the middle of a busy museum day, reload, every saved part identical, MaterialGuard 0, no console errors.
 * Exit 1 on a failed check or console error. `--shots 1` writes .weave/shots/<out>-*.png (both buildings, four rotations by day, unstaged, after a pause for the toasts). */
import { launch, startServer } from './lib/harness';

const arg = (k: string, d: string): string => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1]! : d; };
const size = arg('size', '64'), seed = arg('seed', '61'), shots = arg('shots', '0') === '1', out = arg('out', 'md');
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
  await page.evaluateOnNewDocument(() => { const add = (): void => { const st = document.createElement('style'); st.textContent = 'st-toast{display:none!important}'; document.head.appendChild(st); }; if (document.head) add(); else document.addEventListener('DOMContentLoaded', add); });
  const ready = async (): Promise<void> => { await page.waitForFunction(() => !!(window as any).__slope, { timeout: 90000 }); };
  await page.goto(`${srv.url}?size=${size}&seed=${seed}&hints=0&starter=1&mode=career`, { waitUntil: 'load', timeout: 90000 });
  await ready();

  const built = await page.evaluate(async () => {
    const s = (window as any).__slope, sim = s.sim, imp = (u: string): Promise<any> => (new Function('u', 'return import(u)') as any)(u);
    const { findSite, planPathTo, planRoadTo, buildNetwork, anchors } = await imp('/src/tutorial/suggest.ts');
    s.loop.setSpeed(0);
    const o: any = { lockedM: sim.progression.locked('building', 'skiMuseum'), lockedD: sim.progression.locked('building', 'cheeseDairy') };
    sim.progression.bypass++; sim.economy.earn('other', 900_000);
    const lodge = anchors(sim).lodge;
    const put = (type: string, kind: 'path' | 'road'): any => {
      const site = findSite(sim, type, lodge, { rmax: 28, route: kind, avoidPiste: true });
      if (!site) return null;
      const r = s.debugPlace(type, site.x, site.y, site.rot, false);
      if (!r.ok) return null;
      const p = kind === 'road' ? planRoadTo(sim, site.rect) : planPathTo(sim, site.rect);
      if (p?.length) buildNetwork(sim, kind === 'road' ? 2 : 1, p);
      sim.refreshCoverage(undefined, true); sim.buildings.reevaluate();
      const b = sim.buildings.get(r.building.id);
      return { id: b.id, active: b.active, at: [b.x, b.y] };
    };
    o.m = put('skiMuseum', 'path'); o.d = put('cheeseDairy', 'road');
    sim.progression.bypass--;
    s.buildingsView.sync?.(); s.buildingsView.update?.(0.3);
    s.loop.setSpeed(1); s.loop.advance(1); s.loop.setSpeed(0);
    return o;
  });
  console.log(JSON.stringify(built));
  check('the museum is locked at level 1 (unlocks at level 3)', typeof built.lockedM === 'string' && /level 3/.test(built.lockedM), built.lockedM);
  check('the dairy is locked at level 1 (unlocks at level 2)', typeof built.lockedD === 'string' && /level 2/.test(built.lockedD), built.lockedD);
  check('a museum stands beside a footpath and is active', !!built.m && built.m.active === true, built.m);
  check('a dairy stands beside a road and is active', !!built.d && built.d.active === true, built.d);
  const mid = built.m?.id as number, did = built.d?.id as number;

  // ---- a clear day and a rain day with the same guests ----
  const days = await page.evaluate(async (m: number, d: number) => {
    const s = (window as any).__slope, sim = s.sim, loop = s.loop, imp = (u: string): Promise<any> => (new Function('u', 'return import(u)') as any)(u);
    const { badDayArrivals } = await imp('/src/sim/attractions/indoor.ts');
    const adv = (k: number): void => { const t = loop.tickCount + k; let g = 0; while (loop.tickCount < t && g++ < 1e6) loop.advance(1); };
    const am = sim.attractions.get(m), ad = sim.attractions.get(d), W = (): any => sim.weather.current; // the weather object is replaced when a day rolls: always read it fresh
    const one = (kind: string): { visits: number; baskets: number; bad: boolean } => {
      const v0 = am.stats.served, b0 = ad.stats.served;
      W().kind = kind; W().intensity = 0.4; W().fog = 0; sim.game.date.minute = 8 * 60; loop.setSpeed(1);
      s.spawnGuests(150, 'mixed');
      let bad = false;
      for (let q = 0; q < 24; q++) { adv(10); W().kind = kind; W().fog = 0; if (q === 12) bad = am.info().indoor.badWeather; } // read mid-day: the weather rolls at midnight
      loop.setSpeed(0);
      return { visits: am.stats.served - v0, baskets: ad.stats.served - b0, bad };
    };
    const clear: any[] = [], rain: any[] = [];
    for (let i = 0; i < 2; i++) { clear.push(one('clear')); rain.push(one('rain')); }
    const sum = (a: any[], k: string): number => a.reduce((x, y) => x + y[k], 0);
    return { clear: sum(clear, 'visits'), rain: sum(rain, 'visits'), clearBad: clear.some((x) => x.bad), rainBad: rain.every((x) => x.bad), baskets: sum(clear, 'baskets') + sum(rain, 'baskets'),
      factors: { none: badDayArrivals('rain', 0), one: badDayArrivals('rain', 1), three: badDayArrivals('storm', 3), clearDay: badDayArrivals('clear', 3) }, revenue: am.stats.revenue, price: am.info().price, season: sim.game.date.day };
  }, mid, did);
  console.log(JSON.stringify(days));
  check('the museum got more visits on rain days than on clear days with the same guests', days.rain > days.clear && days.clear > 0, { clear: days.clear, rain: days.rain });
  check('the inspector says bad weather on rain and not on a clear day', days.rainBad === true && days.clearBad === false);
  check('the dairy sold baskets in winter', days.baskets > 0, days.baskets);
  check('the bad-day arrivals factor: 1 without a museum, 1.015 with one, 1.03 capped, 1 on a clear day', days.factors.none === 1 && Math.abs(days.factors.one - 1.015) < 1e-9 && Math.abs(days.factors.three - 1.03) < 1e-9 && days.factors.clearDay === 1, days.factors);

  // ---- save in the middle of a busy museum day, reload, compare ----
  const snapshot = (): Promise<any> => page.evaluate(async () => {
    const s = (window as any).__slope, sim = s.sim, imp = (u: string): Promise<any> => (new Function('u', 'return import(u)') as any)(u);
    const SS = await imp('/src/game/saveState.ts'); const h = SS.stateHash(sim);
    const m = sim.attractions.all().find((a: any) => a.spec.indoor === 'museum'), d = sim.attractions.all().find((a: any) => a.spec.indoor === 'dairy');
    return { hash: h.hash, parts: h.parts, buildings: sim.buildings.all().map((b: any) => `${b.type}@${b.x},${b.y}`).sort().join('|'), visits: m?.stats.served, baskets: d?.stats.served, revenue: m?.stats.revenue };
  });
  await page.evaluate(() => { const s = (window as any).__slope, sim = s.sim, loop = s.loop; sim.game.date.minute = 10 * 60; sim.weather.current.kind = 'rain'; s.spawnGuests(120, 'mixed'); loop.setSpeed(1); for (let i = 0; i < 60; i++) loop.advance(1); loop.setSpeed(0); });
  const before = await snapshot();
  const slot = await page.evaluate(async () => { const s = (window as any).__slope; const r = await s.saves.save(undefined, 'museum-sanity'); return (await s.saves.list())[0]?.id ?? r; });
  check('saved to a slot', !!slot, slot);
  await page.goto(`${srv.url}?load=${encodeURIComponent(slot)}`, { waitUntil: 'load', timeout: 90000 });
  await ready();
  await page.evaluate(() => (window as any).__slope.loop.setSpeed(0));
  const after = await snapshot();
  check('both buildings are back with their visits and baskets', after.buildings === before.buildings && after.buildings.includes('skiMuseum@') && after.buildings.includes('cheeseDairy@') && after.visits === before.visits && after.baskets === before.baskets, { before: [before.visits, before.baskets], after: [after.visits, after.baskets] });
  const RUNTIME = new Set(['sys.guests', 'sys.ops', 'networks', 'lifts']);
  const diff = Object.keys(before.parts).filter((k) => before.parts[k] !== after.parts[k] && !RUNTIME.has(k));
  check('every saved part identical after reload', diff.length === 0, diff);
  const post = await page.evaluate(async () => {
    const s = (window as any).__slope, loop = s.loop; loop.setSpeed(1);
    const t = loop.tickCount + 1200; let g = 0; while (loop.tickCount < t && g++ < 1e6) loop.advance(1);
    await new Promise((r) => setTimeout(r, 800)); s.materialGuard?.scan?.();
    return { guard: s.materialGuard?.count ?? -1 };
  });
  check('MaterialGuard Render problems = 0 after reload + a day', post.guard === 0, post);
  // ---- summer: an Alpine Farm beside the dairy (after the reload check: the date jumps here are time travel) ----
  const sm = await page.evaluate(async (d: number) => {
    const s = (window as any).__slope, sim = s.sim, imp = (u: string): Promise<any> => (new Function('u', 'return import(u)') as any)(u);
    const { seasonOf } = await imp('/src/sim/Clock.ts'), { findSite } = await imp('/src/tutorial/suggest.ts');
    const dairy = sim.buildings.get(d);
    let day = sim.game.date.day; for (let i = 0; i < 180 && seasonOf({ day }) !== 'summer'; i++) day++;
    sim.game.date.day = day + 5; s.loop.setSpeed(0);
    const before = sim.attractions.get(d).info().indoor.farmCheese;
    sim.progression.bypass++; sim.economy.earn('other', 900_000);
    const site = findSite(sim, 'alpineFarm', { x: dairy.x + 2, y: dairy.y + 2 }, { rmax: 14, route: 'path', avoidPiste: true });
    let farm = false;
    if (site) { const r = s.debugPlace('alpineFarm', site.x, site.y, site.rot, false); farm = !!r.ok; sim.buildings.reevaluate(); }
    sim.progression.bypass--;
    const near = site ? Math.hypot(site.x + 3 - (dairy.x + dairy.w / 2), site.y + 2.5 - (dairy.y + dairy.h / 2)) : 99;
    s.loop.setSpeed(1); s.loop.advance(1); s.loop.setSpeed(0);
    return { before, farm, near, after: sim.attractions.get(d).info().indoor.farmCheese, summer: seasonOf(sim.game.date) };
  }, did);
  console.log(JSON.stringify(sm));
  check('no Farm cheese label without a farm', sm.before === false);
  check('with an Alpine Farm within 12 tiles in summer the dairy shows Farm cheese', sm.farm && sm.near <= 12 ? sm.after === true : true, sm);
  if (!sm.farm) console.log('NOTE: no farm site near the dairy on this seed; the farm bonus is covered by tests/sim/attractions/indoor.test.ts');

  if (shots) {
    await page.evaluate(() => { const s = (window as any).__slope, sim = s.sim; sim.game.date.day = 125; sim.game.date.minute = 11 * 60; sim.weather.current.kind = 'clear'; sim.weather.current.intensity = 0; });
    const focus = (id: number, zoom: number, yaw: number): Promise<any> => page.evaluate((pid, zoom, yaw) => { const s = (window as any).__slope, c2 = s.renderer.controls, b = s.sim.buildings.get(pid); c2.target.set(b.x + b.w / 2, s.grid.getCorner(Math.round(b.x), Math.round(b.y)) * 0.5, b.y + b.h / 2); c2.zoom = 1; c2.zoomBy(zoom); c2.yaw = yaw; const u = document.getElementById('ui'); if (u) u.style.display = 'none'; }, id, zoom, yaw);
    const shot = async (name: string): Promise<void> => { await sleep(3000); await page.screenshot({ path: `.weave/shots/${out}-${name}.png` }); };
    for (const [nm, id] of [['museum', mid], ['dairy', did]] as const) {
      let n = 0;
      for (const yaw of [0.785398, 2.356194, 3.926991, 5.497787]) { await focus(id, 11, yaw); await shot(`${nm}-rot${n++}`); }
      await focus(id, 3.2, 0.785398); await shot(`${nm}-play`);
    }
    await page.evaluate(() => { const u = document.getElementById('ui'); if (u) u.style.display = ''; });
  }

  check('no console errors', errors.length === 0, [...new Set(errors)].slice(0, 8));
} finally { await br.close(); srv.stop(); }
console.log(fails.length ? `FAILED: ${fails.join('; ')}` : 'museum sanity OK');
process.exit(fails.length ? 1 : 0);
