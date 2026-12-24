import type { Sim } from '../../src/game/createSim';
import { findSite, planPathTo, planRoadTo } from '../../src/tutorial/suggest';
import { placeBuilding } from '../../src/sim/PlaceBuilding';
import { NetKind } from '../../src/world/Networks';

const ANCHORS: ReadonlyArray<readonly [number, number]> = [[-10, 4], [0, -10], [-14, -4], [8, -8], [14, 0], [8, 10], [-6, 12], [12, 12], [-20, 0], [0, 20], [20, 8], [0, -20]];
/** Place a Ski Museum (footpath) or a Cheese Dairy (road) near the village with the real placement rules, bypassing only the level gate. Returns the building id. */
export function placeIndoor(sim: Sim, type: 'skiMuseum' | 'cheeseDairy'): number | undefined {
  const lodge = sim.buildings.all().find((b) => b.type === 'baseLodge')!;
  const road = type === 'cheeseDairy';
  for (const [dx, dy] of ANCHORS) {
    const site = findSite(sim, type, { x: lodge.x + dx, y: lodge.y + dy }, { rmax: 24, route: road ? 'road' : 'path', avoidPiste: true });
    if (!site) continue;
    const route = road ? planRoadTo(sim, site.rect) : planPathTo(sim, site.rect);
    if (!route || route.length > 60) continue;
    const o = sim.progression.withBypass(() => placeBuilding(sim.env, sim.props, type, site.x, site.y, site.rot, false, false));
    if (!o.ok) continue;
    if (route.length) sim.networks.buildSegment(road ? NetKind.Road : NetKind.Path, route);
    sim.buildings.reevaluate(); sim.refreshCoverage(undefined, true);
    if (o.building!.active) return o.building!.id;
  }
  return undefined;
}
