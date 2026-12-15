// lib-entry-nav — what /lib-entry passes to the contract header (round 6 "Phases",
// cbf-contract-frame) so the line item budget sits in the decided header as one of
// the contract's own pages. PROTOTYPE: the header is tried here first, before the
// other LIB screens and cbf-contract-shell's pages move to it.
//
// The menus and the steps are round 6's, unchanged. Three things are this contract's:
//   - the record (CR-411206, from lib-entry.mjs), instead of the nav prototype's CR-387553
//   - "Line item budget" as a page in the SOW menu, after Work element budgets (where
//     prod's find-page keywords already send "LIB")
//   - the phase dates, from the LIB's own period by round 6's two mock rules: Setup is
//     due 150 days before the start and runs the 90 days before that; Closeout is the
//     90 days after the end.
import { CONTRACT_TABS_V4, STAGES_V4 } from './contract-nav-v4.mjs';
import { contract } from './lib-entry.mjs';

export const LIB_PAGE = { slug: 'line-item-budget', label: 'Line item budget' };

export const LIB_RECORD = {
  number: contract.number,
  project: contract.project,
  title: `${contract.project} ${contract.projectTitle}`,
};

/** Round 6's menus with the LIB page added; `href` is where this page lives. */
export const libTabs = (href) =>
  CONTRACT_TABS_V4.map((t) =>
    t.key !== 'sow'
      ? t
      : {
          ...t,
          pages: t.pages.flatMap((p) => (p.slug === 'work-element-budgets' ? [p, { ...LIB_PAGE, href }] : [p])),
        },
  );

// Period 05/01/2026 to 04/30/2027 (lib-entry.mjs).
const DATES = {
  setup: 'Sep 3 – Dec 2, 2025',
  implementation: 'May 1, 2026 – Apr 30, 2027',
  closeout: 'May 1 – Jul 29, 2027',
  // The budget's review cycle 2: submitted 07/28/2026 (lib-review.mjs).
  change: 'Jul 28 – Aug 28, 2026',
};

/**
 * Round 6's stage lens on this contract's dates. The LIB's own mock is an active
 * contract (month 6 of 12) whose budget is back in review, which is round 6's
 * "change" stage: Setup reopened while Implementation carries on. That is the default.
 */
export const LIB_STAGES = STAGES_V4.map((s) => {
  const [setupState, , setupNote, setupLate] = s.phases.setup;
  return {
    ...s,
    phases: {
      setup: [
        setupState,
        s.key === 'change' ? DATES.change : DATES.setup,
        s.key === 'change' ? ['Budget in review', 'info'] : setupNote,
        setupLate,
      ],
      implementation: [s.phases.implementation[0], DATES.implementation],
      closeout: [s.phases.closeout[0], DATES.closeout],
    },
  };
});
export const LIB_DEFAULT_STAGE = 'change';
export const LIB_STAGE_KEY = 'cbf-lib-nav-stage';

/** The role lens with the header's role keys, so its menus hide what a contractor
 *  cannot open. The LIB components read anything that is not `cor` as the vendor. */
export const LIB_NAV_ROLES = [
  { key: 'contractor', label: 'Vendor', who: `${contract.sponsor} — entering this budget` },
  { key: 'cor', label: 'BPA COR', who: `${contract.bpaCor} — reviewing this budget for BPA` },
];
