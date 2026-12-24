// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { GhostTip } from '../../src/ui/GhostTip';

describe('ghost tip (UI polish P2-19)', () => {
  it('splits the reason, the hint and the [profile stats] into separate lines', () => {
    const g = new GhostTip();
    g.show({ x: 10, y: 10, blocked: true, text: '', lines: [{ kind: 'error', text: 'T-Bar: Bottom station site occupied. No lift kind fits this exact line - try another spot. [50 m - drop 0 m - avg 0% / max 60%]' }] } as never);
    const rows = [...g.el.children].map((c) => c.textContent);
    expect(rows).toEqual(['\u2716 T-Bar: Bottom station site occupied.', 'No lift kind fits this exact line - try another spot.', '50 m - drop 0 m - avg 0% / max 60%']);
  });
});
