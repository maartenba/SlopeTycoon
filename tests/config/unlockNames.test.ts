import { describe, expect, it } from 'vitest';
import { UNLOCKS, unlockName } from '@/config/unlocks';
import { criteriaFor } from '@/sim/progression/Progression';

describe('unlock names (UI polish P2-8)', () => {
  it('every UNLOCKS entry resolves to a player-facing name, never the raw id', () => {
    for (const u of UNLOCKS) {
      const n = unlockName(u.kind, u.id);
      expect(n, `${u.kind}:${u.id}`).not.toBe(u.id);
      expect(n).toMatch(/\s|^[A-Z]/); // a name, not a camelCase id
    }
  });
});

describe('criteria wording (UI polish P2-8)', () => {
  const inp = { stars: () => 0, guests: () => 0, peakDay: () => 0, profitMonths: () => 0, chapters: () => 0, annualProfit: () => 0 };
  const def = (profitMonths: number): Parameters<typeof criteriaFor>[0] => ({ stars: 0, guests: 0, peakDay: 0, profitMonths, chapters: 0, annualProfit: 0 }) as unknown as Parameters<typeof criteriaFor>[0];
  it('pluralises months in profit', () => {
    expect(criteriaFor(def(1), inp)[0]!.label).toBe('1 month in profit');
    expect(criteriaFor(def(3), inp)[0]!.label).toBe('3 months in profit');
  });
});
