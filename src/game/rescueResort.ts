/**
 * The run-down starter of the scenario "Second Chance Peak" (`starter: 'rescue'`, 0.13.0, docs/scenarios.md "Second Chance Peak").
 * Built through the same placement / lift / piste APIs as `buildStarterResort` (a free gift: the books are reset by the caller), then worn down:
 *  - two lifts: an old two-seat chair (condition 35, 1,500 days old: it breaks about weekly) and a T-bar (condition 70, 900 days);
 *  - the chair serves a blue run, the T-bar a red one, neither with snowmaking (the red one is the thin one on a bad day);
 *  - a car park, a ticket office, ONE small shop and a Mountain Hut as the only food; no toilets, no patrol hub, no groomer, no first aid;
 *  - day-pass and food / shop prices well above the market (guests grumble).
 * Deterministic in the seed. Never used by `prebuilt` or any other scenario (their goldens do not see it).
 */
import { buildStarterResort, type StarterReport } from './starterResort';
import type { Sim } from './createSim';
import { PASS_PRICES } from '../config/prices';

/** Numbers of the starting resort (one place, so the docs / tests / bot read the same). */
export const RESCUE = {
  /** `serviceAgo`: days since the last service (a service is due every 180: the chair is critical, the T-bar overdue). */
  lifts: [{ kind: 'chair2', condition: 35, ageDays: 1500, serviceAgo: 300 }, { kind: 'tbar', condition: 70, ageDays: 900, serviceAgo: 200 }],
  /** 0 green .. 3 black, per lift. */
  pisteDifficulties: [1, 2],
  /** Day pass above the market price (x). */
  priceMult: 1.4,
  /** Food and shop markup (percent; 100 = standard). */
  markup: 135,
} as const;

export function buildRescueResort(sim: Sim): StarterReport {
  const report = buildStarterResort(sim, {
    funds: 5_000_000,
    lifts: RESCUE.lifts.length, liftKinds: RESCUE.lifts.map((l) => l.kind), pisteDifficulties: [...RESCUE.pisteDifficulties],
    skipCore: true, toilet: false,
    extra: (kit) => {
      const lc = kit.lc, rt = kit.roadTile;
      kit.placeConnected('parking', rt.x, rt.y, 14);
      kit.placeConnected('ticketOffice', lc.x, lc.y, 12);
      // the only food stands halfway up the first run, far from the village
      const st = kit.pisteStroke[0];
      if (st) for (const f of [0.55, 0.4, 0.7, 0.25]) { const t = st[Math.floor(st.length * f)]!; const b = kit.place('mountainHut', t.x, t.y, 6); if (b) { kit.ensurePath(b); kit.settle(); break; } }
      kit.placeConnected('shop', lc.x - 8, lc.y - 4, 14);
    },
  });
  sim.lifts.all().forEach((l, i) => {
    const w = RESCUE.lifts[i];
    if (!w) return;
    const o = sim.liftOps.ops(l);
    o.condition = w.condition; o.ageDays = w.ageDays;
    o.maint = { last: sim.game.date.year * 180 + sim.game.date.day - w.serviceAgo, count: 0 }; // never serviced: the overdue service multiplies the breakdown risk
  });
  const dayPass = PASS_PRICES.dayPass.price;
  sim.pricing.set('dayPass', Math.round(dayPass * RESCUE.priceMult));
  sim.pricing.set('markup:restaurants', RESCUE.markup);
  sim.pricing.set('markup:shops', RESCUE.markup);
  return report;
}
