import type { TooltipData } from '../render/Overlays';

const COLORS = { error: '#ff8d8d', warn: '#ffc857', info: '#cfd8dc', ok: '#8be28b' } as const;

/**
 * Floating placement/terraform tooltip that follows the pointer: every blocking reason (red) with its hint, warnings (amber, non-blocking),
 * neutral notes. Plain DOM, pointer-events none, never a full-screen element. `Overlays.onTooltip` feeds it.
 */
export class GhostTip {
  readonly el: HTMLDivElement;

  constructor(parent: HTMLElement = document.body) {
    this.el = document.createElement('div');
    this.el.id = 'ghost-tip';
    this.el.setAttribute('role', 'status');
    this.el.style.cssText = 'position:fixed;left:0;top:0;display:none;max-width:340px;padding:6px 9px;border-radius:6px;background:rgba(18,24,32,.92);'
      + 'border:1px solid rgba(255,255,255,.18);font:12px/1.35 var(--font-ui);color:#e8eef2;pointer-events:none;z-index:30;box-shadow:0 2px 8px rgba(0,0,0,.4)';
    parent.appendChild(this.el);
  }

  show(t: TooltipData | null): void {
    if (!t || (!t.text && !t.lines?.length)) { this.el.style.display = 'none'; return; }
    this.el.replaceChildren();
    const lines = t.lines ?? [{ kind: t.blocked ? 'error' : 'info', text: t.text } as const];
    for (const l of lines) {
      // UI polish P2-19: the reason, its hint and the profile stats are separate short lines; the text is light, only the icon carries the red / amber
      let text = l.text, stats = '';
      const m = /\s*\[([^\]]+)\]\s*$/.exec(text);
      if (m) { stats = m[1]!; text = text.slice(0, m.index); }
      const parts = text.split(/(?<=[.!?])\s+(?=[A-Z])/).filter((x) => x.trim());
      parts.forEach((part, i) => {
        const d = document.createElement('div');
        if (i === 0 && (l.kind === 'error' || l.kind === 'warn')) {
          const ic = document.createElement('span'); ic.textContent = l.kind === 'error' ? '\u2716 ' : '\u26a0 '; ic.style.color = COLORS[l.kind]; ic.style.fontWeight = '800';
          d.append(ic, document.createTextNode(part)); d.style.color = '#f4f6f8'; d.style.fontWeight = '700';
        } else { d.textContent = part; d.style.color = l.kind === 'error' || l.kind === 'warn' ? '#cfd8dc' : COLORS[l.kind]; }
        this.el.appendChild(d);
      });
      if (stats) { const d = document.createElement('div'); d.textContent = stats; d.style.cssText = 'color:#9fb4cc;font-size:11px;margin-top:1px'; this.el.appendChild(d); }
    }
    this.el.style.display = 'block';
    const pad = 16, w = this.el.offsetWidth, h = this.el.offsetHeight;
    const x = Math.max(4, Math.min(window.innerWidth - w - 4, t.x + pad)), y = Math.max(4, Math.min(window.innerHeight - h - 4, t.y + pad));
    this.el.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`;
  }
}
