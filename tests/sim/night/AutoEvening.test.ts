import { describe, expect, it } from 'vitest';
import { mkWinter, mainRun } from '../race/helpers';
import { hourOfDay } from '../../../src/sim/Clock';
import { upgradeLiftsV5 } from '../../../src/game/saveState';
import { NIGHT } from '../../../src/config/night';

/** Hours (in whole-tick steps) between 17:00 and 23:00 when the first lift is open, over one day. */
function openHours(s: ReturnType<typeof mkWinter>, id: number): number[] {
  const l = s.lifts.all().find((x) => x.id === id)!, out: number[] = [];
  for (let day = 0; day < 3; day++) {
    let g = 0; while (hourOfDay(s.game.date) >= 17 && g++ < 3000) s.tick(1);
    g = 0; while (hourOfDay(s.game.date) < 17 && g++ < 3000) s.tick(1);
    g = 0; while (hourOfDay(s.game.date) >= 17 && hourOfDay(s.game.date) < 23 && g++ < 3000) { s.tick(1); if (l.open) out.push(hourOfDay(s.game.date)); }
  }
  return out;
}
const setup = (): { s: ReturnType<typeof mkWinter>; id: number } => {
  const s = mkWinter(61), id = s.lifts.all()[0]!.id;
  return { s, id };
};

describe('Auto evening hours (0.12.3)', () => {
  it('a new lift is Auto; Auto opens until 20:00 with a lit run and no extra click', () => {
    const { s, id } = setup(), l = s.lifts.all()[0]!;
    expect(s.liftOps.nightIsAuto(l)).toBe(true); expect(s.liftOps.nightClose(l)).toBe(NIGHT.autoClose);
    s.setRunLit(s.names.pisteId(mainRun(s)), true);
    const h = openHours(s, id);
    expect(h.some((x) => x >= 18.5)).toBe(true); expect(Math.max(...h)).toBeLessThanOrEqual(20.01);
  });
  it('Auto closes with the day when nothing is lit', () => {
    const { s, id } = setup();
    const h = openHours(s, id);
    expect(h.filter((x) => x >= 18.5)).toEqual([]);
  });
  it('manual choices override Auto: Off stays closed with a lit run, 21:00 runs until 21:00, Auto is never rewritten', () => {
    const { s, id } = setup(), l = s.lifts.all()[0]!;
    s.setRunLit(s.names.pisteId(mainRun(s)), true);
    s.liftOps.setNightHours(id, 0);
    expect(openHours(s, id).filter((x) => x >= 18.5)).toEqual([]);
    expect(s.liftOps.nightIsAuto(l)).toBe(false);
    s.liftOps.setNightHours(id, 21);
    const h = openHours(s, id);
    expect(h.length ? Math.max(...h) : -1).toBeGreaterThan(20.2); expect(Math.max(...h)).toBeLessThanOrEqual(21.01);
    s.liftOps.setNightAuto(id); expect(s.liftOps.nightIsAuto(l)).toBe(true);
  });
  it('Auto needs day hours on daylight: manual day hours mean no evening', () => {
    const { s } = setup(), l = s.lifts.all()[0]!;
    s.liftOps.setDaylight(l.id, false); expect(s.liftOps.nightClose(l)).toBe(0);
  });
  it('save v4 -> v5: manual day hours + never set = Off, daylight = Auto, a manual time is kept', () => {
    const items = [
      { ops: { daylight: true } }, { ops: { daylight: false } }, { ops: { daylight: true, nightTo: 21 } }, { ops: { daylight: false, nightTo: 19 } }, {},
    ] as Array<{ ops?: { daylight?: boolean; nightTo?: number } }>;
    upgradeLiftsV5(items);
    expect(items.map((i) => i.ops?.nightTo)).toEqual([undefined, 0, 21, 19, undefined]);
  });
});
