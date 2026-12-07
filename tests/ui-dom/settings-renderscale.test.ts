// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { AudioSettings } from '../../src/audio/AudioSettings';
import { RENDER_SCALES } from '../../src/render/renderScale';
import { el, registerComponents } from '../../src/ui';

registerComponents();
afterEach(() => { try { localStorage.clear(); } catch { /* none */ } document.body.replaceChildren(); });

describe('Settings > Graphics > Render scale', () => {
  const mount = (withRow: boolean) => {
    let v = '1x';
    const e = el('st-settings'); document.body.append(e);
    e.bind(new AudioSettings(null), { state: 'running', needsHint: false, onState: () => () => {} }, [], {
      quality: { get: () => 'med', set: () => {}, options: ['low', 'med', 'high'] },
      ...(withRow ? { renderScale: { get: () => v, set: (l: string) => { v = l; }, options: RENDER_SCALES } } : {}),
    });
    return { e, root: (e as unknown as { root: ShadowRoot }).root, get: () => v };
  };
  it('shows 1x / 1.5x / 2x, defaults to 1x and drives the setter', () => {
    const m = mount(true);
    const row = m.root.querySelector('section[data-section="graphics"] [data-row="renderScale"]')!;
    expect(row.querySelector('label')!.textContent).toBe('Render scale');
    const sel = row.querySelector('st-select') as unknown as { value: string; options: { value: string }[]; dispatchEvent(e: Event): boolean };
    expect(sel.options.map((o) => o.value)).toEqual(['1x', '1.5x', '2x']);
    expect(sel.value).toBe('1x');
    sel.value = '2x'; sel.dispatchEvent(new Event('change'));
    expect(m.get()).toBe('2x');
  });
  it('the row is absent when the host does not offer it (touch devices)', () => {
    expect(mount(false).root.querySelector('[data-row="renderScale"]')).toBeNull();
  });
});
