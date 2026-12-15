/** Rudi 0.12.1 (owner report 'very busy, Show me not working'): re-fire cooldown, one suggestion at a time, and a working 'Show me' target for every piece of advice. */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { EventBus } from '../../src/core/EventBus';
import { Advisor, REFIRE_DAYS } from '../../src/sim/advisor/Advisor';
import { RULES, SUGGESTION_IDS, type Advice, type Rule } from '../../src/sim/advisor/rules';
import { createSim } from '../../src/game/createSim';
import { Bot } from '../../src/game/bot';
import { BUILDINGS } from '../../src/config/buildings';
import { CAMPAIGNS } from '../../src/config/marketing';
import { NETWORK_ITEMS } from '../../src/ui/buildInfo';

const fakeSim = (size = 64) => { const date = { year: 0, day: 10, minute: 0 }; return { sim: { game: { date }, size } as never, date }; };
const mk = (rules: Rule[]) => {
  const bus = new EventBus<Record<string, unknown>>() as never;
  const { sim, date } = fakeSim();
  const adv = new Advisor(bus, rules);
  adv.attach(sim);
  const hour = (n = 1): void => { for (let i = 0; i < n; i++) { date.minute += 60; if (date.minute >= 1440) { date.minute = 0; date.day++; } adv.evaluate(true); } };
  return { adv, hour };
};
const flag = { on: true };
const r = (id: string, sev: Advice['severity'], extra: Partial<Advice> = {}, refire?: number): Rule => ({ id, impact: 1, cheap: false, instant: true, ...(refire !== undefined ? { refireDays: refire } : {}), eval: () => (flag.on ? { id, severity: sev, title: id, why: '', panel: { drawer: 'ops' }, ...extra } : null) });

describe('re-fire cooldown', () => {
  it('an info advice that stops firing may not come back within its cooldown; it does afterwards', () => {
    const { adv, hour } = mk([r('x.info', 'info')]);
    flag.on = true; hour();
    expect(adv.top().map((a) => a.id)).toEqual(['x.info']);
    flag.on = false; hour();
    expect(adv.top()).toEqual([]);
    flag.on = true; hour(24); // 1 day later: still quiet (3-day cooldown)
    expect(adv.top()).toEqual([]);
    hour(24 * Math.ceil(REFIRE_DAYS.info));
    expect(adv.top().map((a) => a.id)).toEqual(['x.info']);
  });
  it('urgent advice is never delayed; a per-rule cooldown overrides the default', () => {
    const u = mk([r('x.urgent', 'urgent')]);
    flag.on = true; u.hour(); flag.on = false; u.hour(); flag.on = true; u.hour();
    expect(u.adv.top().map((a) => a.id)).toEqual(['x.urgent']);
    const w = mk([r('x.warn', 'warn', {}, 6)]);
    flag.on = true; w.hour(); flag.on = false; w.hour(); flag.on = true; w.hour(24 * 5);
    expect(w.adv.top()).toEqual([]);
    w.hour(24 * 2);
    expect(w.adv.top().length).toBe(1);
  });
  it('a reset (new load) forgets the cooldown', () => {
    const { adv, hour } = mk([r('x.info', 'info')]);
    flag.on = true; hour(); flag.on = false; hour(); flag.on = true; adv.reset(); hour();
    expect(adv.top().length).toBe(1);
  });
});

describe('one optional suggestion at a time', () => {
  it('the card lists a single suggestion, keeps it while it is live, and the others wait', () => {
    flag.on = true;
    const ids = [...SUGGESTION_IDS].slice(0, 3);
    const { adv, hour } = mk([...ids.map((id) => r(id, 'info')), r('real.problem', 'warn')]);
    hour();
    const top = adv.top().map((a) => a.id);
    expect(top.filter((id) => SUGGESTION_IDS.has(id)).length).toBe(1);
    expect(top).toContain('real.problem');
    expect(adv.count()).toBe(2);
    expect(adv.ranked().length).toBe(4); // 'Show me' can still find every live advice
    const first = top.find((id) => SUGGESTION_IDS.has(id))!;
    hour(48);
    expect(adv.top().map((a) => a.id)).toContain(first); // sticky
  });
});

describe("'Show me' always has somewhere to go", () => {
  it('a build advice with no site opens its drawer card; an off-map target is clamped', () => {
    flag.on = true;
    const { adv, hour } = mk([
      r('a.build', 'warn', { panel: undefined, action: { type: 'build', building: 'rangerStation' } }),
      r('b.edge', 'warn', { panel: undefined, target: { x: 64, y: -3, kind: 'animal' } }),
    ]);
    hour();
    const a = adv.ranked().find((x) => x.id === 'a.build')!, b = adv.ranked().find((x) => x.id === 'b.edge')!;
    expect(a.panel).toEqual({ drawer: 'buildings', item: 'rangerStation' });
    expect(b.target).toMatchObject({ x: 63, y: 0 });
  });
  it('every panel item named in rules.ts exists (a building, campaign or network card)', () => {
    const src = readFileSync('src/sim/advisor/rules.ts', 'utf8');
    const campaign = new Set(CAMPAIGNS.map((c) => c.id)), net = new Set(NETWORK_ITEMS.map((n) => n.key as string));
    for (const m of src.matchAll(/panel: \{ drawer: '(\w+)', item: '(\w+)' \}/g)) {
      const [, drawer, item] = m;
      const ok = drawer === 'buildings' ? !!BUILDINGS[item!] : drawer === 'marketing' ? campaign.has(item!) : drawer === 'pistes' || drawer === 'paths' ? net.has(item!) : false;
      expect(ok, `${drawer}:${item}`).toBe(true);
    }
  });
  it('in a real winter game every advice Rudi shows has a target on the map or a panel', () => {
    const sim = createSim({ size: 64, seed: 61, now: () => 0, startSeason: 'winter' } as never);
    const bot = new Bot(sim, { content: 'all' });
    const bad: string[] = [];
    let enters = 0, prev = new Set<string>();
    for (let d = 0; d < 40; d++) {
      bot.daily();
      for (let h = 0; h < 24; h++) {
        sim.tick(10);
        const cur = new Set(sim.advisor.top().map((a) => a.id));
        for (const id of cur) if (!prev.has(id)) enters++;
        prev = cur;
        for (const a of sim.advisor.ranked()) {
          const t = a.target;
          if (!t && !a.panel) bad.push(`${a.id}: no target, no panel`);
          else if (t && (t.x < 0 || t.y < 0 || t.x >= sim.size || t.y >= sim.size)) bad.push(`${a.id}: off the map`);
        }
      }
    }
    expect([...new Set(bad)]).toEqual([]);
    expect(enters / 40, 'new messages on the card per day (was 2.8 before 0.12.1)').toBeLessThan(1.5);
  });
  it('every suggestion id is a real rule', () => {
    const ids = new Set(RULES.map((x) => x.id));
    for (const id of SUGGESTION_IDS) expect(ids.has(id), id).toBe(true);
  });
});
