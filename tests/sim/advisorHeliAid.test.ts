/** Owner decision 2026-12-15: a Helipad's reach counts for Rudi's aid.gap check ONLY, never as patrol cover. */
import { describe, expect, it } from 'vitest';
import { createSim } from '../../src/game/createSim';

describe('aid.gap and the helipad', () => {
  it('fires with no patrol / first-aid cover, goes away when the helicopter covers the pistes; patrol cover stays empty', () => {
    const s = createSim({ size: 64, seed: 61, starterResort: true, startSeason: 'winter', now: () => 0 } as never);
    s.tick(240 * 3 + 20); s.game.money = 5_000_000; s.advisor.reset();
    s.guestSim.store.count = 14;
    for (const l of s.lifts.all()) l.open = true;
    s.coverage.map('patrol').fill(0); s.coverage.map('firstAid').fill(0); s.coverage.map('heli').fill(0);
    s.bus.emit('time:hour', undefined as never);
    expect(s.advisor.ranked().some((a) => a.id === 'aid.gap')).toBe(true);
    s.coverage.map('heli').fill(1);
    s.bus.emit('time:hour', undefined as never);
    expect(s.advisor.ranked().some((a) => a.id === 'aid.gap')).toBe(false);
    expect(s.coverage.map('patrol').every((v) => v === 0)).toBe(true);
  });
});
