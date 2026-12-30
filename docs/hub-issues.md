# Hub component issues

Issues found in the hub (`@esa/ecology` components and `@esa/tokens` layout primitives) during spoke development. Reported to the design system team for upstream fixes.

---

## icon-registry

### No inverse of `expand` for a Collapse control

**Status:** Open — needs upstream change  
**Affects:** `cbf-expanded-view-bar` (the Collapse button of CBFish's expanded view — map-sow today)

**Problem:**  
CBFish's Expand / Collapse pair uses two-arrows-outward and two-arrows-inward glyphs (`SvgIcons.MakeExpand` / `MakeCollapse`). The hub registry has Lucide `expand` but not its inverse, so the spoke's Collapse button is text-only.

**Requested change:**  
Add Lucide `shrink` (the inverse of `expand`) to `ICON_PATHS` in `icon-registry.ts`; the spoke then passes `icon="shrink"` to the Collapse button.

---

## esa-alert-box

### `variant` uses `"danger"` instead of `"error"`

**Status:** Open — needs upstream change  
**Affects:** All usages of `<EsaAlertBox variant="...">` where an error state is needed

**Problem:**  
The `variant` prop is typed as `'info' | 'success' | 'warning' | 'danger'`. Spoke authors and app developers reach for `"error"` by instinct (consistent with HTML form validation semantics, ARIA roles, and common design system conventions like Material, Spectrum, and Carbon). The mismatch produces a TS error and forces an unintuitive rename at every callsite.

**Requested change:**  
Add `"error"` as an accepted variant (either as an alias mapping to the `danger` CSS modifier, or as a renamed canonical value). If the design token side already uses `danger`, an alias is the least-breaking path:

```ts
variant?: 'info' | 'success' | 'warning' | 'danger' | 'error';
// in render: normalize 'error' → 'danger' before building the class
```

---

## esa-app-bar

### No overflow / responsive handling — a dense bar clips on small viewports

**Status:** Open — needs upstream change. Worked around locally in `cbf-public-nav.astro`.
**Affects:** Any `<esa-app-bar>` that carries more inline items than fit the viewport width.

**Problem:**
`esa-app-bar`'s inner `.esa-app-bar__row` is a single-line flex row (`display: flex; align-items: center`) with `flex: none` start/end groups and no `flex-wrap`, `overflow`, or media queries — by design it's a pure layout primitive. The consequence is that a bar packed with real chrome (logo + several `esa-nav-dropdown`s + an end cluster, as in CBFish's two-tier nav) **clips off the right edge** below ~1024px: items overflow the viewport with no scroll, wrap, or collapse. Every spoke that composes a non-trivial bar must hand-roll its own responsive collapse, which defeats the "assemble legos" promise for the single most prominent piece of chrome.

**Requested change:**
Give `esa-app-bar` a built-in overflow strategy so spokes get graceful small-viewport behavior for free. Options, least- to most-opinionated:
1. A `reel`/scroll affordance hook (opt-in `overflow-x: auto` on the row) so content scrolls instead of clipping.
2. A `collapse` prop + breakpoint token (`--app-bar-collapse`) that, below the breakpoint, hides flagged groups and exposes a standard hamburger slot wired to `esa-side-dialog` — i.e. promote the pattern below into the lego.

**Local workaround (CBFish):**
`cbf-public-nav.astro` wraps the inline groups in `display: contents` `.cbf-nav-collapsible` gates and, below a 1024px breakpoint, folds them into an `esa-side-dialog` drawer opened by an `esa-icon-button` hamburger. It composes existing legos (`esa-side-dialog` + `esa-icon-button` + `esa-link-column`), but the breakpoint orchestration is bespoke per spoke — exactly what belongs upstream.

---

## esa-file-upload

### Never renders — private reactive state shadowed by native class fields

**Status:** Open — needs upstream change. Worked around locally in `cbf-baselines-upload.astro`.
**Affects:** Every `<esa-file-upload>` instance (dev mode: blank element; prod: renders once but never re-renders on drag/file-list changes).

**Problem:**
The component's internal state props (`_isDragging`, `_files`, `_error`) are declared as plain private class fields (`private _isDragging: boolean;`) instead of `declare`-only. Compiled with `useDefineForClassFields`, they become own instance properties that shadow the reactive accessors Lit installs on the prototype. Lit's dev build detects this and **rejects the first update** ("class-field-shadowing"), so the shadow root stays empty — the dropzone simply never appears. This is the exact trap the hub already fixed in `esa-snackbar-container` (see its header comment: "Reactive state must be `declare` + constructor-init … otherwise toasts never appeared. See lit.dev/msg/class-field-shadowing").

**Requested change:**
Apply the snackbar pattern to `esa-file-upload`'s three state fields (and audit other `.ts` legos for the same slip):

```ts
declare private _isDragging: boolean;  // was: private _isDragging: boolean;
```

**Local workaround (CBFish):**
`cbf-baselines-upload.astro`'s client script deletes the shadowing own properties on the instance (re-exposing the prototype accessors) and forces the missed first update via `performUpdate()`. Remove once the hub lands the `declare` fix.

---

## esa-combobox

### No free-entry mode — cannot accept a value that isn't in `options`

**Status:** Open — needs upstream change
**Affects:** Any field where the option list is a set of SUGGESTIONS rather than the complete set of legal values

**Problem:**
`mode` is typed `'autocomplete' | 'select'`, and both only ever emit a value that
came from `options` — `selectOption()` is the sole path to `emitValue()`, and
typing into the autocomplete input only filters. There is no "creatable" /
"free solo" / `allow-custom` mode, so the component cannot back a field where the
list is a helpful head-start but arbitrary entry is legitimate.

Found while building the LIB travel entry grid (`cbf-lib-cost-table.astro`). A
trip's destination drives which GSA per-diem rows its cost lines reference, which
makes a combobox the obvious reach — but the GSA schedule prices a few hundred
localities separately and covers every other place in the country with one
standard CONUS row. Constraining the field to listed localities would tell a
vendor they may only travel where GSA itemises, which inverts how per diem works.

**Workaround in the spoke:**
Fell back to `<esa-text-field>` plus a derived resolution line under it
("Separately listed — lines price at Portland, OR schedule rates." /
"Not separately listed — lines price at the Standard CONUS rate."). This turned
out to read better than the combobox would have, since it states the consequence
rather than hiding it behind a filtered list — but it means no suggestions, and
every spoke needing this pattern re-implements the resolution note.

**Requested change:**
Add an `allowCustom` boolean (or a third `mode`) that emits the typed string when
it matches no option, so the option list can act as suggestions. The existing
`_search` state already holds the text; it just never reaches `emitValue()`.

```ts
declare allowCustom: boolean;
// on Enter / blur with allowCustom && _search && no active option:
//   this._selected = [this._search]; this.emitValue();
```

---

### Click on already-focused input does not reopen dropdown (`autocomplete` mode)

**Status:** Workaround applied locally in ecology repo — pending upstream fix  
**Affects:** `mode="autocomplete"`, single-select, after a mouse selection

**Reproduction:**
1. Render an `<esa-combobox mode="autocomplete">` with options
2. Click an option to select it (closes dropdown, focus returns to input via `requestAnimationFrame`)
3. Immediately click the input field again
4. Dropdown does not reopen — must click away first, then click again

**Root cause:**  
After mouse-selection, `selectOption()` restores focus with `requestAnimationFrame(() => input.focus())`. The `focus` event fires `onInputFocus`, which opens the dropdown — but the existing `_suppressNextOpen` flag (added for the prior bug) correctly suppresses that. However, the input now has focus. When the user clicks it again, no `focus` event fires (the element already has focus), and there was no `@click` handler, so nothing opened the dropdown.

**Fix:**  
Add an `onInputClick` handler that calls `openDropdown()` when the panel is closed, and bind it to `@click` on the autocomplete input.

```ts
private onInputClick = (): void => {
  if (!this._open) this.openDropdown();
};
// in renderAutocomplete template:
// @click=${this.onInputClick}
```

---

### Mouse selection leaves dropdown open (`autocomplete` mode)

**Status:** Workaround applied locally in ecology repo — pending upstream fix  
**Affects:** `mode="autocomplete"`, single-select (not multi-select, not `mode="select"`)

**Reproduction:**
1. Render an `<esa-combobox mode="autocomplete">` with options
2. Type to filter, then click an option with the mouse
3. The dropdown closes briefly then immediately reopens

**Root cause:**  
`selectOption()` calls `requestAnimationFrame(() => input.focus())` to restore focus after selection. That focus event fires `onInputFocus`, which unconditionally calls `openDropdown()` — reopening the panel that was just closed.

**Fix:**  
Add a `_suppressNextOpen` flag. Set it to `true` before the `requestAnimationFrame` in `selectOption`. In `onInputFocus`, bail out early if the flag is set (then clear it).

```ts
// selectOption — autocomplete single-select branch
this._suppressNextOpen = true;
requestAnimationFrame(() => (this.renderRoot.querySelector('.input') as HTMLInputElement | null)?.focus());

// onInputFocus
private onInputFocus = (): void => {
  if (this._suppressNextOpen) { this._suppressNextOpen = false; return; }
  if (!this._open) this.openDropdown();
};
```

---

### Lit class-field shadowing — component renders with empty shadow root

**Status:** Workaround applied locally in ecology repo — pending upstream fix  
**Affects:** All usages of `<esa-combobox>` at all viewport sizes

**Reproduction:**
1. Render any `<esa-combobox>` with options
2. Component mounts but shadow root is empty — no label, no trigger, no dropdown
3. Browser console warns: _"The following properties on element esa-combobox will not trigger updates as expected because they are set using class fields: `_search`, `_selected`, `_open`, `_active`."_

**Root cause:**  
`esa-combobox.ts` declares `_search`, `_selected`, `_open`, and `_active` in both the Lit `static properties` block (registering reactive accessors on the prototype) and as bare TypeScript class fields without the `declare` keyword. TypeScript/esbuild compiles bare class fields to `__publicField()` constructor calls, which run after `super()` and overwrite the Lit reactive accessor getters with plain `undefined` values. Lit's reactive system is broken for those properties and `render()` is never called.

**Fix:**  
Add the `declare` keyword to the four private class field declarations so TypeScript emits no constructor code for them — leaving Lit's prototype accessors intact.

```ts
// before (broken)
private _search: string;
private _selected: string[];
private _open: boolean;
private _active: number;

// after
private declare _search: string;
private declare _selected: string[];
private declare _open: boolean;
private declare _active: number;
```

**Upstream request:**  
Apply the same `declare` pattern to any other private reactive state properties that are declared as class fields without `declare` in any `esa-*` Lit component. The Lit documentation explicitly covers this: https://lit.dev/docs/components/properties/#avoiding-issues-with-class-fields

---

## layout primitives (`@esa/tokens/src/layouts.css`)

### `.cluster` defaults to `align-items: center` — rarely the desired behavior

**Status:** Open — needs upstream change. Worked around locally with a `--align: flex-start` override in `cbf-vendor-financial-outlook.astro`.
**Affects:** Every `.cluster` usage that holds items of differing heights — stat groups, label + value rows, anything that should align to the top or baseline.

**Problem:**
`.cluster` sets `--align: center`, applied via `align-items: var(--align)`. Centering is a poor default for a row-of-items primitive: when children differ in height (e.g. an `esa-stat` with a sub-label sitting next to one without), center alignment floats the shorter items to the vertical middle, breaking the top edge the eye expects. Authors must override `--align` on essentially every non-trivial cluster, which signals the default is wrong. There is no common case where center is the obvious right choice for a wrapping row of content blocks.

**Requested change:**
Change the `.cluster` default to `--align: flex-start` (top-align) — the least-surprising baseline for a wrapping row. Authors who genuinely want centering can opt in with `--align: center`. (`baseline` is also a reasonable default candidate for text-led clusters.)

```css
/* @esa/tokens/src/layouts.css */
.cluster {
  --gap: var(--spacing-300, 0.75rem);
  --align: flex-start; /* was: center */
  --justify: flex-start;
  /* … */
}
```

**Local workaround:**
Override the custom property in scoped component CSS rather than touching the hub file:

```css
.cbf-vendor-financial-outlook__stats {
  --align: flex-start; /* override .cluster's center default */
}
```

---

## `.stack` / `.cluster` / `.grid` primitives override the `[hidden]` attribute

**Component:** `@esa/tokens/src/layouts.css` (layout primitives)

**Problem:**
`.stack`/`.cluster` set `display: flex` and `.grid` sets `display: grid` unconditionally. Author `display` declarations beat the UA stylesheet's `[hidden] { display: none }` (author styles win over UA styles regardless of specificity), so a `<div class="stack" hidden>`, `<div class="cluster" hidden>`, or `<div class="grid" hidden>` STILL RENDERS. Any pattern that toggles a primitive group via the `hidden` attribute (the idiomatic way to show/hide in plain DOM) silently breaks: every "hidden" group is visible at once.

Hit twice so far:
- `cbf-invoice-review-queue` — the Approve-confirm and Return-comment decision sub-states (both `.stack`/`.cluster` + `hidden`) rendered on top of the default Approve/Return row.
- `cbf-vendor-dashboard-invoices` — the Grid ⇄ Cards view toggle: the card container is `<div class="... grid" hidden>`, so the cards leaked into the Grid (table) view because `.grid`'s `display: grid` defeated `hidden`.

**Requested change:**
Guard the display rule so the `[hidden]` attribute keeps working:

```css
/* @esa/tokens/src/layouts.css */
.stack:not([hidden])   { display: flex; }
.cluster:not([hidden]) { display: flex; }
/* (same for .repel/.grid/.switcher/.sidebar — any primitive that sets display) */
```

**Local workaround:**
Force `[hidden]` to win in scoped component CSS — either within the affected container, or with an attribute+class selector that out-specifies the primitive:

```css
/* container scope (cbf-invoice-review-queue) */
.cbf-review-actions [hidden] { display: none !important; }

/* attribute + class out-specifies .grid (cbf-vendor-dashboard-invoices) */
.cbf-vendor-dashboard-invoices__cards[hidden] { display: none; }
```

---

## esa-confirm-dialog

### Backdrop/Esc dismiss is indistinguishable from the explicit Cancel button

**Status:** Patched upstream (2026-06-29, user-approved hub edit). Backward-compatible.
**Affects:** Any consumer that proceeds with a flow on the `resolved` event — a backdrop click or Esc was treated as an answer, not an abort.

**Problem:**
Backdrop click (`@click=${this.cancel}`) and Esc both called `cancel()` → `resolve(false)`, emitting the same `cancel` + `resolved { confirmed: false }` as the explicit "Cancel" button. A consumer cannot tell "the user clicked Cancel" from "the user dismissed the dialog without deciding". In `cbf-invoice` the final-invoice prompt advanced the wizard to Review on a backdrop click, when an outside click should cancel/abort the process and leave the user where they were.

**Change made:**
`resolve(confirmed, dismissed = false)` now carries a `dismissed` flag; backdrop/Esc route through a new `dismiss()` method (`resolve(false, true)`) that also fires a `dismiss` event. The explicit Cancel button is unchanged (`dismissed: false`). Fully additive — existing `confirmed`-only consumers keep working.

```ts
dismiss = (): void => this.resolve(false, true);
// resolved.detail is now { confirmed, dismissed }
```

**Spoke usage:** the `resolved` handler returns early when `e.detail.dismissed` is true, so a dismiss neither marks the decision nor advances the step.

### No close (X) button — only confirm/cancel + backdrop/Esc

**Status:** Patched upstream (2026-06-29, user-approved hub edit). Backward-compatible.
**Affects:** Any confirm dialog where the user expects a standard top-right X to dismiss.

**Problem:**
`esa-confirm-dialog` rendered only the footer confirm/cancel buttons; there was no X affordance, so the only non-answer exits were the backdrop and Esc (both invisible affordances).

**Change made:**
Added a `show-close-button` boolean prop (**default `true`**) that renders a top-right X. The X routes through `dismiss()` (same as backdrop/Esc — an abort, `dismissed: true`), not `cancel()`. Set `show-close-button="false"` to opt out.

---

## esa-snackbar-container

### Toasts never render — reactive `snackbars` state shadowed by a class field

**Status:** Patched upstream (2026-06-29, user-approved hub edit).
**Affects:** Every `container.show()/.success()/.info()/…` call — the toast was added to internal state but never rendered.

**Problem:**
`snackbars` is declared reactive (`static properties = { snackbars: { state: true } }`) but was initialized with a class-field initializer (`private snackbars: SnackbarEntry[] = []`). Under `useDefineForClassFields`, the field overwrites Lit's generated accessor, so `this.snackbars = [...]` writes a plain property and never triggers a re-render. Lit logs the `class-field-shadowing` warning. Net effect: `.success()` returns an id, but no `<esa-snackbar-item>` ever appears.

**Change made:**
Switched to the same pattern every other esa-* component uses — `declare private snackbars: SnackbarEntry[]` + initialize in the constructor (`this.snackbars = []`). Reactivity restored; toasts render and auto-dismiss.

---

## esa-dialog / esa-confirm-dialog — mobile bottom-sheet

### Centered dialogs on small viewports read better as bottom sheets

**Status:** Added upstream (2026-06-30, user-approved hub edit). Additive, mobile-only.
**Affects:** All modal dialogs on narrow viewports.

**Change made:**
Added a `@media (max-width: 600px)` rule to both `esa-dialog` and `esa-confirm-dialog`: the panel aligns to the bottom (`align-items: flex-end`), the surface goes full-width with only the top corners rounded, and it slides up on open (`translateY(100%) → 0`). Desktop (>600px) is unchanged — still centered.

---

## `@esa/tokens` — semantic color ramps

### `--color-*-strong` (step 11) doesn't follow when a theme overrides the base ramp — silent color drift on outline buttons

**Status:** Open — needs upstream change. Worked around locally in `theme-cb-fish.css`.
**Affects:** Any theme that re-points a semantic color ramp (`--color-secondary`, and by the same mechanism `--color-primary`, `-success`, etc.) without also overriding every derived step. Surfaces as wrong text color on `esa-button appearance="outline"/"dashed"`, `esa-pill`, and anything else reading a `-strong`/`-subtle`/`-border` step.

**Problem:**
`esa-button color="secondary"` sets its outline **text** color to `--_accent-text: var(--color-secondary-strong)` (step 11 of the ramp). The spoke theme re-pointed the secondary ramp to blue by overriding only `--color-secondary` and `--color-secondary-hover` — the obvious two. But `--color-secondary-strong` was left at the hub default (`var(--color-grass-11)`, GREEN). Result: secondary outline buttons rendered a **blue border with green text**, and the same green leaked into every secondary outline/dashed button in the spoke (drawer Download-all / Previous / Next, wizard Save-as-draft / Edit). The `tokens.css` comment does warn ("Step 11 = colored text on outline buttons. Override in your theme when changing the secondary ramp."), but a comment inside a token file is an easy-to-miss contract for the single most common theming action (re-skinning a brand color), and the failure is silent — no error, just an off-brand color that only shows on one appearance of one component.

**Requested change:**
Make the derived steps follow the base by default so overriding `--color-secondary` cascades, e.g. derive step 11 from the base ramp rather than pinning it to a foreign primitive ramp:

```css
/* @esa/tokens — instead of: --color-secondary-strong: var(--color-grass-11); */
--color-secondary-strong: color-mix(in oklch, var(--color-secondary) 72%, black);
/* (same treatment for -subtle/-border/-hover across primary/secondary/success/… ) */
```

Themes that want a hand-tuned step 11 can still override it explicitly; the point is that the *default* should track the base color, not a foreign primitive ramp. At minimum, ship a theming checklist enumerating every derived step a ramp override must also set.

**Local workaround (CBFish):**
Added the missing step to the theme block:

```css
/* theme-cb-fish.css */
--color-secondary-strong: #1c4a76; /* step 11 — else the hub's grass-11 (green) leaks onto secondary outline button text */
```

## esa-tab-layout — tab strip has no overflow handling

**Found:** 2026-07-13, building the CBFish "My Work" console (`/my-work`, three tabs with badges via the `tabs` array).

**Issue:** The shadow tablist lays tabs out on one line with no `overflow-x` handling. Three tabs with badges (`My Tasks ●9 / My Invoices ●1 overdue / My Portfolio ●3`) measure ~511px; at a 380px viewport the strip overflows the host with `overflow-x: visible` — the tail tabs are simply clipped/unreachable by pointer (keyboard arrows still reach them). Same genre as the esa-app-bar overflow entry above: the lego assumes it always fits.

**Requested change:** give the tablist `overflow-x: auto` (scrollbar-width: none) so the strip pans on narrow viewports, and/or expose a part/`--tab-layout-*` hook so themes can opt into a compact mode. An `activeIndex` change should also scroll the active tab into view.

**Local workaround (CBFish):** none applied yet — the console is desktop-first and the strip fits ≥~520px; below that the trailing tab clips. If mobile becomes a requirement, drop `size="lg"` → `"md"` under a container query in `cbf-mywork-tabs` (buys ~60px) or shorten labels.

## esa-radio-group — no `disabled` on the GROUP (only per-option)

**Found:** 2026-08-05, building the COR review lens on `/lib-entry` (the indirect-rate
drawer has to be inspectable but not editable when a reviewer opens it).

**Issue:** `esa-radio-group`'s reactive properties are `options`, `label`, `size`,
`orientation`, `value` — there is no `disabled`. Every other form lego in the catalog
(esa-text-field, esa-textarea, esa-select, esa-checkbox, esa-date-picker,
esa-button-toggle) reflects a `disabled` boolean, so a screen that has to put a whole
form into a read-only state can disable all of them EXCEPT the radio group. Per-option
`disabled` exists (the LIB screen already uses it to render "Dual rate" as visibly
out of scope), but disabling every option one by one is not the same thing: the group
still takes focus and still reads as interactive.

**Requested change:** add `disabled: { type: Boolean, reflect: true }` to
`esa-radio-group`, matching the other form-associated legos — host `[disabled]`
styling, `aria-disabled` on the radiogroup, and no roving tabindex when set.

**Local workaround (CBFish):** none needed by luck rather than design — the only
option the group offers in the reviewer's lens is the one already selected, so a COR
cannot actually change anything. Any future read-only surface with a real multi-option
radio group would need a bespoke overlay.

## esa-text-field — no accessible name without a VISIBLE label

**Found:** 2026-08-06, building the COR's edit mode on `/invoice-review/<number>` (the
invoice's line-item ledger becomes editable in place).

**Issue:** `esa-text-field` renders its `<input id="input">` inside shadow DOM, and the
only thing that names it is the `label` property — which also renders a visible
`<label>` above the control. There is no `aria-label` / `aria-labelledby` /
`hide-label` passthrough, and the input is not exposed as a part, so a caller cannot
reach it from outside. An `aria-label` set on the HOST does not name the shadow input.

The consequence: any dense editing surface where the column/row heading already names
the field — a table of line items, an inline grid editor, a compact filter bar — must
choose between an unlabelled (inaccessible) input and repeating the heading above
every single control. Same shape applies to `esa-textarea`.

**Requested change:** either (a) forward `aria-label` / `aria-labelledby` from the host
onto the inner input, or (b) add a `hide-label` boolean that keeps `label` as the
accessible name while visually hiding the `<label>` (the usual visually-hidden
treatment). (b) is preferable — it keeps one naming API and can't be forgotten.

**Local workaround (CBFish), two places:**

1. *Line items* — the ledger does NOT put inputs in its paper columns. A line's pencil
   opens `cbf-line-editor` in the row beneath it: one `<fieldset>` per line with three
   fully-labelled `esa-text-field`s. Arguably the better editing surface anyway (a
   four-column paper bill is for reading, not correcting), so not a compromise here —
   but it was forced, not chosen.
2. *Panel field rows* — `cbf-invoice-field` is a `<dt>`/`<dd>` row whose `<dt>` already
   names the field, so an input labelled the same way would print the word twice in a
   24rem panel. Worked around by RE-POINTING THE COMPONENT'S OWN LABEL TOKENS on the
   host — `--form-label-font-size: 0; --form-label-gap: 0` — which collapses the
   `<label>` to a zero-height box while leaving it in the DOM, so `label` still
   supplies the accessible name. Line-heights in `@esa/tokens` are unitless ratios, so
   a zero font-size genuinely collapses the box.

   This is the closest thing to `hide-label` that today's API allows, and it only
   works by accident of those three tokens existing. It is NOT the visually-hidden
   clip-rect treatment a real `hide-label` would use, and any future change to how
   `.label` is sized would silently un-hide it. Please add the boolean.

---

## esa-progress-bar — no segmented mode, and no way to move the value after render

**Found:** 2026-08-06, building the contract draw-down meter on `/invoice-review/<number>`.

**Issue:** two gaps, both hit by the same feature.

1. **Single segment only.** The bar renders one `__fill`. A draw-down meter has to show
   two shares of the same whole — what a contract has already paid out, and what the
   invoice under review would add on top if it is approved — so the COR sees where the
   award *lands*, not only where it stood before they arrived. There is no `segments`
   API, no stacked mode, and nothing else in the catalog does it either.
2. **The value is a build-time snapshot.** `value` is baked into an inline
   `style="width: N%"` during SSR. A page whose figure the user can EDIT (here: the
   invoice amount, which the COR can correct in place) has no supported way to move
   the bar afterwards. The only lever is writing into `.esa-progress-bar__fill`'s
   inline style from outside — reaching into another component's internals, which the
   token discipline rules out.

**Requested change:** accept an array of segments (value + variant per segment), and
reflect `value` as an observed attribute so a host can update it. Either alone would
have been enough to keep this on the lego; both together are what forced it off.

**A third, smaller thing:** the header font size is hard-coded to a private
`--_progress-font-size` (13px at `md`, 11px at `sm`) with no public token, and
`showHeader` is driven by `label`/`showValue` — so a caller cannot have an accessible
name without also rendering a visible header. 13px sits under the 14px label floor in
the design principles, and there is no supported way to raise it.

**Local workaround (CBFish):** `cbf-review-meter` in `cbf-invoice-processor.astro` —
two token-driven spans in a track, widths written by the same `populate()` that fills
every other figure on the panel, marked with `bcn-lego-checked:` and the reasoning
above. It is ~20 lines and does not restyle the lego; it replaces it. If the segmented
API lands, this should go back to `esa-progress-bar`.

---

## Semantic color ramps — the step-9 "solid fill" token reads as the obvious choice for text

**Found:** 2026-08-06 (twice — `--color-warning` on issue icons, then `--color-success`
on the copy-confirm state).

**Issue:** not a bug, a naming trap worth recording. `--color-success` / `--color-warning`
/ `--color-danger` are the **step 9 solid-fill** values (`#22c55e`, `#f59e0b`,
`#ef4444`) — meant to sit *behind* white text, as a bar fill or a badge background.
The unsuffixed name reads like "the success color", so it keeps getting reached for
when painting a glyph or a label, where it lands around 2:1 contrast. The accessible
text step is the `-strong` suffix (`#15803d`, `#b45309`, `#b91c1c`).

**Would help:** either an explicit `-fill` alias for step 9, so both roles are named
and neither is the default, or a note in the token docs. Nothing to fix in code.

**Local rule, now applied throughout `src/components/invoice-review/`:** glyphs and
label text take `-strong`; bar fills and badge surfaces take the unsuffixed token; the
`-subtle` / `-strong` pair is set together on a container so children inherit both.

---

## icon registry — no `grip-vertical` (or any drag-handle glyph)

**Found:** 2026-08-10, building row reordering for the LIB entry surfaces
(`src/lib/row-reorder.ts` + `cbf-drag-handle.astro`).

**Issue:** `node_modules/@esa/ecology/src/components/icon-registry.ts` registers 50
Lucide icons and none of them is a drag handle. The nearest is `menu` (☰, three
horizontal rules), which is what `cbf-drag-handle.astro` ships — it reads acceptably
but it is the *navigation* glyph, and using it as a grab affordance means a page can
end up with the same mark meaning "open the menu" in the app bar and "pick this row
up" in a table.

**Would help:** register `grip-vertical` (the two-column dot grid, the near-universal
drag-handle mark) and `grip-horizontal`. Both are already in Lucide, so this is a
registry entry, not a new asset.

**Adjacent, larger gap:** there is no sortable / reorderable-list lego at all, so the
gesture itself is a spoke-local module (`src/lib/row-reorder.ts` — pointer + keyboard,
with a group-on-drop zone). If reordering shows up in a second spoke, that module is
the promotion candidate, not a second copy of it.

---

## esa-collapsible — the summary takes a `title` STRING, so it cannot carry a value

**Found:** 2026-08-11, folding the work-element split away on the LIB wizard's line
cards (`src/components/lib-entry-wizard/cbf-libw-line-form.astro`).

**Issue:** `title` is a plain `string` prop and the summary renders
`{icon}{title}` with a caret pushed right by `margin-left: auto`. There is no slot
in the summary row, so a disclosure whose whole point is to hide a VALUE has
nowhere to put that value: the collapsed row can only say what the section is
called, never what it currently holds. Every consumer that needs "Work-element
allocation … 100%" on the caret row has the same two bad options — paint the
lego's internal `.esa-collapsible__title` textContent (loses the two-tone: the
label and the value have to be one string), or drop a second line underneath and
accept a heading row with a long empty gap out to the chevron.

This is the disclosure's most common job in a form: a summary row is a value
read-out with a caret. `<details>` markup supports it natively — the limitation is
the `.astro` API, not the element.

**Would help:** a named summary slot alongside the prop, so the row can carry
painted content and the caret still trails it:

```astro
<summary class="esa-collapsible__summary">
  {icon && <EsaIcon name={icon} paths={iconPaths} size="sm" />}
  <span class="esa-collapsible__title">{title}</span>
  <slot name="summary" />   <!-- value / badge / count, before the caret -->
</summary>
```

A `value` string prop would cover the simple case, but the slot is what lets a
consumer put an `esa-badge`, a count, or a painted `data-*` span up there.

**Local shape (CBFish):** the wizard keeps the static title in the lego and paints
the read-out on its own quiet line below the disclosure —
`Allocated 100%  A. 119 60% · B. 157 40%` — with the separating rule suppressed
while folded (`[data-alloc-list]:has(details[open]) + …`) so a collapsed card does
not grow a hairline under a heading. Collapse to one row once the slot lands.

---

## Hub tooling — `doctor.mjs` / `migrations.json`

### `mode="autocomplete"` is counted as a deprecated prop, but the hub asks you to write it

**Status:** Open — needs upstream change. No local workaround; the 5 call sites are correct as written.
**Affects:** `npm run doctor` in any spoke that took the `esa-combobox` default-flip guidance.

**Problem:**
`combobox-mode-select-to-select` lists `mode` in `deprecatedProps`, so `doctor.mjs`
counts every `mode="…"` on an `esa-combobox` as a deprecated use. But
`esa-combobox.ts:224` says the opposite for one value: after `mode` flipped its
default from `select` to `autocomplete` on 2026-08-15, "writing `mode="autocomplete"`
is both the confirmation and the way to silence this" runtime warning. A spoke that
followed that instruction — this one, at 5 sites — now fails the doctor check for
doing what the component told it to do, and the only way to clear the warning is to
re-introduce the console warning the attribute exists to suppress.

**Requested change:**
Scope the deprecation to the value, not the prop: flag `mode="select"` and
`triggerStyle`, and treat `mode="autocomplete"` as current. If `deprecatedProps`
cannot express a value predicate, a `deprecatedPropValues` map keyed
`{ mode: ['select'] }` would cover it, and `renameProp` already parses the
attribute value it would need.

---

### `esa-app-bar`'s `class` prop still documents a hook removed in `app-bar-hooks-removed`

**Status:** Open — docs-only, but it is the first thing a spoke author reads.
**Affects:** Anyone re-skinning a bar per instance.

**Problem:**
`esa-app-bar.astro:46` documents the `class` prop as "Extra class on the root — e.g.
to set `--app-bar-gap` per instance." `--app-bar-gap` was removed on 2026-08-16 by
`app-bar-hooks-removed`, and the same file's `<style>` block now says the replacement
is private on purpose: "These are `--_` prefixed for a reason: there is no public knob
behind them any more … Density belongs in a variant, not a per-instance override."
So the prop doc points at the exact override the style block forbids. A spoke follows
the doc, the declaration silently does nothing, and nothing reports it.

**Requested change:**
Reword the prop doc to drop the example, and — since the style block names the
intended replacement — consider shipping the `density` variant it alludes to.
This spoke wanted two different gaps (40px on the admin tray, 64px on the header)
and one tighter `padding-block` on short viewports for the map page; that is the
concrete demand for such a variant.

---

### `doctor` fails on `--sidebar-width` even when `migrations.json` says to keep it

**Status:** Open — needs upstream change. Nothing to fix locally; all 5 sites are correct.
**Affects:** `npm run doctor` in any spoke using the `.sidebar` layout primitive.

**Problem:**
`sidebar-width-to-sidenav-width` retired the *semantic* `--sidebar-width`, and its own
row leads with the instruction: "If your declaration sits on an element that carries
the `.sidebar` LAYOUT PRIMITIVE class, KEEP IT EXACTLY AS IT IS — layouts.css still
reads `--sidebar-width` and your override still works. Deleting it as inert is the one
wrong move." This spoke has 5 such declarations, every one on an element carrying
`.sidebar` and paired with `--sidebar-content-min`.

`doctor.mjs` matches token rows by whole name with no scope, so it reports all 5 as
REMOVED names read, and the check hard-FAILs. Following the migration correctly and
failing the gate are the same state, which trains a reader to ignore a red line —
the exact failure mode the `removed:true` rows exist to prevent.

**Requested change:**
Teach the scan the distinction the row already documents. Either (a) skip a
`--sidebar-width` declaration whose rule also declares `--sidebar-content-min` (the
primitive always ships the pair), or (b) let a migration row carry an
`ambiguous: true` flag that downgrades it from FAIL to an informational line naming
the call sites, since the row itself says a human must decide.

---

### Nothing detects a stale sibling hub checkout — the same spoke renders opposite-correctly on two machines

**Status:** Open — needs upstream change. Local damage resolved: spoke PRs #41/#43
(2026-09-09) partially reverted the `1bd8bce` token migration, and PR #44 (2026-09-10)
reverted both after re-verifying against a current hub (`7700af9`) — including the
`theme-cb-fish.css` alias fork that would have become self-referential on the next
codemod run. The tooling gap itself remains; see below.
**Affects:** Every spoke, on every machine, via the `file:` symlink to the sibling
`ecology` checkout — worst during a vocabulary flip like the 2026-08-13/16
property-first rename.

**Problem:**
A spoke migrated with `migrate-tokens.mjs` is correct only against a hub checkout at
or after the migration rows it applied — but the `file:` symlink means "the hub" is
whatever commit each developer last pulled, and **no tool compares the two**.

Concretely, in this spoke: `1bd8bce` (2026-08-19) applied the codemod against a
current hub, where the components genuinely read the new names (`esa-app-bar` reads
`--color-background-brand`, `esa-range-slider` reads `--color-content-default` /
`--color-border-default` / `--color-background-brand`, `esa-button` has
`variant="chrome"` + `iconRight`). A teammate whose ecology checkout predated
2026-08-13 then saw **real** regressions on their machine — the pre-flip components
there still read `--color-primary` / `--color-text-primary` / `--form-bg`, so every
migrated override was unset and each component fell to its literal fallback
(`esa-app-bar`'s is `#46a758`: the "green nav"), and pre-fold `esa-button` silently
ignored `variant="chrome"` / `iconRight` (the "pill buttons, no chevrons").

The resulting fix PRs (#41, #43) diagnosed the codemod as buggy — "renamed to
invented names that don't exist in the hub" — and restored the pre-migration names.
Both statements are true on the stale hub and false on a current one. The map-sow
overrides (#43) **replaced** the new names, so they are inert against a current hub
and those panels re-break on any machine that has pulled; the theme additions (#41)
merely duplicate the hub's own deprecated-alias layer. Two machines, opposite
correct answers, and no error output on either names the actual variable: the hub
commit under the symlink.

**Requested change:**
Make the skew loud and named. Either or both:
1. **Stamp the vocabulary.** `migrate-tokens.mjs --write` records the newest
   migration `since` date it applied (e.g. `.esa-migrated`, or a field in
   `package.json`). `doctor.mjs` compares that stamp against the linked hub's
   `migrations.json` and its declared tokens, and FAILs with the actual instruction —
   "this spoke's vocabulary is newer than the linked hub checkout: `git pull` in
   ../ecology" — instead of letting the mismatch surface as per-component visual
   regressions.
2. **Upgrade the existing signal.** doctor's "tokens read here that the hub does not
   declare" list already catches this case, but it is informational and does not say
   *why* the name is missing. A read whose name appears as a migration **destination**
   in `migrations.json` but is not declared by the linked hub is, precisely, "your hub
   is older than your spoke" — worth a dedicated, loud diagnosis distinct from
   genuinely retired names.
3. **Guard the rewrite when a rename's DESTINATION is already declared in the same
   file.** A skew-era "fix" leaves a spoke declaring the hub's own compat alias
   (`--color-primary: var(--color-background-brand)`) alongside the real
   `--color-background-brand` override. The next `--write` run renames the alias's
   declaration into `--color-background-brand: var(--color-background-brand)` — a
   duplicate declaration of an existing property where the later, **self-referential**
   one wins the cascade, resolves as a cycle to invalid, and drops the token for every
   reader (the green-nav failure, reintroduced by the tool on a fully current hub).
   `findCollapseCollisions` cannot see it: it only checks two *from* names collapsing
   into one *to*, never "*to* is already declared here." Same value-loss class, same
   remedy — report it and refuse to rewrite that pair until a human deletes one side.

**Local follow-up (CBFish, not upstream):** done in PR #44 (`git revert -m 1` of the
#41 and #43 merges, verified against hub `7700af9`): map-sow.css and the nav are back
on the migrated vocabulary and the `EsaButton variant="chrome"` API, and the theme
alias fork is gone. The "~30 remaining files" cleanup #41 proposed was correctly
never applied — those call sites were already right. Remaining crumb: two rows in
`src/pages/design-system/foundations/color.astro` still document `color-primary` /
`color-surface-inverse` as the override names (display strings only — no rendering
or doctor impact).

---

## @esa/tokens — colour ramps

### The hub's `--color-gold-*` is Radix gold, and a spoke's same-named ramp vanished into it

**Status:** Open — request. Worked around locally by restoring `--cbf-gold-*` in `theme-cb-fish.css`.
**Affects:** Any spoke whose brand ramp shares a hue NAME with a Radix ramp.

**Problem:**
This spoke deleted its own gold ramp on the belief it had been promoted to the hub —
`theme-cb-fish.css` carried the note "The gold ramp was promoted — use the hub's
`--color-gold-*` directly." The hub's gold is **Radix** gold on a 1–12 scale and never
carried CBFish's values. So `--color-gold-50`, `-200`, `-300`, `-900` resolved to
nothing. Two sites had fallbacks and kept rendering; the three breadcrumb strips did
not, so `background` was dropped whole and every strip rendered **white** — the
brand's most repeated surface, wrong on every app page, with no error anywhere.

Substituting the nearest Radix step is not a fix either: `--color-gold-2` (#faf9f2)
pulls red up and blue down against CBFish's cool khaki #f8f8f4, and across a strip that
wide it reads plainly yellow. Same name, different hue — which is exactly what made the
original mistake look reasonable.

**Requested change:**
Two things, either of which would have caught it:
1. A brand ramp promoted to the hub should keep its brand identity in the name
   (`--color-cbf-gold-*`, or a semantic like `--color-background-breadcrumb`), so it
   cannot silently collide with a Radix hue that happens to share a word.
2. `doctor` already reports "tokens read here that the hub does not declare". Reads with
   **no fallback** should be a FAIL, not part of that informational list — those are
   dropped declarations, which is the silent-rendering class the `removed:true` rows
   exist to prevent. A read with a fallback still renders and can stay a warning.


## esa-text-field — `type="number"` cannot be valid for a decimal, and the invalid state throws

### No `step` is forwarded, and `syncValidity` passes an empty message to `setValidity`

**Status:** Open. Worked around locally: the LIB indirect-rate field (`cbf-lib-indirect-config`)
uses `inputmode="decimal"` instead of `type="number"`.
**Affects:** Any `<esa-text-field type="number">` holding a non-integer value.

**Problem:**
Two defects that compound:
1. `esa-text-field` forwards no `step` to its inner `<input>`, so a `type="number"` field
   takes the browser default of `step="1"`. Its seeded value of `26.75` is therefore a real
   `stepMismatch` — the field is invalid on load, with no way to declare it otherwise.
2. `syncValidity()` copies the inner flags and uses `inner.validationMessage` as the
   message. When the inner input is not being rendered (here, inside a container the COR
   lens hides with `display: none`), the browser reports an EMPTY validation message, and
   `ElementInternals.setValidity(flags, '')` throws: *"The second argument should not be
   empty if one or more flags in the first argument are true."* It surfaces as an uncaught
   exception from Lit's `updated()` on every update of that field.

**Requested change:**
- Forward `step` (and `min`/`max`, if not already) like the other constraint attributes.
- In `syncValidity`, fall back to a non-empty message when `validationMessage` is empty
  (e.g. `Enter a valid ${label}.`), so an invalid-but-hidden field can never throw.

## esa-icon — no "more actions" glyph

### The registry has no `ellipsis` / `ellipsis-vertical`, and esa-button can't take custom paths

**Status:** Open — request. Worked around locally: the LIB grid's per-row actions menu
(`cbf-lib-cost-table`) uses the `menu` (hamburger) glyph with an explicit label,
"Actions for this line — …".
**Affects:** Any row- or card-level overflow menu built on `esa-dropdown-menu` + an icon-only
`esa-button`.

**Problem:**
`icon-registry.ts` carries ~50 Lucide glyphs and none of the overflow ones (`ellipsis`,
`ellipsis-vertical`). `esa-icon` accepts a `paths` fallback, but `esa-button` only takes an
icon NAME, so a spoke cannot supply the glyph without hand-rolling a button. The hamburger
reads as navigation, not as "more actions for this row".

**Requested change:**
Add `ellipsis` and `ellipsis-vertical` to the registry (Lucide paths: three circles of r=1).

## Form controls — no compact size that keeps readable text

### The size ramp couples padding to type, so density costs legibility

**Status:** Open — request. Worked around locally: the LIB grid (`cbf-lib-cost-table`) runs
every row control at `sm`, accepting 12px values, because its rows were mostly padding.
**Affects:** Any dense entry grid built from `esa-text-field`, `esa-select`, `esa-combobox`
and `esa-button`.

**Problem:**
Measured on the LIB grid: `md` = 45px tall with 15px text and 12px padding; `sm` = 37px with
12px text; `xs` = 31px with 10px text. Each step changes padding AND type together, and the
padding/height tokens were deleted (rightly — px heights can't follow rem text). So a spoke
that needs a compact row has only two choices: keep readable 14–15px values with 12px of
padding, or shrink the values below the house's own 14px dense-data floor. There is no
"less padding, same text" step, and no spoke-level lever (the design rules forbid overriding
the components' private `--_field-padding-*`).

**Requested change:**
A density axis independent of type — e.g. a `density="compact"` attribute (or a `compact`
size) that keeps the `md`/`sm` text composite and drops padding one or two spacing rungs —
across the field family and `esa-button` together, so sibling controls in a row still match.

## esa-select / esa-button — `sm` does not match `esa-text-field` `sm` in height

**Status:** Open. Accepted locally, not worked around: the LIB grid's row pickers stay on
`esa-select` (so they keep their chevron), and the rows that carry one are ~7px taller than the
rest. Swapping them to `esa-combobox mode="autocomplete"` matched the heights but dropped the
chevron, so a list no longer looked like a list; `mode="select"` is deprecated.
**Affects:** Any row that mixes a select or a button with text fields at the same size.

**Problem:**
Measured on the LIB grid at `sm`: `esa-text-field` and `esa-combobox` render 37px, `esa-select`
renders 42–44px, and `esa-button` renders 34px. `esa-select` also has no `xs` (`SIZES` is
sm/md/lg), so there is no step at which it lines up with a 37px field. Sibling controls in a row
are supposed to match exactly; at `sm` they cannot.

**Requested change:**
Align the select trigger's and the button's padding + type rung with the text field at each
size, or document the intended pairing (which select size sits beside which field size).

## esa-side-dialog — `position="right"` renders on the left, content-height

**Status:** Open — needs upstream change (2-line fix below). Worked around locally with
`fixSideDialog()` (`src/lib/side-dialog-fix.ts`), which appends the fix to one instance's
shadow root. Call sites: `cbf-lib-cost-table` (line-details side peek), `cbf-contract-people`,
`cbf-lib-indirect-config` (the indirect rate drawer), `cbf-lib-settings` (budget settings). Any `esa-side-dialog` NOT on that list
still renders pinned left and content-height — add the call, or land the hub fix.
**Affects:** Every `esa-side-dialog`, in Chromium at least. `position="right"` (the default)
opens as a short box pinned to the top-left; `position="left"` happens to land on the left but
is still content-height rather than full-height.

**Problem:**
`dialog.panel` sets `position: fixed`, `top`/`bottom` and `right` (or `left`), and clears the
UA's margin/max-width/max-height, but not the UA's `inset-inline-start: 0` /
`inset-inline-end: 0` or `height: fit-content`. With a fixed width, `left: 0` + `right: 16px`
is over-constrained and `left` wins in LTR, so a right drawer pins left; and `height:
fit-content` beats the `top` + `bottom` stretch. Measured: rect `x=0, y=16, w=400, h=614` in a
1600×1200 viewport, computed `left: 0px; right: 16px`.

**Requested change:**
```css
:host([position='right']) dialog.panel { left: auto; height: auto; }
:host([position='left'])  dialog.panel { right: auto; height: auto; }
```

---

## esa-popover — no end alignment, no viewport clamp

**Status:** Open — needs upstream change. Worked around in `cbf-contract-goto.astro` with a native `popover` that a small script pins under the trigger (end-aligned, clamped to the viewport). It was briefly an `esa-side-dialog`, but that took the menu away from its button.
**Affects:** Any `<esa-popover>` whose trigger sits near a viewport edge, or whose panel is wider than the space either side of the trigger's center.

**Problem:**
`position="bottom"` (and `top`) always centers the panel under the trigger (`left: 50%; transform: translateX(-50%)`), and nothing measures the viewport. A wide panel opened from a trigger at the right edge of the page (the contract shell's Go to menu, ~60rem of link columns) runs off screen. There are no `::part`s, so a spoke can't move the panel box itself.

**Requested change:**
Add start/end alignment to match `esa-dropdown-menu` (`bottom-start`, `bottom-end`, …), and/or clamp the panel inside the viewport after measuring.

---

## esa-select — `aria-label` on the host does not name the trigger

**Status:** Open — needs upstream change  
**Found in:** `/lib-entry-spreadsheet` (`cbf-libss-peek`), 2026-12-09  
**Affects:** Any `<esa-select>` used without a visible `label`

**Problem:**  
The nameless-control warning accepts `aria-label` as a name (`if (this.label || this.getAttribute('aria-label')) return`), but the rendered trigger only ever gets `aria-labelledby=${this.label ? 'label' : nothing}`. With `aria-label` and no `label`, the warning is silenced and the combobox button still has no accessible name. `esa-text-field` has the same check and the same gap (logged above under "esa-text-field — no accessible name without a VISIBLE label").

**Workaround in the spoke:** every select in the peek carries a visible `label`, so the property list is labeled fields rather than a name-and-value row. The table's in-cell `esa-text-field` sets `aria-label` on the shadow `<input>` itself after first render.

**Requested change:** forward the host's `aria-label` to the trigger (and to the searchable input) when `label` is empty.

---

## esa-dropdown-menu / esa-popover — cannot be opened at an arbitrary anchor

**Status:** Open — enhancement  
**Found in:** `/lib-entry-spreadsheet` (`cbf-libss-table`), 2026-12-09  
**Affects:** Tables and lists whose rows are re-rendered in the browser

**Problem:**  
Both legos anchor to a trigger slotted INTO them, so a menu needs one instance per trigger. A table that repaints its rows after every edit, and opens a menu from any cell, row handle or text caret (a type picker, a multi-select, a "/" list), has no way to use them: there is no `anchor` element or rect, and no imperative `openAt()`.

**Workaround in the spoke:** `cbf-libss__menu`, one fixed-position menu in `cbf-libss-table`, positioned from the asking element's rect.

**Requested change:** an `anchor` property (element or DOMRect) on `esa-dropdown-menu`, or a headless `esa-menu` the two can share. The same gap is why client-rendered rows cannot use `esa-pill` (server-only `.astro` with scoped styles): a `.ts` pill, or the pill styles as a shared stylesheet, would close it.

---

## Type tokens — the fluid ramp puts every field under 16px on a phone

**Status:** Open — needs upstream decision  
**Found in:** `/lib-entry-spreadsheet` (`cbf-libss-table`, `cbf-libss-peek`), 2026-12-14  
**Affects:** Every `esa-text-field`, `esa-select` and `esa-textarea` on a phone; all body text

**Problem:**  
The `--font-size-*` steps are `clamp()`s that fall with the viewport, so text is smallest where it is hardest to read. At 375px `body-sm` (the table's text) is about 11px against 14px on desktop, and the field text is about 12px at `size="md"` and about 14px at `size="lg"`. iOS Safari zooms the page into any input under 16px and does not zoom back out, so no field size avoids the zoom on an iPhone.

**Workaround in the spoke:** under `@media (pointer: coarse)` the spreadsheet's fields are mounted at `size="md"` and their hosts set `--typography-microcopy-md-subtle-font-size` and `--typography-body-md-font-size` to `1rem`. For body text, `theme-cb-fish.css` holds steps 050–300 at their desktop size at 600px and under; headings stay fluid.

**Requested change:** hold field text at 16px or more under a coarse pointer inside the legos, and reconsider whether the body ramp should shrink below its desktop size on narrow viewports at all.

---

## esa-nav-dropdown — a closed panel widens the page on a phone

**Status:** Open — needs upstream change  
**Found in:** every page with the contract nav (`cbf-contract-frame`), 2026-12-14  
**Affects:** Any `esa-nav-dropdown` near the right edge of a narrow viewport

**Problem:**  
The closed `.esa-nav-dropdown__panel` is hidden but still takes part in layout. At 390px wide the contract nav's right-hand menus put their closed panels 50–110px past the viewport, so the document's scroll width becomes 429px or more. Phone browsers widen the layout viewport to fit: the page scrolls sideways, and anything sized to the viewport (an `esa-dialog` bottom sheet) is cut off at the right. An OPEN panel in the same position is off screen too.

**Workaround in the spoke:** `theme-cb-fish.css` sets `overflow-x: clip` on `html, body` at 600px and under.

**Requested change:** take the closed panel out of layout (`display: none` or the popover API), and clamp or flip an open panel so it stays inside the viewport.

## esa-badge `secondary` variant fails contrast under the CBFish theme

**Found:** 2026-12-29, the line item budget's status badge (`cbf-lib-status-badge`).

**Issue:** `.esa-badge--secondary` pairs `--color-background-brand-muted` with `--color-content-on-brand-muted`. The CBFish theme sets the first to a solid mid blue (`#2770b2`, `src/styles/theme-cb-fish.css:32`) and does not set the second, so the text falls back to the hub's dark green (`#203c25`): dark green on mid blue, measured 2.33:1. The other variants measure 4.21 to 4.54:1.

**Where the fix belongs:** either the hub (a `-muted` background should be a tint, and the badge's text token should be defined alongside it) or this spoke's theme (define `--color-content-on-brand-muted` to suit its own `-muted` blue). Not decided.

**Workaround in this spoke:** avoid `variant="secondary"` on esa-badge until this is settled.

**Related gap, and a deviation:** esa-badge has no neutral (grey) variant for a status that is neither good, bad nor in progress. `cbf-lib-status-badge` needs one for Draft, so it recolours the `info` badge grey by setting the badge's private `--_badge-bg`, `--_badge-text` and `--_badge-border` (explicit deviation, decided 2026-12-29). Remove it when the hub ships a neutral variant.

