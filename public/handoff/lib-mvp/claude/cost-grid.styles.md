# Cost grid: styles

```css
.typography-heading-md {
  font-family: var(--typography-heading-md-font-family);
  font-size: var(--typography-heading-md-font-size);
  font-weight: var(--typography-heading-md-font-weight);
  line-height: var(--typography-heading-md-line-height);
  letter-spacing: var(--typography-heading-md-letter-spacing);
}
.typography-body-sm {
  font-family: var(--typography-body-sm-font-family);
  font-size: var(--typography-body-sm-font-size);
  font-weight: var(--typography-body-sm-font-weight);
  line-height: var(--typography-body-sm-line-height);
  letter-spacing: var(--typography-body-sm-letter-spacing);
}
.typography-body-xs {
  font-family: var(--typography-body-xs-font-family);
  font-size: var(--typography-body-xs-font-size);
  font-weight: var(--typography-body-xs-font-weight);
  line-height: var(--typography-body-xs-line-height);
  letter-spacing: var(--typography-body-xs-letter-spacing);
}
.typography-label-md {
  font-family: var(--typography-label-md-font-family);
  font-size: var(--typography-label-md-font-size);
  font-weight: var(--typography-label-md-font-weight);
  line-height: var(--typography-label-md-line-height);
  letter-spacing: var(--typography-label-md-letter-spacing);
}
.typography-label-sm-strong {
  font-family: var(--typography-label-sm-strong-font-family);
  font-size: var(--typography-label-sm-strong-font-size);
  font-weight: var(--typography-label-sm-strong-font-weight);
  line-height: var(--typography-label-sm-strong-line-height);
  letter-spacing: var(--typography-label-sm-strong-letter-spacing);
}
.typography-label-md-strong {
  font-family: var(--typography-label-md-strong-font-family);
  font-size: var(--typography-label-md-strong-font-size);
  font-weight: var(--typography-label-md-strong-font-weight);
  line-height: var(--typography-label-md-strong-line-height);
  letter-spacing: var(--typography-label-md-strong-letter-spacing);
}
.typography-microcopy-2xs {
  font-family: var(--typography-microcopy-2xs-font-family);
  font-size: var(--typography-microcopy-2xs-font-size);
  font-weight: var(--typography-microcopy-2xs-font-weight);
  line-height: var(--typography-microcopy-2xs-line-height);
  letter-spacing: var(--typography-microcopy-2xs-letter-spacing);
}
.typography-microcopy-xs {
  font-family: var(--typography-microcopy-xs-font-family);
  font-size: var(--typography-microcopy-xs-font-size);
  font-weight: var(--typography-microcopy-xs-font-weight);
  line-height: var(--typography-microcopy-xs-line-height);
  letter-spacing: var(--typography-microcopy-xs-letter-spacing);
}
.typography-microcopy-xs-strong {
  font-family: var(--typography-microcopy-xs-strong-font-family);
  font-size: var(--typography-microcopy-xs-strong-font-size);
  font-weight: var(--typography-microcopy-xs-strong-font-weight);
  line-height: var(--typography-microcopy-xs-strong-line-height);
  letter-spacing: var(--typography-microcopy-xs-strong-letter-spacing);
}
.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  border: 0;
  overflow: hidden;
  white-space: nowrap;
  clip: rect(0 0 0 0);
  clip-path: inset(50%);
}
.esa-icon {
  --_icon-size: var(--icon-size-md, 20px);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--_icon-size);
  height: var(--_icon-size);
  color: inherit;
}
.esa-icon--xs {
  --_icon-size: var(--icon-size-xs, 14px);
}
.esa-icon--sm {
  --_icon-size: var(--icon-size-sm, 16px);
}
.esa-icon svg {
  display: block;
  width: var(--_icon-size);
  height: var(--_icon-size);
}
.esa-button {
  --_btn-pad-y: var(--spacing-300, 0.75rem);
  --_btn-padding-x: var(--spacing-300, 0.75rem);
  --_btn-radius: var(--button-radius-md, 0.5rem);
  --_accent: var(--color-background-brand, #46a758);
  --_accent-hover: var(--color-background-brand-hover, #3e9b4f);
  --_on: var(--color-content-default-knockout, #fcfcfc);
  --_accent-text: var(--_accent);
  --_btn-tint-hover: color-mix(in srgb, var(--_accent) 8%, transparent);
  --_btn-tint-active: color-mix(in srgb, var(--_accent) 14%, transparent);
  display: inline-block;
}
.esa-button--xs {
  --_btn-pad-y: var(--spacing-200, 0.5rem);
  --_btn-padding-x: var(--spacing-200, 0.5rem);
  --_btn-radius: var(--button-radius-xs, 4px);
}
.esa-button--sm {
  --_btn-pad-y: var(--spacing-250, 0.625rem);
  --_btn-padding-x: var(--spacing-250, 0.625rem);
  --_btn-radius: var(--button-radius-sm, 4px);
}
.esa-button--variant-primary {
  --_accent-text: var(--color-content-brand);
}
.esa-button--variant-secondary {
  --_accent: var(--color-background-brand-muted);
  --_accent-hover: var(--color-background-brand-muted-hover);
  --_on: var(--color-content-on-brand-muted, var(--color-content-default));
  --_accent-text: var(--color-content-brand);
  --_accent-border: var(--color-border-default-strong, #bbbbbb);
}
.esa-button--appearance-fill .esa-button__native {
  background: var(--_accent);
  color: var(--_on);
  border-color: var(--_accent-border, transparent);
}
.esa-button--appearance-fill .esa-button__native:hover:not(:disabled) {
  background: var(--_accent-hover);
}
.esa-button--appearance-fill.esa-button--active .esa-button__native {
  background: var(--_accent-hover);
}
.esa-button--appearance-outline .esa-button__native,
.esa-button--appearance-dashed .esa-button__native {
  background: transparent;
  color: var(--_accent-text);
  border-color: var(--_accent);
}
.esa-button--appearance-dashed .esa-button__native {
  border-style: dashed;
}
.esa-button--appearance-outline .esa-button__native:hover:not(:disabled),
.esa-button--appearance-dashed .esa-button__native:hover:not(:disabled) {
  background: var(--_btn-tint-hover);
}
.esa-button--appearance-outline.esa-button--active .esa-button__native,
.esa-button--appearance-dashed.esa-button--active .esa-button__native {
  background: var(--_btn-tint-active);
}
.esa-button--appearance-soft .esa-button__native {
  background: color-mix(
    in srgb,
    var(--color-background-elevation-sunken, #f0f0f0) 45%,
    var(--color-background-elevation-raised, #fcfcfc)
  );
  color: var(--_accent-text);
  border-color: var(--color-border-default-strong, #bbbbbb);
}
.esa-button--appearance-soft .esa-button__native:hover:not(:disabled),
.esa-button--appearance-soft.esa-button--active .esa-button__native {
  background: var(--_accent);
  color: var(--_on);
  border-color: var(--_accent);
}
.esa-button--variant-ghost .esa-button__native {
  background: transparent;
  color: var(--color-content-default, #202020);
  border-color: transparent;
}
.esa-button--variant-ghost.esa-button--appearance-outline .esa-button__native,
.esa-button--variant-ghost.esa-button--appearance-dashed .esa-button__native {
  border-color: var(--color-border-default, #cecece);
}
.esa-button--variant-ghost .esa-button__native:hover:not(:disabled),
.esa-button--variant-ghost.esa-button--active .esa-button__native {
  background: var(--color-background-elevation-sunken, #f0f0f0);
}
.esa-button--variant-chrome .esa-button__native {
  background: transparent;
  color: inherit;
  border-color: transparent;
}
.esa-button--variant-chrome .esa-button__native:hover:not(:disabled),
.esa-button--variant-chrome.esa-button--active .esa-button__native,
.esa-button--variant-chrome.esa-button--current .esa-button__native {
  background: var(--button-chrome-bg-hover, color-mix(in srgb, currentColor 14%, transparent));
}
.esa-button--variant-chrome .esa-button__native:focus-visible {
  outline-color: currentColor;
}
.esa-button__native {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--spacing-200, 8px);
  width: 100%;
  padding-block: var(--_btn-pad-y);
  padding-inline: var(--_btn-padding-x);
  border: var(--border-width-default, 1px) solid transparent;
  border-radius: var(--_btn-radius);
  text-decoration: none;
  cursor: pointer;
  transition:
    background var(--transition-fast, 0.15s ease),
    border-color var(--transition-fast, 0.15s ease);
  -webkit-appearance: none;
  appearance: none;
}
.esa-button__native:focus-visible {
  outline: var(--focus-ring-width, 2px) solid var(--focus-ring-color, #3e9b4f);
  outline-offset: var(--focus-ring-offset, 2px);
}
.esa-button--icon-only .esa-button__native {
  padding-inline: var(--_btn-pad-y);
  aspect-ratio: 1;
}
summary.esa-button {
  list-style: none;
  cursor: pointer;
}
summary.esa-button::-webkit-details-marker {
  display: none;
}
summary.esa-button:focus-visible {
  outline: var(--focus-ring-width, 2px) solid var(--focus-ring-color, #3e9b4f);
  outline-offset: var(--focus-ring-offset, 2px);
  border-radius: var(--_btn-radius);
}
summary.esa-button--variant-chrome:focus-visible {
  outline-color: currentColor;
}
.esa-button__label {
  white-space: nowrap;
}
.cbf-qa-icon .esa-button__native > .esa-icon:last-child {
  display: none;
}
.cbf-qa-icon .esa-button__native:after {
  content: "";
  flex: none;
  inline-size: 9px;
  block-size: 5px;
  background: currentColor;
  mask: var(--qa-down) center / contain no-repeat;
  transition: transform 0.15s ease;
}
.cbf-qa-icon details[open] > summary .esa-button__native:after {
  transform: rotate(180deg);
}
.cbf-qa-icon .esa-button__native:before,
.cbf-qa-icon__glyph {
  content: "";
  display: inline-block;
  flex: none;
  inline-size: var(--qa-w);
  block-size: var(--qa-h);
  background: currentColor;
  mask: var(--qa-icon) center / contain no-repeat;
}
.cbf-lct__lede {
  margin: 0;
  font-size: 14px;
  color: var(--color-content-default-secondary);
}
.cbf-lct__sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
.cbf-lct__saved {
  font-size: 13px;
  color: var(--color-content-default-secondary);
}
.cbf-lct__scroll {
  overflow: visible;
  border: 1px solid var(--color-border-default);
  border-radius: var(--radius-200);
  background: var(--color-background-elevation-raised);
}
@media (max-width: 900px) {
  .cbf-lct__scroll {
    overflow-x: auto;
  }
}
.cbf-lct__table {
  width: 100%;
  min-width: 900px;
  border-collapse: collapse;
  font-size: 14px;
  color: var(--color-content-default);
}
.cbf-lct__colhead th {
  text-align: left;
  padding: var(--spacing-150) var(--spacing-300);
  background: var(--color-background-elevation-raised);
  border-bottom: 1px solid var(--color-border-default);
  font-size: 13px;
  font-weight: var(--typography-font-weight-semibold);
  color: var(--color-content-default-secondary);
  white-space: nowrap;
}
.cbf-lct__colhead .cbf-lct__col-num {
  text-align: right;
}
.cbf-lct__col-span {
  min-width: 380px;
}
.cbf-lct__col-line {
  min-width: 250px;
}
.cbf-lct__col-qty {
  min-width: 300px;
}
.cbf-lct__col-rate,
.cbf-lct__col-fringe {
  min-width: 180px;
}
.cbf-lct__col-act {
  width: 44px;
}
.cbf-lct__col-num {
  text-align: right;
  min-width: 115px;
}
.cbf-lct__cell {
  padding: var(--spacing-150) var(--spacing-250);
  vertical-align: top;
  border-top: 1px solid var(--color-border-default-subtle);
}
.cbf-lct__cell--num {
  text-align: right;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.cbf-lct__cell--act {
  text-align: right;
}
.cbf-lct__cell--void {
  color: var(--color-content-default-secondary);
}
.cbf-lct__cathead th {
  text-align: left;
  padding: var(--spacing-300);
  background: var(--cbf-surface-section-head, var(--color-background-elevation-sunken));
  border-top: 1px solid var(--color-border-default-strong);
  border-bottom: 1px solid var(--color-border-default);
  font-weight: var(--typography-font-weight-regular);
}
.cbf-lct__cathead .cbf-lct__cell {
  background: var(--cbf-surface-section-head, var(--color-background-elevation-sunken));
  border-top: 1px solid var(--color-border-default-strong);
  border-bottom: 1px solid var(--color-border-default);
  vertical-align: middle;
}
tbody[data-collapsed] > tr:not(.cbf-lct__cathead) {
  display: none;
}
@media (hover: hover) {
  .cbf-lct__hover {
    opacity: 0;
    transition: opacity 0.12s ease;
  }
}
@media (hover: hover) {
  tr:hover .cbf-lct__hover,
  tr:focus-within .cbf-lct__hover,
  .cbf-lct__hover:has([aria-expanded="true"]),
  .cbf-lct__hover:focus-within {
    opacity: 1;
  }
}
@media (prefers-reduced-motion: reduce) {
  .cbf-lct__hover {
    transition: none;
  }
}
.cbf-lct__cat-note {
  display: block;
  width: 22rem;
  max-width: 80vw;
  font-size: 14px;
  line-height: 1.45;
  color: var(--color-content-default);
}
.cbf-lct__cat-icon {
  display: inline-flex;
  color: var(--color-content-default-secondary);
}
.cbf-lct__cat-label {
  font-size: 16px;
  font-weight: var(--typography-font-weight-semibold);
  color: var(--color-content-default);
}
.cbf-lct__blockhead th {
  text-align: left;
  padding: var(--spacing-200) var(--spacing-300) var(--spacing-200) var(--spacing-500);
  border-top: 1px solid var(--color-border-default);
  font-weight: var(--typography-font-weight-regular);
}
.cbf-lct__blockhead .cbf-lct__cell {
  border-top: 1px solid var(--color-border-default);
  vertical-align: middle;
}
.cbf-lct__block-label {
  font-size: 14px;
  font-weight: var(--typography-font-weight-semibold);
  color: var(--color-content-default);
}
.cbf-lct__note {
  font-size: 13px;
  color: var(--color-content-default-secondary);
  max-width: 46ch;
}
.cbf-lct__void-mark {
  font-size: 14px;
  color: var(--color-content-default-secondary);
  line-height: 40px;
}
.cbf-lct__ref,
.cbf-lct__derived {
  font-size: 14px;
  font-weight: var(--typography-font-weight-medium);
  color: var(--color-content-default);
  font-variant-numeric: tabular-nums;
}
.cbf-lct__derived {
  font-weight: var(--typography-font-weight-regular);
}
.cbf-lct__qty-chain {
  --align: center;
  align-items: center;
  flex-wrap: wrap;
}
.cbf-lct__times {
  font-size: 13px;
  color: var(--color-content-default-secondary);
  align-self: center;
}
.cbf-lct__field--label {
  width: 100%;
}
.cbf-lct__field--qty {
  width: 64px;
}
.cbf-lct__field--unit {
  width: 80px;
}
.cbf-lct__field--staff {
  width: 52px;
}
.cbf-lct__field--rate {
  width: 104px;
}
.cbf-lct__field--rate-unit {
  width: 168px;
}
.cbf-lct__field--pct {
  width: 84px;
}
.cbf-lct__field--amount {
  width: 116px;
  margin-inline-start: auto;
}
.cbf-lct__select {
  width: 100%;
}
.cbf-lct__select--unit {
  width: 104px;
}
.cbf-lct__unit {
  font-size: 13px;
  color: var(--color-content-default-secondary);
  align-self: center;
  white-space: nowrap;
}
.cbf-lct__cell--fringe [data-fringe] {
  flex-wrap: nowrap;
  white-space: nowrap;
}
.cbf-lct__money {
  font-variant-numeric: tabular-nums;
  font-weight: var(--typography-font-weight-semibold);
}
tr[data-line] > .cbf-lct__cell {
  border-top: 1px solid var(--color-border-default-subtle);
}
@media (hover: hover) {
  tr[data-line]:hover > .cbf-lct__cell {
    background: color-mix(in srgb, var(--color-content-default) 3%, transparent);
  }
}
tr[data-flag="months"] > .cbf-lct__cell {
  background: var(--color-background-utility-danger-subtle);
}
tr[data-flag="error"] > .cbf-lct__cell {
  background: var(--color-background-utility-warning-subtle);
}
tr.is-recomputed > .cbf-lct__cell,
tr.is-recomputed > th,
tr.is-added > .cbf-lct__cell {
  animation: cbf-lct-flash 1.5s var(--easing-enter) 1;
}
@media (prefers-reduced-motion: reduce) {
  tr.is-recomputed > .cbf-lct__cell,
  tr.is-recomputed > th,
  tr.is-added > .cbf-lct__cell {
    animation: none;
    box-shadow: inset 0 0 0 100vmax var(--color-background-utility-info-subtle);
  }
}
.cbf-lct__totals th {
  text-align: right;
  padding: var(--spacing-250) var(--spacing-300);
  border-top: 1px solid var(--color-border-default-subtle);
  font-weight: var(--typography-font-weight-medium);
  color: var(--color-content-default);
}
.cbf-lct__totals th .cbf-lct__note {
  display: block;
  max-width: none;
  font-weight: var(--typography-font-weight-regular);
}
.cbf-lct__totals .cbf-lct__cell {
  border-top: 1px solid var(--color-border-default-subtle);
  font-variant-numeric: tabular-nums;
}
.cbf-lct__totals tr:first-child th,
.cbf-lct__totals tr:first-child .cbf-lct__cell {
  border-top: 1px solid var(--color-border-default-strong);
  background: var(--color-background-elevation-sunken);
}
.cbf-lct__grand th,
.cbf-lct__grand .cbf-lct__cell {
  border-top: 1px solid var(--color-border-default-strong);
  background: var(--color-background-elevation-sunken);
  font-size: 16px;
  font-weight: var(--typography-font-weight-semibold);
}
.cbf-lct__grand-total {
  font-weight: var(--typography-font-weight-bold);
  font-variant-numeric: tabular-nums;
}
.cbf-lct__fact {
  display: none;
  font-size: 14px;
  color: var(--color-content-default);
  font-variant-numeric: tabular-nums;
}
.cbf-lct__fact--label {
  font-weight: var(--typography-font-weight-medium);
}
html[data-cbf-role="cor"] .cbf-lct__fact,
.cbf-lct[data-lens="read"] .cbf-lct__fact {
  display: inline;
}
html[data-cbf-role="cor"] .cbf-lct__field,
html[data-cbf-role="cor"] .cbf-lct__select,
html[data-cbf-role="cor"] [data-vendor-only],
html[data-cbf-role="cor"] [data-line-err],
html[data-cbf-role="cor"] [data-fringe-default],
html[data-cbf-role="cor"] .cbf-lct__cell--qty [data-qty-typed],
html[data-cbf-role="cor"] .cbf-lct__cell--qty [data-staff],
html[data-cbf-role="cor"] .cbf-lct__cell--qty [data-qty2],
.cbf-lct[data-lens="read"] .cbf-lct__field,
.cbf-lct[data-lens="read"] .cbf-lct__select,
.cbf-lct[data-lens="read"] [data-vendor-only],
.cbf-lct[data-lens="read"] [data-line-err],
.cbf-lct[data-lens="read"] [data-fringe-default],
.cbf-lct[data-lens="read"] .cbf-lct__cell--qty [data-qty-typed],
.cbf-lct[data-lens="read"] .cbf-lct__cell--qty [data-staff],
.cbf-lct[data-lens="read"] .cbf-lct__cell--qty [data-qty2] {
  display: none !important;
}
.cbf-lct__mark {
  margin-block-start: var(--spacing-150);
  padding: var(--spacing-200) var(--spacing-250);
  border-radius: var(--radius-100);
  background: var(--color-background-utility-danger-subtle);
}
.cbf-lct__mark[data-sev="question"] {
  background: var(--color-background-utility-warning-subtle);
}
.cbf-lct__mark [data-mark-sev] {
  display: none;
}
.cbf-lct__mark[data-sev="required"] [data-mark-sev="required"],
.cbf-lct__mark[data-sev="question"] [data-mark-sev="question"] {
  display: inline-flex;
}
.cbf-lct__mark-reason {
  font-size: 13px;
  font-weight: var(--typography-font-weight-medium);
  color: var(--color-content-default-secondary);
}
.cbf-lct__mark-note {
  font-size: 14px;
  color: var(--color-content-default);
  max-width: 46ch;
}
.cbf-lct__markform {
  width: 360px;
}
.cbf-lct__panel-head {
  font-size: 14px;
  font-weight: var(--typography-font-weight-semibold);
  color: var(--color-content-default);
}
.cbf-libmvp-rail__toggle .esa-icon {
  transition: transform 0.15s ease-out;
}
.cbf-libmvp-rail__toggle:has([aria-expanded="true"]) .esa-icon {
  transform: rotate(180deg);
}
@media (prefers-reduced-motion: reduce) {
  .cbf-libmvp-rail__toggle .esa-icon {
    transition: none;
  }
}
.cbf-libmvp-rail__submit .esa-button {
  display: block;
}
.typography-heading-md {
  font-family: var(--typography-heading-md-font-family);
  font-size: var(--typography-heading-md-font-size);
  font-weight: var(--typography-heading-md-font-weight);
  line-height: var(--typography-heading-md-line-height);
  letter-spacing: var(--typography-heading-md-letter-spacing);
}
.typography-body-sm {
  font-family: var(--typography-body-sm-font-family);
  font-size: var(--typography-body-sm-font-size);
  font-weight: var(--typography-body-sm-font-weight);
  line-height: var(--typography-body-sm-line-height);
  letter-spacing: var(--typography-body-sm-letter-spacing);
}
.typography-body-xs {
  font-family: var(--typography-body-xs-font-family);
  font-size: var(--typography-body-xs-font-size);
  font-weight: var(--typography-body-xs-font-weight);
  line-height: var(--typography-body-xs-line-height);
  letter-spacing: var(--typography-body-xs-letter-spacing);
}
.typography-label-md {
  font-family: var(--typography-label-md-font-family);
  font-size: var(--typography-label-md-font-size);
  font-weight: var(--typography-label-md-font-weight);
  line-height: var(--typography-label-md-line-height);
  letter-spacing: var(--typography-label-md-letter-spacing);
}
.typography-label-sm-strong {
  font-family: var(--typography-label-sm-strong-font-family);
  font-size: var(--typography-label-sm-strong-font-size);
  font-weight: var(--typography-label-sm-strong-font-weight);
  line-height: var(--typography-label-sm-strong-line-height);
  letter-spacing: var(--typography-label-sm-strong-letter-spacing);
}
.typography-label-md-strong {
  font-family: var(--typography-label-md-strong-font-family);
  font-size: var(--typography-label-md-strong-font-size);
  font-weight: var(--typography-label-md-strong-font-weight);
  line-height: var(--typography-label-md-strong-line-height);
  letter-spacing: var(--typography-label-md-strong-letter-spacing);
}
.typography-microcopy-2xs {
  font-family: var(--typography-microcopy-2xs-font-family);
  font-size: var(--typography-microcopy-2xs-font-size);
  font-weight: var(--typography-microcopy-2xs-font-weight);
  line-height: var(--typography-microcopy-2xs-line-height);
  letter-spacing: var(--typography-microcopy-2xs-letter-spacing);
}
.typography-microcopy-xs {
  font-family: var(--typography-microcopy-xs-font-family);
  font-size: var(--typography-microcopy-xs-font-size);
  font-weight: var(--typography-microcopy-xs-font-weight);
  line-height: var(--typography-microcopy-xs-line-height);
  letter-spacing: var(--typography-microcopy-xs-letter-spacing);
}
.typography-microcopy-xs-strong {
  font-family: var(--typography-microcopy-xs-strong-font-family);
  font-size: var(--typography-microcopy-xs-strong-font-size);
  font-weight: var(--typography-microcopy-xs-strong-font-weight);
  line-height: var(--typography-microcopy-xs-strong-line-height);
  letter-spacing: var(--typography-microcopy-xs-strong-letter-spacing);
}
.esa-collapsible__summary .esa-icon {
  flex-shrink: 0;
  color: var(--color-content-default-secondary, #646464);
}
.esa-alert-box {
  --_alert-bg: var(--color-background-utility-info-subtle, #fbfdff);
  --_alert-border: var(--color-border-utility-info, #acd8fc);
  --_alert-accent: var(--color-content-utility-info, #0d74ce);
  --_alert-icon-color: var(--_alert-accent);
  --_alert-title-color: var(--_alert-accent);
  --_alert-text-color: var(--alert-box-text-color, var(--color-content-default-secondary, #646464));
  display: flex;
  align-items: flex-start;
  gap: var(--spacing-300, 0.75rem);
  padding: var(--spacing-300, 0.75rem) var(--spacing-400, 1rem);
  border: var(--border-width-default, 1px) solid var(--_alert-border);
  border-radius: var(--radius-md, 0.5rem);
  background: var(--_alert-bg);
}
.esa-alert-box--success {
  --_alert-bg: var(--color-background-utility-success-subtle, #fbfefc);
  --_alert-border: var(--color-border-utility-success, #adddc0);
  --_alert-accent: var(--color-content-utility-success, #218358);
}
.esa-alert-box__icon {
  flex-shrink: 0;
  color: var(--_alert-icon-color);
  padding-top: 1px;
}
.esa-alert-box__body {
  flex: 1;
  min-width: 0;
}
.esa-alert-box__title {
  display: block;
  color: var(--_alert-title-color);
  margin-bottom: var(--spacing-050, 0.125rem);
}
.esa-alert-box__message {
  color: var(--_alert-text-color);
}
.esa-field-error {
  --_error-color: var(--color-content-utility-danger, #ce2c31);
  --_error-gap: var(--form-help-gap, 4px);
  display: flex;
  align-items: center;
  gap: var(--spacing-100, 4px);
  margin: 0;
  margin-block-start: var(--_error-gap);
  color: var(--_error-color);
}
.esa-field-error__icon {
  flex: none;
}
.esa-field-error__text {
  min-width: 0;
}
.esa-empty-state {
  --_empty-icon-size: var(--empty-state-icon-size-md, 48px);
  --_empty-gap: var(--spacing-200, 0.5rem);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  padding: var(--spacing-600, 2rem) var(--spacing-400, 1rem);
  gap: var(--_empty-gap);
}
.esa-empty-state__title {
  margin: 0;
  color: var(--color-content-default, #202020);
}
.esa-empty-state__description {
  margin: 0;
  color: var(--color-content-default-secondary, #646464);
  max-width: 360px;
}
.esa-empty-state__actions {
  margin-top: var(--spacing-200, 0.5rem);
}
.esa-empty-state__actions:empty {
  display: none;
}
.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  border: 0;
  overflow: hidden;
  white-space: nowrap;
  clip: rect(0 0 0 0);
  clip-path: inset(50%);
}
.esa-badge {
  --_badge-bg: var(--badge-bg, var(--color-background-elevation-raised, #fcfcfc));
  --_badge-text: var(--badge-text-color, var(--color-content-default-secondary, #646464));
  --_badge-border: var(--badge-border-color, var(--color-border-default, #cecece));
  --_badge-padding-y: var(--spacing-150, 0.375rem);
  --_badge-padding-x: var(--spacing-200, 0.5rem);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: calc(1lh + 2 * var(--_badge-padding-y));
  padding-block: var(--_badge-padding-y);
  padding-inline: var(--_badge-padding-x);
  border-radius: var(--radius-chip, var(--radius-sm, 0.25rem));
  background: var(--_badge-bg);
  color: var(--_badge-text);
  white-space: nowrap;
  box-sizing: border-box;
}
.esa-badge--sm {
  --_badge-padding-y: var(--spacing-100, 0.25rem);
  --_badge-padding-x: var(--spacing-150, 0.375rem);
}
.esa-badge--success {
  --_badge-bg: var(--color-background-utility-success-muted, #e6f6eb);
  --_badge-text: var(--color-content-utility-success, #218358);
  --_badge-border: var(--color-border-utility-success, #adddc0);
}
.esa-badge--warning {
  --_badge-bg: var(--color-background-utility-warning-muted, #fff7c2);
  --_badge-text: var(--color-content-utility-warning, #ab6400);
  --_badge-border: var(--color-border-utility-warning, #f3d673);
}
.esa-badge--danger {
  --_badge-bg: var(--color-background-utility-danger-muted, #feebec);
  --_badge-text: var(--color-content-utility-danger, #ce2c31);
  --_badge-border: var(--color-border-utility-danger, #fdbdbe);
}
.esa-badge--info {
  --_badge-bg: var(--color-background-utility-info-muted, #e6f4fe);
  --_badge-text: var(--color-content-utility-info, #0d74ce);
  --_badge-border: var(--color-border-utility-info, #acd8fc);
}
.esa-badge--neutral:not(.esa-badge--dot),
.esa-badge--success:not(.esa-badge--dot),
.esa-badge--warning:not(.esa-badge--dot),
.esa-badge--danger:not(.esa-badge--dot),
.esa-badge--info:not(.esa-badge--dot) {
  border: 1px solid var(--_badge-border, transparent);
}
.esa-badge--dot.esa-badge--success {
  --_badge-bg: var(--color-background-utility-success-hover, #2b9a66);
}
.esa-badge--dot.esa-badge--warning {
  --_badge-bg: var(--color-background-utility-warning-hover, #ffba18);
}
.esa-badge--dot.esa-badge--danger {
  --_badge-bg: var(--color-background-utility-danger-hover, #dc3e42);
}
.esa-badge--dot.esa-badge--info {
  --_badge-bg: var(--color-background-utility-info-hover, #0588f0);
}
@media (forced-colors: active) {
  .esa-badge {
    border: 1px solid CanvasText;
  }
}
.esa-nav-dropdown .esa-button__native > .esa-icon:last-child {
  transition: transform 0.15s ease;
}
.esa-nav-dropdown[open] .esa-button__native > .esa-icon:last-child {
  transform: rotate(180deg);
}
.stack {
  --gap: var(--spacing-400, 1rem);
  display: flex;
  flex-direction: column;
  gap: var(--gap);
}
.stack[data-split] > [data-split] {
  margin-block-end: auto;
}
.cluster {
  --gap: var(--spacing-300, 0.75rem);
  --align: center;
  --justify: flex-start;
  display: flex;
  flex-wrap: wrap;
  gap: var(--gap);
  align-items: var(--align);
  justify-content: var(--justify);
}
.repel {
  --gap: var(--spacing-400, 1rem);
  --align: center;
  display: flex;
  flex-wrap: wrap;
  gap: var(--gap);
  align-items: var(--align);
  justify-content: space-between;
}
```
