# UI kit

Everything below is shared by every `st-*` component through `BASE_CSS` (`src/ui/components/StElement.ts`: `KIT_CSS` + tokens), so a new component inherits the look for free. **Dev page: `/?uikit=1`** renders every control, the palette, typography and all logo variants (`?uikit=logo-full|logo-badge|logo-wordmark|logo-mark|logo-light` shows a single large logo).

![UI kit page](img/ui2-kit.webp)

## Tokens (`src/ui/tokens.ts`)

* spacing `--sp-1..5` = 4 / 6 / 8 / 12 / 16 px, radii `--r-sm/md/lg` = 4 / 6 / 10 px, font sizes `--fs-sm 11`, `--fs-md 12`, `--fs-lg 13`, `--fs-xl 16`, `--fs-title 20` (never below 11 px).
* fonts `--font-ui` (Nunito) and `--font-display` (Lilita One), see `docs/fonts.md`.
* colours `--c-panel`, `--c-border`, `--c-btn`, `--c-accent` (amber #e0a030), `--c-accent-text`, `--c-text`, `--c-muted`, `--c-good`, `--c-bad`, `--c-info`, `--c-field`, `--c-field-border`, `--c-ice`, `--c-danger`.
* dialog widths `--modal-sm` 420, `--modal-md` 640, `--modal-lg` 920.

## Controls

| Control | How | Notes |
|---|---|---|
| Buttons | `<button>` default (secondary), `.primary`, `.danger`, `.ghost`, `.active`, `.icon` | hover / active / `:disabled` / `:focus-visible` (amber 2 px ring) |
| **Dropdown** | `<st-select>` / `makeSelect(options, value, ariaLabel, onChange)` | button + themed listbox popup. API like a `<select>`: `value`, `options` / `setOptions(opts, value?)`, `disabled`, `selectedIndex`, `change` + `input` events (bubble, composed). Keyboard: Enter / Space / ↓ open, ↑↓ Home End move (disabled options skipped), Enter / Space pick, **Esc closes only the popup**, Tab closes, typeahead. ARIA: `button[aria-haspopup=listbox][aria-expanded]`, `ul[role=listbox]` > `li[role=option][aria-selected]`. Closes on outside click. The popup lives in the component's own shadow root with `position:fixed` from the trigger's rect (flips above when there is no room, self-corrects if an ancestor re-bases `fixed`), so it never gets clipped by a scrolling dialog or drawer. **No native `<select>` is used anywhere** (tests enforce it) |
| Text / number inputs | `<input type=text|number>` | dark field, tabular numerals for numbers |
| Checkbox / toggle | `<input type=checkbox>` / `class="toggle"` | custom box + check; toggle = switch |
| Slider | `<input type=range>` | track + round amber thumb (WebKit + Firefox) |
| Tabs | `.tabs` > `button.tab[.active]` | used by Save / Load |
| Tooltip | `data-tip="text"` on any element | styled tooltip (`title` keeps the native one for long text) |
| Keys | `<kbd>` | |
| Sections | `.section > h3`, `.field > label` | used by Settings / New game |
| Scrollbars | styled thin scrollbars everywhere | |

### Slider with steppers (Pricing)
One row, always `[−] [slider] [+]` (`.step` in `StPricing`: flex, no wrap, buttons `max(28px, var(--touch-min))` square, vertically centred, slider `flex:1; min-width:0`), so the stepper buttons never stack above / below the range input. The value label, demand gauge and reset / *free* controls are separate grid cells to the right and stay aligned; arrow keys and the range's own aria are unchanged, the buttons carry `aria-label` (*Lower / Raise <price>*). At <= 640 px the row becomes three lines (name + value + reset, the stepper row at full width, the gauge). Other sliders (Settings, lift inspector, Photo) have no steppers and keep a plain `label + range + value` row. Tests: `tests/ui-dom/marketing.test.ts` ("slider steppers"). Build card names break at `/` through `<wbr>` (`Lodge/` + `Restaurant`).

## Dialogs (`src/ui/modal.ts`, `StModal.ts`)

One frame for every dialog: header (icon, title in the display font, ✕), scrolling body, footer actions. Widths **sm 420 / md 640 / lg 920**, centred with flex (no transforms, so fixed popups inside work), dimmed backdrop.

* `Modal` (class): build it inside any component's shadow root (`new Modal(this.root, {title, icon, size, backdropClose, closable, beforeClose, onOpen, onClose})`, then fill `.body` / `.footer`; `open() / close() / toggle()`).
* `st-modal` + `showModal(parent, {...})` / `confirmDialog(parent, {...}): Promise<boolean>` for one-off dialogs (About-style info, confirms, bankrupt).
* `modalStack` (single global stack): z-order (each opened dialog gets a higher z-index, starting at 100), **Esc closes only the top entry** (dropdown popups are entries too), **Tab is trapped** in the top dialog, **focus returns** to the opener on close, backdrop click closes (disable with `backdropClose:false`).
* The main menu is a *screen*, not a dialog: it is z-index 30 and stays underneath (dimmed) while New game / Load / Settings / Help / About stack above it; closing returns to the menu. The pause menu is a dialog: Save / Load / Settings / Help open above it and Esc steps back to it.
* Closed dialogs render nothing (the `.layer` is `display:none`), so no full-screen element ever keeps pointer events (`tests/ui-dom/modal.test.ts`, `mainmenu.test.ts`).

| Dialog | Component | Opened from |
|---|---|---|
| New game | `st-new-game` (md) | menu → New game (always a fresh random seed) |
| Save / Load | `st-save-load` (lg, tabs Save · Load) | top bar **Save** (Ctrl+S), pause → Save game / Load game, menu → Save game / Load game |
| Settings | `st-settings` (md; Audio, Graphics, Gameplay, Accessibility) | menu, top bar ⚙, pause menu |
| Help & keys | `st-help` (lg) | menu, `?`, `H`, top bar, pause menu |
| About | in `st-main-menu` (sm) | menu → About |
| Pause | `st-pause-menu` (sm) | Esc |
| Confirm / bankrupt | `st-modal` | delete / overwrite / load confirms, bankruptcy |

## Logo (`src/ui/logo.ts`)

`logoSvg({variant: 'full'|'mark'|'badge'|'wordmark', theme: 'dark'|'light', height?})`: procedural inline SVG (peaks, sun, piste, lift cable + chair, outlined / shadowed wordmark in Lilita One). The compact **mark** has no text (safe for favicon / PWA icons) and shares `markGeometry` with `scripts/gen-icons.ts`. Used: full logo in the main menu, mark in About / boot splash (`index.html`) / favicon / PWA icons. Candidate sketches: `img/logo-*.png`.

## Drawers (card rail)

Buildings, Lifts, Pistes, Terrain, Landscape and View share one drawer layout in `StDock.ts`: a card rail (procedural SVG icons from `src/ui/dockIcons.ts`, key badges, cost hints, hover info cards, selected state) grouped in sections, and an optional side control column. Terrain: Sculpt cards plus target / brush / slope / live ghost cost and tiles. View: Camera / Modes / Overlays / Season cards. Keep new drawer content on this grid; on compact and touch layouts the rail scrolls sideways and the drawer tucks away (`docs/touch.md`).

## Bottom sheet (`st-sheet`, M7.5)
`<st-sheet label="..." key="..." peek-h="132">content</st-sheet>` (`src/ui/components/StSheet.ts`, `tests/ui-dom/sheet.test.ts`): a bottom sheet on phones (a side sheet on landscape phones) with `peek` / `half` / `full` snaps, a 44 px grabber, touch + pointer drag with fling and snap (`resolveSnap`), scroll chaining with its content, keyboard (arrows cycle, Home / End, Escape collapses), ARIA (`role=dialog`, `aria-expanded` on the handle), a snap remembered per `key` in `localStorage['slope.sheet.<key>']`, safe-area insets, no animation under reduced motion. Where `media` does not match (desktop, tablets) it is a pure passthrough (`display: contents`). It is a fixed layer inside its own shadow root and its host never takes pointer events. Wrap a panel with `sheetFor(panel, label, key, peekH, watch)` and append `SHEET_PANEL_CSS`. Details, breakpoints and the checklist for a new panel: `docs/mobile-ui.md`.

## UI polish pass (2026-12-24, `.weave/plans/ui-polish.md`)

A full audit of the screens (47 findings) and the fixes, batch by batch. What changed for the kit and for new UI:

- **No native dialogs.** `window.confirm / prompt / alert` are gone (bankruptcy, "leave without saving", save rename). Use `confirmDialog` (`StModal`) or a `showModal` with an input; a **required** field shows a `role=alert` notice and keeps the dialog open (save rename: `[data-role=required-note]`). `tests/ui/noNativeSelect.test.ts` greps `src/ui/components` and `src/main.ts` for native dialogs.
- **One tab style**: `button.tab` inside `.tabs` (Save / Load, Finance, Operations, Pricing, Photo, New game); min 30 px, 44 px on touch.
- **Phone sheets** can show a close button in the sheet's title row: `<st-sheet closable>` fires `sheet-close` (Finance, Operations, Pricing, Marketing, Rudi); the drawer's own header row is hidden in a bottom sheet, so no title / close row is wasted.
- **Right column** (`#right-col`) scrolls (`max-height: 100% - 148 px`) so a tall inspector never runs under the News button; News is 260 px like the cards. The town caption sits below `#ui` (z 21) and is hidden on touch.
- **Inspectors**: a closed reason is printed once, `Status: active · open` is one line, the rename field has a pencil, the automatic name as placeholder, a helper line and a `Saved` flash.
- Drawer rails keep a 30 px gutter for the scroll arrows (desktop), drawers are 97 % opaque, the lifts' bike badge sits top-left.
- Not changed on purpose: the tutorial bubble stays 214 px tall (a test pins it so the layout never jumps), `:focus-visible` already only rings keyboard focus (the harness screenshots show a ring because there was no pointer interaction).

### Desktop re-baseline (deliberate)

`npm run desktop:diff` pixels **changed on purpose** in this pass: the drawers are opaque, the News card is 260 px wide, the drawer rails have the arrow gutter, the tab style is shared, the Settings dialog is wide with one label / slider / value grid, the Help key column is a fixed grid, the lifts' bike badge moved. The diff was listed shot by shot, every diff confirmed as an intended fix, then the baseline re-taken once (`.weave/desktop/pol2-after`). The next phone / desktop work compares against that baseline.
