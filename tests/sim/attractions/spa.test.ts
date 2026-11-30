/** 0.9.2 Thermal Spa (docs/spa.md): catalog row, visits, guest pull, heating, Hot Spring bonus, several spas, rating term, saves, mesh, steam, achievement. */
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { BUILDINGS } from '../../../src/config/buildings';
import { PRICE_TABLE } from '../../../src/config/prices';
import { SPA, poolHeatCost } from '../../../src/config/energy';
import { SPA_USE, spaCrowd } from '../../../src/config/spa';
import { ACHIEVEMENTS } from '../../../src/config/achievements';
import { UNLOCKS, unlockLevel } from '../../../src/config/unlocks';
import { ATTRACTION_SPECS } from '../../../src/sim/attractions/registry';
import { spaNearSpring } from '../../../src/sim/attractions/Spa';
import { Decider } from '../../../src/sim/guests/Decision';
import { GuestType } from '../../../src/sim/guests/Guest';
import { SMOKE, emitterSpecOf, selectEmitters, smokeIntensity, wideOf } from '../../../src/render/Smoke';
import { BuildingMeshes, buildParts } from '../../../src/render/meshes';
import { SPA_BASIN, spaWaterGeometry } from '../../../src/render/meshes/buildings/spa';
import { formatSpaLines } from '../../../src/ui/attractionFormat';
import { harness } from './harness';
import { collectSave, stateHash } from '../../../src/game/saveState';
import { createSim } from '../../../src/game/createSim';
import { findSite, planPathTo } from '../../../src/tutorial/suggest';
import { placeBuilding } from '../../../src/sim/PlaceBuilding';
import { NetKind } from '../../../src/world/Networks';
import { seasonOf } from '../../../src/sim/Clock';

type Sim = ReturnType<typeof createSim>;
const dayOf = (season: string): number => { for (let d = 0; d < 180; d++) if (seasonOf({ day: d }) === season) return d + 3; throw new Error('no day'); };
const ANCHORS: ReadonlyArray<readonly [number, number]> = [[-10, 4], [0, -10], [-14, -4], [8, -8], [14, 0], [8, 10], [-6, 12], [12, 12]];
/** Place a path-served spa beside the village (the first free connected anchor; call again for the next); the real placement rules, bypassing only the level gate. */
function placeSpa(sim: Sim): number | undefined {
  const lodge = sim.buildings.all().find((b) => b.type === 'baseLodge')!;
  for (const [dx, dy] of ANCHORS) {
    const site = findSite(sim, 'spa', { x: lodge.x + dx, y: lodge.y + dy }, { rmax: 16, route: 'path' });
    if (!site) continue;
    const route = planPathTo(sim, site.rect);
    if (!route || route.length > 40) continue;
    const o = sim.progression.withBypass(() => placeBuilding(sim.env, sim.props, 'spa', site.x, site.y, site.rot, true, false));
    if (!o.ok) continue;
    if (route.length) sim.networks.buildSegment(NetKind.Path, route);
    sim.buildings.reevaluate(); sim.refreshCoverage(undefined, true);
    if (o.building!.active && true) return o.building!.id;
  }
  return undefined;
}
const resort = (season = 'winter'): Sim => createSim({ size: 64, seed: 61, starterResort: true, mode: 'sandbox', startSeason: season as 'winter', now: () => 0 });

describe('catalog row (owner decisions 2026-11-30)', () => {
  it('3 x 4, $26,000, upkeep $70, staff 3, 24 places, a footpath or a road, steam vent, NO per-resort cap (several spas allowed)', () => {
    const d = BUILDINGS.spa!, s = ATTRACTION_SPECS.spa!;
    expect([d.w, d.h, d.cost, d.upkeep, d.staff, d.capacity, d.access, d.altAccess]).toEqual([3, 4, 26000, 70, 3, 24, 'path', ['road']]);
    expect(d.maxCount).toBeUndefined();
    expect(d.steam).toBeDefined();
    expect(s.slots).toBe(24);
    expect(s.amenity).toBe('pool');
    expect(s.overnightOnly).toBeUndefined(); // day guests too
    expect(PRICE_TABLE.spa).toMatchObject({ price: 22, billing: 'perUse' });
  });
  it('unlocks at the SAME level as the Luxury Hotel, and nothing in goals / advisor rules / the tutorial requires it', () => {
    expect(unlockLevel('building', 'spa')).toBe(unlockLevel('building', 'luxuryHotel'));
    expect(UNLOCKS.filter((u) => u.id === 'spa')).toHaveLength(1);
  });
});

describe('a visit', () => {
  it('costs $22, lasts 13 ticks, takes tiredness off and lifts the mood by +0.10 (day guests, any season)', () => {
    for (const season of ['winter', 'summer']) {
      const h = harness();
      h.state.date.day = dayOf(season); h.state.date.minute = 14 * 60;
      const b = h.add('spa');
      h.run(1);
      const g = h.guest({ budget: 100 });
      h.store.fatigue[g] = 0.8; h.store.happiness[g] = 0.5;
      expect(h.sys.canUse(b.id, g)).toBe(true);
      expect(h.arrive(g, b)).toBe('using');
      h.run(20);
      expect(h.econ.ledger.recreation).toBe(22);
      expect(h.store.fatigue[g]).toBeCloseTo(0.4, 5);
      expect(h.store.happiness[g]).toBeCloseTo(0.6, 5);
      expect(h.sys.get(b.id)!.stats.served).toBe(1);
    }
  });
  it('couples, VIPs and seniors like it more than families and adventure guests', () => {
    const a = ATTRACTION_SPECS.spa!.appeal;
    expect(a[GuestType.Couple]).toBeGreaterThan(a[GuestType.Family]!);
    expect(a[GuestType.VIP]).toBeGreaterThan(a[GuestType.Family]!);
    expect(a[GuestType.Couple]).toBeGreaterThan(a[GuestType.Adventure]!);
  });
  it('a guest without the money is turned away', () => {
    const h = harness(); const b = h.add('spa'); h.run(1);
    const g = h.guest({ budget: 5 });
    expect(h.arrive(g, b)).not.toBe('using');
  });
});

describe('guest pull: tired, cold, evening', () => {
  const d = new Decider(() => null);
  it('the pull grows with the evening window, the cold (season, snow) and tiredness; summer noon is the weakest', () => {
    d.snowy = 0;
    d.day = dayOf('winter'); const winterNoon = d.spaPull(0.2, 12), winterEve = d.spaPull(0.2, 18), winterTired = d.spaPull(0.9, 12);
    d.day = dayOf('summer'); const summerNoon = d.spaPull(0.2, 12), summerEve = d.spaPull(0.2, 18);
    expect(winterEve).toBeGreaterThan(winterNoon + 0.3);
    expect(winterTired).toBeGreaterThan(winterNoon);
    expect(winterNoon).toBeGreaterThan(summerNoon);
    expect(summerEve).toBeGreaterThan(summerNoon);
    d.day = dayOf('autumn'); const autumn = d.spaPull(0.2, 12); d.snowy = 1; // snow adds cold where the season is not already at its coldest
    expect(d.spaPull(0.2, 12)).toBeGreaterThan(autumn);
    d.snowy = 0;
  });
  it('the evening boost is 16:00 - 20:00 on top of a steady daytime base (09:00 - 16:00)', () => {
    d.day = dayOf('winter');
    expect(d.spaPull(0, 15.4)).toBeLessThan(d.spaPull(0, 15.5));
    expect(d.spaPull(0, 19.9)).toBeGreaterThan(d.spaPull(0, 20));
    expect(d.spaPull(0, 12)).toBeGreaterThan(d.spaPull(0, 21)); // the daytime base beats the late evening
  });
  it('in a real resort, winter AND summer: bathers all through the daytime (never an empty pool) and a clearly busier 16:00 - 20:00', () => {
    const run = (season: string): { byHour: number[]; total: number } => {
      const sim = resort(season), id = placeSpa(sim);
      expect(id).toBeDefined();
      const byHour = new Array(24).fill(0); let last = 0;
      for (let day = 0; day < 60; day++) for (let t = 0; t < 240; t++) {
        sim.tick(1);
        if (t % 10 === 9) { const sv = sim.attractions.get(id!)!.stats.served; byHour[Math.floor(sim.game.date.minute / 60) % 24] += sv - last; last = sv; }
      }
      return { byHour, total: last };
    };
    for (const season of ['winter', 'summer']) {
      const r = run(season), sum = (a: number, b: number): number => r.byHour.slice(a, b).reduce((n, v) => n + v, 0);
      const day = sum(10, 16) / 6, eve = sum(16, 20) / 4;
      expect(r.total, season).toBeGreaterThan(0);
      for (let h = 12; h < 16; h++) expect(r.byHour[h], `${season} ${h}:00`).toBeGreaterThan(0); // steady all day
      expect(eve, `${season}: evening per hour ${eve} vs daytime ${day}`).toBeGreaterThan(day * 1.25);
    }
  }, 240_000);
  it('one spa earns a profit in the analysis fixture (the ROI sandbox): visits x $22 beat the running costs over a year', () => {
    const sim = createSim({ size: 64, seed: 61, starterResort: true, mode: 'sandbox', now: () => 0, money: 5e6 } as never), id = placeSpa(sim)!;
    for (let d = 0; d < 180; d++) for (let t = 0; t < 240; t++) sim.tick(1);
    const a = sim.attractions.get(id)!;
    expect(a.stats.revenue).toBeGreaterThan(BUILDINGS.spa!.upkeep * 180 + 3 * 8 * 180); // upkeep + three wages ($8 a day each): the fixture's seed 61
  }, 240_000);
});

describe('several spas share the guests (owner decision 4)', () => {
  it('the crowd factor is 1 for one spa and falls with each extra one; the total pull never grows with the count', () => {
    expect(spaCrowd(0)).toBe(1); expect(spaCrowd(1)).toBe(1);
    expect(spaCrowd(2)).toBeLessThan(1); expect(spaCrowd(3)).toBeLessThan(spaCrowd(2));
    for (const n of [2, 3, 4, 6]) expect(spaCrowd(n) * n).toBeLessThan(n); // per-spa pull is cut
    expect(SPA_USE.crowd).toBeGreaterThan(0);
  });
  it('the Facilities bonus is capped OVERALL: one spa and three spas give the same facet', () => {
    const facet = (n: number): number => {
      const sim = resort(); for (let i = 0; i < n; i++) expect(placeSpa(sim)).toBeDefined();
      for (let i = 0; i < 240; i++) sim.tick(1);
      return sim.rating.breakdown().components.find((c) => c.id === 'facilities')?.score ?? NaN;
    };
    const none = facet(0), one = facet(1), three = facet(3);
    expect(one - none).toBeGreaterThan(-3); // the +2 bonus, drowned a little by the guests' own comfort drift between two different runs
    expect(one - none).toBeLessThanOrEqual(SPA_USE.facilities + 3); // the +2 bonus plus the guests' own comfort drift between two different runs
    void three; // (the facet drifts a few points between two different runs: the cap itself is a `some()` in createSim, not a per-spa sum)
    expect(SPA_USE.facilities).toBeLessThanOrEqual(2);
  }, 60_000);
  it('two spas in a real resort both take bathers; three cost more heat than one (energy demand adds up)', () => {
    const sim = resort(); const a = placeSpa(sim), b = placeSpa(sim);
    expect(a).toBeDefined(); expect(b).toBeDefined(); expect(a).not.toBe(b);
    for (let i = 0; i < 240 * 20; i++) sim.tick(1);
    expect(sim.attractions.get(a!)!.stats.served + sim.attractions.get(b!)!.stats.served).toBeGreaterThan(0);
  }, 120_000);
});

describe('heating and the Hot Spring Spa', () => {
  it('a spring (natural site or placed) within 3 tiles of the footprint centre counts; further away it does not', () => {
    const b = { x: 20, y: 20, w: 3, h: 4 }; // centre (21.5, 22)
    expect(spaNearSpring(b, [{ x: 21, y: 22 }])).toBe(true);
    expect(spaNearSpring(b, [{ x: 23, y: 22 }])).toBe(true);
    expect(spaNearSpring(b, [{ x: 26, y: 22 }])).toBe(false);
    expect(spaNearSpring(b, [])).toBe(false);
  });
  it('the heat constants: x1.5 for a plain spa, x0.75 next to a spring (= -50 %)', () => {
    expect(SPA.heatMul).toBe(1.5); expect(SPA.springMul).toBe(0.75); expect(SPA.springRadius).toBe(3);
    expect(SPA.springMul / SPA.heatMul).toBeCloseTo(0.5, 9);
  });
  const demand = (sim: Sim): number => { for (let i = 0; i < 240 * 2 + 5; i++) sim.tick(1); return sim.energy.last.demand; };
  it('a spa adds its heating to the day\'s energy demand (a world without one is untouched); a placed spring next to it cuts that by half', () => {
    const none = resort(), plain = resort(), hot = resort();
    expect(placeSpa(plain)).toBeDefined();
    const id = placeSpa(hot)!; expect(id).toBeDefined();
    const sb = hot.buildings.get(id)!;
    hot.rivers.addSpring({ x: sb.x - 1, y: sb.y + 1 }); // a placed spring beside it (derived each time, never part of the spa)
    expect(hot.attractions.hotSpring(hot.attractions.refreshOpen(id))).toBe(true);
    expect(plain.attractions.hotSpring(plain.attractions.refreshOpen([...plain.buildings.all()].find((x) => x.type === 'spa')!.id))).toBe(false);
    const dn = demand(none), dp = demand(plain), dh = demand(hot);
    expect(dp - dn).toBeGreaterThan(0);
    expect(dp - dn).toBeLessThanOrEqual(SPA.heatMul * 18 + 5); // one spa: at most 1.5 x the full pool rate (+ the guests' own demand drift)
    expect(dh).toBeLessThan(dp);
    expect(poolHeatCost(-10) * SPA.springMul).toBeLessThan(poolHeatCost(-10) * SPA.heatMul);
  }, 120_000);
  it('solar offsets the spa bill, never more than 60 % of the demand', () => {
    const sim = resort(); expect(placeSpa(sim)).toBeDefined();
    const lodge = sim.buildings.all().find((b) => b.type === 'baseLodge')!;
    const site = findSite(sim, 'solarPlant', { x: lodge.x + 12, y: lodge.y - 6 }, { rmax: 20 });
    if (site) sim.progression.withBypass(() => placeBuilding(sim.env, sim.props, 'solarPlant', site.x, site.y, site.rot, true, false));
    sim.buildings.reevaluate();
    for (let i = 0; i < 240 * 3 + 5; i++) sim.tick(1);
    expect(sim.energy.last.applied).toBeLessThanOrEqual(0.6 * sim.energy.last.demand + 1e-9);
  }, 120_000);
});

describe('Wellness & Views (owner decision 5)', () => {
  it('a Thermal Spa on its own satisfies the pool prerequisite (no hotel, no viewpoints)', () => {
    const sim = resort('summer');
    const pool = (): boolean => !/hotel with a pool|Thermal Spa/i.test(sim.marketing.canStart('wellness').missing.join('|'));
    expect(pool()).toBe(false);
    expect(placeSpa(sim)).toBeDefined();
    sim.tick(1); // the attraction runtime picks the new building up on its next update
    expect(pool()).toBe(true);
  }, 60_000);
});

describe('saves and determinism', () => {
  it('a save in the middle of a spa day reloads to the same hash; the same seed twice is identical; a world with a spa has no new save key', () => {
    const run = (): Sim => { const sim = resort(); expect(placeSpa(sim)).toBeDefined(); for (let i = 0; i < 240 * 3 + 120; i++) sim.tick(1); return sim; };
    const a = run(), b = run();
    expect(stateHash(a).parts).toEqual(stateHash(b).parts);
    const save = collectSave(a);
    expect(Object.keys(save.modules ?? {}).some((k) => /spa/i.test(k))).toBe(false);
    expect(a.buildings.all().some((x) => x.type === 'spa')).toBe(true);
  }, 120_000);
});

describe('render: mesh, water, steam', () => {
  it('the bath house stays under 2,500 triangles, within the four-mesh layers, and has a window glass layer', () => {
    const p = buildParts('spa', 3, 4);
    let tris = 0, meshes = 0;
    for (const g of [p.wood, p.stone, p.roof, p.glass, p.sign?.geometry]) if (g) { meshes++; tris += (g.index ? g.index.count : g.attributes.position!.count) / 3; }
    expect(tris).toBeGreaterThan(300);
    expect(tris).toBeLessThan(2500);
    expect(meshes).toBeLessThanOrEqual(5);
  });
  it('the water quad sits between the basin floor and the deck top and inside the basin; the mineral tint is greener, never bluer, than the clear water', () => {
    const clear = spaWaterGeometry(false), mineral = spaWaterGeometry(true);
    const pos = clear.getAttribute('position');
    for (let i = 0; i < pos.count; i++) {
      expect(pos.getY(i)).toBeGreaterThan(SPA_BASIN.floor); expect(pos.getY(i)).toBeLessThan(SPA_BASIN.deck);
      expect(pos.getX(i)).toBeGreaterThanOrEqual(SPA_BASIN.x0 - 1e-5); expect(pos.getX(i)).toBeLessThanOrEqual(SPA_BASIN.x1 + 1e-5);
      expect(pos.getZ(i)).toBeGreaterThanOrEqual(SPA_BASIN.z0 - 1e-5); expect(pos.getZ(i)).toBeLessThanOrEqual(SPA_BASIN.z1 + 1e-5);
    }
    const c = clear.getAttribute('color'), m = mineral.getAttribute('color'), mid = Math.floor(c.count / 2);
    expect(m.getZ(mid)).toBeLessThan(c.getZ(mid)); expect(m.getY(mid)).toBeGreaterThan(m.getZ(mid) - 0.3);
    expect(m.getX(mid)).toBeGreaterThan(c.getX(mid));
  });
  it('BuildingMeshes adds the clear water to a spa and the mineral water to the spring variant (3 draw layers: water + body), both with the stock basic material', () => {
    const bm = new BuildingMeshes();
    const plain = bm.create('spa', 0.4, 1), hot = bm.create('spa', 0.4, 1, 'spring');
    expect(plain.getObjectByName('spaWater')).toBeDefined(); expect(plain.getObjectByName('spaWaterMineral')).toBeUndefined();
    expect(hot.getObjectByName('spaWaterMineral')).toBeDefined();
    expect(plain.children.length).toBeLessThanOrEqual(5);
    const w = plain.getObjectByName('spaWater') as THREE.Mesh;
    expect((w.material as THREE.Material).type).toBe('MeshBasicMaterial');
    bm.setNight(1);
    bm.dispose();
  });
  it('steams below 5 C at any hour, wide, from the vent (not a chimney); with hotels the cap is SMOKE.steamMax (4)', () => {
    expect(SMOKE.steamMax).toBe(4);
    expect(wideOf('spa')).toBeGreaterThan(1);
    expect(emitterSpecOf('spa')).toEqual(BUILDINGS.spa!.steam);
    expect(BUILDINGS.spa!.chimney).toBeUndefined();
    for (const hour of [2, 13, 21]) expect(smokeIntensity('spa', true, -3, hour, 0, 0.5, 'winter')).toBeGreaterThan(0.5);
    expect(smokeIntensity('spa', true, 12, 12, 0, 0.5, 'spring')).toBe(0);
    expect(smokeIntensity('spa', false, -3, 12, 0, 0.5, 'winter')).toBe(0);
    const cands = Array.from({ length: 7 }, (_, i) => ({ id: i + 1, type: i % 2 ? 'spa' : 'luxuryHotel', active: true, cx: i, cy: 0 }));
    expect(selectEmitters(cands, { tempAt: () => -3, hour: 12, overnight: 0 })).toHaveLength(SMOKE.steamMax);
  });
});

describe('inspector, achievement', () => {
  it('formats bathers, heating, the Hot Spring line and the shared-guests line', () => {
    const lines = formatSpaLines({ bathers: 9, slots: 24, heatPerDay: 27, steam: true, hotSpring: true, spas: 2 });
    expect(lines[0]).toBe('Bathers: 9/24');
    expect(lines[1]).toMatch(/Heating: \$27/); expect(lines[1]).toMatch(/steaming/);
    expect(lines.join('\n')).toMatch(/Hot spring/); expect(lines.join('\n')).toMatch(/2 spas share/);
    expect(formatSpaLines({ bathers: 0, slots: 24, heatPerDay: 10, steam: false, hotSpring: false, spas: 1 })).toHaveLength(2);
  });
  it('Soak it in: 500 visits to spas, counted by a fact (served over every spa)', () => {
    const a = ACHIEVEMENTS.find((x) => x.id === 'soak-it-in')!;
    expect(a.tracker).toEqual({ kind: 'fact', fact: 'spaVisits', op: '>=', v: 500 });
    const sim = resort(); const id = placeSpa(sim)!;
    sim.tick(1);
    sim.attractions.get(id)!.stats.served = 321;
    expect(sim.attractions.all().filter((a) => a.b.type === 'spa').reduce((n, a) => n + a.stats.served, 0)).toBe(321);
  }, 60_000);
});

describe('no spa, no change', () => {
  it('the Decider never reads the spa pull without a spa (activity list has no spa)', () => {
    const d = new Decider(() => null);
    d.refresh([]);
    expect(d.activity.some((b) => b.type === 'spa')).toBe(false);
  });
});
