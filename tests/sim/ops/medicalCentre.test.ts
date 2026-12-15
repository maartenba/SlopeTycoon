/** Medical Centre (0.12.1, docs/medical-centre.md): wide first-aid radius, major injuries treated on site, save / load, coverage on a 256 map. */
import { describe, expect, it } from 'vitest';
import { mkB, mkSafety, run } from './safetyHelpers';
import { Sev } from '../../../src/sim/ops';
import { BUILDINGS } from '../../../src/config/buildings';
import { Coverage } from '../../../src/sim/Coverage';

describe('Medical Centre', () => {
  it('is a level-5 road / footpath building that needs a Patrol Hub and feeds the first-aid map with a 45-tile radius', () => {
    const d = BUILDINGS.medicalCentre!;
    expect(d.requires).toEqual(['patrolHub']);
    expect([d.access, ...(d.altAccess ?? [])].sort()).toEqual(['path', 'road']);
    expect(d.coverageKind).toBe('firstAid');
    expect(d.serviceRadius).toBe(45);
    expect(d.serviceRadius).toBeGreaterThan(BUILDINGS.patrolHub!.serviceRadius!);
  });

  it('a major injury 40 tiles away (outside the hub) is treated ON SITE by the centre, no helicopter, and usually recovers', () => {
    let recovered = 0;
    for (let seed = 1; seed <= 20; seed++) {
      const m = mkSafety({ size: 128, seed, buildings: [mkB('patrolHub', 4, 4), mkB('medicalCentre', 60, 60)] }); m.safety.resync();
      m.guests.add(1, 60 + 40, 62);
      const inc = m.safety.incidents.report('injury', 100, 62, Sev.Major, 1)!;
      expect(inc.responder).toBe('firstAid');
      run(m.safety, 80);
      expect(inc.state).toBe('resolved');
      expect(m.safety.patrol.medicTreated).toBe(1);
      expect(m.safety.heli.missions).toBe(0);
      if (inc.outcome === 'recovered') recovered++;
      else expect(inc.outcome).toBe('hospitalised');
    }
    expect(recovered).toBeGreaterThanOrEqual(14); // 85 % on site (a sled brings 50 %)
  });

  it('a critical case is NOT taken by the centre (helicopter or sled only); a plain First-Aid Hut still takes minors only', () => {
    const m = mkSafety({ size: 128, buildings: [mkB('patrolHub', 4, 4), mkB('medicalCentre', 60, 60)] }); m.safety.resync();
    m.guests.add(1, 70, 62);
    const crit = m.safety.incidents.report('injury', 70, 62, Sev.Critical, 1)!;
    expect(crit.responder).not.toBe('firstAid');
    const h = mkSafety({ size: 128, buildings: [mkB('patrolHub', 4, 4), mkB('firstAid', 60, 60)] }); h.safety.resync();
    h.guests.add(2, 66, 62);
    expect(h.safety.incidents.report('injury', 66, 62, Sev.Major, 2)!.responder).toBe('none'); // no sled in reach, no heli: the hut does not take a major
  });

  it('the on-site count survives save / load and is absent from the save when zero', () => {
    const m = mkSafety({ size: 128, buildings: [mkB('patrolHub', 4, 4), mkB('medicalCentre', 60, 60)] }); m.safety.resync();
    expect((m.safety.patrol.serialize() as { medic?: number }).medic).toBeUndefined();
    m.guests.add(1, 80, 62);
    m.safety.incidents.report('injury', 80, 62, Sev.Minor, 1);
    run(m.safety, 60);
    expect(m.safety.patrol.medicTreated).toBe(1);
    const saved = JSON.parse(JSON.stringify(m.safety.patrol.serialize()));
    const n = mkSafety({ size: 128, buildings: [mkB('patrolHub', 4, 4), mkB('medicalCentre', 60, 60)] }); n.safety.resync();
    n.safety.patrol.load(saved);
    expect(n.safety.patrol.medicTreated).toBe(1);
    expect(JSON.stringify(n.safety.patrol.serialize())).toBe(JSON.stringify(saved));
  });

  it('coverage on a 256 map: one hub + one centre covers far more piste than one hub + one hut', () => {
    const size = 256;
    // a long piste corridor across the map (a stand-in for a big resort), hub at its top
    const piste: Array<[number, number]> = [];
    for (let y = 40; y < 200; y++) for (let x = 120 + Math.floor((y - 40) / 8); x < 126 + Math.floor((y - 40) / 8); x++) piste.push([x, y]);
    const share = (...extra: ReturnType<typeof mkB>[]): number => {
      const cov = new Coverage(size); cov.refresh([mkB('patrolHub', 118, 40), ...extra]);
      const n = piste.filter(([x, y]) => cov.isCovered('patrol', x, y) || cov.isCovered('firstAid', x, y)).length;
      return n / piste.length;
    };
    const hut = share(mkB('firstAid', 124, 110)), centre = share(mkB('medicalCentre', 124, 110));
    expect(centre).toBeGreaterThan(hut + 0.25);
    expect(centre).toBeGreaterThan(0.7);
  });
});
