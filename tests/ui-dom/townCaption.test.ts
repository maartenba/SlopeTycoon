// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';
import { mountTownCaption } from '../../src/ui/townCaption';

describe('title town caption', () => {
  it('shows the caption + Shuffle, Space / N / the button shuffle; focused controls keep their keys', () => {
    const onShuffle = vi.fn();
    const h = mountTownCaption(document, 'Alpine Village · seed 1234', onShuffle);
    expect(h.el.textContent).toContain('Alpine Village · seed 1234');
    expect(h.el.textContent).toContain('Space: next town');
    document.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'n', bubbles: true }));
    expect(onShuffle).toHaveBeenCalledTimes(2);
    const btn = document.createElement('button'); document.body.appendChild(btn);
    btn.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true })); // a focused button: Space belongs to it
    expect(onShuffle).toHaveBeenCalledTimes(2);
    (h.el.querySelector('button') as HTMLButtonElement).click();
    expect(onShuffle).toHaveBeenCalledTimes(3);
    h.setText('Cosy Hut Hamlet · seed 7');
    expect(h.el.textContent).toContain('Cosy Hut Hamlet');
    h.dispose(); btn.remove();
  });
  it('dispose removes the element and the key listener (no leaks across shuffles)', () => {
    const add = vi.spyOn(document, 'addEventListener'), rem = vi.spyOn(document, 'removeEventListener');
    for (let i = 0; i < 5; i++) { const fn = vi.fn(); const h = mountTownCaption(document, 'x', fn); h.dispose(); document.dispatchEvent(new KeyboardEvent('keydown', { key: ' ' })); expect(fn).not.toHaveBeenCalled(); }
    expect(document.querySelectorAll('.town-caption').length).toBe(0);
    expect(add.mock.calls.filter((c) => c[0] === 'keydown').length).toBe(rem.mock.calls.filter((c) => c[0] === 'keydown').length);
    add.mockRestore(); rem.mockRestore();
  });
});

import { modalStack } from '../../src/ui/modal';
describe('title town caption: never over a dialog / on touch', () => {
  it('hides while a modal is open and returns after', () => {
    const h = mountTownCaption(document, 'x', () => {});
    expect(h.el.style.display).toBe('flex');
    const e = { close() {}, trap: { containsFocus: () => false, cycle() {} } };
    modalStack.push(e);
    expect(h.el.style.display).toBe('none');
    modalStack.remove(e);
    expect(h.el.style.display).toBe('flex');
    h.dispose();
  });
  it('is hidden under data-touch', () => {
    document.documentElement.setAttribute('data-touch', '');
    const h = mountTownCaption(document, 'x', () => {});
    expect(h.el.style.display).toBe('none');
    h.dispose(); document.documentElement.removeAttribute('data-touch');
  });
});

import { registerComponents, el } from '../../src/ui';
describe('title town caption: the REAL New game dialog / touch detection (0.18.1)', () => {
  it('is hidden while the real New game dialog is open and returns when it closes', () => {
    registerComponents();
    const ng = el('st-new-game') as unknown as { open(): void; close(): void; isOpen: boolean; bind(a: unknown): void };
    document.body.append(ng as unknown as Node);
    ng.bind({ random: () => 0.5, start: () => {}, cancel: () => {} });
    const h = mountTownCaption(document, 'Alpine Village · seed 33 · Cloud Heights', () => {});
    expect(h.el.style.display).toBe('flex');
    ng.open();
    expect(ng.isOpen).toBe(true);
    expect(h.el.style.display).toBe('none');
    ng.close();
    expect(h.el.style.display).toBe('flex');
    h.dispose(); (ng as unknown as Element).remove();
  });
  it.each(['(pointer: coarse), (hover: none)'])('is hidden when matchMedia reports touch (%s)', (q) => {
    const orig = window.matchMedia;
    window.matchMedia = ((m: string) => ({ matches: m === q, media: m, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
    const h = mountTownCaption(document, 'x', () => {});
    expect(h.el.style.display).toBe('none');
    h.dispose(); window.matchMedia = orig;
  });
});
