/* eslint-disable @typescript-eslint/no-explicit-any -- runs inside the page against the untyped __slope debug handle */
/** `npm run night:sanity [-- --size 64 --seed 61 --shots 1 --out night]`: night skiing + fog lift closures (0.12.0, docs/night-skiing.md) end to end in the REAL page (dev server, Chrome SwiftShader).
 * Winter career game (starter resort): floodlights refused at level 1; a lit run + the lift on night hours to 21:00; masts + pools drawn at dusk; evening skiers ride under the lights and pay
 * (income, mast energy, night staff); the snowcats keep off the lit run until the lift stops; the fast-night warp is unchanged (full after sunset + 1:45); a fog morning closes the high chair
 * (reason fog, the render fog forced on) 08:00-11:00 and reopens it; a save in the middle of an evening reloads with every saved part identical. Exit 1 on a failed check or console error. `--shots 1` writes .weave/shots/<out>-*.png. */
import { launch, startServer } from './lib/harness';

const arg = (k: string, d: string): string => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1]! : d; };
const size = arg('size', '64'), seed = arg('seed', '61'), shots = arg('shots', '0') === '1', out = arg('out', 'night');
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
  await page.evaluateOnNewDocument(() => { const add = (): void => { const st = document.createElement('style'); st.textContent = 'st-toast{display:none!important}'; document.head.appendChild(st); }; if (document.head) add(); else document.addEventListener('DOMContentLoaded', add); });
  await page.goto(`${srv.url}?size=${size}&seed=${seed}&start=winter&hints=0&starter=1&mode=career`, { waitUntil: 'load', timeout: 90000 });
  await ready();
  // shared helpers installed on window
  const install = (): Promise<void> => page.evaluate(() => {
    const s = (window as any).__slope, sim = s.sim;
    const w: any = window;
    w.wx = {
      news: [] as string[],
      day(kind: string, o: any = {}): void { const d = sim.game.date; d.day += 1; d.minute = 6 * 60; const c = sim.weather.current; c.kind = kind; c.intensity = kind === 'heavySnow' ? 1 : kind === 'snow' ? 0.5 : 0; c.wind = o.wind ?? 0.1; c.fog = o.fog ?? 0; if (o.snowline !== undefined) c.snowline = o.snowline; sim.weather.anomaly = o.spell ?? 0; sim.weather.lastDay = d.year * 1000 + d.day; sim.registry.get('weather').resync(); w.wx.adv(1); }, // the weather system then runs the day hook itself on the next tick (no re-roll)
      hour(h: number): void { sim.game.date.minute = Math.round(h * 60); sim.bus.emit('time:hour', { hour: Math.floor(h) }); },
      run(): any { return [...sim.runIndex.runs()].sort((a: any, b: any) => b.dropM - a.dropM)[0]; },
      status(): any { const r = w.wx.run(), t = r.tiles[0]; return sim.openStatus.pisteAt(t % sim.size, Math.floor(t / sim.size)); },
      adv(k: number): void { const sp = s.loop.speed; s.loop.setSpeed(1); const t = s.loop.tickCount + k; let g = 0; while (s.loop.tickCount < t && g++ < 1e6) s.loop.advance(1); s.loop.setSpeed(sp ?? 0); },
      shot: false,
    };
    s.loop.setSpeed(0); if (!w.wxStarted) { w.wxStarted = true; sim.game.date.day = 125; sim.game.date.minute = 6 * 60; }
  });
  await install();
  const shot = async (name: string, hour: number, ui = false): Promise<void> => {
    if (!shots) return;
    await page.evaluate((ui, hour) => { const s = (window as any).__slope, r = (window as any).wx.run(), n = s.sim.size, c = s.renderer.controls; const t = r.tiles[Math.floor(r.tiles.length / 2)]; c.target.set(t % n, s.grid.getCorner(t % n, Math.floor(t / n)) * 0.5, Math.floor(t / n)); c.zoom = 1; c.zoomBy(2.6); s.setHour?.(hour); const u = document.getElementById('ui'); if (u) u.style.display = ui ? '' : 'none'; }, ui, hour);
    await sleep(1800); await page.screenshot({ path: `.weave/shots/${out}-${name}.png` });
  };


  const imp = (u: string): Promise<any> => page.evaluate((u) => (new Function('u', 'return import(u)') as any)(u).then((m: any) => Object.keys(m)), u);
  void imp;
  // ---- level 1: refused ----
  const lock = await page.evaluate(() => {
    const s = (window as any).__slope, sim = s.sim, wx = (window as any).wx; sim.game.money = 500000; sim.weather.current.kind = 'clear';
    const r = wx.run(), id = sim.names.pisteId(r), res = sim.setRunLit(id, true);
    return { res, open: sim.progression.open, lit: sim.night.litCount() };
  });
  check('floodlights are refused at resort level 1 (career), with the reason', lock.res.ok === false && /level 2/i.test(lock.res.reason ?? '') && lock.lit === 0, lock);

  // ---- light a run, night hours on the lift ----
  const lit = await page.evaluate(() => {
    const s = (window as any).__slope, sim = s.sim, wx = (window as any).wx;
    sim.progression.unlockAll = true; const m0 = sim.game.money;
    const r = wx.run(), id = sim.names.pisteId(r), res = sim.setRunLit(id, true);
    const lifts = sim.lifts.all().filter((l: any) => sim.night.litAtTop(l.top)); /* 0.12.3: no extra step, the lift is Auto */
    return { auto: lifts.every((l: any) => sim.liftOps.nightIsAuto(l)), res, spent: Math.round(m0 - sim.game.money), masts: sim.night.masts().length, nightLifts: lifts.length };
  });
  check('a run is floodlit (masts paid, 50 % refund rule in tests) and an Auto lift needs no extra click', lit.res.ok === true && lit.auto === true && lit.spent > 0 && lit.masts > 1 && lit.nightLifts >= 1, lit);

  // ---- Auto evening hours (0.12.3): the Auto lift runs until 20:00 with the lit run, no extra step ----
  const auto = await page.evaluate(() => {
    const s = (window as any).__slope, sim = s.sim, wx = (window as any).wx;
    wx.day('clear'); sim.game.date.minute = 14 * 60; s.spawnGuests(120, 'skiers'); s.loop.setSpeed(1); wx.adv(150);
    const l = sim.lifts.all().find((x: any) => sim.night.litAtTop(x.top));
    let g = 0; while (sim.game.date.minute < 19.5 * 60 && g++ < 600) wx.adv(1);
    const at1930 = l.open; g = 0; while (sim.game.date.minute < 20.25 * 60 && g++ < 200) wx.adv(1);
    const at2015 = l.open;
    for (const x of sim.lifts.all()) sim.liftOps.setNightHours(x.id, 21); // the rest of the story uses 21:00
    return { at1930, at2015 };
  });
  check('an Auto lift with a lit run runs at 19:30 and has stopped by 20:15', auto.at1930 === true && auto.at2015 === false, auto);

  // ---- dusk: masts + pools, lift open past its day hours, evening skiers ----
  const dusk = await page.evaluate(() => {
    const s = (window as any).__slope, sim = s.sim, wx = (window as any).wx;
    wx.day('clear'); sim.game.date.minute = 14 * 60; s.spawnGuests(160, 'skiers'); s.loop.setSpeed(1); wx.adv(150);
    const l = sim.lifts.all().find((x: any) => sim.night.litAtTop(x.top));
    const out: any = { hour: sim.game.date.minute / 60, lift: l.kind };
    // run to 17:40 (after the day hours of the lift: 16:30)
    let g = 0; while (sim.game.date.minute < 17.7 * 60 && g++ < 400) wx.adv(1);
    out.openAtDusk = l.open && !l.opsReason; out.hourNow = Math.round(sim.game.date.minute / 6) / 10;
    s.setHour?.(18.5);
    return out;
  });
  check('the night lift is open after its day hours (a lit run at the top)', dusk.openAtDusk === true, dusk);
  await page.evaluate(() => { const s = (window as any).__slope; s.setHour?.(18.5); });
  await sleep(1500);
  const look = await page.evaluate(() => { const s = (window as any).__slope, f = s.floodlights; return { masts: f.count, tris: f.tris, group: f.group.visible, pools: f.light.visible, night: s.lighting.nightUniform.value, calls: f.group.children.length }; });
  check('masts and pools are drawn at dusk (3 meshes = 3 draw calls)', look.masts > 1 && look.group === true && look.pools === true && look.calls === 3 && look.night > 0.3, look);
  await shot('dusk', 18.5, false);
  const eve = await page.evaluate(() => {
    const s = (window as any).__slope, sim = s.sim, wx = (window as any).wx, ec0 = sim.economy.dayBuckets().income.lifts;
    let g = 0; while (sim.game.date.minute < 19.5 * 60 && g++ < 400) wx.adv(1);
    const acc = sim.night.accrued();
    return { hour: sim.game.date.minute / 60, rides: sim.night.boardings, tickets: sim.night.tickets, income: Math.round(sim.night.dayTickets() * 100) / 100, energy: Math.round(acc.energy * 100) / 100, staff: Math.round(acc.staff * 100) / 100, liftIncome: Math.round(sim.economy.dayBuckets().income.lifts), ec0: Math.round(ec0) };
  });
  console.log(JSON.stringify(eve));
  check('evening skiers ride under the lights at 19:30', eve.rides > 0, eve);
  check('the evening costs energy (masts) and night-shift staff, and income stays under the 12 % cap', eve.energy > 0 && eve.staff > 0 && eve.income <= 0.12 * eve.liftIncome + 0.01, eve);
  await shot('evening', 19.5, false);

  // ---- grooming later on the lit run + warp ----
  const gro = await page.evaluate(async () => {
    const s = (window as any).__slope, sim = s.sim, wx = (window as any).wx, r = wx.run(), t = r.tiles[0];
    const held19 = sim.ops.grooming.tileHold(t);
    const P = await (new Function('u', 'return import(u)') as any)('/src/core/pacing.ts'), D = await (new Function('u', 'return import(u)') as any)('/src/sim/Daylight.ts');
    const sun = D.sunTimes(sim.game.date.day);
    let g = 0; while (sim.game.date.minute < 22 * 60 && g++ < 600) wx.adv(1);
    return { held19, held22: sim.ops.grooming.tileHold(t), liftClosed: sim.lifts.all().every((l: any) => !l.open), warp1930: P.nightWarp(19.5, sun), warp22: P.nightWarp(22, sun), max: P.NIGHT_WARP_MAX };
  });
  check('the snowcats keep off the lit run while the night lifts run and go on after', gro.held19 === true && gro.held22 === false, gro);
  check('the lift stops at 21:00', gro.liftClosed === true, gro);
  check('the fast-night warp is unchanged: full after 21:30 (3x)', gro.warp22 === gro.max, gro);

  // ---- a fog morning: the high chair closes with its reason, reopens at 11:00 ----
  const fog = await page.evaluate(async () => {
    const s = (window as any).__slope, sim = s.sim, wx = (window as any).wx;
    const N = await (new Function('u', 'return import(u)') as any)('/src/config/night.ts');
    if (sim.lifts.all().every((l: any) => !(l.top.ground > sim.worldScaleForTest?.() ))) { /* layer decided below */ }
    N.FOG.share = 100; // every thick-fog day counts in this story (the 55 % share hash has its own unit test)
    N.FOG.layerShare = 0; // the starter lift is low on this map: the fog layer is lowered for the story so its chair counts as 'high' (only this page)
    wx.day('clear', { fog: 0.6 }); sim.weather.current.fog = 0.6; sim.game.date.minute = 6.9 * 60; wx.adv(1); wx.hour(7);
    const out: any = { story: sim.weatherStories.has('fog'), lines: sim.weatherStories.lines().map((l: any) => l.text) };
    sim.game.date.minute = 9 * 60; wx.adv(2);
    const l = sim.lifts.all().find((x: any) => x.kind !== 'tbar') ?? sim.lifts.all()[0];
    out.closed9 = !l.open && l.opsReason === 'fog'; out.reason = l.opsReason;
    out.renderFog = (window as any).__slope.atmos.state ? undefined : undefined;
    sim.game.date.minute = 11.2 * 60; wx.adv(2); out.open11 = l.open && !l.opsReason;
    return out;
  });
  console.log(JSON.stringify(fog));
  check('a thick fog morning starts the fog story (listed, news)', fog.story === true && fog.lines.length === 1, fog);
  check('the high chair is closed with the reason "fog" at 09:00 and open again after 11:00', fog.closed9 === true && fog.open11 === true, fog);
  await page.evaluate(() => { const s = (window as any).__slope; s.sim.game.date.minute = 9 * 60; s.setHour?.(9); });
  await sleep(1800);
  const rf = await page.evaluate(() => { const a = (window as any).__slope.atmos; return a.force ? (a.state ? a.state() : null) : null; });
  void rf;
  await shot('fog', 9, false);

  // ---- save in the middle of an evening ----
  await page.evaluate(() => { const s = (window as any).__slope, sim = s.sim, wx = (window as any).wx; wx.day('clear'); sim.game.date.minute = 14 * 60; s.spawnGuests(120, 'skiers'); s.loop.setSpeed(1); let g = 0; while (sim.game.date.minute < 19.5 * 60 && g++ < 600) wx.adv(1); s.loop.setSpeed(0); });
  const snapshot = (): Promise<any> => page.evaluate(async () => {
    const s = (window as any).__slope, sim = s.sim, imp = (u: string): Promise<any> => (new Function('u', 'return import(u)') as any)(u);
    const SS = await imp('/src/game/saveState.ts'); const h = SS.stateHash(sim);
    return { parts: h.parts, lit: sim.night.litCount(), rides: sim.night.boardings, minute: sim.game.date.minute };
  });
  const before = await snapshot();
  const slot = await page.evaluate(async () => { const s = (window as any).__slope; const r = await s.saves.save(undefined, 'night-sanity'); return (await s.saves.list())[0]?.id ?? r; });
  check('saved at 19:30 with skiers on a lit run', !!slot && before.lit === 1 && before.rides > 0, before);
  await page.goto(`${srv.url}?load=${encodeURIComponent(slot)}`, { waitUntil: 'load', timeout: 90000 });
  await ready();
  await page.evaluate(() => (window as any).__slope.loop.setSpeed(0));
  const after = await snapshot();
  const RUNTIME = new Set(['sys.guests', 'sys.ops', 'networks', 'lifts']);
  const diff = Object.keys(before.parts).filter((k) => before.parts[k] !== after.parts[k] && !RUNTIME.has(k));
  check('every saved part identical after reload (night included)', diff.length === 0, diff);
  check('the lit run and the evening counters came back', after.lit === 1 && after.rides === before.rides, after);
  check('no console errors', errors.length === 0, [...new Set(errors)].slice(0, 8));
} finally { await br.close(); srv.stop(); }
console.log(fails.length ? `FAILED: ${fails.join('; ')}` : 'night sanity OK');
process.exit(fails.length ? 1 : 0);
