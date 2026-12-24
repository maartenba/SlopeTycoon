// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { el, registerComponents } from '../../src/ui';
import type { AttractionInfo } from '../../src/sim/attractions/Attraction';

registerComponents();
afterEach(() => { document.body.replaceChildren(); });
const info = (o: Partial<AttractionInfo> = {}): AttractionInfo => ({ id: 9, name: 'Alpine Farm', open: false, reason: 'Closed: snow cover at 1,250 m', served: 0, revenue: 0, balked: 0, reneged: 0, nights: 0, queue: 0, users: 0, capacity: 10, price: 5, maxPrice: 20, billing: 'perUse', unitPrice: 5, staff: 1, staffRequired: 1, upkeepPerDay: 20, ...o } as AttractionInfo);
const text = (e: HTMLElement): string => (e as unknown as { root: ShadowRoot }).root.textContent ?? '';
const count = (s: string, sub: string): number => s.split(sub).length - 1;

describe('building inspector: no repeated lines (UI polish P1-9, P3-7)', () => {
  it('a closed reason is printed once, not under Conditions and again in the attraction stats', () => {
    const e = el('st-inspector'); document.body.append(e);
    e.show({ id: 9, type: 'alpineFarm', active: true, refund: 100, conditions: { open: false, reason: 'Closed: snow cover at 1,250 m' }, attraction: info() } as never);
    expect(count(text(e), 'snow cover at 1,250 m')).toBe(1);
  });
  it('an active, open building has ONE status line (no separate Conditions / Open), one Price and one upkeep', () => {
    const e = el('st-inspector'); document.body.append(e);
    e.show({ id: 9, type: 'alpineFarm', active: true, refund: 100, conditions: { open: true }, attraction: info({ open: true, reason: undefined }) } as never);
    const t = text(e);
    expect(t).toContain('Status: active · open');
    expect(t).not.toContain('Conditions: open');
    expect(count(t, 'Price: ')).toBe(0); // the slider row shows the price
    expect(count(t, 'Upkeep')).toBe(1);
  });
  it('the rename field has a placeholder, a helper line and a Saved flash', () => {
    const e = el('st-inspector'); document.body.append(e);
    const calls: string[] = [];
    (e as unknown as { bindRename(fn: (id: number, n: string) => void): void }).bindRename((_id, n) => calls.push(n));
    e.show({ id: 3, type: 'cafe', name: 'My cafe', active: true, refund: 1 } as never);
    const root = (e as unknown as { root: ShadowRoot }).root;
    const inp = root.querySelector<HTMLInputElement>('[data-role=rename]')!;
    expect(inp.placeholder).not.toBe('');
    expect(root.querySelector('[data-role=rename-hint]')!.textContent).toContain('empty = automatic name');
    inp.value = 'New'; inp.dispatchEvent(new Event('change'));
    expect(calls).toEqual(['New']);
    expect(root.querySelector('[data-role=rename-hint]')!.textContent).toContain('Saved');
  });
});
