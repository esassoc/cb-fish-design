# Reconciliation rail: markup

```html
<aside
  class="cbf-libmvp-rail stack"
  data-gap="lg"
  data-libmvp-rail=""
  data-libmvp-surface=""
  aria-label="Budget reconciliation and submit checklist"
>
  <header class="stack" data-gap="3xs">
    <div class="repel" data-gap="sm">
      <h2 class="typography-heading-md">Reconciliation</h2>
      <span class="cbf-libmvp-rail__status">
        <span data-rail-status="draft" hidden="">
          <span class="esa-badge esa-badge--secondary esa-badge--sm typography-microcopy-xs-strong">
            <span class="esa-badge__text">Draft</span>
          </span> </span
        ><span data-rail-status="in-review" hidden="">
          <span class="esa-badge esa-badge--info esa-badge--sm typography-microcopy-xs-strong">
            <span class="esa-badge__text">In review</span>
          </span> </span
        ><!-- …and 2 more like this (<span>) -->
      </span>
    </div>
    <p class="cbf-libmvp-rail__lede typography-body-sm">Contract CR-411206 · FY2027</p>
  </header>
  <div class="cbf-libmvp-rail__total" data-stat-total="">
    <div class="esa-stat">
      <div class="esa-stat__value typography-display-sm">$305,830</div>
      <div class="esa-stat__label typography-label-md">Line item budget total</div>
      <div class="esa-stat__sub typography-body-sm">of the $312,500 Contract Value</div>
    </div>
  </div>
  <div class="stack" data-gap="xs" data-meter="">
    <div
      class="esa-progress-bar esa-progress-bar--lg esa-progress-bar--primary"
      role="progressbar"
      aria-valuenow="98"
      aria-valuemin="0"
      aria-valuemax="100"
      aria-label="Committed against Contract Value"
    >
      <div class="esa-progress-bar__header typography-body-md">
        <span class="esa-progress-bar__label typography-label-md"
          >Committed against Contract Value</span
        >
        <span class="esa-progress-bar__value">97.9%</span>
      </div>
      <div class="esa-progress-bar__track">
        <div class="esa-progress-bar__fill" style="width: 97.9%"></div>
      </div>
    </div>
    <p class="cbf-libmvp-rail__remaining typography-body-sm" data-remaining="">$6,670 remaining</p>
  </div>
  <section class="cbf-libmvp-rail__gate stack" data-gap="sm" aria-label="Submit checklist">
    <div class="repel" data-gap="sm">
      <h3 class="typography-title">Before you submit</h3>
      <span class="cbf-libmvp-rail__count typography-body-sm" role="status" data-gate-count=""
        >7 of 9 clear</span
      >
    </div>
    <ul
      class="cbf-libmvp-rail__list stack"
      data-gap="2xs"
      data-checks=""
      id="cbf-libmvp-rail-checks"
    >
      <li class="cbf-libmvp-rail__check repel is-pass" data-gap="sm" data-check="named">
        <span class="cbf-libmvp-rail__body">
          <span class="cbf-libmvp-rail__mark cbf-libmvp-rail__mark--pass">
            <span class="esa-icon esa-icon--sm" role="img" aria-label="Clear">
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
                <circle cx="12" cy="12" r="10"></circle>
                <path d="m9 12 2 2 4-4"></path>
              </svg>
            </span>
          </span>
          <span class="cbf-libmvp-rail__mark cbf-libmvp-rail__mark--fail">
            <span class="esa-icon esa-icon--sm" role="img" aria-label="Needs attention">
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
                <circle cx="12" cy="12" r="10"></circle>
                <line x1="12" x2="12" y1="8" y2="12"></line>
                <line x1="12" x2="12.01" y1="16" y2="16"></line>
              </svg>
            </span>
          </span>
          <span class="cbf-libmvp-rail__text">
            <span class="cbf-libmvp-rail__label typography-body-sm" data-row-label=""
              >Every position is named</span
            >
            <span class="cbf-libmvp-rail__detail typography-body-sm" data-row-detail=""
              >4 positions on this budget</span
            >
          </span>
        </span>
      </li>
      <li class="cbf-libmvp-rail__check repel is-pass" data-gap="sm" data-check="months">
        <span class="cbf-libmvp-rail__body">
          <span class="cbf-libmvp-rail__mark cbf-libmvp-rail__mark--pass">
            <span class="esa-icon esa-icon--sm" role="img" aria-label="Clear">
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
                <circle cx="12" cy="12" r="10"></circle>
                <path d="m9 12 2 2 4-4"></path>
              </svg>
            </span>
          </span>
          <span class="cbf-libmvp-rail__mark cbf-libmvp-rail__mark--fail">
            <span class="esa-icon esa-icon--sm" role="img" aria-label="Needs attention">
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
                <circle cx="12" cy="12" r="10"></circle>
                <line x1="12" x2="12" y1="8" y2="12"></line>
                <line x1="12" x2="12.01" y1="16" y2="16"></line>
              </svg>
            </span>
          </span>
          <span class="cbf-libmvp-rail__text">
            <span class="cbf-libmvp-rail__label typography-body-sm" data-row-label=""
              >No line runs past the contract period</span
            >
            <span class="cbf-libmvp-rail__detail typography-body-sm" data-row-detail=""
              >Every line within 12 months</span
            >
          </span>
        </span>
      </li>
      <li class="cbf-libmvp-rail__check repel is-fail" data-gap="sm" data-check="located">
        <span class="cbf-libmvp-rail__body">
          <span class="cbf-libmvp-rail__mark cbf-libmvp-rail__mark--pass">
            <span class="esa-icon esa-icon--sm" role="img" aria-label="Clear">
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
                <circle cx="12" cy="12" r="10"></circle>
                <path d="m9 12 2 2 4-4"></path>
              </svg>
            </span>
          </span>
          <span class="cbf-libmvp-rail__mark cbf-libmvp-rail__mark--fail">
            <span class="esa-icon esa-icon--sm" role="img" aria-label="Needs attention">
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
                <circle cx="12" cy="12" r="10"></circle>
                <line x1="12" x2="12" y1="8" y2="12"></line>
                <line x1="12" x2="12.01" y1="16" y2="16"></line>
              </svg>
            </span>
          </span>
          <span class="cbf-libmvp-rail__text">
            <span class="cbf-libmvp-rail__label typography-body-sm" data-row-label=""
              >Every travel line has a destination</span
            >
            <span class="cbf-libmvp-rail__detail typography-body-sm" data-row-detail=""
              >1 line with no destination</span
            >
          </span>
        </span>
      </li>
      <!-- …and 6 more like this (<li class="cbf-libmvp-rail__check repel is-pass">) -->
    </ul>
    <div class="cbf-libmvp-rail__toggle" data-gate-toggle-wrap="">
      <span class="esa-button esa-button--variant-ghost esa-button--appearance-fill esa-button--sm"
        ><button
          class="esa-button__native typography-microcopy-xs"
          type="button"
          data-gate-toggle="true"
          aria-expanded="false"
          aria-controls="cbf-libmvp-rail-checks"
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
              <path d="m6 9 6 6 6-6"></path>
            </svg>
          </span>
          <span class="esa-button__label"> Show passing checks </span>
        </button></span
      >
    </div>
  </section>
  <section
    class="cbf-libmvp-rail__notes stack"
    data-gap="sm"
    aria-label="Noted for the COR"
    data-advisories=""
  >
    <div class="stack" data-gap="3xs">
      <h3 class="typography-title">Noted for the COR</h3>
      <p class="cbf-libmvp-rail__detail typography-body-sm">
        These don’t block submitting. The COR sees each one.
      </p>
    </div>
    <ul class="cbf-libmvp-rail__list stack" data-gap="2xs" data-advisory-list="">
      <li class="cbf-libmvp-rail__note" data-advisory="rate-pending" hidden="">
        <span class="cbf-libmvp-rail__body">
          <span class="cbf-libmvp-rail__mark cbf-libmvp-rail__mark--info">
            <span class="esa-icon esa-icon--sm" role="img" aria-label="Noted">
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
                <circle cx="12" cy="12" r="10"></circle>
                <path d="M12 16v-4"></path>
                <path d="M12 8h.01"></path>
              </svg>
            </span>
          </span>
          <span class="cbf-libmvp-rail__text">
            <span class="cbf-libmvp-rail__label typography-body-sm" data-row-label=""
              >Indirect rate pending CO approval</span
            >
            <span class="cbf-libmvp-rail__detail typography-body-sm" data-row-detail=""></span>
          </span>
        </span>
      </li>
      <li class="cbf-libmvp-rail__note" data-advisory="fringe">
        <span class="cbf-libmvp-rail__body">
          <span class="cbf-libmvp-rail__mark cbf-libmvp-rail__mark--info">
            <span class="esa-icon esa-icon--sm" role="img" aria-label="Noted">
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
                <circle cx="12" cy="12" r="10"></circle>
                <path d="M12 16v-4"></path>
                <path d="M12 8h.01"></path>
              </svg>
            </span>
          </span>
          <span class="cbf-libmvp-rail__text">
            <span class="cbf-libmvp-rail__label typography-body-sm" data-row-label=""
              >Fringe overridden</span
            >
            <span class="cbf-libmvp-rail__detail typography-body-sm" data-row-detail=""
              >3 lines off the 35.1% default</span
            >
          </span>
        </span>
      </li>
      <li class="cbf-libmvp-rail__note" data-advisory="expensed-over">
        <span class="cbf-libmvp-rail__body">
          <span class="cbf-libmvp-rail__mark cbf-libmvp-rail__mark--info">
            <span class="esa-icon esa-icon--sm" role="img" aria-label="Noted">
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
                <circle cx="12" cy="12" r="10"></circle>
                <path d="M12 16v-4"></path>
                <path d="M12 8h.01"></path>
              </svg>
            </span>
          </span>
          <span class="cbf-libmvp-rail__text">
            <span class="cbf-libmvp-rail__label typography-body-sm" data-row-label=""
              >Expensed supply lines over $5,000</span
            >
            <span class="cbf-libmvp-rail__detail typography-body-sm" data-row-detail=""
              >1 line — could hold an item to capitalize</span
            >
          </span>
        </span>
      </li>
    </ul>
  </section>
  <p class="cbf-libmvp-rail__cor typography-body-sm">
    You’re viewing the vendor’s reconciliation. Return or approve the budget from your review, next
    to the marks you made.
  </p>
  <div class="cbf-libmvp-rail__submit stack" data-gap="xs">
    <span
      class="esa-button esa-button--variant-primary esa-button--appearance-fill esa-button--lg esa-button--disabled"
      ><button
        class="esa-button__native typography-microcopy-lg"
        type="button"
        disabled=""
        data-submit="true"
        aria-describedby="cbf-libmvp-rail-reason"
      >
        <span class="esa-button__label">Resubmit line item budget</span>
      </button></span
    >
    <p
      class="cbf-libmvp-rail__reason typography-body-sm"
      id="cbf-libmvp-rail-reason"
      data-submit-reason=""
    >
      2 checks still stand between you and submitting.
    </p>
    <p class="cbf-libmvp-rail__reason typography-body-sm" data-submit-email="">
      Marguerite Ozuna, the BPA COR, gets an email when you submit.
    </p>
  </div>
  <template data-check-tpl="">
    <li
      class="cbf-libmvp-rail__check repel is-fail"
      data-gap="sm"
      data-check=""
      data-astro-cid-e46c6p4t=""
    >
      <span class="cbf-libmvp-rail__body" data-astro-cid-e46c6p4t="">
        <span class="cbf-libmvp-rail__mark cbf-libmvp-rail__mark--pass" data-astro-cid-e46c6p4t="">
          <span
            class="esa-icon esa-icon--sm"
            role="img"
            aria-label="Clear"
            data-astro-cid-nl77h32w=""
          >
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
              <circle cx="12" cy="12" r="10"></circle>
              <path d="m9 12 2 2 4-4"></path>
            </svg>
          </span>
        </span>
        <span class="cbf-libmvp-rail__mark cbf-libmvp-rail__mark--fail" data-astro-cid-e46c6p4t="">
          <span
            class="esa-icon esa-icon--sm"
            role="img"
            aria-label="Needs attention"
            data-astro-cid-nl77h32w=""
          >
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
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="12" x2="12" y1="8" y2="12"></line>
              <line x1="12" x2="12.01" y1="16" y2="16"></line>
            </svg>
          </span>
        </span>
        <span class="cbf-libmvp-rail__text" data-astro-cid-e46c6p4t="">
          <span
            class="cbf-libmvp-rail__label typography-body-sm"
            data-row-label=""
            data-astro-cid-e46c6p4t=""
          ></span>
          <span
            class="cbf-libmvp-rail__detail typography-body-sm"
            data-row-detail=""
            data-astro-cid-e46c6p4t=""
          ></span>
        </span>
      </span>
    </li>
  </template>
  <template data-advisory-tpl="">
    <li class="cbf-libmvp-rail__note" data-advisory="" data-astro-cid-e46c6p4t="">
      <span class="cbf-libmvp-rail__body" data-astro-cid-e46c6p4t="">
        <span class="cbf-libmvp-rail__mark cbf-libmvp-rail__mark--info" data-astro-cid-e46c6p4t="">
          <span
            class="esa-icon esa-icon--sm"
            role="img"
            aria-label="Noted"
            data-astro-cid-nl77h32w=""
          >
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
              <circle cx="12" cy="12" r="10"></circle>
              <path d="M12 16v-4"></path>
              <path d="M12 8h.01"></path>
            </svg>
          </span>
        </span>
        <span class="cbf-libmvp-rail__text" data-astro-cid-e46c6p4t="">
          <span
            class="cbf-libmvp-rail__label typography-body-sm"
            data-row-label=""
            data-astro-cid-e46c6p4t=""
          ></span>
          <span
            class="cbf-libmvp-rail__detail typography-body-sm"
            data-row-detail=""
            data-astro-cid-e46c6p4t=""
          ></span>
        </span>
      </span>
    </li>
  </template>
</aside>
```
