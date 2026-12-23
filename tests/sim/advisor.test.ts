import { placePark } from '../game/tubingFixture';
import { describe, expect, it } from 'vitest';
import { createSim, type Sim } from '../../src/game/createSim';
import { applySave, collectSave } from '../../src/game/saveState';
import { Advisor, SHOWN, SNOOZE_DAYS } from '../../src/sim/advisor/Advisor';
import { RULES, type Rule } from '../../src/sim/advisor/rules';
import { TEXT, FRIENDLY, ADVISOR_UI, RANGER_NAME } from '../../src/sim/advisor/strings';
import { validatePlacement } from '../../src/sim/PlaceBuilding';
import { autoFlattenDefault } from '../../src/sim/PlacementRules';
import { seasonStartDay } from '../../src/sim/Clock';
import { Layer } from '../../src/world/Networks';
import { anchors, findSite, placeSite } from '../../src/tutorial/suggest';
import { paintBackcountryRoute } from './backcountryHelpers';
import { Q } from '../../src/sim/ops/PisteQuality';
import { GuestType } from '../../src/sim/guests/Guest';
import { DAYS_PER_YEAR } from '../../src/config/balance';
import { mainRun, paintRun, prepareCourse, prepareDownhill } from './race/helpers';
/** A valid open ski course (the stressed-resort tests already made one with another rule's trigger: never place the huts twice). */
/** A valid downhill course (reuses one that another fixture made: a second set of huts cannot be placed). */
const mtbCourseOnce = (s: Sim): number => { s.progression.unlockAll = true; const have = s.race.courses().find((k) => k.mtb && k.valid); if (have) return have.id; try { const { id } = prepareDownhill(s, 2, true); s.setRunCourse(id, true); s.tick(1); return id; } catch { return -1; /* some seeds have no hut site: the rule then simply has no course to talk about */ } };
const courseOnce = (s: Sim): void => { s.progression.unlockAll = true; if (!s.race.courses().some((k) => !k.mtb && k.valid && k.open)) { try { const id = prepareCourse(s, 2); s.setRunCourse(id, true); s.tick(1); } catch { /* some seeds have no hut site: the rule then simply has no course to talk about */ } } };

const fresh = (seed = 61): Sim => { const s = createSim({ size: 64, seed, starterResort: true, startSeason: 'winter', now: () => 0 } as never); s.tick(240 * 3 + 20); s.advisor.reset(); return s; }; // +20 ticks (2 h): lifts open at sunrise + 45 min = 08:29 on 4 Dec
const ids = (sim: Sim): string[] => sim.advisor.ranked().map((a) => a.id);
const eval1 = (sim: Sim, full = true): string[] => { sim.advisor.evaluate(full); return ids(sim); };
const removeTypes = (sim: Sim, ...types: string[]): void => { for (const b of sim.buildings.all().slice()) if (types.includes(b.type)) sim.buildings.remove(b.id); sim.refreshCoverage(undefined, true); };
const setFamilies = (sim: Sim, n: number): void => { const st = sim.guestSim.store; for (let i = 0; i < n; i++) { st.alive[i] = 1; st.type[i] = GuestType.Family; } st.count = Math.max(st.count, n); };
const setDay = (sim: Sim, day: number): void => { sim.game.date.day = day; };
const sicy = (sim: Sim): void => { const q = sim.ops.quality as unknown as { state: Uint8Array }; for (let i = 0; i < q.state.length; i++) if (sim.ops.quality.isPiste(i)) q.state[i] = Q.Icy; };
/** Marks one rail tile of the starter resort as a footpath level crossing (the rule only reads the wait stats and the tile kind). */
const fakeCrossing = (sim: Sim): number => { const n = sim.networks; const t = n.kind.findIndex((k, i) => k === 3 && !n.cross[i]); n.cross[t] = 1; n.crossCount++; return t; };
const guests = (sim: Sim, n: number): void => { sim.guestSim.store.count = n; };
/** Water tours (Task 24): stub the waterway list + nominal flow of the sim with one river of the given flow classes (the rule only reads them). */
const riverStub = (s: Sim, cls: number[]): void => {
  const way = { id: 'n0', kind: 'natural', path: [], level: [], end: 'edge' };
  (s.waterEnv as unknown as { ways: () => unknown[] }).ways = () => [way];
  (s.waterEnv as unknown as { flow: () => unknown }).flow = () => ({ cls, rapidsTiles: cls.filter((c) => c === 2).length });
};


/** The starter resort has no Train Station: fake a served one (rail share, station load) and make Come by Train startable. */
const trainStub = (s: Sim, share: number): void => { s.game.money = 50_000; s.marketing.railStatus = () => ({ share, load: 0, capacity: 150, available: true }); const real = s.marketing.blocker.bind(s.marketing); s.marketing.blocker = (id: string) => (id === 'train' ? null : real(id)); };
const stubBlocker = (s: Sim, id: string): void => { const real = s.marketing.blocker.bind(s.marketing); s.marketing.blocker = (x: string) => (x === id ? null : real(x)); };
const parkingStub = (s: Sim, roadLoad: number): void => { const sp = s.guestSim.spawner, real = sp.status.bind(sp); sp.status = () => { const r = real(); return { ...r, arrivals: { ...r.arrivals!, road: { ...r.arrivals!.road, available: true, capacity: 100 } } }; }; sp.modeLoadOf = (m: number) => (m === 0 ? roadLoad : 0); };

/** Rental stock (docs/rental.md): the rule only reads `rentalStock()`; fake a day with `n` guests turned away for lack of boards. */
const rentalShort = (s: Sim, n: number): void => { s.attractions.rentalStock = () => ({ skis: { out: 5, cap: 30 }, boards: { out: 16, cap: 16 }, shortToday: n, shortBoardsToday: n, short: n }); };


/** M7.2 optional-extra rules: stubs of the facts they read (incident stats, sustainability parts, grid day, dining use). */
const incidentStub = (s: Sim, o: { severe: number; mean: number; open: number }): void => { s.progression.unlockAll = true; const st = s.ops.safety!.incidents; const real = st.stats.bind(st); st.stats = () => ({ ...real(), created: 20, resolved: 12, open: o.open, severe: o.severe, meanResponseTicks: o.mean }); };
const sustainStub = (s: Sim, p: { energy: number; trees: number; habitat: number; score: number; treeLoss: number }): void => { s.sustain.last = () => ({ energy: p.energy, trees: p.trees, habitat: p.habitat, score: p.score, raw: { energyPerGuest: 6, treeLoss: p.treeLoss, habitatOverlap: 0, protection: 0 } }); };
const sustainWeakest = (s: Sim, score: number): void => { s.rating.breakdown = () => ({ score: 70, stars: 3.5, components: [{ id: 'sustainability', label: 'Sustainability', score, weight: 0.08, hint: 'Plant trees' }, { id: 'happiness', label: 'Guest happiness', score: 85, weight: 0.22, hint: 'Guests are happy' }], bonus: 0, bonusHints: [], hints: [] }); };
const FOOD_TYPES = ['cafe', 'lodge', 'mountainHut'];
const foodUse = (s: Sim, age: number, recent: number): void => { const site = findSite(s, 'cafe', anchors(s).lodge, { rmax: 14 })!; placeSite(s, site); s.tick(1); for (const a of s.attractions.all()) if (FOOD_TYPES.includes(a.b.type)) { a.stats.age = age; a.stats.recent = recent; } };

interface Case { id: string; cheap?: boolean; trigger(sim: Sim): void; calm?(sim: Sim): void }
/** One mutation that makes each rule fire (on the starter resort) and, optionally, a mutation that keeps it quiet. */
const ecoCase = (s: Sim, score: number): void => {
  s.progression.unlockAll = true; // the Eco Centre is a level-4 building: the rule only advises it once unlocked
  s.sustain.last = () => ({ energy: 0.9, trees: 0.9, habitat: 0.9, score, raw: { energyPerGuest: 3, treeLoss: 0, habitatOverlap: 0, protection: 0 } });
  s.energy.hasRenewable = () => true;
  s.rating.breakdown = () => ({ score: 70, stars: 3.5, components: [{ id: 'sustainability', label: 'Sustainability', score, weight: 0.08, hint: 'Plant trees' }, { id: 'happiness', label: 'Guest happiness', score: 85, weight: 0.22, hint: 'Guests are happy' }], bonus: 0, bonusHints: [], hints: [] });
};
/** A red run that is 46 m high with huts beside it (the starter resort's runs are all 50 m or more: stub the near-miss read, so the case needs no huts and can share a resort with the other race cases; the real rule is tested on a real 45 m run in tests/sim/race/nearMiss.test.ts). */
const parkAll = (s: Sim): void => { s.progression.unlockAll = true; guests(s, 20); s.park.reasonFor = () => null; }; // every run can be a park (the 64 maps' runs are short)
const wornPark = (s: Sim, shape: number): void => { parkAll(s); const id = s.names.pisteId(mainRun(s)); s.runSettings.setPark(id, true); const d = s.game.date.year * 180 + s.game.date.day; s.park.load({ shape: [[id, shape]], stamp: [[id, d]], laps: [], total: 5, tricks: 10, day: d, today: 1 }); };
const shortRun = (s: Sim): void => { const run = mainRun(s); s.race.nearMiss = () => ({ run: { ...run, dropM: 46 }, mtb: false }); };
/** Weather stories (0.11.0): start a story by hand (no weather needed). */
const story = (s: Sim, id: 'powder' | 'thaw' | 'avalanche' | 'wind', keys?: number[]): void => { const d = s.game.date.year * 180 + s.game.date.day; s.weatherStories.active.push({ id, start: d, until: d + 1, ...(keys ? { keys } : {}) }); };
const allGroomed = (s: Sim, on: boolean): void => { (s.ops.quality as unknown as { at: (i: number) => number }).at = () => (on ? 2 : 1); };
const CASES: Case[] = [
  { id: 'queue.long', cheap: true, trigger: (s) => { s.guestSim.queues.waitTicks = () => 40; }, calm: (s) => { s.guestSim.queues.waitTicks = () => 3; } },
  { id: 'lift.idle', trigger: (s) => { guests(s, 25); const l = s.lifts.all()[0]!; const c = { ...l, id: 99, ops: { ...l.ops!, ageDays: 9 }, riders: { total: 0, perHour: 0 } }; const a = { ...l, ops: { ...l.ops!, ageDays: 9 }, riders: { total: 90, perHour: 90 } }; s.lifts.all = () => [a, c] as never; }, calm: (s) => { guests(s, 25); const l = s.lifts.all()[0]!; const c = { ...l, id: 99, ops: { ...l.ops!, ageDays: 9 }, riders: { total: 90, perHour: 90 } }; s.lifts.all = () => [{ ...l, ops: { ...l.ops!, ageDays: 9 }, riders: { total: 90, perHour: 90 } }, c] as never; } },
  { id: 'grooming.none', trigger: (s) => removeTypes(s, 'groomerGarage', 'snowcatOutpost') },
  { id: 'grooming.gap', trigger: (s) => { s.coverage.map('grooming').fill(0); } },
  { id: 'piste.icy', trigger: sicy },
  { id: 'patrol.none', trigger: (s) => { guests(s, 14); removeTypes(s, 'patrolHub', 'firstAid'); for (const l of s.lifts.all()) l.open = true; } },
  { id: 'medical.centre', trigger: (s) => { s.progression.setLevel(5); guests(s, 40); s.coverage.map('patrol').fill(0); s.coverage.map('firstAid').fill(0); const n = s.size; (s.ops.quality as unknown as { isPiste: (i: number) => boolean }).isPiste = (i) => ((i / n) | 0) >= 44; } },
  { id: 'aid.gap', trigger: (s) => { guests(s, 14); s.coverage.map('patrol').fill(0); s.coverage.map('firstAid').fill(0); } },
  { id: 'bear.threat', trigger: (s) => { setDay(s, seasonStartDay('summer') + 5); guests(s, 10); s.ops.safety!.wildlife.animals.push({ kind: 'bear', asleep: false, x: 12, y: 12 } as never); }, calm: (s) => { setDay(s, seasonStartDay('summer') + 5); guests(s, 10); s.ops.safety!.wildlife.animals.push({ kind: 'bear', asleep: true, x: 12, y: 12 } as never); } },
  { id: 'hikers.hungry', trigger: (s) => { s.guestSim.hikerLeaves.n = 20; s.guestSim.hikerLeaves.starving = 8; }, calm: (s) => { s.guestSim.hikerLeaves.n = 20; s.guestSim.hikerLeaves.starving = 0.5; } },
  { id: 'crossing.waits', trigger: (s) => { s.crossings.debugWaits(fakeCrossing(s), 900); }, calm: (s) => { s.crossings.debugWaits(fakeCrossing(s), 40); } },
  // Backcountry (Phase 6 Task 32): an open route with no patrol cover / a route kept open at danger 4+ by the override
  { id: 'backcountry.patrol', cheap: true, trigger: (s) => { paintBackcountryRoute(s); s.cond.skiOpen.fill(1); s.coverage.map('patrol').fill(0); s.backcountry.refresh(); }, calm: (s) => { s.backcountry.refresh(); } },
  { id: 'backcountry.risky', cheap: true, trigger: (s) => { const t = paintBackcountryRoute(s); s.cond.skiOpen.fill(1); for (const i of t) s.safety.avalanche.inst[i] = 2.5; s.backcountry.refresh(); s.backcountry.setGlobalOverride(true); }, calm: (s) => { s.backcountry.refresh(); } },
  { id: 'weather.powder.groom', trigger: (s) => { story(s, 'powder'); allGroomed(s, true); }, calm: (s) => { story(s, 'powder'); allGroomed(s, false); } },
  { id: 'weather.thaw.snowmaking', trigger: (s) => { story(s, 'thaw'); s.ops.snowmaking.setMode('off'); const b = s.buildings.all().find((x) => x.type === 'baseLodge')!; s.buildings.all().push({ ...b, id: 9999, type: 'snowCannon', active: true } as never); }, calm: (s) => { story(s, 'thaw'); s.ops.snowmaking.setMode('on'); } },
  { id: 'weather.avalanche.patrol', trigger: (s) => { story(s, 'avalanche', [s.names.pisteId(mainRun(s))]); }, calm: () => {} },
  { id: 'weather.wind.lowlift', trigger: (s) => { story(s, 'wind'); }, calm: () => {} },
  { id: 'night.lit', trigger: (s) => { s.progression.unlockAll = true; guests(s, 30); }, calm: (s) => { s.progression.unlockAll = true; guests(s, 30); s.setRunLit(s.names.pisteId(mainRun(s)), true); } },
  { id: 'night.nolift', trigger: (s) => { s.progression.unlockAll = true; s.game.money = 1e6; s.setRunLit(s.names.pisteId(mainRun(s)), true); for (const l of s.lifts.all()) s.liftOps.setNightHours(l.id, 0); }, calm: (s) => { s.progression.unlockAll = true; s.game.money = 1e6; s.setRunLit(s.names.pisteId(mainRun(s)), true); for (const l of s.lifts.all()) s.liftOps.setNightHours(l.id, 21); } },
  { id: 'toilets.none', trigger: (s) => { guests(s, 14); removeTypes(s, 'toilets'); } },
  { id: 'storm.signs', cheap: true, trigger: (s) => { guests(s, 12); s.weather.current.kind = 'storm'; } },
  { id: 'school.none', trigger: (s) => { removeTypes(s, 'skiSchoolHQ'); setFamilies(s, 9); }, calm: (s) => { setFamilies(s, 9); } },
  { id: 'arrival.parking', trigger: (s) => removeTypes(s, 'parking') },
  { id: 'cash.debt', cheap: true, trigger: (s) => { (s.finance as unknown as { status: string }).status = 'debt'; s.game.money = -500; } },
  { id: 'cash.runway', cheap: true, trigger: (s) => { s.game.money = 300; } },
  { id: 'cash.tips', cheap: true, trigger: (s) => { s.game.money = 3_000; }, calm: (s) => { s.game.money = 50_000; } },
  { id: 'price.fair', trigger: (s) => { guests(s, 20); s.pricing.set('dayPass', s.pricing.defaultOf('dayPass') * 3); } },
  { id: 'marketing.ready', trigger: () => { /* the starter resort already qualifies */ }, calm: (s) => { s.game.money = 100; } },
  { id: 'marketing.trainIdle', trigger: (s) => { guests(s, 20); trainStub(s, 0.01); }, calm: (s) => { guests(s, 20); trainStub(s, 0.2); } },
  { id: 'marketing.parkingFull', trigger: (s) => { trainStub(s, 0.3); parkingStub(s, 1e6); }, calm: (s) => { trainStub(s, 0.3); parkingStub(s, 0); } },
  { id: 'marketing.summerCamp', trigger: (s) => { guests(s, 20); setDay(s, seasonStartDay('summer') + 5); s.game.money = 50_000; stubBlocker(s, 'summerCamp'); }, calm: (s) => { guests(s, 20); setDay(s, seasonStartDay('summer') + 5); s.game.money = 50_000; } },
  { id: 'marketing.anglers', trigger: (s) => { guests(s, 20); s.game.money = 50_000; stubBlocker(s, 'angler'); }, calm: (s) => { guests(s, 20); s.game.money = 50_000; } },
  { id: 'marketing.wellness', trigger: (s) => { guests(s, 20); s.game.money = 50_000; stubBlocker(s, 'wellness'); }, calm: (s) => { guests(s, 20); s.game.money = 50_000; } },
  { id: 'marketing.school', trigger: (s) => { guests(s, 20); setDay(s, seasonStartDay('summer') + 5); s.game.money = 50_000; stubBlocker(s, 'school'); }, calm: (s) => { guests(s, 20); setDay(s, seasonStartDay('summer') + 5); s.game.money = 1_000; } },
  { id: 'marketing.powder', trigger: (s) => { guests(s, 20); setDay(s, seasonStartDay('winter') + 5); s.game.money = 50_000; stubBlocker(s, 'powder'); }, calm: (s) => { guests(s, 20); setDay(s, seasonStartDay('winter') + 5); s.game.money = 50_000; } },
  { id: 'concert.available', trigger: (s) => { s.progression.unlockAll = true; guests(s, 20); s.game.money = 50_000; s.game.date.day = 150; s.lifts.all()[0]!.kind = 'gondola6'; }, calm: (s) => { s.progression.unlockAll = true; guests(s, 20); s.game.money = 50_000; s.game.date.day = 150; } },
  { id: 'visitor.tip', trigger: (s) => { s.visitor.count = 1; s.visitor.visit = { year: 1, startMin: 0, durMin: 600, path: [10, 10, 12, 12], fx: 20, fy: 20, ranger: false, left: true, followed: false }; }, calm: (s) => { s.visitor.count = 0; } },
  { id: 'chapel.suggest', trigger: (s) => { s.progression.unlockAll = true; guests(s, 20); s.game.money = 50_000; }, calm: (s) => { s.progression.unlockAll = true; guests(s, 20); s.game.money = 1_000; } },
  { id: 'spa.build', trigger: (s) => { setDay(s, seasonStartDay('winter') + 5); s.progression.unlockAll = true; s.game.money = 80_000; for (let k = 0; k < 40; k++) s.guestSim.store.add({ x: 5, y: 5, z: 0, type: GuestType.Couple, skill: 1, budget: 300, group: 0, mode: 0, overnight: false, leaveDay: 99, tick: 0, hunger: 0.1 } as never); }, calm: (s) => { s.progression.unlockAll = true; s.game.money = 5_000; } },
  { id: 'chapel.wedding', trigger: (s) => { s.wedding.rec = { day: 1, guests: 5, ox: 5, oy: 5, fx: 8, fy: 8, cx: 9, cy: 9, sx: null, sy: null, tDepart: 0, tArrive: 10, tBell: 60, tEnd: 180, tFeast: 240, tGone: 300, bell1: false, bell2: false, held: false, paid: false, income: 0 }; }, calm: () => {} },
  { id: 'race.course.available', trigger: (s) => { s.progression.unlockAll = true; guests(s, 20); s.game.money = 50_000; paintRun(s, mainRun(s), 2); }, calm: (s) => { s.progression.unlockAll = true; guests(s, 20); s.game.money = 50_000; paintRun(s, mainRun(s), 2); s.runSettings.setCourse(s.names.pisteId(mainRun(s)), true); } },
  { id: 'race.course.short', trigger: (s) => { s.progression.unlockAll = true; shortRun(s); }, calm: (s) => { s.progression.unlockAll = true; } },
  { id: 'race.course.ungroomed', trigger: (s) => { s.progression.unlockAll = true; const id = prepareCourse(s, 2); s.setRunCourse(id, true); s.runSettings.loadStats(undefined); }, calm: (s) => { s.progression.unlockAll = true; const id = prepareCourse(s, 2); s.setRunCourse(id, true); s.runSettings.noteGroomed(id, s.game.date.year * DAYS_PER_YEAR + s.game.date.day); } },
  { id: 'park.available', trigger: (s) => { parkAll(s); }, calm: (s) => { parkAll(s); s.runSettings.setPark(s.names.pisteId(mainRun(s)), true); } },
  { id: 'park.short', trigger: (s) => { s.progression.unlockAll = true; guests(s, 20); s.park.nearMiss = () => mainRun(s); }, calm: (s) => { s.progression.unlockAll = true; guests(s, 20); } },
  { id: 'park.worn', trigger: (s) => { wornPark(s, 0.1); }, calm: (s) => { wornPark(s, 0.9); } },
  { id: 'park.jam', trigger: (s) => { wornPark(s, 0.9); setDay(s, seasonStartDay('winter') + 5); }, calm: (s) => { wornPark(s, 0.9); setDay(s, seasonStartDay('winter') + 5); s.parkJam.bookings.push({ park: 1, day: 999 }); } },
  { id: 'race.downhill.unreachable', trigger: (s) => { s.progression.unlockAll = true; const { id } = prepareDownhill(s, 2, true); s.lifts.all().forEach((l) => { l.kind = 'tbar'; }); s.setRunCourse(id, true); s.tick(1); }, calm: (s) => { s.progression.unlockAll = true; prepareDownhill(s, 2, true); s.tick(1); } },
  { id: 'race.mtb.book', trigger: (s) => { s.progression.unlockAll = true; mtbCourseOnce(s); guests(s, 20); setDay(s, seasonStartDay('summer') + 5); }, calm: (s) => { s.progression.unlockAll = true; mtbCourseOnce(s); guests(s, 20); setDay(s, seasonStartDay('summer') + 5); s.raceDay.bookings.push({ course: 1, day: 999 }); } },
  { id: 'race.day.book', trigger: (s) => { courseOnce(s); guests(s, 20); setDay(s, seasonStartDay('winter') + 5); }, calm: (s) => { courseOnce(s); guests(s, 20); setDay(s, seasonStartDay('winter') + 5); s.raceDay.bookings.push({ course: 1, day: 999 }); } },
  { id: 'tourist.office', trigger: (s) => { s.progression.unlockAll = true; guests(s, 20); s.game.money = 50_000; }, calm: (s) => { s.progression.unlockAll = true; guests(s, 20); s.game.money = 1_000; } },
  { id: 'photo.viewpoint', trigger: (s) => { guests(s, 20); placeSite(s, findSite(s, 'viewpoint', anchors(s).lodge, { rmax: 14 })!); s.tick(1); }, calm: (s) => { guests(s, 20); } },
  { id: 'tubing.build', trigger: (s) => { s.progression.unlockAll = true; setFamilies(s, 30); setDay(s, seasonStartDay('winter') + 5); s.game.money = 50_000; if (!s.buildings.all().some((b) => b.active && b.type === 'skiSchoolHQ')) s.buildings.add('skiSchoolHQ', 3, 3); }, calm: (s) => { s.progression.unlockAll = true; setFamilies(s, 30); setDay(s, seasonStartDay('summer') + 5); s.game.money = 50_000; } },
  { id: 'museum.weather', trigger: (s) => { s.progression.unlockAll = true; guests(s, 30); s.game.money = 50_000; s.weather.current.kind = 'rain'; }, calm: (s) => { s.progression.unlockAll = true; guests(s, 30); s.game.money = 50_000; s.weather.current.kind = 'clear'; s.weather.current.fog = 0; } },
  { id: 'dairy.farm', trigger: (s) => { s.progression.unlockAll = true; guests(s, 30); s.game.money = 50_000; s.buildings.add('alpineFarm', 40, 40).building.active = true; }, calm: (s) => { s.progression.unlockAll = true; guests(s, 30); s.game.money = 50_000; } },
  { id: 'tubing.snow', trigger: (s) => { s.progression.unlockAll = true; s.game.money = 50_000; const id = placePark(s); expect(id).toBeDefined(); s.tick(1); const a = s.attractions.get(id!)!; a.open = false; a.reason = 'Closed: no snow at 480 m'; }, calm: (s) => { s.progression.unlockAll = true; s.game.money = 50_000; const id = placePark(s); expect(id).toBeDefined(); s.tick(1); const a = s.attractions.get(id!)!; a.open = false; a.reason = 'Closed: thaw'; } },
  { id: 'schirmbar.suggest', trigger: (s) => { s.progression.unlockAll = true; guests(s, 30); setDay(s, seasonStartDay('winter') + 5); s.game.money = 50_000; }, calm: (s) => { s.progression.unlockAll = true; guests(s, 30); setDay(s, seasonStartDay('summer') + 5); s.game.money = 50_000; } },
  { id: 'carnival.available', trigger: (s) => { s.progression.unlockAll = true; guests(s, 20); s.game.money = 50_000; s.game.date.day = 150; }, calm: (s) => { s.progression.unlockAll = true; guests(s, 20); s.game.money = 50_000; s.game.date.day = 20; } },
  { id: 'rental.boards', cheap: true, trigger: (s) => { rentalShort(s, 6); }, calm: (s) => { rentalShort(s, 0); } },
  { id: 'marketing.parkJam', trigger: (s) => { guests(s, 20); setDay(s, seasonStartDay('winter') + 5); s.game.money = 50_000; stubBlocker(s, 'parkJam'); }, calm: (s) => { guests(s, 20); setDay(s, seasonStartDay('winter') + 5); s.game.money = 50_000; } },
  { id: 'farm.almabtrieb', trigger: (s) => { s.events.setAuto(true); setDay(s, seasonStartDay('summer') + 5); }, calm: (s) => { s.events.setAuto(false); setDay(s, seasonStartDay('summer') + 5); } },
  { id: 'season.winter', trigger: (s) => { setDay(s, seasonStartDay('winter') - 10); removeTypes(s, 'snowCannon'); }, calm: (s) => { setDay(s, seasonStartDay('winter') - 10); } },
  { id: 'season.summer', trigger: (s) => { setDay(s, seasonStartDay('summer') - 10); }, calm: (s) => { setDay(s, seasonStartDay('summer') - 10); s.networks.layers[100] = (s.networks.layers[100]! | Layer.Hike) as never; } },
  { id: 'fish.overfished', trigger: (s) => { s.fishStock.set('l0', 0.1); s.fishStock.set('l1', 0.9); s.buildings.add('tackleHut', 8, 8).building.active = true; }, calm: (s) => { s.fishStock.reset(); } },
  { id: 'hotel.vip', trigger: (s) => { s.progression.unlockAll = true; guests(s, 45); }, calm: (s) => { s.progression.unlockAll = true; guests(s, 10); } },
  { id: 'summer.camp', trigger: (s) => { guests(s, 20); setDay(s, seasonStartDay('summer') + 5); }, calm: (s) => { guests(s, 20); /* winter */ } },
  { id: 'tour.quad', trigger: (s) => { s.progression.unlockAll = true; guests(s, 40); setDay(s, seasonStartDay('summer') + 5); }, calm: (s) => { s.progression.unlockAll = true; guests(s, 10); setDay(s, seasonStartDay('summer') + 5); } },
  { id: 'tour.sled', trigger: (s) => { s.progression.unlockAll = true; guests(s, 45); setDay(s, seasonStartDay('winter') + 5); }, calm: (s) => { s.progression.unlockAll = true; guests(s, 10); setDay(s, seasonStartDay('winter') + 5); } },
  { id: 'tour.winter', trigger: (s) => { s.progression.unlockAll = true; guests(s, 40); setDay(s, seasonStartDay('winter') + 5); }, calm: (s) => { s.progression.unlockAll = true; guests(s, 10); setDay(s, seasonStartDay('winter') + 5); } },
  { id: 'tour.water', trigger: (s) => { s.progression.unlockAll = true; guests(s, 40); setDay(s, seasonStartDay('summer') + 5); riverStub(s, [1, 1, 1, 1, 1, 2, 2, 1]); }, calm: (s) => { s.progression.unlockAll = true; guests(s, 40); setDay(s, seasonStartDay('summer') + 5); riverStub(s, [0, 0, 0, 0, 0, 0, 0, 0]); } },
  { id: 'cash.summerBuffer', trigger: (s) => { setDay(s, seasonStartDay('summer') - 10); s.game.money = 800; }, calm: (s) => { setDay(s, seasonStartDay('summer') - 10); s.game.money = 5_000_000; } },
  { id: 'snow.gaps', trigger: (s) => removeTypes(s, 'snowCannon'), calm: (s) => { s.coverage.map('snowmaking').fill(1); } },
  { id: 'snow.mode', trigger: (s) => { s.weather.current.snowline = 1e6; }, calm: (s) => { s.weather.current.snowline = 1e6; s.ops.snowmaking.setMode('auto'); } },
  { id: 'building.inactive', trigger: (s) => { s.buildings.all().find((b) => !['groomerGarage', 'snowcatOutpost', 'patrolHub', 'skiSchoolHQ', 'parking', 'trainStation', 'shuttleDepot', 'altiport', 'rangerStation'].includes(b.type))!.active = false; } },
  { id: 'lift.service', trigger: (s) => { setDay(s, seasonStartDay('winter') - 10); for (const l of s.lifts.all()) { l.ops!.maint = { last: -400, count: 0 }; } }, calm: (s) => { setDay(s, seasonStartDay('winter') - 10); for (const l of s.lifts.all()) { l.ops!.maint = { last: s.game.date.year * 180 + s.game.date.day, count: 1, level: 'basic' }; } } },
  { id: 'lift.worn', trigger: (s) => { s.lifts.all()[0]!.ops!.condition = 20; }, calm: (s) => { s.lifts.all()[0]!.ops!.condition = 90; } },
  { id: 'heli.rescue', trigger: (s) => incidentStub(s, { severe: 3, mean: 14, open: 1 }), calm: (s) => incidentStub(s, { severe: 0, mean: 5, open: 1 }) },
  { id: 'trees.nursery', trigger: (s) => sustainStub(s, { energy: 0.9, trees: 0.2, habitat: 0.9, score: 55, treeLoss: 0.15 }), calm: (s) => sustainStub(s, { energy: 0.9, trees: 0.95, habitat: 0.9, score: 85, treeLoss: 0 }) },
  { id: 'eco.recycling', trigger: (s) => { sustainStub(s, { energy: 0.9, trees: 0.9, habitat: 0.9, score: 50, treeLoss: 0 }); s.energy.hasRenewable = () => true; sustainWeakest(s, 50); }, calm: (s) => { sustainStub(s, { energy: 0.9, trees: 0.9, habitat: 0.9, score: 90, treeLoss: 0 }); sustainWeakest(s, 90); } },
  { id: 'energy.more', trigger: (s) => { sustainStub(s, { energy: 0.2, trees: 0.9, habitat: 0.9, score: 60, treeLoss: 0 }); s.energy.hasRenewable = () => true; s.energy.last = { demand: 100, gross: 10, applied: 10, wasted: 0 }; }, calm: (s) => { sustainStub(s, { energy: 0.2, trees: 0.9, habitat: 0.9, score: 60, treeLoss: 0 }); s.energy.hasRenewable = () => true; s.energy.last = { demand: 100, gross: 80, applied: 60, wasted: 20 }; } },
  { id: 'food.surplus', trigger: (s) => foodUse(s, 30, 1.2), calm: (s) => foodUse(s, 30, 12) },
  { id: 'eco.centre', trigger: (s) => { ecoCase(s, 40); }, calm: (s) => { ecoCase(s, 90); } },
  { id: 'energy.green', trigger: (s) => { s.sustain.last = () => ({ energy: 0.1, trees: 0.9, habitat: 0.9, score: 60, raw: { energyPerGuest: 10.5, treeLoss: 0, habitatOverlap: 0, protection: 0 } }); }, calm: (s) => { s.sustain.last = () => ({ energy: 0.9, trees: 0.9, habitat: 0.9, score: 90, raw: { energyPerGuest: 3, treeLoss: 0, habitatOverlap: 0, protection: 0 } }); } },
  { id: 'rating.lowest', trigger: () => { /* starter resort: variety is weakest */ }, calm: (s) => { s.rating.breakdown = () => ({ score: 90, stars: 4.5, components: [{ id: 'happiness', label: 'Guest happiness', score: 90, weight: 0.25, hint: '' }], bonus: 0, bonusHints: [], hints: [] }); } },
  { id: 'piste.disconnected', trigger: (s) => { let t = 0; for (let i = 0; i < s.size * s.size; i++) if (s.ops.quality.isPiste(i)) { t = i; break; } const real = s.networks.pisteComponents.bind(s.networks); s.networks.pisteComponents = () => [...real(), { disconnected: true, count: 9, tiles: [t] }] as never; }, calm: (s) => { const real = s.networks.pisteComponents.bind(s.networks); s.networks.pisteComponents = () => real().map((c) => ({ ...c, disconnected: false })) as never; } },
  { id: 'goal.next', trigger: () => { /* active goals exist */ }, calm: (s) => { s.goals.paused = true; } },
];

describe('advisor rules', () => {
  it('has at least 10 rules and every rule id has a case', () => {
    expect(RULES.length).toBeGreaterThanOrEqual(10);
    expect(new Set(RULES.map((r) => r.id)).size).toBe(RULES.length);
    expect(CASES.map((c) => c.id).sort()).toEqual(RULES.map((r) => r.id).sort());
  });
  it('the untouched starter resort has no urgent advice', () => {
    const s = fresh();
    s.advisor.evaluate(true);
    expect(s.advisor.ranked().filter((a) => a.severity === 'urgent')).toHaveLength(0);
  });
  for (const c of CASES) {
    it(`${c.id}: triggers`, () => {
      const s = fresh();
      if (c.id !== 'marketing.ready' && c.id !== 'rating.lowest' && c.id !== 'goal.next') expect(eval1(s, true)).not.toContain(c.id);
      c.trigger(s);
      expect(eval1(s, !c.cheap)).toContain(c.id);
    });
    it(`${c.id}: 'Show me' lands somewhere (map target, or a drawer / panel to open)`, () => {
      const s = fresh();
      c.trigger(s);
      eval1(s, !c.cheap);
      const adv = s.advisor.ranked().find((x) => x.id === c.id)!;
      expect(adv.target || adv.panel).toBeTruthy();
      if (adv.panel?.drawer === 'marketing') expect(adv.panel.item === undefined || s.marketing.list().some((d) => d.id === adv.panel!.item)).toBe(true);
    });
    it(`${c.id}: stays quiet when its condition is absent`, () => {
      const s = fresh();
      c.calm?.(s);
      expect(eval1(s, true)).not.toContain(c.id);
    });
  }
  it('every advice carries plain, capitalised, id-free text', () => {
    const s = fresh();
    for (const c of CASES) c.trigger(s);
    s.advisor.evaluate(true);
    for (const a of s.advisor.ranked()) {
      for (const txt of [a.title, a.why]) {
        expect(txt, a.id).toMatch(/^[A-Z0-9$]/);
        expect(txt, a.id).not.toMatch(/\b[a-z]+[A-Z][a-zA-Z]+\b/); // raw camelCase ids
        expect(txt, a.id).not.toMatch(/undefined|NaN|\[object/);
      }
    }
  });
});

describe('advisor placement honesty', () => {
  it('every proposed site passes validatePlacement (property over all rules, several seeds)', () => {
    let checked = 0;
    for (const seed of [61, 7, 123, 2024]) {
      const s = fresh(seed);
      for (const c of CASES) if (c.id !== 'lift.idle') c.trigger(s);
      s.advisor.evaluate(true);
      for (const a of s.advisor.ranked()) {
        const site = a.action?.site;
        if (!site) continue;
        const chk = validatePlacement(s.env, a.action!.building, site.x, site.y, site.rot, autoFlattenDefault(a.action!.building));
        expect(chk.reasons.filter((r) => !r.startsWith('Not enough funds')), `${a.id} @ seed ${seed}`).toEqual([]);
        checked++;
      }
    }
    expect(checked).toBeGreaterThan(8);
  });
  it('a stale cached site is dropped (type only) when it no longer validates', () => {
    const s = fresh();
    removeTypes(s, 'parking');
    s.advisor.evaluate(true);
    const a = s.advisor.ranked().find((x) => x.id === 'arrival.parking')!;
    expect(a.action?.site).toBeTruthy();
    const { x, y } = a.action!.site!;
    s.env.grid.occupancy.flags[y * s.size + x] = 255; // block the tile: the site is no longer valid
    s.advisor.evaluate(true);
    const b = s.advisor.ranked().find((x2) => x2.id === 'arrival.parking')!;
    if (b.action?.site) expect(b.action.site).not.toEqual({ x, y, rot: a.action!.site!.rot });
    expect(b.action?.building).toBe('parking');
  });
  it('advice never builds anything or spends money', () => {
    const s = fresh();
    for (const c of CASES) c.trigger(s);
    const before = s.buildings.all().length + s.lifts.all().length, money = s.game.money;
    s.advisor.evaluate(true);
    expect(s.buildings.all().length + s.lifts.all().length).toBe(before);
    expect(s.game.money).toBe(money);
  });
});

describe('advisor ranking', () => {
  const stub = (id: string, severity: 'info' | 'warn' | 'urgent', impact: 1 | 2 | 3, fire = () => true): Rule => ({ id, impact, eval: () => (fire() ? { id, severity, title: id, why: id } : null) });
  const bus = (): { on: (e: string, f: () => void) => void; fire: (e: string) => void } => { const m = new Map<string, Array<() => void>>(); return { on: (e, f) => { (m.get(e) ?? m.set(e, []).get(e)!).push(f); }, fire: (e) => { for (const f of m.get(e) ?? []) f(); } }; };
  const sims = new WeakMap<Advisor, Sim>();
  const make = (rules: Rule[], sim = fresh()): Advisor => { const a = new Advisor(bus() as never, rules); a.attach(sim); sims.set(a, sim); return a; };

  it('ranks by severity x impact, shows the top 3, ties break by id', () => {
    const a = make([stub('d', 'info', 1), stub('c', 'warn', 2), stub('b', 'warn', 2), stub('a', 'urgent', 3), stub('e', 'warn', 2)]);
    a.evaluate(true);
    expect(a.ranked().map((x) => x.id)).toEqual(['a', 'b', 'c', 'e', 'd']);
    expect(a.top().map((x) => x.id)).toEqual(['a', 'b', 'c']);
    expect(a.top()).toHaveLength(SHOWN);
    expect(a.count()).toBe(5);
  });
  it('is deterministic: rule order does not matter; two identical sims agree', () => {
    const rs = [stub('d', 'info', 1), stub('c', 'warn', 2), stub('b', 'warn', 2), stub('a', 'urgent', 3)];
    const x = make(rs), y = make([...rs].reverse());
    x.evaluate(true); y.evaluate(true);
    expect(x.ranked().map((a) => a.id)).toEqual(y.ranked().map((a) => a.id));
    const s1 = fresh(), s2 = fresh();
    for (const c of CASES) { c.trigger(s1); c.trigger(s2); }
    s1.advisor.evaluate(true); s2.advisor.evaluate(true);
    expect(ids(s1)).toEqual(ids(s2));
    expect(JSON.stringify(s1.advisor.top())).toBe(JSON.stringify(s2.advisor.top()));
  });
  it('newer advice gets a short recency boost', () => {
    let fireB = false;
    const a = make([stub('a', 'warn', 2), stub('b', 'warn', 2, () => fireB)]);
    a.evaluate(true);
    fireB = true;
    sims.get(a)!.game.date.day += 5;
    a.evaluate(true);
    expect(a.ranked().map((x) => x.id)).toEqual(['b', 'a']);
  });
  it('hysteresis: advice stays for 2 silent evaluations and does not flicker around a threshold', () => {
    let on = true;
    const a = make([stub('a', 'warn', 2, () => on)]);
    a.evaluate(true);
    expect(a.count()).toBe(1);
    on = false;
    a.evaluate(true);
    expect(a.count()).toBe(1); // one miss: still shown
    on = true;
    a.evaluate(true);
    on = false; a.evaluate(true);
    expect(a.count()).toBe(1);
    a.evaluate(true);
    expect(a.count()).toBe(0);
    let changes = 0;
    a.onChange(() => changes++);
    let flip = false;
    const b = make([stub('a', 'warn', 2, () => (flip = !flip))]);
    let n = 0; b.onChange(() => n++);
    for (let i = 0; i < 20; i++) b.evaluate(true);
    expect(n).toBeLessThanOrEqual(1); // appeared once, never flickered away
    void changes;
  });
  it('real thresholds have a keep band: a queue just under the enter limit keeps the advice, just over the keep limit drops it', () => {
    const s = fresh();
    s.guestSim.queues.waitTicks = () => 25;
    s.advisor.evaluate(false);
    expect(ids(s)).toContain('queue.long');
    s.guestSim.queues.waitTicks = () => 15; // between keep (12) and enter (20)
    for (let i = 0; i < 4; i++) s.advisor.evaluate(false);
    expect(ids(s)).toContain('queue.long');
    s.guestSim.queues.waitTicks = () => 5;
    s.advisor.evaluate(false); s.advisor.evaluate(false);
    expect(ids(s)).not.toContain('queue.long');
    const t = fresh();
    t.guestSim.queues.waitTicks = () => 15; // never entered
    t.advisor.evaluate(false);
    expect(ids(t)).not.toContain('queue.long');
  });
  it('cheap rules run hourly, the rest daily', () => {
    const s = fresh();
    removeTypes(s, 'parking');
    s.guestSim.queues.waitTicks = () => 40;
    s.advisor.evaluate(false);
    expect(ids(s)).toContain('queue.long');
    expect(ids(s)).not.toContain('arrival.parking');
    s.advisor.evaluate(true);
    expect(ids(s)).toContain('arrival.parking');
  });
  it('evaluates off the bus (time:hour = cheap, day:changed = all)', () => {
    const s = fresh();
    s.guestSim.queues.waitTicks = () => 40;
    s.bus.emit('time:hour', { hour: 9 });
    expect(ids(s)).toContain('queue.long');
  });
});

describe('advisor snooze + save', () => {
  it('dismiss snoozes for 30 in-game days, then the advice returns', () => {
    const s = fresh();
    s.guestSim.queues.waitTicks = () => 40;
    s.advisor.evaluate(false);
    s.advisor.dismiss('queue.long');
    expect(ids(s)).not.toContain('queue.long');
    expect(s.advisor.isSnoozed('queue.long')).toBe(true);
    expect(s.advisor.top().map((a) => a.id)).not.toContain('queue.long');
    setDay(s, s.game.date.day + SNOOZE_DAYS - 1);
    s.advisor.evaluate(false);
    expect(ids(s)).not.toContain('queue.long');
    setDay(s, s.game.date.day + 1);
    s.advisor.evaluate(false);
    expect(ids(s)).toContain('queue.long');
    expect(s.advisor.dismissed).toBe(1);
  });
  it('paused (tutorial) hides everything and evaluates nothing', () => {
    const s = fresh();
    s.advisor.evaluate(true);
    expect(s.advisor.count()).toBeGreaterThan(0);
    s.advisor.paused = true;
    expect(s.advisor.top()).toEqual([]);
    expect(s.advisor.count()).toBe(0);
  });
  it('save round-trips the snooze timers; an old save without the module loads with nothing snoozed', () => {
    const s = fresh();
    s.guestSim.queues.waitTicks = () => 40;
    s.advisor.evaluate(false);
    s.advisor.dismiss('queue.long');
    const save = collectSave(s);
    expect(save['advisor']).toBeTruthy();
    const t = fresh();
    applySave(t, JSON.parse(JSON.stringify(save, (_k, v) => (ArrayBuffer.isView(v) ? Array.from(v as unknown as number[]) : v))) && save);
    expect(t.advisor.serialize()).toEqual(s.advisor.serialize());
    expect(t.advisor.isSnoozed('queue.long')).toBe(true);
    const old = { ...save }; delete old['advisor'];
    const u = fresh();
    u.advisor.dismiss('queue.long');
    const rep = applySave(u, old);
    expect(rep.missing).toContain('advisor');
    expect(u.advisor.serialize()).toEqual({ snooze: [], dismissed: 0 });
  });
  it('snooze is keyed to absolute days (year wrap)', () => {
    const s = fresh();
    s.game.date.day = DAYS_PER_YEAR - 5;
    s.advisor.dismiss('x');
    s.game.date.year++; s.game.date.day = 10;
    expect(s.advisor.isSnoozed('x')).toBe(true);
    s.game.date.day = 30;
    expect(s.advisor.isSnoozed('x')).toBe(false);
  });
});

describe('advisor strings', () => {
  it('every text builder yields capitalised, id-free text; Rudi is named; friendly lines are short and positive', () => {
    const samples = [TEXT.queue('Chairlift 1', 3), TEXT.groomingNone(), TEXT.groomingGap(40), TEXT.icy(30), TEXT.patrolNone(), TEXT.aidGap(50), TEXT.school(8), TEXT.parking(), TEXT.debt('$5'), TEXT.runway(2),
      TEXT.winterComing(9, false), TEXT.winterComing(9, true), TEXT.summerComing(9), TEXT.storm(), TEXT.snowWaste(1420), TEXT.snowCold(), TEXT.hikersHungry(30), TEXT.rating('variety', 'too few green runs', 40), TEXT.idleLift('Chairlift 2'), TEXT.pisteDisconnected('Blue Run 1'),
      TEXT.buildingInactive('Cafe 1', 'no road'), TEXT.bear(), TEXT.liftService(2, 'Chairlift 1', 3, '$900'), TEXT.liftService(1, 'Chairlift 1', 3, '$900'), TEXT.liftWorn('Chairlift 1', 20, false), TEXT.liftWorn('Chairlift 1', 20, true), TEXT.priceHigh(50), TEXT.priceLow(50), TEXT.marketing('Families'), TEXT.goal('x', 'build a thing'), TEXT.goalClose('x')];
    for (const t of samples) for (const v of [t.title, t.why]) { expect(v).toMatch(/^[A-Z0-9]/); expect(v).not.toMatch(/\b[a-z]+[A-Z][a-zA-Z]+\b/); }
    expect(RANGER_NAME).toBe('Ranger Rudi');
    for (const f of FRIENDLY) { expect(f.length).toBeLessThan(40); expect(f).toMatch(/^[A-Z]/); }
    for (const v of Object.values(ADVISOR_UI)) expect(v).toMatch(/^[A-Z]/);
  });
  it('friendly lines appear only on positive notes (never on warnings)', () => {
    const s = fresh();
    for (const c of CASES) c.trigger(s);
    s.advisor.evaluate(true);
    for (const a of s.advisor.ranked()) if (a.friendly) expect(a.severity).toBe('info');
  });
});
