# Cost grid: markup, part 1 of 2

```html
<section
  class="cbf-lct stack"
  data-gap="md"
  data-lct=""
  data-libmvp-surface=""
  data-budget="main"
  data-budget-kind="contract"
>
  <header class="repel" data-gap="sm">
    <span class="stack" data-gap="3xs">
      <h2 class="typography-heading-md">Line item budget</h2>
      <p class="cbf-lct__lede">CR-411206 · FY2027 · 05/01/2026–04/30/2027</p>
    </span>
    <span class="cluster" data-gap="xs">
      <span class="cbf-lct__saved" role="status" aria-live="polite">
        <span class="cluster" data-gap="3xs" data-saved="" hidden="">
          <span class="esa-icon esa-icon--sm" aria-hidden="true">
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              focusable="false"
            >
              <path d="M20 6 9 17l-5-5"></path>
            </svg>
          </span>
          <span>Saved</span>
        </span>
      </span>
      <span data-unfold-all=""
        ><span
          class="esa-button esa-button--variant-ghost esa-button--appearance-fill esa-button--sm"
          ><button class="esa-button__native typography-microcopy-xs" type="button">
            <span class="esa-icon esa-icon--sm" aria-hidden="true">
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                focusable="false"
              >
                <path d="m6 9 6 6 6-6"></path>
              </svg>
            </span>
            <span class="esa-button__label">Expand all</span>
          </button></span
        ></span
      >
      <span data-fold-all=""
        ><span
          class="esa-button esa-button--variant-ghost esa-button--appearance-fill esa-button--sm"
          ><button class="esa-button__native typography-microcopy-xs" type="button">
            <span class="esa-icon esa-icon--sm" aria-hidden="true">
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                focusable="false"
              >
                <path d="m18 15-6-6-6 6"></path>
              </svg>
            </span>
            <span class="esa-button__label">Collapse all</span>
          </button></span
        ></span
      >
    </span>
  </header>
  <div data-notice="in-review" hidden="">
    <div class="esa-alert-box esa-alert-box--info typography-body-sm">
      <div class="esa-alert-box__icon">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="10"></circle>
          <path d="M12 16v-4"></path>
          <path d="M12 8h.01"></path>
        </svg>
      </div>
      <div class="esa-alert-box__body">
        <strong class="esa-alert-box__title typography-label-sm-strong"
          >With the BPA COR for review</strong
        >
        <div class="esa-alert-box__message">
          You can’t edit the budget while it’s in review. It opens again if the COR returns it.
        </div>
      </div>
    </div>
  </div>
  <div data-notice="approved" hidden="">
    <div class="esa-alert-box esa-alert-box--success typography-body-sm">
      <div class="esa-alert-box__icon">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="10"></circle>
          <path d="m9 12 2 2 4-4"></path>
        </svg>
      </div>
      <div class="esa-alert-box__body">
        <strong class="esa-alert-box__title typography-label-sm-strong">Approved and locked</strong>
        <div class="esa-alert-box__message">
          Changes to this budget now go through a contract change.
        </div>
      </div>
    </div>
  </div>
  <!-- …and 2 more like this (<div>) -->
  <!-- overflow stays visible at desktop on purpose: the esa-popover mark editor,
       the esa-select panels and the esa-dropdown-menu menus position absolutely
       and cannot escape a clipping ancestor. Narrow viewports fall back to
       horizontal scrolling and accept the clipping. -->
  <div class="cbf-lct__scroll">
    <table class="cbf-lct__table" aria-label="Line item budget cost lines">
      <tbody data-cat="personnel-salary" data-collapsed="">
        <tr class="cbf-lct__cathead">
          <th scope="colgroup" colspan="4">
            <span class="repel cbf-lct__cathead-row" data-gap="sm">
              <span class="cluster" data-gap="2xs">
                <span data-cat-toggle="">
                  <span
                    class="esa-button esa-button--variant-chrome esa-button--appearance-fill esa-button--xs esa-button--icon-only"
                    ><button
                      class="esa-button__native typography-microcopy-2xs"
                      type="button"
                      aria-label="Show or hide Personnel — salary"
                      title="Show or hide Personnel — salary"
                      aria-expanded="false"
                    >
                      <span class="esa-icon esa-icon--xs" aria-hidden="true">
                        <svg
                          width="14"
                          height="14"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          stroke-width="2"
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          focusable="false"
                        >
                          <path d="m6 9 6 6 6-6"></path>
                        </svg>
                      </span></button
                  ></span>
                </span>
                <span class="cbf-lct__cat-icon" aria-hidden="true">
                  <span class="esa-icon esa-icon--sm" aria-hidden="true">
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      focusable="false"
                    >
                      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path>
                      <circle cx="9" cy="7" r="4"></circle>
                      <path d="M22 21v-2a4 4 0 0 0-3-3.87"></path>
                      <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
                    </svg>
                  </span>
                </span>
                <span class="cbf-lct__cat-label">Personnel — salary</span>
                <span class="cbf-lct__note" data-cat-count="">4 lines</span>
                <span data-cat-issues="" hidden="">
                  <span
                    class="esa-badge esa-badge--warning esa-badge--sm typography-microcopy-xs-strong"
                  >
                    <span class="esa-badge__text">Needs attention</span>
                  </span>
                </span>
                <span data-fringe-badge="" hidden="">
                  <span
                    class="esa-badge esa-badge--info esa-badge--sm typography-microcopy-xs-strong"
                  >
                    <span class="esa-badge__text"></span>
                  </span>
                </span>
                <esa-popover position="right" trigger="click" offset="6" appearance="default">
                  <span
                    class="esa-button esa-button--variant-ghost esa-button--appearance-fill esa-button--xs"
                    ><button
                      class="esa-button__native typography-microcopy-2xs"
                      type="button"
                      aria-expanded="false"
                    >
                      <span class="esa-icon esa-icon--xs" aria-hidden="true">
                        <svg
                          width="14"
                          height="14"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          stroke-width="2"
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          focusable="false"
                        >
                          <circle cx="12" cy="12" r="10"></circle>
                          <path d="M12 16v-4"></path>
                          <path d="M12 8h.01"></path>
                        </svg>
                      </span>
                      <span class="esa-button__label">Learn more</span>
                    </button></span
                  >
                  <div slot="content" class="cbf-lct__cat-note">
                    Positions, never names. Each line is time per person × staff × one rate, checked
                    against the 12-month period.
                  </div>
                </esa-popover>
              </span>
              <span class="cbf-lct__cat-add" data-vendor-only="">
                <span
                  class="esa-button esa-button--variant-primary esa-button--appearance-outline esa-button--sm"
                  ><button
                    class="esa-button__native typography-microcopy-xs"
                    type="button"
                    data-add-line="personnel-salary||qty-rate|"
                  >
                    <span class="esa-icon esa-icon--sm" aria-hidden="true">
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="2"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        focusable="false"
                      >
                        <path d="M5 12h14"></path>
                        <path d="M12 5v14"></path>
                      </svg>
                    </span>
                    <span class="esa-button__label"> Add line </span>
                  </button></span
                >
              </span>
            </span>
          </th>
          <td class="cbf-lct__cell cbf-lct__cell--num">
            <strong class="cbf-lct__money" data-cat-total="personnel-salary">$110,095</strong>
          </td>
          <td class="cbf-lct__cell cbf-lct__cell--act">
            <span data-vendor-only="">
              <esa-dropdown-menu position="below-end" data-cat-menu="personnel-salary" width="auto">
                <span
                  class="esa-button esa-button--variant-chrome esa-button--appearance-fill esa-button--sm cbf-lct__kebab"
                  ><button
                    class="esa-button__native typography-microcopy-xs"
                    type="button"
                    aria-label="Options for Personnel — salary"
                    title="Options for Personnel — salary"
                    aria-haspopup="menu"
                    aria-expanded="false"
                    aria-controls="menu"
                  >
                    <span class="esa-button__label">
                      <span class="esa-icon esa-icon--sm" aria-hidden="true">
                        <svg
                          width="16"
                          height="16"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          stroke-width="2"
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          focusable="false"
                        >
                          <circle cx="12" cy="12" r="1"></circle>
                          <circle cx="12" cy="5" r="1"></circle>
                          <circle cx="12" cy="19" r="1"></circle>
                        </svg>
                      </span>
                    </span></button
                ></span>
              </esa-dropdown-menu>
            </span>
          </td>
        </tr>
        <tr class="cbf-lct__colhead">
          <th scope="col" class="cbf-lct__col-line">Position title</th>
          <th scope="col" class="cbf-lct__col-qty">Time per person × staff</th>
          <th scope="col" class="cbf-lct__col-rate">Cost per unit</th>
          <th scope="col" class="cbf-lct__col-fringe">Fringe</th>
          <th scope="col" class="cbf-lct__col-num">Amount</th>
          <th scope="col" class="cbf-lct__col-act"><span class="cbf-lct__sr">Row actions</span></th>
        </tr>
        <tr data-line="sal-1" data-shape="qty-rate" data-cat="personnel-salary" data-block="">
          <td class="cbf-lct__cell cbf-lct__cell--line">
            <div class="stack" data-gap="2xs">
              <span data-kind-pick="travel" hidden="">
                <esa-select
                  class="cbf-lct__select"
                  size="sm"
                  data-travel-kind-select="true"
                  placeholder="Pick a travel kind"
                  aria-label="Travel kind — Natural Resource Spec. 3"
                ></esa-select>
              </span>
              <span data-kind-pick="vehicles" hidden="">
                <esa-select
                  class="cbf-lct__select"
                  size="sm"
                  data-vehicle-kind-select="true"
                  placeholder="Pick a vehicle cost"
                  aria-label="Vehicle cost — Natural Resource Spec. 3"
                ></esa-select> </span
              ><!-- …and 6 more like this (<span>) -->
              <span class="cbf-lct__derived" data-cell="ident-derived" hidden=""
                >Natural Resource Spec. 3</span
              >
              <span class="cbf-lct__fact cbf-lct__fact--label" data-fact="label"
                >Natural Resource Spec. 3</span
              >
              <span class="cbf-lct__fact cbf-lct__note" data-fact="desc" hidden=""></span>
              <span data-vendor-badge="" hidden="">
                <span
                  class="esa-badge esa-badge--info esa-badge--sm typography-microcopy-xs-strong"
                >
                  <span class="esa-badge__text">Vendor-defined</span>
                </span>
              </span>
              <span data-line-err="" hidden=""> </span>
              <span class="cbf-lct__mark stack" data-gap="3xs" data-mark="" data-sev="" hidden="">
                <span class="cluster" data-gap="2xs">
                  <span data-mark-sev="required">
                    <span
                      class="esa-badge esa-badge--danger esa-badge--sm typography-microcopy-xs-strong"
                    >
                      <span class="esa-badge__text">Required</span>
                    </span>
                  </span>
                  <span data-mark-sev="question">
                    <span
                      class="esa-badge esa-badge--warning esa-badge--sm typography-microcopy-xs-strong"
                    >
                      <span class="esa-badge__text">Question</span>
                    </span>
                  </span>
                  <span class="cbf-lct__mark-reason" data-mark-reason=""> </span>
                  <span data-mark-done="" hidden="">
                    <span
                      class="esa-badge esa-badge--success esa-badge--sm typography-microcopy-xs-strong"
                    >
                      <span class="esa-badge__text">Addressed</span>
                    </span>
                  </span>
                </span>
                <span class="cbf-lct__mark-note" data-mark-note=""></span>
                <span class="cbf-lct__note" data-mark-by=""> </span>
                <span data-mark-address-wrap="" data-vendor-only="" hidden="">
                  <esa-checkbox size="sm" data-mark-address="true" label="Addressed"></esa-checkbox>
                </span>
              </span>
            </div>
          </td>
          <td class="cbf-lct__cell cbf-lct__cell--qty">
            <div class="stack" data-gap="2xs">
              <span class="cluster cbf-lct__qty-chain" data-gap="2xs">
                <span class="cluster" data-gap="2xs" data-qty-typed="">
                  <esa-text-field
                    class="cbf-lct__field cbf-lct__field--qty"
                    size="sm"
                    data-field="qty"
                    value="10.5"
                    aria-label="Quantity — Natural Resource Spec. 3"
                  ></esa-text-field>
                  <esa-text-field
                    class="cbf-lct__field cbf-lct__field--unit"
                    size="sm"
                    data-field="qtyUnit"
                    data-unit-open="true"
                    value="months"
                    placeholder="Unit"
                    hidden=""
                    aria-label="Unit — Natural Resource Spec. 3"
                  ></esa-text-field>
                  <span data-unit-select="">
                    <esa-select
                      class="cbf-lct__select cbf-lct__select--unit"
                      size="sm"
                      data-time-unit-select="true"
                      placeholder="months"
                      aria-label="Time unit — Natural Resource Spec. 3"
                    ></esa-select>
                  </span>
                  <span class="cbf-lct__unit" data-unit-locked="" hidden="">months</span>
                </span>
                <span class="cluster" data-gap="2xs" data-staff="">
                  <span class="cbf-lct__times" aria-hidden="true">×</span>
                  <esa-text-field
                    class="cbf-lct__field cbf-lct__field--staff"
                    size="sm"
                    data-field="staff"
                    value="1"
                    aria-label="Staff on this line — Natural Resource Spec. 3"
                  ></esa-text-field>
                  <span class="cbf-lct__unit">staff</span>
                </span>
                <span class="cluster" data-gap="2xs" data-qty2="" hidden="">
                  <span class="cbf-lct__times" aria-hidden="true">×</span>
                  <esa-text-field
                    class="cbf-lct__field cbf-lct__field--qty"
                    size="sm"
                    data-field="qty2"
                    value=""
                    aria-label="Second quantity — Natural Resource Spec. 3"
                  ></esa-text-field>
                  <esa-text-field
                    class="cbf-lct__field cbf-lct__field--unit"
                    size="sm"
                    data-field="qty2Unit"
                    data-unit2-open="true"
                    value=""
                    placeholder="Unit"
                    aria-label="Second unit — Natural Resource Spec. 3"
                  ></esa-text-field>
                  <span class="cbf-lct__unit" data-unit2-locked="" hidden=""></span>
                </span>
              </span>
              <span data-months-wrap="" hidden="">
                <span
                  class="esa-badge esa-badge--danger esa-badge--sm typography-microcopy-xs-strong"
                >
                  <span class="esa-badge__text">Past contract period</span>
                </span>
              </span>
              <span class="stack" data-gap="3xs" data-qty-derived="" hidden="">
                <span class="cbf-lct__derived" data-cell="derived-qty">10.5 months</span>
                <span class="cbf-lct__note" data-cell="derived-src"></span>
              </span>
              <span class="cbf-lct__fact" data-fact="qty">10.5 months</span>
            </div>
          </td>
          <td class="cbf-lct__cell cbf-lct__cell--rate" colspan="1">
            <div class="stack" data-gap="2xs">
              <esa-text-field
                size="sm"
                prefix="$"
                suffix="/month"
                data-field="rate"
                value="4,750"
                aria-label="Cost per month — Natural Resource Spec. 3"
                class="cbf-lct__field cbf-lct__field--rate cbf-lct__field--rate-unit"
              ></esa-text-field>
              <span class="cbf-lct__fact" data-fact="rate">$4,750</span>
              <span class="cbf-lct__note" data-vehicle-note="" hidden=""></span>
            </div>
          </td>
          <td class="cbf-lct__cell cbf-lct__cell--fringe">
            <div class="stack" data-gap="2xs">
              <div class="cluster" data-gap="2xs" data-fringe="">
                <span class="cbf-lct__derived" data-fringe-default="">35.1% default ·</span>
                <span data-fringe-input="" hidden="">
                  <esa-text-field
                    class="cbf-lct__field cbf-lct__field--pct"
                    size="sm"
                    suffix="%"
                    data-field="fringePct"
                    value="35.1"
                    aria-label="Fringe rate — Natural Resource Spec. 3"
                  ></esa-text-field>
                </span>
                <span class="cbf-lct__fact" data-fact="fringe">35.1% fringe</span>
                <span class="cbf-lct__derived cbf-lct__fringe-amt" data-fringe-note=""
                  >$17,506</span
                >
              </div>
              <span class="cbf-lct__note" data-fringe-override="" hidden="">Own rate</span>
            </div>
          </td>
          <td class="cbf-lct__cell cbf-lct__cell--num">
            <strong class="cbf-lct__money" data-cell="amount">$49,875</strong>
          </td>
          <!-- …and 1 more like this (<td class="cbf-lct__cell cbf-lct__cell--line">) -->
        </tr>
        <tr data-line="sal-2" data-shape="qty-rate" data-cat="personnel-salary" data-block="">
          <td class="cbf-lct__cell cbf-lct__cell--line">
            <div class="stack" data-gap="2xs">
              <span data-kind-pick="travel" hidden="">
                <esa-select
                  class="cbf-lct__select"
                  size="sm"
                  data-travel-kind-select="true"
                  placeholder="Pick a travel kind"
                  aria-label="Travel kind — Natural Resource Spec. 1"
                ></esa-select>
              </span>
              <span data-kind-pick="vehicles" hidden="">
                <esa-select
                  class="cbf-lct__select"
                  size="sm"
                  data-vehicle-kind-select="true"
                  placeholder="Pick a vehicle cost"
                  aria-label="Vehicle cost — Natural Resource Spec. 1"
                ></esa-select> </span
              ><!-- …and 6 more like this (<span>) -->
              <span class="cbf-lct__derived" data-cell="ident-derived" hidden=""
                >Natural Resource Spec. 1</span
              >
              <span class="cbf-lct__fact cbf-lct__fact--label" data-fact="label"
                >Natural Resource Spec. 1</span
              >
              <span class="cbf-lct__fact cbf-lct__note" data-fact="desc" hidden=""></span>
              <span data-vendor-badge="" hidden="">
                <span
                  class="esa-badge esa-badge--info esa-badge--sm typography-microcopy-xs-strong"
                >
                  <span class="esa-badge__text">Vendor-defined</span>
                </span>
              </span>
              <span data-line-err="" hidden=""> </span>
              <span class="cbf-lct__mark stack" data-gap="3xs" data-mark="" data-sev="" hidden="">
                <span class="cluster" data-gap="2xs">
                  <span data-mark-sev="required">
                    <span
                      class="esa-badge esa-badge--danger esa-badge--sm typography-microcopy-xs-strong"
                    >
                      <span class="esa-badge__text">Required</span>
                    </span>
                  </span>
                  <span data-mark-sev="question">
                    <span
                      class="esa-badge esa-badge--warning esa-badge--sm typography-microcopy-xs-strong"
                    >
                      <span class="esa-badge__text">Question</span>
                    </span>
                  </span>
                  <span class="cbf-lct__mark-reason" data-mark-reason=""> </span>
                  <span data-mark-done="" hidden="">
                    <span
                      class="esa-badge esa-badge--success esa-badge--sm typography-microcopy-xs-strong"
                    >
                      <span class="esa-badge__text">Addressed</span>
                    </span>
                  </span>
                </span>
                <span class="cbf-lct__mark-note" data-mark-note=""></span>
                <span class="cbf-lct__note" data-mark-by=""> </span>
                <span data-mark-address-wrap="" data-vendor-only="" hidden="">
                  <esa-checkbox size="sm" data-mark-address="true" label="Addressed"></esa-checkbox>
                </span>
              </span>
            </div>
          </td>
          <td class="cbf-lct__cell cbf-lct__cell--qty">
            <div class="stack" data-gap="2xs">
              <span class="cluster cbf-lct__qty-chain" data-gap="2xs">
                <span class="cluster" data-gap="2xs" data-qty-typed="">
                  <esa-text-field
                    class="cbf-lct__field cbf-lct__field--qty"
                    size="sm"
                    data-field="qty"
                    value="12"
                    aria-label="Quantity — Natural Resource Spec. 1"
                  ></esa-text-field>
                  <esa-text-field
                    class="cbf-lct__field cbf-lct__field--unit"
                    size="sm"
                    data-field="qtyUnit"
                    data-unit-open="true"
                    value="months"
                    placeholder="Unit"
                    hidden=""
                    aria-label="Unit — Natural Resource Spec. 1"
                  ></esa-text-field>
                  <span data-unit-select="">
                    <esa-select
                      class="cbf-lct__select cbf-lct__select--unit"
                      size="sm"
                      data-time-unit-select="true"
                      placeholder="months"
                      aria-label="Time unit — Natural Resource Spec. 1"
                    ></esa-select>
                  </span>
                  <span class="cbf-lct__unit" data-unit-locked="" hidden="">months</span>
                </span>
                <span class="cluster" data-gap="2xs" data-staff="">
                  <span class="cbf-lct__times" aria-hidden="true">×</span>
                  <esa-text-field
                    class="cbf-lct__field cbf-lct__field--staff"
                    size="sm"
                    data-field="staff"
                    value="1"
                    aria-label="Staff on this line — Natural Resource Spec. 1"
                  ></esa-text-field>
                  <span class="cbf-lct__unit">staff</span>
                </span>
                <span class="cluster" data-gap="2xs" data-qty2="" hidden="">
                  <span class="cbf-lct__times" aria-hidden="true">×</span>
                  <esa-text-field
                    class="cbf-lct__field cbf-lct__field--qty"
                    size="sm"
                    data-field="qty2"
                    value=""
                    aria-label="Second quantity — Natural Resource Spec. 1"
                  ></esa-text-field>
                  <esa-text-field
                    class="cbf-lct__field cbf-lct__field--unit"
                    size="sm"
                    data-field="qty2Unit"
                    data-unit2-open="true"
                    value=""
                    placeholder="Unit"
                    aria-label="Second unit — Natural Resource Spec. 1"
                  ></esa-text-field>
                  <span class="cbf-lct__unit" data-unit2-locked="" hidden=""></span>
                </span>
              </span>
              <span data-months-wrap="" hidden="">
                <span
                  class="esa-badge esa-badge--danger esa-badge--sm typography-microcopy-xs-strong"
                >
                  <span class="esa-badge__text">Past contract period</span>
                </span>
              </span>
              <span class="stack" data-gap="3xs" data-qty-derived="" hidden="">
                <span class="cbf-lct__derived" data-cell="derived-qty">12 months</span>
                <span class="cbf-lct__note" data-cell="derived-src"></span>
              </span>
              <span class="cbf-lct__fact" data-fact="qty">12 months</span>
            </div>
          </td>
          <td class="cbf-lct__cell cbf-lct__cell--rate" colspan="1">
            <div class="stack" data-gap="2xs">
              <esa-text-field
                size="sm"
                prefix="$"
                suffix="/month"
                data-field="rate"
                value="3,150"
                aria-label="Cost per month — Natural Resource Spec. 1"
                class="cbf-lct__field cbf-lct__field--rate cbf-lct__field--rate-unit"
              ></esa-text-field>
              <span class="cbf-lct__fact" data-fact="rate">$3,150</span>
              <span class="cbf-lct__note" data-vehicle-note="" hidden=""></span>
            </div>
          </td>
          <td class="cbf-lct__cell cbf-lct__cell--fringe">
            <div class="stack" data-gap="2xs">
              <div class="cluster" data-gap="2xs" data-fringe="">
                <span class="cbf-lct__derived" data-fringe-default="">35.1% default ·</span>
                <span data-fringe-input="" hidden="">
                  <esa-text-field
                    class="cbf-lct__field cbf-lct__field--pct"
                    size="sm"
                    suffix="%"
                    data-field="fringePct"
                    value="35.1"
                    aria-label="Fringe rate — Natural Resource Spec. 1"
                  ></esa-text-field>
                </span>
                <span class="cbf-lct__fact" data-fact="fringe">35.1% fringe</span>
                <span class="cbf-lct__derived cbf-lct__fringe-amt" data-fringe-note=""
                  >$13,268</span
                >
              </div>
              <span class="cbf-lct__note" data-fringe-override="" hidden="">Own rate</span>
            </div>
          </td>
          <td class="cbf-lct__cell cbf-lct__cell--num">
            <strong class="cbf-lct__money" data-cell="amount">$37,800</strong>
          </td>
          <!-- …and 1 more like this (<td class="cbf-lct__cell cbf-lct__cell--line">) -->
        </tr>
        <!-- …and 2 more like this (<tr>) -->
      </tbody>
      <tbody data-cat="personnel-fringe" data-collapsed="">
        <tr class="cbf-lct__cathead">
          <th scope="colgroup" colspan="4">
            <span class="repel cbf-lct__cathead-row" data-gap="sm">
              <span class="cluster" data-gap="2xs">
                <span data-cat-toggle="">
                  <span
                    class="esa-button esa-button--variant-chrome esa-button--appearance-fill esa-button--xs esa-button--icon-only"
                    ><button
                      class="esa-button__native typography-microcopy-2xs"
                      type="button"
                      aria-label="Show or hide Personnel — fringe"
                      title="Show or hide Personnel — fringe"
                      aria-expanded="false"
                    >
                      <span class="esa-icon esa-icon--xs" aria-hidden="true">
                        <svg
                          width="14"
                          height="14"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          stroke-width="2"
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          focusable="false"
                        >
                          <path d="m6 9 6 6 6-6"></path>
                        </svg>
                      </span></button
                  ></span>
                </span>
                <span class="cbf-lct__cat-icon" aria-hidden="true">
                  <span class="esa-icon esa-icon--sm" aria-hidden="true">
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      focusable="false"
                    >
                      <line x1="19" x2="5" y1="5" y2="19"></line>
                      <circle cx="6.5" cy="6.5" r="2.5"></circle>
                      <circle cx="17.5" cy="17.5" r="2.5"></circle>
                    </svg>
                  </span>
                </span>
                <span class="cbf-lct__cat-label">Personnel — fringe</span>
                <span class="cbf-lct__note" data-cat-count="">4 lines</span>
                <span data-cat-issues="" hidden="">
                  <span
                    class="esa-badge esa-badge--warning esa-badge--sm typography-microcopy-xs-strong"
                  >
                    <span class="esa-badge__text">Needs attention</span>
                  </span>
                </span>
                <esa-popover position="right" trigger="click" offset="6" appearance="default">
                  <span
                    class="esa-button esa-button--variant-ghost esa-button--appearance-fill esa-button--xs"
                    ><button
                      class="esa-button__native typography-microcopy-2xs"
                      type="button"
                      aria-expanded="false"
                    >
                      <span class="esa-icon esa-icon--xs" aria-hidden="true">
                        <svg
                          width="14"
                          height="14"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          stroke-width="2"
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          focusable="false"
                        >
                          <circle cx="12" cy="12" r="10"></circle>
                          <path d="M12 16v-4"></path>
                          <path d="M12 8h.01"></path>
                        </svg>
                      </span>
                      <span class="esa-button__label">Learn more</span>
                    </button></span
                  >
                  <div slot="content" class="cbf-lct__cat-note">
                    One line per position, at the budget’s default rate unless the salary line sets
                    its own. Change rates on the salary lines.
                  </div>
                </esa-popover>
              </span>
              <span class="cbf-lct__cat-add" data-vendor-only="">
                <span class="cbf-lct__note">Set fringe on the salary lines.</span>
              </span>
            </span>
          </th>
          <td class="cbf-lct__cell cbf-lct__cell--num">
            <strong class="cbf-lct__money" data-cat-total="personnel-fringe">$37,156</strong>
          </td>
          <td class="cbf-lct__cell cbf-lct__cell--act"></td>
        </tr>
        <tr class="cbf-lct__colhead">
          <th scope="col" class="cbf-lct__col-line">Fringe on</th>
          <th scope="col" class="cbf-lct__col-qty">
            <span class="cbf-lct__sr">This section has no quantity column</span>
          </th>
          <th scope="col" class="cbf-lct__col-rate" colspan="2">Rate and base</th>
          <th scope="col" class="cbf-lct__col-num">Amount</th>
          <th scope="col" class="cbf-lct__col-act"><span class="cbf-lct__sr">Row actions</span></th>
        </tr>
        <tr
          data-line="frg-sal-1"
          data-shape="pct-of-base"
          data-cat="personnel-fringe"
          data-block=""
        >
          <td class="cbf-lct__cell cbf-lct__cell--line">
            <div class="stack" data-gap="2xs">
              <span data-kind-pick="travel" hidden="">
                <esa-select
                  class="cbf-lct__select"
                  size="sm"
                  data-travel-kind-select="true"
                  placeholder="Pick a travel kind"
                  aria-label="Travel kind — Fringe — Natural Resource Spec. 3"
                ></esa-select>
              </span>
              <span data-kind-pick="vehicles" hidden="">
                <esa-select
                  class="cbf-lct__select"
                  size="sm"
                  data-vehicle-kind-select="true"
                  placeholder="Pick a vehicle cost"
                  aria-label="Vehicle cost — Fringe — Natural Resource Spec. 3"
                ></esa-select> </span
              ><!-- …and 6 more like this (<span>) -->
              <span class="cbf-lct__derived" data-cell="ident-derived"
                >Fringe — Natural Resource Spec. 3</span
              >
              <span class="cbf-lct__fact cbf-lct__fact--label" data-fact="label"
                >Fringe — Natural Resource Spec. 3</span
              >
              <span class="cbf-lct__fact cbf-lct__note" data-fact="desc" hidden=""></span>
              <span data-vendor-badge="" hidden="">
                <span
                  class="esa-badge esa-badge--info esa-badge--sm typography-microcopy-xs-strong"
                >
                  <span class="esa-badge__text">Vendor-defined</span>
                </span>
              </span>
              <span data-line-err="" hidden=""> </span>
              <span class="cbf-lct__mark stack" data-gap="3xs" data-mark="" data-sev="" hidden="">
                <span class="cluster" data-gap="2xs">
                  <span data-mark-sev="required">
                    <span
                      class="esa-badge esa-badge--danger esa-badge--sm typography-microcopy-xs-strong"
                    >
                      <span class="esa-badge__text">Required</span>
                    </span>
                  </span>
                  <span data-mark-sev="question">
                    <span
                      class="esa-badge esa-badge--warning esa-badge--sm typography-microcopy-xs-strong"
                    >
                      <span class="esa-badge__text">Question</span>
                    </span>
                  </span>
                  <span class="cbf-lct__mark-reason" data-mark-reason=""> </span>
                  <span data-mark-done="" hidden="">
                    <span
                      class="esa-badge esa-badge--success esa-badge--sm typography-microcopy-xs-strong"
                    >
                      <span class="esa-badge__text">Addressed</span>
                    </span>
                  </span>
                </span>
                <span class="cbf-lct__mark-note" data-mark-note=""></span>
                <span class="cbf-lct__note" data-mark-by=""> </span>
                <span data-mark-address-wrap="" data-vendor-only="" hidden="">
                  <esa-checkbox size="sm" data-mark-address="true" label="Addressed"></esa-checkbox>
                </span>
              </span>
            </div>
          </td>
          <td class="cbf-lct__cell cbf-lct__cell--void">
            <span class="cbf-lct__void-mark">No quantity</span>
          </td>
          <td class="cbf-lct__cell cbf-lct__cell--rate" colspan="2">
            <div class="stack" data-gap="2xs">
              <span class="cbf-lct__ref" data-cell="fringe-pct">35.1%</span>
              <span class="cbf-lct__note" data-cell="fringe-src"
                >Rate set on the Natural Resource Spec. 3 salary line — change it there.</span
              >
              <span class="cbf-lct__derived" data-cell="base"
                >$49,875 base · Natural Resource Spec. 3</span
              >
            </div>
          </td>
          <td class="cbf-lct__cell cbf-lct__cell--num">
            <strong class="cbf-lct__money" data-cell="amount">$17,506</strong>
          </td>
          <td class="cbf-lct__cell cbf-lct__cell--act">
            <span class="cbf-lct__hover" data-row-menu-wrap="" data-vendor-only="" hidden="">
              <esa-dropdown-menu position="below-end" data-row-menu="true" width="auto">
                <span
                  class="esa-button esa-button--variant-chrome esa-button--appearance-fill esa-button--sm cbf-lct__kebab"
                  ><button
                    class="esa-button__native typography-microcopy-xs"
                    type="button"
                    aria-label="Actions for this line — Fringe — Natural Resource Spec. 3"
                    title="Actions for this line — Fringe — Natural Resource Spec. 3"
                    aria-haspopup="menu"
                    aria-expanded="false"
                    aria-controls="menu"
                  >
                    <span class="esa-button__label">
                      <span class="esa-icon esa-icon--sm" aria-hidden="true">
                        <svg
                          width="16"
                          height="16"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          stroke-width="2"
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          focusable="false"
                        >
                          <circle cx="12" cy="12" r="1"></circle>
                          <circle cx="12" cy="5" r="1"></circle>
                          <circle cx="12" cy="19" r="1"></circle>
                        </svg>
                      </span>
                    </span></button
                ></span>
              </esa-dropdown-menu>
            </span>
            <span data-mark-cell="" hidden="">
              <esa-popover
                position="left"
                trigger="click"
                offset="6"
                data-mark-popover="true"
                appearance="default"
              >
                <span data-mark-state="off">
                  <span
                    class="esa-button esa-button--variant-chrome esa-button--appearance-fill esa-button--sm esa-button--icon-only"
                    ><button
                      class="esa-button__native typography-microcopy-xs"
                      type="button"
                      aria-label="Mark this line for the vendor — Fringe — Natural Resource Spec. 3"
                      title="Mark this line for the vendor — Fringe — Natural Resource Spec. 3"
                      aria-expanded="false"
                    >
                      <span class="esa-icon esa-icon--sm" aria-hidden="true">
                        <svg
                          width="16"
                          height="16"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          stroke-width="2"
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          focusable="false"
                        >
                          <path
                            d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"
                          ></path>
                          <path d="m15 5 4 4"></path>
                        </svg>
                      </span></button
                  ></span>
                </span>
                <span data-mark-state="on" hidden="">
                  <span
                    class="esa-button esa-button--variant-chrome esa-button--appearance-fill esa-button--sm esa-button--icon-only"
                    ><button
                      class="esa-button__native typography-microcopy-xs"
                      type="button"
                      aria-label="Edit the mark on this line — Fringe — Natural Resource Spec. 3"
                      title="Edit the mark on this line — Fringe — Natural Resource Spec. 3"
                    >
                      <span class="esa-icon esa-icon--sm" aria-hidden="true">
                        <svg
                          width="16"
                          height="16"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          stroke-width="2"
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          focusable="false"
                        >
                          <path
                            d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"
                          ></path>
                          <path d="M12 9v4"></path>
                          <path d="M12 17h.01"></path>
                        </svg>
                      </span></button
                  ></span>
                </span>
                <div
                  slot="content"
                  class="cbf-lct__markform stack"
                  data-gap="sm"
                  data-mark-panel=""
                >
                  <span class="cbf-lct__panel-head">Mark this line for the vendor</span>
                  <span class="cbf-lct__note" data-mark-form-line=""
                    >Fringe — Natural Resource Spec. 3</span
                  >
                  <esa-radio-group
                    data-mark-sev-input="true"
                    size="md"
                    label="Type of mark"
                    orientation="vertical"
                  ></esa-radio-group>
                  <esa-select
                    data-mark-reason-input="true"
                    size="md"
                    label="Reason"
                    placeholder="Pick a reason"
                  ></esa-select>
                  <esa-textarea
                    data-mark-note-input="true"
                    label="Note to the vendor"
                    rows="3"
                    auto-resize=""
                    help-text="Say what to change, not just what’s wrong."
```
