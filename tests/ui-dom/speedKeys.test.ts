// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { installSpeedDigitKeys, speedDigitAction, speedKeyAction } from '../../src/ui/shortcuts';

const press = (target: EventTarget, key: string, init: KeyboardEventInit = {}): void => { target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, composed: true, cancelable: true, ...init })); };
let off: (() => void) | null = null;
afterEach(() => { off?.(); off = null; document.body.innerHTML = ''; });

function setup(ctx = { modal: false, tool: 'select', drawerOwnsDigits: false }): number[] {
  const got: number[] = [];
  off = installSpeedDigitKeys(window, { setSpeed: (s) => got.push(s), ctx: () => ctx });
  return got;
}

describe('speed digit keys', () => {
  it('0 / 1 / 2 / 3 set pause / 1x / 3x / 10x', () => {
    const got = setup();
    for (const k of ['0', '1', '2', '3']) press(document.body, k);
    expect(got).toEqual([0, 1, 2, 3]);
  });
  it('the numpad works (NumLock on sends the digit as key, code NumpadN)', () => {
    const got = setup();
    for (const [k, c] of [['0', 'Numpad0'], ['1', 'Numpad1'], ['2', 'Numpad2'], ['3', 'Numpad3']] as const) press(document.body, k, { code: c });
    expect(got).toEqual([0, 1, 2, 3]);
  });
  it('4-9, modifiers and shift are ignored', () => {
    const got = setup();
    for (const k of '456789') press(document.body, k);
    press(document.body, '1', { ctrlKey: true }); press(document.body, '2', { metaKey: true }); press(document.body, '3', { altKey: true }); press(document.body, '1', { shiftKey: true });
    expect(got).toEqual([]);
  });
  it('ignored while typing in an input, a textarea or a contenteditable', () => {
    const got = setup();
    const inp = document.createElement('input'), ta = document.createElement('textarea'), ce = document.createElement('div');
    Object.defineProperty(ce, 'isContentEditable', { value: true });
    document.body.append(inp, ta, ce);
    press(inp, '1'); press(ta, '2'); press(ce, '3');
    expect(got).toEqual([]);
  });
  it('ignored inside a shadow-root input (retargeted event)', () => {
    const got = setup();
    const host = document.createElement('div'); document.body.append(host);
    const sr = host.attachShadow({ mode: 'open' }); const inp = document.createElement('input'); sr.append(inp);
    press(inp, '2');
    expect(got).toEqual([]);
  });
  it('ignored while a modal is open, and where digits are owned (Buildings drawer, terraform / plant / landscape tools)', () => {
    for (const ctx of [{ modal: true, tool: 'select', drawerOwnsDigits: false }, { modal: false, tool: 'select', drawerOwnsDigits: true }, ...['terraform', 'plant', 'landscape'].map((tool) => ({ modal: false, tool, drawerOwnsDigits: false }))]) {
      const got = setup(ctx); press(document.body, '1'); press(document.body, '0'); expect(got).toEqual([]); off?.(); off = null;
    }
  });
  it('works with other tools (lift, path, bulldoze) and the other time keys are unchanged', () => {
    const got = setup({ modal: false, tool: 'lift', drawerOwnsDigits: false });
    press(document.body, '3');
    expect(got).toEqual([3]);
    expect(speedDigitAction({ key: '5' }, { modal: false, tool: 'select', drawerOwnsDigits: false })).toBeNull();
    expect(speedKeyAction({ key: ' ' })).toBe('toggle');
  });
});
