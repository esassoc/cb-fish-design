// Handoff spec for /lib-mvp: the line item budget (LIB) entry screen cut to v1.
// Consumed only by the hub handoff CLI (npx handoff). What is in and out of v1 is
// decided in docs/lib-mvp-scope.md; this restates only what each section needs.
//
// The contract header around these sections is cbf-contract-shell, shared with
// /contract-overview and covered by that spec.

/** @type {{ sections: import('./search.mjs').HandoffSection[] }} */
export default {
  data: {
    fixture: 'src/data/lib-mvp.mjs',
    store: 'src/lib/lib-mvp-view.ts',
    enums: {
      'line shape': ['qty-rate', 'pct-of-base', 'lump'],
      'review status': ['draft', 'in-review', 'returned', 'approved'],
      'mark severity': ['required', 'question'],
      'indirect base': ['mtdc', 'tdc', 'sw', 'swf'],
    },
    notes: [
      'The review model (status, marks, addressed ticks) is src/data/lib-mvp-review.mjs.',
      'All names, dates and amounts are invented for the prototype.',
      'sessionStorage stands in for the backend. In production totals are computed server-side.',
    ],
  },
  sections: [
    {
      label: 'Reconciliation rail',
      selector: '[data-libmvp-rail]',
      intent:
        'What the vendor watches while they type: the running total against the Contract Value, the submit gates that still fail, the advisories the COR will see, and the Submit button.',
      decisions: [
        'Nine gates block submitting: positions named; no line past the contract period; travel has a destination; vehicles have a type; lump sums described; indirect rate selected; total within the Contract Value; every Required mark addressed; every child LIB passes the same checks.',
        'Only failing gates show by default. A toggle reveals the passing ones.',
        'Three advisories never block: indirect rate pending CO approval, fringe overridden, an expensed supply line over $5,000.',
        'The button reads "Resubmit line item budget" once the budget has been returned.',
        'The direct / indirect breakdown is not repeated here. The grid footer is its one home.',
        'The COR reads the rail but does not act on it. Return and Approve live in the review panel.',
      ],
      gotchas: [
        'The rail renders gates and never computes them: they arrive whole on EVENTS.totals from the grid, one row per entry.',
        'The progress bar clamps at 100%. The text below it states any overage.',
        'The rail stops sticking at the same width the sidebar wraps (1561px). Change one and the other has to follow.',
      ],
      acceptance: [
        'Submit is disabled while any gate fails, or while the budget is with the COR or approved.',
        'The total in the rail always equals the total in the grid footer.',
      ],
      js: ['src/components/lib-mvp/cbf-libmvp-reconcile-rail.astro', 'src/data/lib-mvp.mjs'],
    },
    {
      label: 'Review panel',
      selector: '[data-review-panel]',
      intent:
        'One review seen from both sides. The COR gets every mark and the two decisions, Return for revision or Approve. The vendor gets the same marks as a change list to work through before resubmitting.',
      decisions: [
        'One review cycle covers the contract LIB and every child subcontract LIB.',
        'A mark is Required (blocks approval and resubmitting) or Question (asks for an explanation), with a reason from a short fixed list and a note. One mark per line.',
        'The COR makes and edits marks on the grid row, never in this panel.',
        'The vendor sees marks as they are made. Private-until-return marks, a return memo and a cycle count are left for v2.',
        'Once approved the budget is locked, and later changes go through the contract change process.',
      ],
      gotchas: [
        '"Go to line" scrolls within the page for a mark on this LIB, and links to /lib-mvp/subcontract/<sheet>#<lineId> for a mark on a child LIB.',
        'The list is empty in the server HTML. Items are cloned from a template in the same section.',
        'The page opens on a seeded returned review: two Required marks and two Questions, one of them on the child LIB.',
      ],
      acceptance: [
        'Approve is blocked while any Required mark is open, and the panel says why.',
        'The vendor can tick "Mark addressed" only while the budget is returned.',
      ],
      js: ['src/components/lib-mvp/cbf-libmvp-review-panel.astro', 'src/data/lib-mvp-review.mjs'],
    },
    {
      label: 'Indirect rate',
      selector: '[data-libmvp-ic]',
      intent:
        'The one indirect rate this budget is charged at, on a single line: rate, agreement, base and status. Change opens a dialog with the approved rates and the facts of the one picked.',
      decisions: [
        'The vendor picks a rate and never types one. Rates, agreements, dates and approval are kept under Data management, Vendor indirect rates.',
        'v1 takes one rate. Several rates with month-by-month coverage are left for v2.',
        'The base decides which costs the rate reaches, so the scope is shown in words and cannot be edited.',
        'Under MTDC only the first $25,000 of each subaward counts toward the base.',
        'A rate pending CO approval can be picked. It passes the gate and is noted for the COR.',
      ],
      gotchas: [
        'Only the rate id is stored. Every other fact is derived from the rate record.',
        'Child subcontract LIBs have no indirect block.',
      ],
      acceptance: ['The picker is unavailable to the COR, and to the vendor while the budget is with the COR or approved.'],
      js: ['src/components/lib-mvp/cbf-libmvp-indirect-config.astro', 'src/data/lib-mvp.mjs'],
    },
    {
      label: 'Cost grid',
      selector: '[data-lct]',
      intent:
        'Where the vendor enters the budget: nine standard categories of cost lines, edited inline, with subtotals and a total that includes indirect and subcontracts.',
      decisions: [
        'A grid, not a modal per line, because lines depend on each other: fringe follows salary, a quantity can follow a position, and indirect follows its base. Add line appends an editable row in place.',
        'Each category captions its own columns. Quantity means months in Personnel and nights in a lodging line.',
        'Three line shapes: quantity × rate, percent of a base (fringe only, one per salary line, generated), and lump sum, which must be described.',
        'What a line is comes from a dropdown over a fixed list. Picking a vehicle type prefills the GSA rate as an editable default.',
        'A quantity can follow one position, one hop only. The row menu stops or resumes following.',
        'A subcontract is one line whose amount is the total of its child LIB, one level deep.',
      ],
      gotchas: [
        'The grid never does arithmetic. priceLines() reprices every line after each edit.',
        'Prefilling a vehicle rate never overwrites a number the vendor typed.',
        'Edits autosave on blur. In the prototype that is sessionStorage, one key per budget.',
        'The table cannot scroll inside its own box, because row menus and mark popovers have to escape it. The page reserves 68rem for it.',
      ],
      acceptance: [
        'The vendor can edit only while the budget is a draft or returned. The COR can mark lines only while it is in review.',
        'Changing a salary line updates its fringe, any quantity that follows it, indirect and the total together.',
      ],
      js: ['src/components/lib-mvp/cbf-libmvp-cost-table.astro', 'src/lib/lib-mvp-view.ts', 'src/data/lib-mvp.mjs'],
    },
  ],
};
