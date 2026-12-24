/* eslint-disable @typescript-eslint/no-explicit-any -- runs inside the page against the untyped __slope debug handle */
/** `npm run ecoscen:sanity [-- --shots 1 --out ecoscen]`: the eco scenario A Breath of Fresh Air (0.17.0, docs/scenarios.md) end to end in the REAL page (dev server, Chrome SwiftShader).
 * `?scenario=breath-of-fresh-air`: opens on 1 October with ONE chairlift and ONE blue run and the objective card; Rudi's green-power tip is there on day one; a solar array, a small hydro and a wind
 * turbine go up (three kinds, the grid applies at most 60 % of the demand); a Train Station + the Come by Train campaign bring a share of the arrivals by rail; felling forest drives the forest objective
 * over its cap and a nursery brings it back; a save in the middle of a month reloads with every saved part, the green-share sums and the objective values identical.
 * Exit 1 on a failed check or console error. `--shots 1` writes .weave/shots/<out>-*.png. */
import { launch, startServer } from './lib/harness';

const arg = (k: string, d: string): string => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1]! : d; };
const shots = arg('shots', '0') === '1', out = arg('out', 'ecoscen');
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
  await page.goto(`${srv.url}?scenario=breath-of-fresh-air&hints=0`, { waitUntil: 'load', timeout: 90000 });
  await ready();
  await page.evaluate(() => {
    const s = (window as any).__slope, w: any = window;
    w.eco = {
      adv(k: number): void { const sp = s.loop.speed; s.loop.setSpeed(1); const t = s.loop.tickCount + k; let g = 0; while (s.loop.tickCount < t && g++ < 1e6) s.loop.advance(1); s.loop.setSpeed(sp ?? 0); },
      obj(id: string): any { return s.scenario.view().objectives.find((o: any) => o.id === id); },
      imp: (u: string): Promise<any> => (new Function('u', 'return import(u)') as any)(u),
    };
    s.loop.setSpeed(0);
  });
  const shot = async (name: string): Promise<void> => {
    if (!shots) return;
    await page.evaluate(() => { const s = (window as any).__slope, c = s.renderer.controls, g = s.sim.buildings.all().find((b: any) => b.type === 'baseLodge'); c.target.set(g.x, s.grid.getCorner(g.x, g.y) * 0.5, g.y); c.zoom = 1; c.zoomBy(1.6); const u = document.getElementById('ui'); if (u) u.style.display = 'none'; });
    await sleep(1800); await page.screenshot({ path: `.weave/shots/${out}-${name}.png` });
    await page.evaluate(() => { const u = document.getElementById('ui'); if (u) u.style.display = ''; });
  };

  // ---- the start ----
  const start = await page.evaluate(() => {
    const s = (window as any).__slope, sim = s.sim, v = s.scenario.view(), card = s.scenario.card; card.setExpanded?.(true);
    const text = (card.shadowRoot?.textContent ?? '').replace(/\s+/g, ' ');
    sim.advisor.evaluate(true);
    return { id: v.id, total: v.total, day: sim.game.date.day, lifts: sim.lifts.all().map((l: any) => l.kind), runs: sim.runIndex.runs().length, cash: Math.round(sim.game.money), debt: sim.loans.totalDebt(), open: sim.progression.open,
      tip: sim.advisor.top().some((a: any) => a.id === 'energy.green'), gens: sim.energy.generators().length, missing: v.objectives.filter((o: any) => !text.includes(o.title)).map((o: any) => o.title) };
  });
  console.log(JSON.stringify(start));
  check('opens 1 October (day 90) with one chairlift, one blue run, $160,000, no debt, 270 days', start.id === 'breath-of-fresh-air' && start.day === 90 && start.total === 270 && start.lifts.join() === 'chair2' && start.runs === 1 && start.cash === 160000 && start.debt === 0, start);
  check('every unlock is open, no generator stands, Rudi\'s green-power tip is up on day one', start.open === true && start.gens === 0 && start.tip === true, start);
  check('the card shows every objective title', start.missing.length === 0, start.missing);
  await shot('start');

  // ---- three kinds of generator ----
  const gen = await page.evaluate(async () => {
    const s = (window as any).__slope, sim = s.sim, e = (window as any).eco, { Bot } = await e.imp('/src/game/bot.ts');
    sim.game.money = 400000; const bot = new Bot(sim, { respectBudget: true, starter: false });
    const placed = ['solarArray', 'smallHydro', 'windTurbine'].map((t) => [t, bot.place(t)]);
    sim.tick(2);
    // the winter: a snowy day with guests so the lifts and the grid have something to do
    sim.game.date.day = 125; s.spawnGuests(150, 'skiers'); e.adv(240 * 4);
    const gen = sim.energy.generators(), l = sim.energy.last;
    return { placed, active: gen.filter((g: any) => g.active).length, kinds: e.obj('kinds').value, last: { demand: Math.round(l.demand * 100) / 100, gross: Math.round(l.gross * 100) / 100, applied: Math.round(l.applied * 100) / 100 }, cap: 0.6 * l.demand };
  });
  console.log(JSON.stringify(gen));
  check('a solar array, a small hydro and a wind turbine are placed and connected (three kinds on the card)', gen.placed.every((p: any) => p[1] === true) && gen.active === 3 && gen.kinds === 3, gen);
  check('the grid never applies more than 60 % of the demand', gen.last.demand > 0 && gen.last.applied <= gen.cap + 1e-6, gen.last);
  await shot('generators');

  // ---- the train ----
  const train = await page.evaluate(async () => {
    const s = (window as any).__slope, sim = s.sim, e = (window as any).eco, { Bot } = await e.imp('/src/game/bot.ts'), { placeStation } = await e.imp('/src/game/botScripts.ts');
    sim.game.money = 400000; const bot = new Bot(sim, { respectBudget: true, starter: false });
    const ok = placeStation(bot); e.adv(240);
    const st = sim.buildings.all().find((b: any) => b.type === 'trainStation');
    const blocker = sim.marketing.blocker('train'); const started = blocker ? false : sim.marketing.start('train');
    for (let d = 0; d < 20; d++) { e.adv(240); }
    return { ok, active: !!st?.active, blocker, started: !!started, share: e.obj('rail').value, rail: sim.marketing.railShare() };
  });
  console.log(JSON.stringify(train));
  check('a Train Station on the rail stub works and the Come by Train campaign can be started', train.ok === true && train.active === true && !train.blocker, train);
  check('a share of the arrivals comes by rail and the card shows it', train.share > 0 && train.rail > 0, train);

  // ---- the forest ----
  const forest = await page.evaluate(async () => {
    const s = (window as any).__slope, sim = s.sim, e = (window as any).eco;
    const before = e.obj('forest').value, f0 = sim.props.treesFelled;
    const n = sim.size; let removed = 0;
    for (let y = 0; y < n && sim.sustain.measure().raw.treeLoss * 100 < 8; y += 8) removed += sim.props.removeInRect(0, y, n - 1, y + 7);
    e.adv(240 * 2);
    return { before, after: e.obj('forest').value, felled: sim.props.treesFelled - f0, removed, cap: 5, met: e.obj('forest').met, mandatory: e.obj('forest').mandatory };
  });
  console.log(JSON.stringify(forest));
  check('clearing forest pushes "forest lost" up (the objective is a cap, not a latch)', forest.after > forest.before && forest.felled > 0, forest);
  const nursery = await page.evaluate(async () => {
    const s = (window as any).__slope, sim = s.sim, e = (window as any).eco, { Bot } = await e.imp('/src/game/bot.ts');
    sim.game.money = 400000; const bot = new Bot(sim, { respectBudget: true, starter: false });
    const before = e.obj('forest').value, ok = bot.place('treeNursery'); sim.tick(2);
    for (let d = 0; d < 60; d++) e.adv(240);
    return { ok, before, after: e.obj('forest').value, credit: sim.energy.nurseryCredit };
  });
  console.log(JSON.stringify(nursery));
  check('a Tree Nursery brings the forest loss down again', nursery.ok === true && nursery.credit > 0 && nursery.after < nursery.before, nursery);

  // ---- save in the middle of a month and reload ----
  await page.evaluate(() => { const e = (window as any).eco, sim = (window as any).__slope.sim; let g = 0; while ((sim.game.date.day % 15) < 5 && g++ < 20) e.adv(240); });
  const snapshot = (): Promise<any> => page.evaluate(async () => {
    const s = (window as any).__slope, sim = s.sim, e = (window as any).eco;
    const SS = await e.imp('/src/game/saveState.ts'); const h = SS.stateHash(sim); const sc = sim.scenario.serialize();
    return { parts: h.parts, v: sc.v, gd: sc.gd ?? 0, ga: sc.ga ?? 0, gs: sc.gs ?? 0, scen: JSON.stringify(sc), day: sim.game.date.day, obj: s.scenario.view().objectives.map((o: any) => `${o.id}:${Math.round(o.value * 10) / 10}`).join(' ') };
  });
  const before = await snapshot();
  const slot = await page.evaluate(async () => { const s = (window as any).__slope; const r = await s.saves.save(undefined, 'ecoscen-sanity'); return (await s.saves.list())[0]?.id ?? r; });
  check('saved in the middle of a month with the green-share sums on the books (scenario save v5)', !!slot && before.v === 5 && before.gd > 0 && before.ga > 0 && before.day % 15 >= 1, { v: before.v, gd: before.gd, ga: before.ga, gs: before.gs, day: before.day });
  await page.goto(`${srv.url}?load=${encodeURIComponent(slot)}`, { waitUntil: 'load', timeout: 90000 });
  await ready();
  await page.evaluate(() => (window as any).__slope.loop.setSpeed(0));
  await page.evaluate(() => { const s = (window as any).__slope; (window as any).eco = { imp: (u: string): Promise<any> => (new Function('u', 'return import(u)') as any)(u) }; s.loop.setSpeed(0); });
  const after = await snapshot();
  const RUNTIME = new Set(['sys.guests', 'sys.ops', 'networks', 'lifts']);
  const diff = Object.keys(before.parts).filter((k) => before.parts[k] !== after.parts[k] && !RUNTIME.has(k));
  check('every saved part identical after reload', diff.length === 0, diff);
  check('the scenario bookkeeping (green-share sums) and the objective values came back', after.scen === before.scen && after.obj === before.obj, { before: before.obj, after: after.obj });
  check('no console errors', errors.length === 0, [...new Set(errors)].slice(0, 8));
} finally { await br.close(); srv.stop(); }
console.log(fails.length ? `FAILED: ${fails.join('; ')}` : 'ecoscen sanity OK');
process.exit(fails.length ? 1 : 0);
