import { SHEET_PANEL_CSS, sheetFor } from './StSheet';
import { StElement } from './StElement';
import { mapDifficultyCss } from '@/config/palette';

export interface PisteInspectorInfo {
  id: number; name: string; autoName: string;
  difficultyLabel: string; difficultyColor: string;
  lengthM: number; dropM: number; openLengthM: number; open: boolean;
  avgQuality: string | null; skiersToday: number; runsToday?: number; warnings: string[];
  highlighted: boolean;
  /** Run geometry (the selected piste is one run between junctions / lift stations). */
  avgSlopePct?: number; maxSlopePct?: number; loop?: boolean;
  closedByPlayer?: boolean; groomMode?: 'auto' | 'first' | 'skip';
  passesToday?: number; passesWeek?: number; groomedDaysAgo?: number | null;
  /** Race course (0.8.0): marked or not, can it be marked now, and the one line to show (the reason when it cannot). */
  course?: { on: boolean; can: boolean; text: string };
  /** Snow park (0.9.0): marked or not, can it be marked now, the one line to show (the reason / lock when it cannot), the shape 0..1. */
  park?: { on: boolean; can: boolean; text: string; shape: number };
  /** Floodlit (0.12.0, docs/night-skiing.md): on or off, can it be switched now, the one line (the reason / lock when it cannot), mast count and install cost. */
  lit?: { on: boolean; can: boolean; text: string; cost: number; masts: number };
}
export interface PisteInspectorApi {
  /** Commit a name (already trimmed/clamped by the component; empty = reset to the automatic name). */
  rename(name: string): void;
  highlight(on: boolean): void;
  /** Per-run controls (docs/runs.md). */
  setClosed?(closed: boolean): void;
  setGroom?(mode: 'auto' | 'first' | 'skip'): void;
  /** Mark / unmark the run as a race course (docs/race-course.md). */
  setCourse?(on: boolean): void;
  /** Mark / unmark the run as a snow park (docs/snow-park.md). */
  setPark?(on: boolean): void;
  /** Floodlight the run (docs/night-skiing.md). */
  setLit?(on: boolean): void;
}

export const PISTE_NAME_MAX = 24;
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<HTMLElementTagNameMap[K]> = {}): HTMLElementTagNameMap[K] => Object.assign(document.createElement(tag), props);

/** Piste inspector (select a piste tile): editable name, difficulty, length/drop/open length, quality, traffic, warnings, highlight toggle. */
export class StPisteInspector extends StElement {
  private api: PisteInspectorApi | null = null;
  private panel = document.createElement('div');
  protected css(): string {
    return ':host{position:absolute;right:8px;top:56px}.panel{flex-direction:column;align-items:stretch;min-width:230px;max-width:280px;display:none;gap:4px}'
      + '.row{display:flex;gap:6px;align-items:center}.row button{flex:1 1 0;min-width:0;white-space:normal;min-height:44px}.row:has(input){gap:6px}.small,.warn{padding-left:2px}.warn{color:#ff9a8a}.small{font-size:11px;opacity:.85}.dot{display:inline-block;width:12px;height:12px;border-radius:50%;border:1px solid #fff8}' + SHEET_PANEL_CSS;
  }
  constructor() {
    super();
    this.panel.className = 'panel';
    this.root.appendChild(sheetFor(this.panel, 'Piste', 'inspector-piste', 120));
  }
  bind(api: PisteInspectorApi): void { this.api = api; }
  /** True while the name input has focus (callers skip live refreshes so typing is not interrupted). */
  get busy(): boolean { return !!this.root.activeElement && this.panel.contains(this.root.activeElement); }

  show(i: PisteInspectorInfo | null): void {
    if (!i) { this.panel.style.display = 'none'; return; }
    this.panel.style.display = 'flex';
    const a = this.api;
    const line = (t: string, cls = ''): HTMLElement => el('div', { textContent: t, className: cls });
    const dot = el('span', { className: 'dot', title: i.difficultyLabel });
    dot.style.background = mapDifficultyCss(i.difficultyColor);
    const input = el('input', { type: 'text', value: i.name, maxLength: PISTE_NAME_MAX, title: 'Rename (Enter or leaving the field saves, empty = automatic name)', placeholder: i.autoName });
    input.style.cssText = 'font-weight:700;min-width:0;flex:1';
    let committed = i.name;
    const commit = (): void => {
      const v = input.value.replace(/\s+/g, ' ').trim().slice(0, PISTE_NAME_MAX);
      const next = v || i.autoName;
      if (next === committed) { input.value = next; return; }
      committed = next; input.value = next;
      a?.rename(v);
    };
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { commit(); input.blur(); } e.stopPropagation(); });
    input.addEventListener('change', commit);
    input.addEventListener('blur', commit);
    const head = el('div', { className: 'row' });
    head.append(dot, input);
    const kids: HTMLElement[] = [head];
    kids.push(line(`${i.difficultyLabel} run · ${i.open ? 'Open' : 'Closed'}`, i.open ? '' : 'warn'));
    kids.push(line(`Length ${i.lengthM.toLocaleString('en-US')} m · drop ${i.dropM.toLocaleString('en-US')} m`));
    if (i.avgSlopePct !== undefined) kids.push(line(`Slope avg ${Math.round(i.avgSlopePct)} % · max ${Math.round(i.maxSlopePct ?? 0)} %${i.loop ? ' · loop' : ''}`, 'small'));
    kids.push(line(`Open now: ${i.openLengthM.toLocaleString('en-US')} m`));
    kids.push(line(`Surface: ${i.avgQuality ?? 'n/a'} · busiest tile ${i.skiersToday} passes today · runs today: ${i.runsToday ?? 0}`, 'small'));
    if (i.passesToday !== undefined) kids.push(line(`Traffic: ${i.passesToday} passes today · ${i.passesWeek ?? 0} this week · groomed ${i.groomedDaysAgo === null || i.groomedDaysAgo === undefined ? 'never' : i.groomedDaysAgo === 0 ? 'today' : `${i.groomedDaysAgo} d ago`}`, 'small'));
    if (a?.setClosed) {
      const row = el('div', { className: 'row' });
      const tog = el('button', { type: 'button', className: 'run-toggle', textContent: i.closedByPlayer ? 'Open this run' : 'Close this run' });
            tog.style.minHeight = '44px';
      tog.addEventListener('click', () => a.setClosed?.(!i.closedByPlayer));
      row.append(tog);
      if (a.setGroom) {
        const modes: Array<['auto' | 'first' | 'skip', string]> = [['auto', 'Groom: auto'], ['first', 'Groom first'], ['skip', 'No grooming']];
        const g = el('button', { type: 'button', className: 'run-groom', textContent: modes.find((m) => m[0] === (i.groomMode ?? 'auto'))![1], title: 'Cycle grooming order for this run' });
                g.style.minHeight = '44px';
        g.addEventListener('click', () => a.setGroom?.(modes[(modes.findIndex((m) => m[0] === (i.groomMode ?? 'auto')) + 1) % modes.length]![0]));
        row.append(g);
      }
      kids.push(row);
    }
    if (i.course && a?.setCourse) {
      const row = el('div', { className: 'row' });
      const tog = el('button', { type: 'button', className: 'run-course', textContent: i.course.on ? 'Not a race course' : 'Make a race course', title: i.course.text });
      tog.dataset.role = 'run-course'; tog.style.minHeight = '44px'; tog.disabled = !i.course.can;
      tog.addEventListener('click', () => a.setCourse?.(!i.course!.on));
      row.append(tog);
      kids.push(row, line(i.course.text, i.course.can ? 'small' : 'warn'));
    }
    if (i.park && a?.setPark) {
      const row = el('div', { className: 'row' });
      const tog = el('button', { type: 'button', className: 'run-park', textContent: i.park.on ? 'Not a snow park' : 'Make a snow park', title: i.park.text });
      tog.dataset.role = 'run-park'; tog.style.minHeight = '44px'; tog.disabled = !i.park.can;
      tog.addEventListener('click', () => a.setPark?.(!i.park!.on));
      row.append(tog);
      kids.push(row, line(i.park.text, i.park.can ? 'small' : 'warn'));
      if (i.park.on) { const bar = el('div', { className: 'run-park-shape' }); bar.dataset.role = 'run-park-shape'; bar.style.cssText = `height:6px;border-radius:3px;background:linear-gradient(90deg,#2f9e6a ${Math.round(i.park.shape * 100)}%,#555 ${Math.round(i.park.shape * 100)}%);margin:2px 0 6px`; bar.title = `Shape ${Math.round(i.park.shape * 100)} %: a snowcat pass on the park restores it`; kids.push(bar); }
    }
    if (i.lit && a?.setLit) {
      const row = el('div', { className: 'row' });
      const tog = el('button', { type: 'button', className: 'run-lit', textContent: i.lit.on ? 'Switch the floodlights off' : `Floodlit: $${i.lit.cost.toLocaleString('en-US')}`, title: i.lit.text });
      tog.dataset.role = 'run-lit'; tog.style.minHeight = '44px'; tog.disabled = !i.lit.can;
      tog.addEventListener('click', () => a.setLit?.(!i.lit!.on));
      row.append(tog);
      kids.push(row, line(i.lit.text, i.lit.can ? 'small' : 'warn'));
    }
    for (const w of i.warnings) kids.push(line(`⚠ ${w}`, 'warn'));
    const hl = el('input', { type: 'checkbox', checked: i.highlighted });
    hl.addEventListener('change', () => a?.highlight(hl.checked));
    const hlL = el('label'); hlL.append(hl, ' Highlight on map');
    kids.push(hlL);
    this.panel.replaceChildren(...kids);
  }
}
