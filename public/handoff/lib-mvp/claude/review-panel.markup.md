# Review panel: markup

```html
<section
  class="cbf-lmrp"
  data-review-panel=""
  data-libmvp-surface=""
  data-status="returned"
  aria-labelledby="cbf-lmrp-title"
>
  <div class="esa-card esa-card--outlined">
    <div class="esa-card__body typography-body-md">
      <div class="stack" data-gap="lg">
        <header class="cbf-lmrp__head">
          <div class="stack" data-gap="2xs">
            <div class="cluster" data-gap="xs">
              <h2 id="cbf-lmrp-title" class="typography-heading-md" data-rp-title="">
                BPA review of this budget
              </h2>
              <span data-rp-badge="">
                <span
                  class="esa-badge esa-badge--warning esa-badge--sm typography-microcopy-xs-strong"
                >
                  <span class="esa-badge__text">Returned for revision</span>
                </span>
              </span>
            </div>
            <p class="cbf-lmrp__status typography-body-md" data-rp-status="">
              Marguerite Ozuna returned this budget on 08/03/2026 · 2 required changes, 2 questions
              · 0 of 4 addressed
            </p>
          </div>
        </header>
        <div data-rp-role="vendor" data-rp-when="in-review">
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
                >This budget is with BPA</strong
              >
              <div class="esa-alert-box__message">
                It’s read-only while Marguerite Ozuna reviews it. Marks appear below as they’re
                made; you can work on them once the budget is returned to you.
              </div>
            </div>
          </div>
          <!-- script type="module" removed (455 bytes) -->
        </div>
        <div data-rp-when="approved">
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
              <strong class="esa-alert-box__title typography-label-sm-strong">Approved</strong>
              <div class="esa-alert-box__message">
                This line item budget is approved for FY2027 and locked. Later changes go through
                the contract change process. The marks below stay in the contract file.
              </div>
            </div>
          </div>
        </div>
        <p class="cbf-lmrp__howto typography-body-sm" data-rp-role="cor">
          Mark a line from its row in the budget below — on this LIB or a subcontract’s — with
          Required or Question, a reason, and what has to change. The vendor sees each mark as you
          make it.
        </p>
        <div class="stack" data-gap="sm">
          <ul class="cbf-lmrp__list stack" data-gap="xs" data-rp-list="" aria-label="Marked lines">
            <li
              class="cbf-lmrp__item"
              data-rp-item=""
              data-line-id="trv-4"
              data-budget="main"
              data-severity="required"
              data-addressed="false"
            >
              <div class="cbf-lmrp__item-body stack" data-gap="2xs">
                <div class="cluster" data-gap="2xs">
                  <span data-rp-sev="required">
                    <span
                      class="esa-badge esa-badge--danger esa-badge--sm typography-microcopy-xs-strong"
                    >
                      <span class="esa-badge__text">Required</span>
                    </span>
                  </span>
                  <span data-rp-sev="question">
                    <span
                      class="esa-badge esa-badge--warning esa-badge--sm typography-microcopy-xs-strong"
                    >
                      <span class="esa-badge__text">Question</span>
                    </span>
                  </span>
                  <span class="cbf-lmrp__line" data-rp-line="">Lodging — Boise, ID</span>
                  <span class="cbf-lmrp__sep" aria-hidden="true">·</span>
                  <span class="cbf-lmrp__cat typography-body-sm" data-rp-cat="">Travel</span>
                  <span data-rp-done-badge="">
                    <span
                      class="esa-badge esa-badge--success esa-badge--sm typography-microcopy-xs-strong"
                    >
                      <span class="esa-badge__text">Addressed</span>
                    </span>
                  </span>
                </div>
                <p class="cbf-lmrp__note typography-body-md">
                  <span class="cbf-lmrp__reason" data-rp-reason="">Rate needs support.</span>
                  <span data-rp-note=""
                    >Boise lodging is entered at $189 a night. The FY2026 published rate for Boise
                    is $178 — bring the rate down, or attach the conference block rate quote that
                    supports it.</span
                  >
                </p>
              </div>
              <div class="cbf-lmrp__item-actions cluster" data-gap="2xs">
                <span data-rp-goto="">
                  <span
                    class="esa-button esa-button--variant-secondary esa-button--appearance-soft esa-button--sm"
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
                          <path d="M5 12h14"></path>
                          <path d="m12 5 7 7-7 7"></path>
                        </svg>
                      </span>
                      <span class="esa-button__label"> Go to line </span>
                    </button></span
                  >
                </span>
                <span data-rp-goto-link="" hidden="">
                  <span
                    class="esa-button esa-button--variant-secondary esa-button--appearance-soft esa-button--sm"
                    ><a class="esa-button__native typography-microcopy-xs" href="#" role="button"
                      ><span class="esa-icon esa-icon--sm" aria-hidden="true">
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
                          <path d="m12 5 7 7-7 7"></path>
                        </svg>
                      </span>
                      <span class="esa-button__label"> Go to line </span></a
                    ></span
                  >
                </span>
                <span data-rp-role="vendor" class="cbf-lmrp__addressed">
                  <esa-checkbox
                    data-rp-addressed="true"
                    label="Mark addressed"
                    size="md"
                  ></esa-checkbox>
                </span>
              </div>
            </li>
            <li
              class="cbf-lmrp__item"
              data-rp-item=""
              data-line-id="sub-1"
              data-budget="main"
              data-severity="required"
              data-addressed="false"
            >
              <div class="cbf-lmrp__item-body stack" data-gap="2xs">
                <div class="cluster" data-gap="2xs">
                  <span data-rp-sev="required">
                    <span
                      class="esa-badge esa-badge--danger esa-badge--sm typography-microcopy-xs-strong"
                    >
                      <span class="esa-badge__text">Required</span>
                    </span>
                  </span>
                  <span data-rp-sev="question">
                    <span
                      class="esa-badge esa-badge--warning esa-badge--sm typography-microcopy-xs-strong"
                    >
                      <span class="esa-badge__text">Question</span>
                    </span>
                  </span>
                  <span class="cbf-lmrp__line" data-rp-line="">Genetics laboratory analysis</span>
                  <span class="cbf-lmrp__sep" aria-hidden="true">·</span>
                  <span class="cbf-lmrp__cat typography-body-sm" data-rp-cat="">Subcontracts</span>
                  <span data-rp-done-badge="">
                    <span
                      class="esa-badge esa-badge--success esa-badge--sm typography-microcopy-xs-strong"
                    >
                      <span class="esa-badge__text">Addressed</span>
                    </span>
                  </span>
                </div>
                <p class="cbf-lmrp__note typography-body-md">
                  <span class="cbf-lmrp__reason" data-rp-reason=""
                    >Supporting documentation required.</span
                  >
                  <span data-rp-note=""
                    >Attach the laboratory’s quote to the subcontract. A $28,000 subcontract can’t
                    be approved without it.</span
                  >
                </p>
              </div>
              <div class="cbf-lmrp__item-actions cluster" data-gap="2xs">
                <span data-rp-goto="">
                  <span
                    class="esa-button esa-button--variant-secondary esa-button--appearance-soft esa-button--sm"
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
                          <path d="M5 12h14"></path>
                          <path d="m12 5 7 7-7 7"></path>
                        </svg>
                      </span>
                      <span class="esa-button__label"> Go to line </span>
                    </button></span
                  >
                </span>
                <span data-rp-goto-link="" hidden="">
                  <span
                    class="esa-button esa-button--variant-secondary esa-button--appearance-soft esa-button--sm"
                    ><a class="esa-button__native typography-microcopy-xs" href="#" role="button"
                      ><span class="esa-icon esa-icon--sm" aria-hidden="true">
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
                          <path d="m12 5 7 7-7 7"></path>
                        </svg>
                      </span>
                      <span class="esa-button__label"> Go to line </span></a
                    ></span
                  >
                </span>
                <span data-rp-role="vendor" class="cbf-lmrp__addressed">
                  <esa-checkbox
                    data-rp-addressed="true"
                    label="Mark addressed"
                    size="md"
                  ></esa-checkbox>
                </span>
              </div>
            </li>
            <!-- …and 2 more like this (<li class="cbf-lmrp__item">) -->
          </ul>
          <div data-rp-empty="" hidden="">
            <div class="esa-empty-state esa-empty-state--sm">
              <h3 class="esa-empty-state__title typography-label-sm-strong">No lines are marked</h3>
              <p class="esa-empty-state__description typography-body-xs">
                Nothing on this budget or its subcontracts is marked for change.
              </p>
              <div class="esa-empty-state__actions typography-label-md"></div>
            </div>
          </div>
        </div>
        <div class="cbf-lmrp__decide repel" data-gap="sm" data-rp-role="cor">
          <p class="cbf-lmrp__decide-note typography-body-sm" data-rp-decide-note="">
            Returned to the vendor. You can decide again when they resubmit.
          </p>
          <div class="cluster" data-gap="xs">
            <span data-rp-return="">
              <span
                class="esa-button esa-button--variant-warning esa-button--appearance-outline esa-button--md esa-button--disabled"
                ><button
                  class="esa-button__native typography-microcopy-md"
                  type="button"
                  disabled=""
                >
                  <span class="esa-icon esa-icon--md" aria-hidden="true">
                    <svg
                      width="20"
                      height="20"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      focusable="false"
                    ></svg>
                  </span>
                  <span class="esa-button__label"> Return for revision </span>
                </button></span
              >
            </span>
            <span data-rp-approve="">
              <span
                class="esa-button esa-button--variant-primary esa-button--appearance-fill esa-button--md esa-button--disabled"
                ><button
                  class="esa-button__native typography-microcopy-md"
                  type="button"
                  disabled=""
                >
                  <span class="esa-icon esa-icon--md" aria-hidden="true">
                    <svg
                      width="20"
                      height="20"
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
                  <span class="esa-button__label">Approve budget</span>
                </button></span
              >
            </span>
          </div>
        </div>
      </div>
    </div>
  </div>
  <template data-rp-item-tpl="">
    <li class="cbf-lmrp__item" data-rp-item="" data-astro-cid-4r7c6nsz="">
      <div class="cbf-lmrp__item-body stack" data-gap="2xs" data-astro-cid-4r7c6nsz="">
        <div class="cluster" data-gap="2xs" data-astro-cid-4r7c6nsz="">
          <span data-rp-sev="required" data-astro-cid-4r7c6nsz="">
            <span
              class="esa-badge esa-badge--danger esa-badge--sm typography-microcopy-xs-strong"
              data-astro-cid-fuegmaj2=""
            >
              <span class="esa-badge__text" data-astro-cid-fuegmaj2="">Required</span>
            </span>
          </span>
          <span data-rp-sev="question" data-astro-cid-4r7c6nsz="">
            <span
              class="esa-badge esa-badge--warning esa-badge--sm typography-microcopy-xs-strong"
              data-astro-cid-fuegmaj2=""
            >
              <span class="esa-badge__text" data-astro-cid-fuegmaj2="">Question</span>
            </span>
          </span>
          <span class="cbf-lmrp__line" data-rp-line="" data-astro-cid-4r7c6nsz=""></span>
          <span class="cbf-lmrp__sep" aria-hidden="true" data-astro-cid-4r7c6nsz="">·</span>
          <span
            class="cbf-lmrp__cat typography-body-sm"
            data-rp-cat=""
            data-astro-cid-4r7c6nsz=""
          ></span>
          <span data-rp-done-badge="" data-astro-cid-4r7c6nsz="">
            <span
              class="esa-badge esa-badge--success esa-badge--sm typography-microcopy-xs-strong"
              data-astro-cid-fuegmaj2=""
            >
              <span class="esa-badge__text" data-astro-cid-fuegmaj2="">Addressed</span>
            </span>
          </span>
        </div>
        <p class="cbf-lmrp__note typography-body-md" data-astro-cid-4r7c6nsz="">
          <span class="cbf-lmrp__reason" data-rp-reason="" data-astro-cid-4r7c6nsz=""></span>
          <span data-rp-note="" data-astro-cid-4r7c6nsz=""></span>
        </p>
      </div>
      <div class="cbf-lmrp__item-actions cluster" data-gap="2xs" data-astro-cid-4r7c6nsz="">
        <span data-rp-goto="" data-astro-cid-4r7c6nsz="">
          <span
            class="esa-button esa-button--variant-secondary esa-button--appearance-soft esa-button--sm"
            data-astro-cid-vrvmhenx=""
            ><button
              class="esa-button__native typography-microcopy-xs"
              type="button"
              data-astro-cid-4r7c6nsz="true"
              data-astro-cid-vrvmhenx=""
            >
              <span class="esa-icon esa-icon--sm" aria-hidden="true" data-astro-cid-nl77h32w="">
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
                  data-astro-cid-nl77h32w=""
                >
                  <path d="M5 12h14"></path>
                  <path d="m12 5 7 7-7 7"></path>
                </svg>
              </span>
              <span class="esa-button__label" data-astro-cid-vrvmhenx=""> Go to line </span>
            </button></span
          >
        </span>
        <span data-rp-goto-link="" data-astro-cid-4r7c6nsz="">
          <span
            class="esa-button esa-button--variant-secondary esa-button--appearance-soft esa-button--sm"
            data-astro-cid-vrvmhenx=""
            ><a
              class="esa-button__native typography-microcopy-xs"
              href="#"
              role="button"
              data-astro-cid-4r7c6nsz="true"
              data-astro-cid-vrvmhenx=""
              ><span class="esa-icon esa-icon--sm" aria-hidden="true" data-astro-cid-nl77h32w="">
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
                  data-astro-cid-nl77h32w=""
                >
                  <path d="M5 12h14"></path>
                  <path d="m12 5 7 7-7 7"></path>
                </svg>
              </span>
              <span class="esa-button__label" data-astro-cid-vrvmhenx=""> Go to line </span></a
            ></span
          >
        </span>
        <span data-rp-role="vendor" class="cbf-lmrp__addressed" data-astro-cid-4r7c6nsz="">
          <esa-checkbox
            data-rp-addressed="true"
            label="Mark addressed"
            size="md"
            data-astro-cid-4r7c6nsz="true"
          ></esa-checkbox>
        </span>
      </div>
    </li>
  </template>
</section>
```
