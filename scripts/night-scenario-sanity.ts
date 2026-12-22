/* eslint-disable @typescript-eslint/no-explicit-any -- runs inside the page against the untyped __slope debug handle */
/** `npm run nightscen:sanity [-- --shots 1 --out nightscen]`: the night scenario After Work Hill (0.15.0, docs/scenarios.md) end to end in the REAL page (dev server, Chrome SwiftShader).
 * `?scenario=after-work-hill`: opens on 1 December with ONE T-bar and ONE blue run, the card shows every objective, floodlights are open from day one (every unlock); a run is lit and the Auto lift
 * runs into the evening; evening skiers ride and pay under the SCENARIO cap (0.35 of the day's lift income, above the Career 12 %), the masts + night staff cost money, the snowcats wait for the lit run;
 * a forced fog morning closes a chair (a second, higher lift is added for it); a save at 19:30 reloads with every saved part, the evening bookkeeping and the objective values identical.
 * Exit 1 on a failed check or console error. `--shots 1` writes .weave/shots/<out>-*.png. */
import { launch, startServer } from './lib/harness';

const arg = (k: string, d: string): string => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1]! : d; };
const shots = arg('shots', '0') === '1', out = arg('out', 'nightscen');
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
  await page.goto(`${srv.url}?scenario=after-work-hill&hints=0`, { waitUntil: 'load', timeout: 90000 });
  await ready();
  const install = (): Promise<void> => page.evaluate(() => {
    const s = (window as any).__slope, sim = s.sim, w: any = window;
    w.wx = {
      day(kind: string, o: any = {}): void { const d = sim.game.date; d.day += 1; d.minute = 6 * 60; const c = sim.weather.current; c.kind = kind; c.intensity = 0; c.wind = o.wind ?? 0.1; c.fog = o.fog ?? 0; sim.weather.anomaly = 0; sim.weather.lastDay = d.year * 1000 + d.day; sim.registry.get('weather').resync(); w.wx.adv(1); },
      hour(h: number): void { sim.game.date.minute = Math.round(h * 60); sim.bus.emit('time:hour', { hour: Math.floor(h) }); },
      run(): any { return [...sim.runIndex.runs()].sort((a: any, b: any) => b.dropM - a.dropM)[0]; },
      adv(k: number): void { const sp = s.loop.speed; s.loop.setSpeed(1); const t = s.loop.tickCount + k; let g = 0; while (s.loop.tickCount < t && g++ < 1e6) s.loop.advance(1); s.loop.setSpeed(sp ?? 0); },
    };
    s.loop.setSpeed(0);
  });
  await install();
  const shot = async (name: string, hour: number): Promise<void> => {
    if (!shots) return;
    await page.evaluate((hour) => { const s = (window as any).__slope, r = (window as any).wx.run(), n = s.sim.size, c = s.renderer.controls; const t = r.tiles[Math.floor(r.tiles.length / 2)]; c.target.set(t % n, s.grid.getCorner(t % n, Math.floor(t / n)) * 0.5, Math.floor(t / n)); c.zoom = 1; c.zoomBy(2.6); s.setHour?.(hour); const u = document.getElementById('ui'); if (u) u.style.display = 'none'; }, hour);
    await sleep(1800); await page.screenshot({ path: `.weave/shots/${out}-${name}.png` });
  };

  // ---- the start ----
  const start = await page.evaluate(() => {
    const s = (window as any).__slope, sim = s.sim, v = s.scenario.view(), card = s.scenario.card; card.setExpanded?.(true);
    const text = (card.shadowRoot?.textContent ?? '').replace(/\s+/g, ' ');
    return { id: v.id, total: v.total, day: sim.game.date.day, lifts: sim.lifts.all().map((l: any) => l.kind), runs: sim.runIndex.runs().length, diff: sim.runIndex.runs()[0]?.difficulty, cash: Math.round(sim.game.money), debt: sim.loans.totalDebt(),
      cap: sim.night.capShare, stay: sim.guestSim.decider.nightStay, open: sim.progression.open, lit: sim.night.litCount(), missing: v.objectives.filter((o: any) => !text.includes(o.title)).map((o: any) => o.title) };
  });
  console.log(JSON.stringify(start));
  check('opens 1 December (day 120) with one T-bar, one blue run, $90,000, no debt, 60 days', start.id === 'after-work-hill' && start.day === 120 && start.total === 60 && start.lifts.join() === 'tbar' && start.runs === 1 && start.diff === 2 && start.cash === 90000 && start.debt === 0, start);
  check('the scenario numbers are live (cap 0.35, 60 % stay) and every unlock is open', start.cap === 0.35 && start.stay === 60 && start.open === true, start);
  check('the card shows every objective title', start.missing.length === 0, start.missing);

  // ---- light a run (open from day one), Auto lift ----
  const lit = await page.evaluate(() => {
    const s = (window as any).__slope, sim = s.sim, wx = (window as any).wx; sim.game.money = 500000; const m0 = sim.game.money;
    const r = wx.run(), id = sim.names.pisteId(r), res = sim.setRunLit(id, true);
    const lifts = sim.lifts.all().filter((l: any) => sim.night.litAtTop(l.top));
    return { res, auto: lifts.every((l: any) => sim.liftOps.nightIsAuto(l)), spent: Math.round(m0 - sim.game.money), masts: sim.night.masts().length, nightLifts: lifts.length };
  });
  check('a run is floodlit on day one (no level) and the Auto lift needs no extra click', lit.res.ok === true && lit.auto === true && lit.spent > 0 && lit.masts > 1 && lit.nightLifts >= 1, lit);

  // ---- the evening: skiers ride and pay under the scenario cap ----
  const eve = await page.evaluate(() => {
    const s = (window as any).__slope, sim = s.sim, wx = (window as any).wx;
    wx.day('clear'); sim.game.date.minute = 14 * 60; s.spawnGuests(200, 'skiers'); s.loop.setSpeed(1); wx.adv(150);
    const l = sim.lifts.all().find((x: any) => sim.night.litAtTop(x.top));
    let g = 0; while (sim.game.date.minute < 17.7 * 60 && g++ < 400) wx.adv(1);
    const openAtDusk = l.open && !l.opsReason; s.setHour?.(18.5);
    g = 0; while (sim.game.date.minute < 19.5 * 60 && g++ < 400) wx.adv(1);
    s.loop.setSpeed(0); // the clock stays at 19:30 between page calls
    const acc = sim.night.accrued(), liftIncome = sim.economy.dayBuckets().income.lifts;
    return { openAtDusk, rides: sim.night.boardings, tickets: sim.night.tickets, income: Math.round(sim.night.dayTickets() * 100) / 100, liftIncome: Math.round(liftIncome), energy: Math.round(acc.energy * 100) / 100, staff: Math.round(acc.staff * 100) / 100, view: s.scenario.view().objectives.filter((o: any) => ['rides', 'income'].includes(o.id)).map((o: any) => `${o.id}=${Math.round(o.value)}`) };
  });
  console.log(JSON.stringify(eve));
  check('the night lift is open after its day hours; evening skiers ride at 19:30', eve.openAtDusk === true && eve.rides > 0 && eve.tickets > 0, eve);
  check('evening tickets are sold under the scenario cap: above the Career 12 % of the day\'s lift income, never above 35 %', eve.income > 0.12 * eve.liftIncome && eve.income <= 0.35 * eve.liftIncome + 0.01, eve);
  check('the evening costs energy (masts) and night-shift staff', eve.energy > 0 && eve.staff > 0, eve);
  check('the scenario facts follow the sim (evening rides and income on the card)', eve.view.length === 2, eve.view);
  await shot('evening', 19.5);

  // ---- the groomers wait for the lit run ----
  const gro = await page.evaluate(() => { const sim = (window as any).__slope.sim, t = (window as any).wx.run().tiles[0]; const l = sim.lifts.all()[0], held19 = sim.ops.grooming.tileHold(t), at = { hour: sim.game.date.minute / 60, open: l.open, reason: l.opsReason, now: sim.liftOps.nightCloseNow(sim.game.date.minute / 60) }; let g = 0; while (sim.game.date.minute < 21.5 * 60 && g++ < 600) (window as any).wx.adv(1); return { held19, at, held2130: sim.ops.grooming.tileHold(t), closed: sim.lifts.every?.((l: any) => !l.open) ?? sim.lifts.all().every((l: any) => !l.open) }; });
  check('the snowcats keep off the lit run while the night lifts run and go on after', gro.held19 === true && gro.held2130 === false, gro);

  // ---- a fog morning closes a chair (a second, higher lift is added for the story) ----
  const fog = await page.evaluate(async () => {
    const s = (window as any).__slope, sim = s.sim, wx = (window as any).wx, imp = (u: string): Promise<any> => (new Function('u', 'return import(u)') as any)(u);
    const N = await imp('/src/config/night.ts'), SR = await imp('/src/game/starterResort.ts');
    N.FOG.share = 100; N.FOG.layerShare = 0; // every thick-fog day counts and the layer is lowered for the page story (the share hash and the layer have their own unit tests)
    const before = sim.lifts.all().length; sim.game.money = 5_000_000;
    SR.buildStarterResort(sim, { funds: 5_000_000, lifts: 1, liftKinds: ['chair4'], skipCore: true });
    const chair = sim.lifts.all().find((l: any) => l.kind === 'chair4');
    wx.day('clear', { fog: 0.6 }); sim.weather.current.fog = 0.6; sim.game.date.minute = 6.9 * 60; wx.adv(1); wx.hour(7);
    const out: any = { added: sim.lifts.all().length - before, story: sim.weatherStories.has('fog') };
    sim.game.date.minute = 9 * 60; wx.adv(2); out.closed9 = !!chair && !chair.open && chair.opsReason === 'fog';
    sim.game.date.minute = 11.2 * 60; wx.adv(2); out.open11 = !!chair && chair.open && !chair.opsReason;
    return out;
  });
  console.log(JSON.stringify(fog));
  check('a thick fog morning closes the chair with the reason "fog" and it reopens after 11:00', fog.added === 1 && fog.story === true && fog.closed9 === true && fog.open11 === true, fog);

  // ---- save at 19:30 and reload ----
  await page.evaluate(() => { const s = (window as any).__slope, sim = s.sim, wx = (window as any).wx; wx.day('clear'); sim.game.date.minute = 14 * 60; s.spawnGuests(120, 'skiers'); s.loop.setSpeed(1); let g = 0; while (sim.game.date.minute < 19.5 * 60 && g++ < 600) wx.adv(1); s.loop.setSpeed(0); });
  const snapshot = (): Promise<any> => page.evaluate(async () => {
    const s = (window as any).__slope, sim = s.sim, imp = (u: string): Promise<any> => (new Function('u', 'return import(u)') as any)(u);
    const SS = await imp('/src/game/saveState.ts'); const h = SS.stateHash(sim);
    return { parts: h.parts, lit: sim.night.litCount(), rides: sim.night.boardings, share: sim.night.eveningShare(), cap: sim.night.capShare, stay: sim.guestSim.decider.nightStay, minute: sim.game.date.minute, obj: s.scenario.view().objectives.map((o: any) => `${o.id}:${Math.round(o.value * 10) / 10}`).join(' ') };
  });
  const before = await snapshot();
  const slot = await page.evaluate(async () => { const s = (window as any).__slope; const r = await s.saves.save(undefined, 'nightscen-sanity'); return (await s.saves.list())[0]?.id ?? r; });
  check('saved at 19:30 with skiers on a lit run', !!slot && before.lit === 1 && before.rides > 0 && Math.round(before.minute / 30) === Math.round((19.5 * 60) / 30), before);
  await page.goto(`${srv.url}?load=${encodeURIComponent(slot)}`, { waitUntil: 'load', timeout: 90000 });
  await ready();
  await page.evaluate(() => (window as any).__slope.loop.setSpeed(0));
  const after = await snapshot();
  const RUNTIME = new Set(['sys.guests', 'sys.ops', 'networks', 'lifts']);
  const diff = Object.keys(before.parts).filter((k) => before.parts[k] !== after.parts[k] && !RUNTIME.has(k));
  check('every saved part identical after reload (night included)', diff.length === 0, diff);
  check('the lit run, the evening counters, the scenario numbers and the objective values came back', after.lit === 1 && after.rides === before.rides && after.share === before.share && after.cap === 0.35 && after.stay === 60 && after.obj === before.obj, { before: before.obj, after: after.obj });
  check('no console errors', errors.length === 0, [...new Set(errors)].slice(0, 8));
} finally { await br.close(); srv.stop(); }
console.log(fails.length ? `FAILED: ${fails.join('; ')}` : 'nightscen sanity OK');
process.exit(fails.length ? 1 : 0);
