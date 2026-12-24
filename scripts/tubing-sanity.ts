/* eslint-disable @typescript-eslint/no-explicit-any -- runs inside the page against the untyped __slope debug handle */
/** `npm run tubing:sanity [-- --size 64 --seed 61 --shots 1 --out tube]`: the 0.16.0 Snow Tubing Park story end to end in the REAL page (dev server, Chrome SwiftShader).
 * Winter career game (December): the park is locked at level 1 (unlock level 2); with the unlock bypassed the fall-line rule refuses flat ground, a piste tile and a reversed slope, then a park is placed on a gentle slope beside
 * the village on a footpath. A December weekday of play: families and a school class arrive, riders pay $12 a session, tubes are drawn in the lanes (unstaged), a forced thaw closes the park (no new sessions) and ends again.
 * Save in the middle of a day, reload, every saved part identical, MaterialGuard 0, no console errors. Exit 1 on a failed check or console error.
 * `--shots 1` writes .weave/shots/<out>-*.png (four rotations by day with tubes moving, the closed park, a Low-quality frame). */
import { launch, startServer } from './lib/harness';

const arg = (k: string, d: string): string => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1]! : d; };
const size = arg('size', '64'), seed = arg('seed', '61'), shots = arg('shots', '0') === '1', out = arg('out', 'tube');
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

  // ---- the lock, the refusals, the build ----
  const built = await page.evaluate(async () => {
    const s = (window as any).__slope, sim = s.sim, imp = (u: string): Promise<any> => (new Function('u', 'return import(u)') as any)(u);
    const { findSite, planPathTo, buildNetwork, anchors } = await imp('/src/tutorial/suggest.ts');
    const { validatePlacement } = await imp('/src/sim/PlaceBuilding.ts');
    s.loop.setSpeed(0);
    const o: any = { locked: sim.progression.locked('building', 'tubingPark') };
    sim.progression.bypass++; sim.economy.earn('other', 900_000);
    const lodge = anchors(sim).lodge, N = sim.size;
    const slopeMsg = (r: string[]): boolean => r.some((q) => /gentle slope/.test(q)), pisteMsg = (r: string[]): boolean => r.some((q) => /piste/.test(q));
    let flat = false, piste = false;
    for (let y = 4; y < N - 12 && !(flat && piste); y += 2) for (let x = 4; x < N - 12 && !(flat && piste); x += 2) {
      const r: string[] = validatePlacement(sim.env, 'tubingPark', x, y, 0, false).reasons;
      if (!flat && slopeMsg(r) && !pisteMsg(r)) flat = true;
      if (!piste && pisteMsg(r)) piste = true;
    }
    o.refusedSlope = flat; o.refusedPiste = piste;
    const site = findSite(sim, 'tubingPark', lodge, { rmax: 30, route: 'path', avoidPiste: true });
    o.site = site ? { x: site.x, y: site.y, rot: site.rot } : null;
    if (site) {
      o.reversed = validatePlacement(sim.env, 'tubingPark', site.x, site.y, (site.rot + 2) % 4, false).reasons.some((q: string) => /must run downhill/.test(q));
      const r = s.debugPlace('tubingPark', site.x, site.y, site.rot, false);
      if (r.ok) { const p = planPathTo(sim, site.rect); if (p?.length) buildNetwork(sim, 1, p); sim.refreshCoverage(undefined, true); sim.buildings.reevaluate(); }
      const b = r.ok ? sim.buildings.get(r.building.id) : null;
      o.b = b ? { id: b.id, active: b.active, at: [b.x, b.y], rot: b.rot } : null;
    }
    sim.progression.bypass--;
    s.buildingsView.sync?.(); s.buildingsView.update?.(0.3);
    s.loop.setSpeed(1); s.loop.advance(1); s.loop.setSpeed(0); // the attraction runtime picks the new building up on its next update
    return o;
  });
  console.log(JSON.stringify(built));
  check('the Snow Tubing Park is locked at level 1 (unlocks at level 2)', typeof built.locked === 'string' && /level 2/.test(built.locked), built.locked);
  check('the fall-line rule refuses a wrong slope (flat / steep) with the gentle-slope message', built.refusedSlope === true);
  check('a piste tile under the lanes is refused', built.refusedPiste === true);
  check('a reversed slope is refused with "must run downhill"', built.reversed === true);
  check('a park stands on a gentle slope beside the village and is active (footpath)', !!built.b && built.b.active === true, built.b);
  const id = built.b?.id as number;

  // ---- a December weekday: families, a class, riders, tubes ----
  const run = await page.evaluate(async (pid: number) => {
    const s = (window as any).__slope, sim = s.sim, loop = s.loop, imp = (u: string): Promise<any> => (new Function('u', 'return import(u)') as any)(u);
    const { weekdayOf } = await imp('/src/sim/Clock.ts'), { isHoliday } = await imp('/src/sim/Pricing.ts'), { calendarDayOfMonth } = await imp('/src/sim/calendar.ts');
    const adv = (k: number): void => { const t = loop.tickCount + k; let g = 0; while (loop.tickCount < t && g++ < 1e6) loop.advance(1); };
    let d0 = -1; for (let d = 120; d < 130; d++) { const w = weekdayOf({ year: sim.game.date.year, day: d }); if (w < 4 && !isHoliday(d) && calendarDayOfMonth(d) <= 3) { d0 = d; break; } }
    if (d0 >= 0) sim.game.date.day = d0;
    loop.setSpeed(1);
    const arrived: Record<number, number> = {}; sim.bus.on('guest:arrived', (e: any) => { const k = s.guestSim.store.slotOf(e.id); if (k >= 0) { const t = s.guestSim.store.type[k]; arrived[t] = (arrived[t] ?? 0) + 1; } });
    const cw = sim.weather.current; cw.kind = 'clear'; cw.intensity = 0;
    const a = sim.attractions.get(pid);
    let tubeFrames = 0, frames = 0, maxTubes = 0, openFrames = 0, usersMax = 0;
    for (let day = 0; day < 12 && (day < 6 || !arrived[9]); day++) {
      if (d0 >= 0 && day >= 1) sim.game.date.day = d0 + (day % 2); // stay on weekdays
      if (day < 3) { s.spawnGuests(120, 'mixed'); s.spawnGuests(60, 'skiers'); }
      cw.kind = 'clear';
      for (let q = 0; q < 24; q++) {
        adv(10); const hr = Math.floor(sim.game.date.minute / 60) % 24;
        if (hr >= 9 && hr < 17) { frames++; s.tubingTubes.update(sim.game.date.tick); if (s.tubingTubes.count > 0) tubeFrames++; maxTubes = Math.max(maxTubes, s.tubingTubes.count); if (a.open) openFrames++; usersMax = Math.max(usersMax, a.usersNow); }
      }
    }
    return { d0, arrived, served: a.stats.served, revenue: a.stats.revenue, tubeFrames, frames, maxTubes, openFrames, usersMax, laps: a.info().tubing?.laps, upkeep: a.upkeepPerDay(), rating: sim.rating.stars, money: Math.round(sim.game.money), day: sim.game.date.day, guests: s.guestSim.store.count };
  }, id);
  console.log(JSON.stringify(run));
  check('found a December weekday outside the holidays', run.d0 >= 0, run.d0);
  check('families arrived', (run.arrived[2] ?? 0) > 0, run.arrived[2] ?? 0);
  check('a school class arrived (a teacher + children)', (run.arrived[9] ?? 0) > 0, run.arrived[9] ?? 0);
  check('riders came and paid $12 a session (revenue is a multiple of 12)', run.served > 0 && run.revenue % 12 === 0 && run.revenue >= run.served * 12, { served: run.served, revenue: run.revenue });
  check('lifetime laps = 3 x sessions', run.laps === run.served * 3, { laps: run.laps });
  check('tubes are drawn in the lanes in normal play, no staging (a fifth of the daytime frames at least)', run.tubeFrames >= run.frames / 5 && run.maxTubes > 0 && run.maxTubes <= 12, { frames: run.frames, drawn: run.tubeFrames, max: run.maxTubes });

  if (shots) {
    const focus = (zoom: number, yaw: number): Promise<any> => page.evaluate((pid, zoom, yaw) => { const s = (window as any).__slope, c2 = s.renderer.controls, b = s.sim.buildings.get(pid); c2.target.set(b.x + b.w / 2, s.grid.getCorner(Math.round(b.x), Math.round(b.y)) * 0.5, b.y + b.h / 2); c2.zoom = 1; c2.zoomBy(zoom); c2.yaw = yaw; const u = document.getElementById('ui'); if (u) u.style.display = 'none'; }, id, zoom, yaw);
    const shot = async (name: string): Promise<void> => { await sleep(1800); await page.screenshot({ path: `.weave/shots/${out}-${name}.png` }); };
    // NO staging: advance the real sim (natural visitors only) to a moment with tubes drawn, then shoot
    const until = (h0: number, h1: number): Promise<any> => page.evaluate((pid: number, h0: number, h1: number) => { const s = (window as any).__slope, sim = s.sim, loop = s.loop; s.setHour?.(null);
      for (let i = 0; i < 6000; i++) { loop.setSpeed(1); loop.advance(1); loop.setSpeed(0); const hr = sim.game.date.minute / 60 % 24; s.tubingTubes.update(sim.game.date.tick); if (hr >= h0 && hr < h1 && s.tubingTubes.count >= 3 && sim.attractions.get(pid).usersNow > 0) return { hr, drawn: s.tubingTubes.count, users: sim.attractions.get(pid).usersNow }; }
      return { hr: -1, drawn: 0, users: 0 }; }, id, h0, h1);
    const st = await until(10, 15); console.log('tubes (unstaged)', JSON.stringify(st));
    check('unstaged daytime: tubes are drawn for the real occupancy', st.drawn >= 3, st);
    let n = 0;
    for (const yaw of [0.785398, 2.356194, 3.926991, 5.497787]) { await focus(11, yaw); await shot(`rot${n++}`); }
    await focus(5, 0.785398); await shot('close');
    for (const yaw of [0.785398, 3.926991]) { await focus(3.2, yaw); await shot(`play${yaw > 2 ? 'B' : 'A'}`); } // the normal play zoom: the booth sign must read at this size (0.18.0)
    // closed: a forced thaw (the story the weather system starts) stops new sessions and the tubes go away
    await page.evaluate((pid: number) => { const s = (window as any).__slope, sim = s.sim, d = sim.game.date.year * 180 + sim.game.date.day; sim.game.date.minute = 11 * 60; sim.weather.current.kind = 'clear'; sim.weatherStories.active.push({ id: 'thaw', start: d, until: d + 1 }); sim.attractions.refreshOpen(pid); }, id);
    await page.evaluate(() => { const s = (window as any).__slope, loop = s.loop; for (let i = 0; i < 3; i++) { loop.setSpeed(1); loop.advance(1); loop.setSpeed(0); s.tubingTubes.update(s.sim.game.date.tick); } });
    await focus(11, 0.785398); await shot('closed');
    await page.evaluate(() => { const s = (window as any).__slope, sim = s.sim; sim.weatherStories.active.length = 0; const u = document.getElementById('ui'); if (u) u.style.display = ''; });
  }

  // ---- a forced thaw closes the park ----
  const th = await page.evaluate(async (pid: number) => {
    const s = (window as any).__slope, sim = s.sim, loop = s.loop;
    loop.setSpeed(0);
    sim.game.date.minute = 11 * 60; sim.weather.current.kind = 'clear';
    const d = sim.game.date.year * 180 + sim.game.date.day;
    sim.attractions.refreshOpen(pid);
    const before = sim.attractions.get(pid).open, served0 = sim.attractions.get(pid).stats.served;
    sim.weatherStories.active.push({ id: 'thaw', start: d, until: d + 1 });
    sim.attractions.refreshOpen(pid);
    const a = sim.attractions.get(pid), closed = !a.open, reason = a.reason;
    sim.weatherStories.active.length = 0; sim.attractions.refreshOpen(pid);
    const again = sim.attractions.get(pid).open;
    return { before, closed, reason, again, served0 };
  }, id);
  console.log(JSON.stringify(th));
  check('a thaw closes the park with the reason, and it reopens when the thaw ends', th.before === true && th.closed === true && /thaw/i.test(th.reason ?? '') && th.again === true, th);

  // ---- save, reload, compare ----
  const snapshot = (): Promise<any> => page.evaluate(async () => {
    const s = (window as any).__slope, sim = s.sim, imp = (u: string): Promise<any> => (new Function('u', 'return import(u)') as any)(u);
    const SS = await imp('/src/game/saveState.ts'); const h = SS.stateHash(sim);
    const t = sim.attractions.all().find((a: any) => a.spec.tubing);
    return { hash: h.hash, parts: h.parts, buildings: sim.buildings.all().map((b: any) => `${b.type}@${b.x},${b.y}`).sort().join('|'), served: t?.stats.served, laps: t?.info().tubing.laps };
  });
  // ---- the closing overrun: save while sold sessions are still finishing after 17:00 ----
  const ov = await page.evaluate(async (pid: number) => {
    const s = (window as any).__slope, sim = s.sim, loop = s.loop, a = sim.attractions.get(pid), hr = (): number => sim.game.date.minute / 60 % 24;
    sim.weatherStories.active.length = 0; sim.weather.current.kind = 'clear'; sim.weather.current.intensity = 0;
    s.spawnGuests(150, 'mixed'); loop.setSpeed(1);
    let hit = false;
    for (let i = 0; i < 4 * 240 && !hit; i++) { loop.advance(1); sim.weather.current.kind = 'clear'; if (hr() >= 17 && hr() < 17.2 && a.users.length > 0) hit = true; }
    loop.setSpeed(0);
    return { hit, hour: hr(), riding: a.users.length, revenue: a.stats.revenue, open: a.open };
  }, id);
  console.log(JSON.stringify(ov));
  check('after 17:00 sold sessions are still finishing (saved in the overrun)', ov.hit === true && ov.riding > 0, ov);
  await page.evaluate(() => { const s = (window as any).__slope; s.loop.setSpeed(0); });
  const before = await snapshot();
  const slot = await page.evaluate(async () => { const s = (window as any).__slope; const r = await s.saves.save(undefined, 'tubing-sanity'); return (await s.saves.list())[0]?.id ?? r; });
  check('saved to a slot', !!slot, slot);
  await page.goto(`${srv.url}?load=${encodeURIComponent(slot)}`, { waitUntil: 'load', timeout: 90000 });
  await ready();
  await page.evaluate(() => (window as any).__slope.loop.setSpeed(0));
  const after = await snapshot();
  check('the park is back after the reload with its sessions and laps', after.buildings === before.buildings && after.buildings.includes('tubingPark@') && after.served === before.served && after.laps === before.laps, { before: [before.served, before.laps], after: [after.served, after.laps] });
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
  const fin = await page.evaluate(() => { const a = (window as any).__slope.sim.attractions.all().find((x: any) => x.spec.tubing); return { revenue: a.stats.revenue, served: a.stats.served, cut: a.stats.cutShort ?? 0, riding: a.users.length }; });
  // the attraction runtime does not save who is inside (every attraction): sessions riding at the save are released on load, so allow exactly those
  const unaccounted = fin.revenue / 12 - (fin.served + fin.cut + fin.riding);
  check('every sold session was served or cut short; only the sessions riding at the save (released on load) are unaccounted', unaccounted >= 0 && unaccounted <= ov.riding, { ...fin, unaccounted, ridingAtSave: ov.riding });
  check('no console errors', errors.length === 0, [...new Set(errors)].slice(0, 8));
} finally { await br.close(); srv.stop(); }
console.log(fails.length ? `FAILED: ${fails.join('; ')}` : 'tubing sanity OK');
process.exit(fails.length ? 1 : 0);
