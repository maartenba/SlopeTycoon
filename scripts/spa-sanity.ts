/* eslint-disable @typescript-eslint/no-explicit-any -- runs inside the page against the untyped __slope debug handle */
/** `npm run spa:sanity [-- --size 64 --seed 61 --shots 1 --out spa]`: the 0.9.2 Thermal Spa story end to end in the REAL page (dev server, Chrome SwiftShader).
 * Winter career game (December): the Spa is locked at level 1 (unlock level 4, same as the Luxury Hotel); with the unlock bypassed a spa is placed beside the village on a footpath and a SECOND one next to a spring
 * (a Hot Spring Spa: the mineral water variant, cheaper heating). Cold days of play: bathers come, a third or more in the 16:00 - 22:00 window, the spa steams in the cold air and adds heating to the energy demand.
 * Wellness & Views no longer lacks a pool with only a spa standing. A summer day: the spa still takes visitors and does not steam. Save in the middle of a day, reload, every saved part identical,
 * MaterialGuard 0, no console errors. Exit 1 on a failed check or console error. `--shots 1` writes .weave/shots/<out>-*.png (building by day, steam + window glow at night, the hot-spring tint). */
import { launch, startServer } from './lib/harness';

const arg = (k: string, d: string): string => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1]! : d; };
const size = arg('size', '64'), seed = arg('seed', '61'), shots = arg('shots', '0') === '1', out = arg('out', 'spa');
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

  // ---- the lock, the build ----
  const built = await page.evaluate(async () => {
    const s = (window as any).__slope, sim = s.sim, imp = (u: string): Promise<any> => (new Function('u', 'return import(u)') as any)(u);
    const { findSite, planPathTo, buildNetwork, anchors } = await imp('/src/tutorial/suggest.ts');
    s.loop.setSpeed(0);
    const o: any = { locked: sim.progression.locked('building', 'spa'), lux: sim.progression.locked('building', 'luxuryHotel') };
    sim.progression.bypass++; sim.economy.earn('other', 900_000);
    const lodge = anchors(sim).lodge;
    const put = (near: { x: number; y: number }, rmax: number): any => {
      const site = findSite(sim, 'spa', near, { rmax, route: 'path' });
      const r = site ? s.debugPlace('spa', site.x, site.y, site.rot, true) : { ok: false };
      if (r.ok) { const p = planPathTo(sim, site.rect); if (p?.length) buildNetwork(sim, 1, p); sim.refreshCoverage(undefined, true); sim.buildings.reevaluate(); }
      return r.ok ? sim.buildings.get(r.building.id) : null;
    };
    const a = put(lodge, 24);
    o.a = a ? { id: a.id, active: a.active, at: [a.x, a.y] } : null;
    // the second spa: beside a placed spring (a dry tile with higher ground on two sides is found by the real planner)
    const far = { x: lodge.x - 14, y: lodge.y + 8 };
    const b = put(far, 24);
    if (b) {
      let placed = false;
      for (let r = 2; r <= 3 && !placed; r++) for (let dy = -r; dy <= r + b.h && !placed; dy++) for (let dx = -r; dx <= r + b.w && !placed; dx++) {
        const x = b.x + dx, y = b.y + dy;
        if (x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h) continue;
        if (Math.hypot(x + 0.5 - (b.x + b.w / 2), y + 0.5 - (b.y + b.h / 2)) > 3) continue;
        if (!sim.rivers.isPlacedSpring(x, y)) { sim.rivers.addSpring({ x, y }); placed = true; }
      }
      o.spring = placed;
    }
    o.b = b ? { id: b.id, active: b.active, at: [b.x, b.y] } : null;
    sim.progression.bypass--;
    s.buildingsView.sync?.(); s.buildingsView.update?.(0.3);
    sim.attractions.refreshOpen(o.a?.id); if (o.b) sim.attractions.refreshOpen(o.b.id);
    o.hotA = !!o.a && sim.attractions.hotSpring(sim.attractions.get(o.a.id)); o.hotB = !!o.b && sim.attractions.hotSpring(sim.attractions.get(o.b.id));
    const w = sim.marketing.canStart('wellness'); o.wellMissing = w.missing;
    return o;
  });
  console.log(JSON.stringify(built));
  check('the Spa is locked at level 1 and unlocks with the Luxury Hotel (both locked)', !!built.locked && !!built.lux, { spa: built.locked, lux: built.lux });
  check('a spa stands beside the village and is active (footpath)', !!built.a && built.a.active === true, built.a);
  check('a second spa with a spring in reach is a Hot Spring Spa; the first is not', !!built.b && built.b.active === true && built.hotB === true && built.hotA === false, { a: built.hotA, b: built.hotB });
  check('Wellness & Views no longer lacks a pool with only spas standing', !built.wellMissing.some((m: string) => /pool|spa/i.test(m)), built.wellMissing);

  // ---- cold days: evening crowd, steam, heating ----
  const run = await page.evaluate(async (ids: number[]) => {
    const s = (window as any).__slope, sim = s.sim, loop = s.loop, imp = (u: string): Promise<any> => (new Function('u', 'return import(u)') as any)(u);
    const { smokeIntensity } = await imp('/src/render/Smoke.ts');
    const adv = (k: number): void => { loop.setSpeed(1); const t = loop.tickCount + k; let g = 0; while (loop.tickCount < t && g++ < 1e6) loop.advance(1); loop.setSpeed(0); };
    const served = (): number => ids.reduce((n, id) => n + (sim.attractions.get(id)?.stats.served ?? 0), 0);
    const hours = new Array(24).fill(0); let last = served(), batherFrames = 0, eveFrames = 0, eveBather = 0, steamMax = 0, coldest = 99, demandMax = 0;
    const cw = sim.weather.current; cw.kind = 'clear'; cw.intensity = 0;
    for (let day = 0; day < 14; day++) { // natural arrivals only (a mass spawn is all day guests, who go home at 16:00 - 17:00, which hides the evening crowd)
      for (let q = 0; q < 24; q++) {
        adv(10); const t = sim.weather.current.valleyT; coldest = Math.min(coldest, t); steamMax = Math.max(steamMax, smokeIntensity('spa', true, t, 12, 0));
        const sv = served(), hr = Math.floor(sim.game.date.minute / 60) % 24; s.poolBathers.update(sim.game.date.tick); if (s.poolBathers.count > 0) batherFrames++; if (hr >= 16 && hr < 22) { eveFrames++; if (s.poolBathers.count > 0) eveBather++; } hours[hr] += sv - last; last = sv; demandMax = Math.max(demandMax, sim.energy.last.demand);
      }
    }
    const eve = hours.slice(16, 22).reduce((a: number, b: number) => a + b, 0), noon = hours.slice(10, 16).reduce((a: number, b: number) => a + b, 0);
    return { batherFrames, eveFrames, eveBather, frames: 14 * 24, hours: hours.join(','), eve, noon, total: served(), steamMax, coldest, demandMax, day: sim.game.date.day, money: Math.round(sim.game.money), guests: s.guestSim.store.count };
  }, [built.a?.id, built.b?.id].filter((x) => x !== undefined));
  console.log(JSON.stringify(run));
  check('bathers are drawn in the pools in normal play, no staging (a fifth of the sampled frames at least, some in the 16-22 evening)', run.batherFrames >= run.frames / 5 && run.eveBather > 0, { frames: run.frames, drawn: run.batherFrames, eve: `${run.eveBather}/${run.eveFrames}` });
  check('bathers came (spas served guests)', run.total > 0, run.total);
  check('the evening window (16-22: most day guests are home by then) still takes at least a third of the visits', run.eve >= run.total / 3, { eve: run.eve, noon: run.noon, total: run.total });
  const dayHours = run.hours.split(',').slice(12, 16).map(Number);
  check('bathers all through the daytime (every hour 12:00 - 16:00 has visits)', dayHours.every((v: number) => v > 0), run.hours);
  check('the spa steams in the cold air', run.steamMax > 0, { steam: run.steamMax, coldest: run.coldest });
  check('the heating shows up in the energy demand', run.demandMax > 0, run.demandMax);

  if (shots) {
    const focus = (which: 'a' | 'b', zoom: number, yaw = 0.785398): Promise<any> => page.evaluate((id, zoom, yaw) => { const s = (window as any).__slope, c2 = s.renderer.controls, b = s.sim.buildings.get(id); c2.target.set(b.x + b.w / 2, s.grid.getCorner(Math.round(b.x), Math.round(b.y)) * 0.5, b.y + b.h / 2); c2.zoom = 1; c2.zoomBy(zoom); c2.yaw = yaw; const u = document.getElementById('ui'); if (u) u.style.display = 'none'; }, which === 'a' ? built.a.id : built.b.id, zoom, yaw);
    const shot = async (name: string): Promise<void> => { await sleep(2200); await page.screenshot({ path: `.weave/shots/${out}-${name}.png` }); };
    // NO staging: advance the real sim (natural visitors only) to a moment with bathers drawn, then shoot (0.9.3: bathers must show in normal play)
    const until = (h0: number, h1: number): Promise<any> => page.evaluate((id: number, h0: number, h1: number) => { const s = (window as any).__slope, sim = s.sim, loop = s.loop; s.setHour(null);
      for (let i = 0; i < 6000; i++) { loop.setSpeed(1); loop.advance(1); loop.setSpeed(0); const hr = sim.game.date.minute / 60 % 24; s.poolBathers.update(sim.game.date.tick); if (hr >= h0 && hr < h1 && s.poolBathers.count > 0 && sim.attractions.get(id).usersNow > 0) return { hr, drawn: s.poolBathers.count, users: sim.attractions.get(id).usersNow }; }
      return { hr: -1, drawn: 0, users: 0 }; }, built.a.id, h0, h1);
    const dayS = await until(12, 16); console.log('bathers day (unstaged)', JSON.stringify(dayS));
    check('unstaged daytime: bathers are drawn for the real occupancy', dayS.drawn > 0 && dayS.drawn <= 8, dayS);
    await focus('a', 12); await shot('day');
    const eveS = await until(17, 21); console.log('bathers evening (unstaged)', JSON.stringify(eveS));
    check('unstaged evening: bathers are drawn for the real occupancy', eveS.drawn > 0, eveS);
    await focus('a', 12); await shot('evening');
    await focus('b', 9); await shot('hotspring-evening');
    await page.evaluate(() => { const s = (window as any).__slope; s.setHour(null); const u = document.getElementById('ui'); if (u) u.style.display = ''; });
  }

  // ---- a summer day ----
  const sum = await page.evaluate(async (ids: number[]) => {
    const s = (window as any).__slope, sim = s.sim, loop = s.loop, imp = (u: string): Promise<any> => (new Function('u', 'return import(u)') as any)(u);
    const { smokeIntensity } = await imp('/src/render/Smoke.ts'), { seasonStartDay } = await imp('/src/sim/Clock.ts');
    sim.game.date.day = seasonStartDay('summer') + 6; sim.game.date.minute = 8 * 60;
    const served = (): number => ids.reduce((n, id) => n + (sim.attractions.get(id)?.stats.served ?? 0), 0), s0 = served();
    const adv = (k: number): void => { loop.setSpeed(1); const t = loop.tickCount + k; let g = 0; while (loop.tickCount < t && g++ < 1e6) loop.advance(1); loop.setSpeed(0); };
    s.spawnGuests(150, 'mixed');
    let steam = 0, warmest = -99;
    for (let q = 0; q < 24 * 3; q++) { adv(10); const t = sim.weather.current.valleyT; warmest = Math.max(warmest, t); steam = Math.max(steam, smokeIntensity('spa', true, t, 12, 0)); }
    return { visits: served() - s0, steam, warmest };
  }, [built.a?.id, built.b?.id].filter((x) => x !== undefined));
  console.log(JSON.stringify(sum));
  check('a summer day: the spas still take visitors', sum.visits > 0, sum);
  check('a summer day: no steam in the warm air', sum.steam === 0, sum);

  // ---- save, reload, compare ----
  const snapshot = (): Promise<any> => page.evaluate(async () => {
    const s = (window as any).__slope, sim = s.sim, imp = (u: string): Promise<any> => (new Function('u', 'return import(u)') as any)(u);
    const SS = await imp('/src/game/saveState.ts'); const h = SS.stateHash(sim);
    return { hash: h.hash, parts: h.parts, buildings: sim.buildings.all().map((b: any) => `${b.type}@${b.x},${b.y}`).sort().join('|'), hot: sim.buildings.all().filter((b: any) => b.type === 'spa').map((b: any) => sim.attractions.hotSpring(sim.attractions.get(b.id))).join(',') };
  });
  await page.evaluate(() => (window as any).__slope.loop.setSpeed(0));
  const before = await snapshot();
  const slot = await page.evaluate(async () => { const s = (window as any).__slope; const r = await s.saves.save(undefined, 'spa-sanity'); return (await s.saves.list())[0]?.id ?? r; });
  check('saved to a slot', !!slot, slot);
  await page.goto(`${srv.url}?load=${encodeURIComponent(slot)}`, { waitUntil: 'load', timeout: 90000 });
  await ready();
  await page.evaluate(() => (window as any).__slope.loop.setSpeed(0));
  const after = await snapshot();
  check('buildings restored (both spas back)', after.buildings === before.buildings && after.buildings.includes('spa@'));
  check('the Hot Spring state is derived again after the reload (placed spring saved in the rivers module)', after.hot === before.hot, { before: before.hot, after: after.hot });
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
  check('no console errors', errors.length === 0, [...new Set(errors)].slice(0, 8));
} finally { await br.close(); srv.stop(); }
console.log(fails.length ? `FAILED: ${fails.join('; ')}` : 'spa sanity OK');
process.exit(fails.length ? 1 : 0);
