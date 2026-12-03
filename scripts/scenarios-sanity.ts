/* eslint-disable @typescript-eslint/no-explicit-any -- runs inside the page against the untyped __slope debug handle */
/** `npm run scenarios:sanity [-- --only race-town --days 24 --shots 1 --out scen]`: the three 0.10.0 scenarios (Race Town, Freestyle Valley, Wellness Retreat) in the REAL page (dev server, Chrome SwiftShader).
 * Per scenario: open `?scenario=<id>`, the scenario card renders every objective title, the scripted bot (src/game/botScripts.ts) plays a few days of the real game, the objective values equal the sim counters
 * (race days / course, snow park / Park Jam days, Hot Spring Spa / spa visits), then save + reload: every saved part identical, the objective values and the clock the same, MaterialGuard 0, no console errors.
 * `--shots 1` writes .weave/shots/<out>-<id>-*.png (the card, the play scene). */
import { launch, startServer } from './lib/harness';

const arg = (k: string, d: string): string => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1]! : d; };
const only = arg('only', ''), days = Number(arg('days', '24')), shots = arg('shots', '0') === '1', out = arg('out', 'scen');
const IDS = ['race-town', 'freestyle-valley', 'wellness-retreat'].filter((i) => !only || only === i);
const srv = await startServer();
const br = await launch();
const errors: string[] = [], fails: string[] = [];
const check = (name: string, ok: boolean, info?: unknown): void => { console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${info === undefined ? '' : ' ' + JSON.stringify(info)}`); if (!ok) fails.push(name); };
const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));
try {
  for (const id of IDS) {
    console.log(`\n== ${id}`);
    const page = await br.newPage();
    await page.setViewport({ width: 1280, height: 800, deviceScaleFactor: 1 });
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('response', (r) => { if (r.status() >= 400) errors.push(`[http ${r.status()}] ${r.url()}`); });
    page.on('pageerror', (e) => errors.push(`[pageerror] ${String(e)}`));
    const ready = async (): Promise<void> => { await page.waitForFunction(() => !!(window as any).__slope, { timeout: 90000 }); };
    const shot = async (name: string): Promise<void> => { if (!shots) return; await sleep(2600); await page.screenshot({ path: `.weave/shots/${out}-${id}-${name}.png` }); };
    await page.goto(`${srv.url}?scenario=${id}&hints=0`, { waitUntil: 'load', timeout: 90000 });
    await ready();
    const first = await page.evaluate(() => {
      const s = (window as any).__slope, v = s.scenario.view(), card = s.scenario.card; s.loop.setSpeed(0); card.setExpanded?.(true);
      const text = (card.shadowRoot?.textContent ?? '').replace(/\s+/g, ' ');
      return { id: v.id, titles: v.objectives.map((o: any) => o.title), missing: v.objectives.filter((o: any) => !text.includes(o.title)).map((o: any) => o.title), req: v.objectives.filter((o: any) => o.mandatory).length, total: v.total, sandbox: v.sandbox, name: v.name, hasName: text.includes(v.name) };
    });
    console.log(JSON.stringify(first));
    check('the scenario opens with its own id, name and deadline', first.id === id && first.total === 360 && !first.sandbox && first.hasName, { id: first.id, total: first.total });
    check('the card shows every objective title', first.missing.length === 0 && first.titles.length >= 6, first.missing);
    await shot('card');

    // ---- a little real play: the scripted bot builds and books ----
    const played = await page.evaluate(async (days: number) => { try {
      const s = (window as any).__slope, sim = s.sim, imp = (u: string): Promise<any> => (new Function('u', 'return import(u)') as any)(u);
      const { Bot, runBot } = await imp('/src/game/bot.ts');
      const bot = new Bot(sim); runBot(sim, bot, days);
      s.refreshProps(Array.from({ length: sim.props.chunks.length }, (_: unknown, i: number) => i)); sim.buildings.reevaluate(); sim.refreshCoverage?.(undefined, true);
      const v = sim.scenario.view(), val = (oid: string) => v.objectives.find((o: any) => o.id === oid)?.value ?? null;
      const o: any = { failures: bot.report?.failures ?? [], elapsed: v.elapsed, stars: sim.rating.stars, guests: sim.guestSim.store.count, money: Math.round(sim.game.money) };
      if (sim.scenario.def.id === 'race-town') Object.assign(o, { courses: sim.race.courses().filter((c: any) => c.valid && !c.mtb).length, held: sim.raceDay.held, bookings: sim.raceDay.bookings.length, vCourse: val('course'), vRaces: val('races') });
      if (sim.scenario.def.id === 'freestyle-valley') Object.assign(o, { parks: sim.park.parks().filter((p: any) => p.valid).length, pipe: sim.buildings.all().some((b: any) => b.type === 'halfpipe' && b.active), held: sim.parkJam.held, vPark: val('park'), vPipe: val('pipe'), vJams: val('jams') });
      if (sim.scenario.def.id === 'wellness-retreat') { const spas = sim.attractions.all().filter((a: any) => a.b.type === 'spa'); Object.assign(o, { spas: spas.length, hot: spas.filter((a: any) => sim.attractions.hotSpring(a)).length, served: spas.reduce((n: number, a: any) => n + a.stats.served, 0), chapel: sim.buildings.all().some((b: any) => b.type === 'chapel' && b.active), vSpring: val('spring'), vVisits: val('visits'), vChapel: val('chapel') }); }
      return o;
    } catch (e: any) { return { error: String((e && e.stack) || e), failures: ['page error'], elapsed: 0 }; } }, days);
    console.log(JSON.stringify(played));
    check('the opening chain and the script ran (no placement failure), the clock moved', played.failures.length === 0 && played.elapsed >= days - 1, { failures: played.failures, elapsed: played.elapsed });
    if (id === 'race-town') check('a valid race course stands, club races are booked / held, the card values equal the sim counters', played.courses >= 1 && played.vCourse === played.courses && played.vRaces === played.held && played.held + played.bookings >= 2, played);
    if (id === 'freestyle-valley') check('a snow park and a Halfpipe stand, the card values equal the sim counters', played.parks >= 1 && played.pipe === true && played.vPark === played.parks && played.vPipe === 1 && played.vJams === played.held, played);
    if (id === 'wellness-retreat') check('a Hot Spring Spa and the chapel stand, the card values equal the sim counters', played.hot >= 1 && played.chapel === true && played.vSpring >= 1 && played.vChapel === 1 && played.vVisits === played.served, played);
    // focus the camera on the scenario's centrepiece and let the real renderer draw a few frames
    const foc = await page.evaluate((id: string) => {
      const s = (window as any).__slope, sim = s.sim, c2 = s.renderer.controls; s.loop.setSpeed(0);
      let t: any = null;
      if (id === 'race-town') { const h = sim.buildings.all().find((b: any) => b.type === 'timingHut'); t = h && { x: h.x, y: h.y }; }
      if (id === 'freestyle-valley') { const h = sim.buildings.all().find((b: any) => b.type === 'halfpipe'); t = h && { x: h.x, y: h.y }; }
      if (id === 'wellness-retreat') { const h = sim.buildings.all().find((b: any) => b.type === 'spa'); t = h && { x: h.x, y: h.y }; }
      if (t) { c2.target.set(t.x, s.grid.getCorner(Math.round(t.x), Math.round(t.y)) * 0.5, t.y); c2.zoom = 1; c2.zoomBy(id === 'wellness-retreat' ? 8 : 5); }
      return t;
    }, id);
    check('the centrepiece building exists to look at', !!foc, foc);
    await page.evaluate(() => { const u = document.getElementById('ui'); if (u) u.style.display = 'none'; });
    await shot('scene');
    await page.evaluate(() => { const u = document.getElementById('ui'); if (u) u.style.display = ''; });
    await page.evaluate(() => { const s = (window as any).__slope; s.loop.setSpeed(1); });
    await sleep(2500);
    await page.evaluate(() => (window as any).__slope.loop.setSpeed(0));

    // ---- save + reload ----
    const snap = (): Promise<any> => page.evaluate(async () => {
      const s = (window as any).__slope, sim = s.sim, imp = (u: string): Promise<any> => (new Function('u', 'return import(u)') as any)(u);
      const SS = await imp('/src/game/saveState.ts'); const h = SS.stateHash(sim), v = sim.scenario.view();
      return { parts: h.parts, vals: v.objectives.map((o: any) => `${o.id}=${o.value}:${o.met ? 1 : 0}`).join('|'), elapsed: v.elapsed, id: v.id, buildings: sim.buildings.all().map((b: any) => `${b.type}@${b.x},${b.y}`).sort().join('|') };
    });
    const before = await snap();
    const slot = await page.evaluate(async (id: string) => { const s = (window as any).__slope; const r = await s.saves.save(undefined, `scen-${id}`); return (await s.saves.list())[0]?.id ?? r; }, id);
    check('saved to a slot', !!slot, slot);
    await page.goto(`${srv.url}?load=${encodeURIComponent(slot)}`, { waitUntil: 'load', timeout: 90000 });
    await ready();
    await page.evaluate(() => (window as any).__slope.loop.setSpeed(0));
    const after = await snap();
    check('the same scenario is running after the reload, same buildings', after.id === id && after.buildings === before.buildings, { id: after.id });
    const RUNTIME = new Set(['sys.guests', 'sys.ops', 'networks', 'lifts']);
    const diff = Object.keys(before.parts).filter((k) => before.parts[k] !== after.parts[k] && !RUNTIME.has(k));
    check('every saved part identical after the reload', diff.length === 0, diff);
    check('the objective values, their met flags and the clock are identical', after.vals === before.vals && after.elapsed === before.elapsed, { before: before.vals, after: after.vals });
    const post = await page.evaluate(async () => { const s = (window as any).__slope; s.loop.setSpeed(1); await new Promise((r) => setTimeout(r, 1500)); s.loop.setSpeed(0); s.materialGuard?.scan?.(); return { guard: s.materialGuard?.count ?? -1, card: !!s.scenario.card }; });
    check('MaterialGuard Render problems = 0 and the card is back', post.guard === 0 && post.card, post);
    await page.close();
  }
  check('no console errors', errors.length === 0, [...new Set(errors)].slice(0, 8));
} finally { await br.close(); srv.stop(); }
console.log(fails.length ? `FAILED: ${fails.join('; ')}` : 'scenarios sanity OK');
process.exit(fails.length ? 1 : 0);
