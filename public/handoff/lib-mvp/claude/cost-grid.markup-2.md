# Cost grid: markup, part 2 of 2

```html
                    value=""
                    size="md"
                  ></esa-textarea>
                  <span class="repel" data-gap="sm">
                    <span data-mark-remove="" hidden="">
                      <span
                        class="esa-button esa-button--variant-ghost esa-button--appearance-fill esa-button--sm"
                        ><button class="esa-button__native typography-microcopy-xs" type="button">
                          <span class="esa-button__label">Remove mark</span>
                        </button></span
                      >
                    </span>
                    <span data-mark-save="">
                      <span
                        class="esa-button esa-button--variant-primary esa-button--appearance-fill esa-button--sm"
                        ><button class="esa-button__native typography-microcopy-xs" type="button">
                          <span class="esa-button__label">Save mark</span>
                        </button></span
                      >
                    </span>
                  </span>
                </div>
              </esa-popover>
            </span>
          </td>
        </tr>
        <tr
          data-line="frg-sal-2"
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
                  aria-label="Travel kind — Fringe — Natural Resource Spec. 1"
                ></esa-select>
              </span>
              <span data-kind-pick="vehicles" hidden="">
                <esa-select
                  class="cbf-lct__select"
                  size="sm"
                  data-vehicle-kind-select="true"
                  placeholder="Pick a vehicle cost"
                  aria-label="Vehicle cost — Fringe — Natural Resource Spec. 1"
                ></esa-select> </span
              ><!-- …and 6 more like this (<span>) -->
              <span class="cbf-lct__derived" data-cell="ident-derived"
                >Fringe — Natural Resource Spec. 1</span
              >
              <span class="cbf-lct__fact cbf-lct__fact--label" data-fact="label"
                >Fringe — Natural Resource Spec. 1</span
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
                >Rate set on the Natural Resource Spec. 1 salary line — change it there.</span
              >
              <span class="cbf-lct__derived" data-cell="base"
                >$37,800 base · Natural Resource Spec. 1</span
              >
            </div>
          </td>
          <td class="cbf-lct__cell cbf-lct__cell--num">
            <strong class="cbf-lct__money" data-cell="amount">$13,268</strong>
          </td>
          <td class="cbf-lct__cell cbf-lct__cell--act">
            <span class="cbf-lct__hover" data-row-menu-wrap="" data-vendor-only="" hidden="">
              <esa-dropdown-menu position="below-end" data-row-menu="true" width="auto">
                <span
                  class="esa-button esa-button--variant-chrome esa-button--appearance-fill esa-button--sm cbf-lct__kebab"
                  ><button
                    class="esa-button__native typography-microcopy-xs"
                    type="button"
                    aria-label="Actions for this line — Fringe — Natural Resource Spec. 1"
                    title="Actions for this line — Fringe — Natural Resource Spec. 1"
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
                      aria-label="Mark this line for the vendor — Fringe — Natural Resource Spec. 1"
                      title="Mark this line for the vendor — Fringe — Natural Resource Spec. 1"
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
                      aria-label="Edit the mark on this line — Fringe — Natural Resource Spec. 1"
                      title="Edit the mark on this line — Fringe — Natural Resource Spec. 1"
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
                    >Fringe — Natural Resource Spec. 1</span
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
                    value=""
                    size="md"
                  ></esa-textarea>
                  <span class="repel" data-gap="sm">
                    <span data-mark-remove="" hidden="">
                      <span
                        class="esa-button esa-button--variant-ghost esa-button--appearance-fill esa-button--sm"
                        ><button class="esa-button__native typography-microcopy-xs" type="button">
                          <span class="esa-button__label">Remove mark</span>
                        </button></span
                      >
                    </span>
                    <span data-mark-save="">
                      <span
                        class="esa-button esa-button--variant-primary esa-button--appearance-fill esa-button--sm"
                        ><button class="esa-button__native typography-microcopy-xs" type="button">
                          <span class="esa-button__label">Save mark</span>
                        </button></span
                      >
                    </span>
                  </span>
                </div>
              </esa-popover>
            </span>
          </td>
        </tr>
        <!-- …and 2 more like this (<tr>) -->
      </tbody>
      <!-- …and 7 more like this (<tbody>) -->
      <tfoot class="cbf-lct__totals">
        <tr data-fringe-rollup="">
          <th scope="row" colspan="4">
            Personnel — fringe
            <span class="cbf-lct__note"
              >Generated from the salary lines above, at the fringe rate on each.</span
            >
          </th>
          <td class="cbf-lct__cell cbf-lct__cell--num">
            <span data-cat-total="personnel-fringe">$37,156</span>
          </td>
          <td class="cbf-lct__cell"></td>
        </tr>
        <tr>
          <th scope="row" colspan="4">
            Direct cost
            <span class="cbf-lct__note">Sum of every cost line above.</span>
          </th>
          <td class="cbf-lct__cell cbf-lct__cell--num">
            <span data-total="direct">$248,566</span>
          </td>
          <td class="cbf-lct__cell"></td>
        </tr>
        <!-- …and 2 more like this (<tr>) -->
        <tr class="cbf-lct__grand">
          <th scope="row" colspan="4">Total this contract period</th>
          <td class="cbf-lct__cell cbf-lct__cell--num">
            <span class="cbf-lct__grand-total" data-total="total">$305,830</span>
          </td>
          <td class="cbf-lct__cell"></td>
        </tr>
      </tfoot>
    </table>
  </div>
</section>
```
