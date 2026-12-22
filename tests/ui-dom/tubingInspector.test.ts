// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { el, registerComponents } from '../../src/ui';
import type { AttractionInfo } from '../../src/sim/attractions/Attraction';

registerComponents();
afterEach(() => { document.body.replaceChildren(); });
const info = (o: Partial<AttractionInfo> = {}): AttractionInfo => ({ id: 9, name: 'Snow Tubing Park', open: true, served: 40, revenue: 480, balked: 0, reneged: 0, nights: 0, queue: 0, users: 6, capacity: 18, price: 12, maxPrice: 30, billing: 'perUse', unitPrice: 12, staff: 2, staffRequired: 2, upkeepPerDay: 28, tubing: { playerClosed: false, ridersToday: 14, laps: 120, parks: 1 }, ...o } as AttractionInfo);
const rootOf = (e: HTMLElement): ShadowRoot => (e as unknown as { root: ShadowRoot }).root;

describe('Snow Tubing Park card (0.16.0)', () => {
  it('shows riders today, lifetime laps, the rule line, and a Closed switch that reports the new state', () => {
    const e = el('st-inspector'); document.body.append(e);
    const calls: Array<[number, boolean]> = [];
    (e as unknown as { bindAttraction(h: object): void }).bindAttraction({ setPrice() {}, adjustStaff() {}, setClosed: (id: number, c: boolean) => calls.push([id, c]) });
    e.show({ id: 9, type: 'tubingPark', active: true, refund: 4750, attraction: info() } as never);
    const root = rootOf(e);
    expect(root.textContent).toContain('Today: 14 riders');
    expect(root.textContent).toContain('120 laps');
    expect(root.textContent).toMatch(/storms, heavy snow, rain, fog, high wind and a thaw/);
    expect(root.textContent).not.toContain('share the same guests');
    const box = root.querySelector('input[data-opt=tubingClosed]') as HTMLInputElement;
    expect(box.checked).toBe(false);
    box.checked = true; box.dispatchEvent(new Event('change'));
    expect(calls).toEqual([[9, true]]);
  });
  it('a closed park says why (the closure reason) and several parks say they share guests', () => {
    const e = el('st-inspector'); document.body.append(e);
    e.show({ id: 9, type: 'tubingPark', active: true, refund: 4750, attraction: info({ open: false, reason: 'Closed: thaw', tubing: { playerClosed: false, ridersToday: 0, laps: 3, parks: 2 } }) } as never);
    const root = rootOf(e);
    expect(root.textContent).toContain('Closed: thaw');
    expect(root.textContent).toContain('2 parks share the same guests');
  });
});
