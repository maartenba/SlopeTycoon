/* eslint-disable @typescript-eslint/no-explicit-any -- runs inside the page against the untyped __slope debug handle */
/** `npm run weather:sanity [-- --size 64 --seed 61 --shots 1 --out wx]`: the 0.11.0 weather stories end to end in the REAL page (dev server, Chrome SwiftShader).
 * Winter career-style game (starter resort). Weather is forced through the sim's own state (today's kind / spell / wind / snowline, then `weatherStories.onDay()` / the hour events), never a hacked RNG.
 * Story: a heavy-snow night then a clear morning = a POWDER morning (arrivals x1.10, first tracks paid, News); a THAW (warm spell) closes a thin low run with the reason "Thaw" while the same
 * run stays open when snowmaking has built a base; an AVALANCHE hold closes an uncovered piste ("Avalanche danger", no override) until the slope settles; a WIND hold stops the exposed chairs 10:00-14:00
 * (reason wind) while the guests lean to the lodge (hunger nudged) and T-bars keep running; the next clear day is a BLUEBIRD. A save in the middle of the hold reloads with every saved part identical.
 * Exit 1 on a failed check or console error. `--shots 1` writes .weave/shots/<out>-*.png. */
import { launch, startServer } from './lib/harness';

const arg = (k: string, d: string): string => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1]! : d; };
const size = arg('size', '64'), seed = arg('seed', '61'), shots = arg('shots', '0') === '1', out = arg('out', 'wx');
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
      day(kind: string, o: any = {}): void { const d = sim.game.date; d.day += 1; d.minute = 6 * 60; const c = sim.weather.current; c.kind = kind; c.intensity = kind === 'heavySnow' ? 1 : kind === 'snow' ? 0.5 : 0; c.wind = o.wind ?? 0.1; c.fog = 0; if (o.snowline !== undefined) c.snowline = o.snowline; sim.weather.anomaly = o.spell ?? 0; sim.weather.lastDay = d.year * 1000 + d.day; sim.registry.get('weather').resync(); w.wx.adv(1); }, // the weather system then runs the day hook itself on the next tick (no re-roll)
      hour(h: number): void { sim.game.date.minute = Math.round(h * 60); sim.bus.emit('time:hour', { hour: Math.floor(h) }); },
      run(): any { return [...sim.runIndex.runs()].sort((a: any, b: any) => b.dropM - a.dropM)[0]; },
      status(): any { const r = w.wx.run(), t = r.tiles[0]; return sim.openStatus.pisteAt(t % sim.size, Math.floor(t / sim.size)); },
      adv(k: number): void { const sp = s.loop.speed; s.loop.setSpeed(1); const t = s.loop.tickCount + k; let g = 0; while (s.loop.tickCount < t && g++ < 1e6) s.loop.advance(1); s.loop.setSpeed(sp ?? 0); },
      shot: false,
    };
    s.loop.setSpeed(0); if (!w.wxStarted) { w.wxStarted = true; sim.game.date.day = 125; sim.game.date.minute = 6 * 60; }
  });
  await install();
  const shot = async (name: string, ui = false): Promise<void> => {
    if (!shots) return;
    await page.evaluate((ui) => { const s = (window as any).__slope, r = (window as any).wx.run(), n = s.sim.size, c = s.renderer.controls; const t = r.tiles[Math.floor(r.tiles.length / 2)]; c.target.set(t % n, s.grid.getCorner(t % n, Math.floor(t / n)) * 0.5, Math.floor(t / n)); c.zoom = 1; c.zoomBy(1.4); s.setHour?.(11); const u = document.getElementById('ui'); if (u) u.style.display = ui ? '' : 'none'; }, ui);
    await sleep(1800); await page.screenshot({ path: `.weave/shots/${out}-${name}.png` });
  };

  // ---- POWDER: heavy snow, then a clear morning ----
  const powder = await page.evaluate(() => {
    const s = (window as any).__slope, sim = s.sim, wx = (window as any).wx;
    sim.progression.bypass++;
    wx.day('clear'); wx.day('heavySnow'); const snowDay = sim.weatherStories.has('powder');
    wx.day('clear');
    const out: any = { snowDay, powder: sim.weatherStories.has('powder'), mult: sim.weatherStories.arrivalMult(), lines: sim.weatherStories.lines().map((l: any) => l.text) };
    wx.hour(8.5); s.loop.setSpeed(1); s.spawnGuests(150, 'skiers'); wx.adv(70);
    const ft = sim.weatherStories.firstTracks(); out.riders = ft.riders; out.paid = ft.paid;
    s.loop.setSpeed(0);
    return out;
  });
  console.log(JSON.stringify(powder));
  check('a clear morning after heavy snow is a powder morning (not the snow day itself)', powder.snowDay === false && powder.powder === true, powder);
  check('powder morning: arrivals x1.10, listed in the Events panel lines', powder.mult === 1.1 && powder.lines.length === 1, powder.lines);
  check('first tracks: early riders counted and paid under the cap', powder.riders > 0 && powder.paid > 0 && powder.paid <= 600, { riders: powder.riders, paid: powder.paid });
  await shot('powder', true);

  // ---- THAW: warm spell closes a thin low run; snowmaking base keeps it open ----
  const thaw = await page.evaluate(() => {
    const s = (window as any).__slope, sim = s.sim, wx = (window as any).wx, g = s.grid, r = wx.run(), n = sim.size;
    const sorted = [...r.tiles].sort((a: number, b: number) => sim.cond.altitude(a % n, Math.floor(a / n)) - sim.cond.altitude(b % n, Math.floor(b / n)));
    const low = sorted.slice(0, Math.ceil(sorted.length / 3));
    wx.day('clear'); // end any story / reset
    const setDepth = (d: number): void => { for (const i of low) g.snowDepth[i] = d; sim.cond.refresh?.(); };
    setDepth(0.05); sim.weather.current.snowline = Math.max(...low.map((i: number) => sim.cond.altitude(i % n, Math.floor(i / n)))) - 2; // the low third sits below the snowline + 100 m
    wx.day('clear', { spell: 6, snowline: sim.weather.current.snowline }); wx.day('clear', { spell: 6, snowline: sim.weather.current.snowline });
    const out: any = { thaw: sim.weatherStories.has('thaw'), reason: wx.status()?.reason, open: wx.status()?.open };
    setDepth(0.7); wx.day('clear', { spell: 6, snowline: sim.weather.current.snowline });
    out.reasonBase = wx.status()?.reason; out.openBase = wx.status()?.open;
    setDepth(1); wx.day('clear', { spell: 0 }); wx.day('clear', { spell: 0 }); wx.day('clear', { spell: 0 });
    out.over = !sim.weatherStories.has('thaw'); out.openAfter = wx.status()?.open;
    return out;
  });
  console.log(JSON.stringify(thaw));
  check('a warm spell starts a thaw and closes the thin low run with the reason "Thaw"', thaw.thaw === true && thaw.open === false && thaw.reason === 'Closed: Thaw', thaw);
  check('with a snowmaking base the same run stays open during the thaw', thaw.openBase === true, { reason: thaw.reasonBase });
  check('the thaw ends and the run is open again', thaw.over === true && thaw.openAfter === true, thaw);
  await shot('thaw');

  // ---- AVALANCHE hold on an uncovered piste: no override, closed until settled ----
  const ava = await page.evaluate(() => {
    const s = (window as any).__slope, sim = s.sim, wx = (window as any).wx, r = wx.run();
    wx.day('clear'); sim.coverage.map('patrol').fill(0);
    for (const t of r.tiles) sim.safety.avalanche.inst[t] = 2.5; sim.safety.avalanche.fresh = 4;
    wx.hour(6);
    const out: any = { hold: sim.weatherStories.has('avalanche'), reason: wx.status()?.reason, open: wx.status()?.open };
    wx.adv(240); out.stillClosed = wx.status()?.open === false; // a day later the danger has not blasted away (no patrol): still closed while loaded
    for (const t of r.tiles) sim.safety.avalanche.inst[t] = 0.1; sim.safety.avalanche.fresh = 0;
    wx.hour(7); out.reopened = wx.status()?.open === true && !sim.weatherStories.has('avalanche');
    // covered runs are never held
    sim.coverage.map('patrol').fill(1); for (const t of r.tiles) sim.safety.avalanche.inst[t] = 2.5; sim.safety.avalanche.fresh = 4; wx.hour(8);
    out.coveredHeld = sim.weatherStories.has('avalanche');
    for (const t of r.tiles) sim.safety.avalanche.inst[t] = 0.1; sim.coverage.map('patrol').fill(0);
    return out;
  });
  console.log(JSON.stringify(ava));
  check('an uncovered piste at danger 4+ is closed with "Avalanche danger" (no Open anyway on pistes)', ava.hold === true && ava.open === false && ava.reason === 'Closed: Avalanche danger', ava);
  check('it stays closed while the slope is loaded and reopens when it has settled', ava.stillClosed === true && ava.reopened === true, ava);
  check('a Patrol-covered run is never held', ava.coveredHeld === false, ava);

  // hold again, then WIND + save in the middle
  const wind = await page.evaluate(() => {
    const s = (window as any).__slope, sim = s.sim, wx = (window as any).wx;
    wx.day('heavySnow', { wind: 0.33, snowline: -20 }); wx.hour(9);
    const out: any = { wind: sim.weatherStories.has('wind') };
    const hungry = (): number => { const st = s.guestSim.store; let a = 0, n = 0; for (let i = 0; i < st.limit; i++) if (st.alive[i]) { a += st.hunger[i]; n++; } return n ? a / n : 0; };
    s.spawnGuests(60, 'skiers'); const h0 = hungry(); wx.hour(10); out.windy = s.guestSim.windy; out.hungerDelta = Math.round((hungry() - h0) * 1000) / 1000;
    sim.game.date.minute = 10 * 60 + 30; wx.adv(30); 
    const lifts = sim.lifts.all().map((l: any) => ({ kind: l.kind, open: l.open, reason: l.opsReason }));
    out.held = lifts.filter((l: any) => l.reason === 'wind').length; out.tbarHeld = lifts.filter((l: any) => l.kind === 'tbar' && l.reason === 'wind').length; out.lifts = lifts.length;
    return out;
  });
  console.log(JSON.stringify(wind));
  check('heavy snow + wind with exposed chairs starts a wind hold (news) 09:00', wind.wind === true, wind);
  check('during 10:00-14:00 the exposed lifts are held (reason wind), T-bars keep running', wind.held > 0 && wind.tbarHeld === 0, wind);
  check('guests lean indoors: windy flag set and the lodge fills (hunger nudged up)', wind.windy === true && wind.hungerDelta > 0, wind);
  await shot('wind', true);

  // save mid-hold
  const snapshot = (): Promise<any> => page.evaluate(async () => {
    const s = (window as any).__slope, sim = s.sim, imp = (u: string): Promise<any> => (new Function('u', 'return import(u)') as any)(u);
    const SS = await imp('/src/game/saveState.ts'); const h = SS.stateHash(sim);
    return { parts: h.parts, wind: sim.weatherStories.has('wind'), stories: JSON.stringify(sim.weatherStories.serialize()) };
  });
  await page.evaluate(() => (window as any).__slope.loop.setSpeed(0));
  const before = await snapshot();
  const slot = await page.evaluate(async () => { const s = (window as any).__slope; const r = await s.saves.save(undefined, 'weather-sanity'); return (await s.saves.list())[0]?.id ?? r; });
  check('saved in the middle of a wind hold', !!slot && before.wind, slot);
  await page.goto(`${srv.url}?load=${encodeURIComponent(slot)}`, { waitUntil: 'load', timeout: 90000 });
  await ready();
  await page.evaluate(() => (window as any).__slope.loop.setSpeed(0));
  const after = await snapshot();
  const RUNTIME = new Set(['sys.guests', 'sys.ops', 'networks', 'lifts']);
  const diff = Object.keys(before.parts).filter((k) => before.parts[k] !== after.parts[k] && !RUNTIME.has(k));
  check('every saved part identical after reload (weatherStories included)', diff.length === 0, diff);
  check('the wind hold story came back', after.wind === true && after.stories === before.stories);

  // bluebird the next clear day
  await install();
  const blue = await page.evaluate(() => {
    const sim = (window as any).__slope.sim, wx = (window as any).wx;
    wx.day('clear', { wind: 0.05 });
    return { blue: sim.weatherStories.has('bluebird'), mult: sim.weatherStories.arrivalMult() };
  });
  check('the next clear day after the wind story is a bluebird day (x1.05)', blue.blue === true && blue.mult === 1.05, blue);
  await shot('bluebird');
  check('no console errors', errors.length === 0, [...new Set(errors)].slice(0, 8));
} finally { await br.close(); srv.stop(); }
console.log(fails.length ? `FAILED: ${fails.join('; ')}` : 'weather sanity OK');
process.exit(fails.length ? 1 : 0);
