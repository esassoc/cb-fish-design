// The spoke's prototype registry — the single source of truth that drives:
//   1. the home page index table (src/pages/index.astro),
//   2. (later) the per-route handoff bundles we capture (one per `route`),
//   3. (later) the runtime inspector's manifest lookup (/handoff/<slug>/…).
// Add a row here when you ship a new prototype; everything else reads from it.

export type PrototypeStatus = 'live' | 'in-progress' | 'archived';

export interface Prototype {
  /** URL-safe id. Also the handoff bundle subfolder name (public/handoff/<slug>/). */
  slug: string;
  title: string;
  description: string;
  /** Internal route, root-relative and base-less — wrap with withBase() at render. */
  route: string;
  /** ISO date (YYYY-MM-DD) the prototype was first built. */
  createdAt: string;
  /** Jira ticket id, e.g. "CBF-8117". Optional — not every prototype has one. */
  ticket?: string;
  status: PrototypeStatus;
}

// Authored in intended display order. The home page renders active
// (in-progress) prototypes first, in this array order, then the live ones under
// "Past explorations". Reorder rows here to reorder the landing page.
export const prototypes: Prototype[] = [
  // --- Active prototypes (in progress) ---
  {
    slug: 'biop-annual-review',
    title: 'BiOp annual review',
    description:
      'The yearly review of BiOp annual report metrics, moved out of the export spreadsheet: a HAL dashboard with sign-off by MPG, an editable grid for correcting metrics, a review map over the real BiOp population boundaries, flags for missing and out-of-range actuals, work just outside population boundaries, measure charts against targets, and the NOAA report.',
    route: '/biop-annual-review',
    createdAt: '2026-12-07',
    status: 'in-progress',
  },
  {
    slug: 'soy',
    title: 'Start-of-year (SOY) budgets',
    description:
      'The recommended future state of SOY: a cycle overview with next actions by role, a setup wizard, a projects workspace with a side panel, final decisions, transfers with reconciliation, close-out, and activity.',
    route: '/soy',
    createdAt: '2026-11-23',
    status: 'in-progress',
  },
  {
    slug: 'project-nav',
    title: 'Project header navigation',
    description:
      'A project record’s header: its status and one row of menus, Overview, Proposals and Reviews, Budget, Contracts and Work, Spending, Results and Files, holding every page of today’s Go to menu. Switch role and arrival in the prototype controls.',
    route: '/project-nav/summary',
    createdAt: '2026-11-11',
    status: 'in-progress',
  },
  {
    slug: 'contract-nav',
    title: 'Contract header navigation',
    description:
      'A contract record’s header: its status, a lifecycle track of Setup, Review and Approve, Report and Invoice and Closeout with each phase’s pages in its menu, and Overview and Files always at hand. Switch role, stage and arrival in the prototype controls.',
    route: '/contract-nav/summary',
    createdAt: '2026-11-10',
    status: 'in-progress',
  },
  {
    slug: 'capital-program',
    title: 'Capital program',
    description:
      'One shared record of every BPA F&W capital project — Hatchery, Land and Passage — with headroom against the Asset Plan, each project’s green-light pathway, a multi-year quarterly spending plan, requests, snapshots, and the year-end re-forecast.',
    route: '/capital-program',
    createdAt: '2026-10-22',
    status: 'in-progress',
  },
  {
    slug: 'lib-mvp',
    title: 'LIB MVP',
    description:
      'The LIB grid cut down to the v1 build scope: standard categories, one indirect rate, child LIBs for subcontracts, and the full COR review loop. Scope in docs/lib-mvp-scope.md.',
    route: '/lib-mvp',
    createdAt: '2026-10-20',
    status: 'in-progress',
  },
  {
    slug: 'lib-entry',
    title: 'LIB entry & COR review',
    description:
      'The vendor’s line item budget (LIB) grid, with cross-line dependencies in view. A role switch shows the BPA COR’s side: mark, return or approve.',
    route: '/lib-entry',
    createdAt: '2026-08-05',
    status: 'in-progress',
  },
  {
    slug: 'contract-overview',
    title: 'Contract overview',
    description:
      'The shared contract header in use on the Overview tab: who the next action is assigned to, the full task list for both sides, and the contract’s summary and contacts. Same contract and header as the LIB.',
    route: '/contract-overview',
    createdAt: '2026-10-20',
    status: 'in-progress',
  },
  {
    slug: 'project-budgets',
    title: 'Project budgets',
    description:
      'A new Funding area for managing project budgets by fiscal year and fund. Starts with the "Summary" landing — sub-nav across Baselines, SOY, Decisions, and Change requests (BOG), a photo/prose intro, and related report links.',
    route: '/project-budgets',
    createdAt: '2026-06-23',
    status: 'in-progress',
  },
  {
    slug: 'crs-commitments',
    title: 'BiOp landing page',
    description:
      "The landing page for the BiOp Reporting area — what BPA's biological opinion consultation work is and why it exists, then a sub-nav into the reporting views underneath it.",
    route: '/biop-reporting',
    createdAt: '2026-07-16',
    status: 'in-progress',
  },
  {
    slug: 'legacy-sow',
    title: 'Habitat Design Tool - Entrance',
    description:
      "A recreation of the real qa.cbfish.org SOW work elements screen — shows where a user discovers and launches the Habitat Design Tool from inside the actual product, via the new HD column and its linked Milestones page.",
    route: '/legacy/sow',
    createdAt: '2026-07-31',
    status: 'in-progress',
  },
  {
    slug: 'map-sow',
    title: 'Habitat Design Tool',
    description:
      'Map-based statement-of-work builder — draw work elements on a Leaflet map, compute pre-project metrics from digitized features, and export a formatted SOW.',
    route: '/map-sow',
    createdAt: '2026-06-22',
    status: 'in-progress',
  },
  {
    slug: 'home',
    title: 'CBFish homepage',
    description:
      'A static, in-design-system snapshot of the live cbfish.org landing — the shared home every prototype returns to via the logo and the Home breadcrumb.',
    route: '/home',
    createdAt: '2026-06-24',
    status: 'in-progress',
  },
  // --- Past explorations (live) ---
  {
    slug: 'rme-work-elements',
    title: 'RM&E landing page',
    description:
      "The landing page for RM&E reporting — what BPA's research, monitoring, and evaluation work is and why it exists, then a sub-nav into the views and admin screens underneath it.",
    route: '/rme-reporting',
    createdAt: '2026-07-23',
    status: 'live',
  },
  {
    slug: 'vendor-dashboard',
    title: 'Vendor dashboard',
    description:
      "Vendor’s invoices & financial-outlook view — cross-contract money position, a needs-attention strip, and a sortable invoices grid with a click-through detail drawer.",
    route: '/vendor-dashboard',
    createdAt: '2026-06-15',
    status: 'live',
  },
  {
    slug: 'vendor-invoice',
    title: 'Vendor invoice submission',
    description:
      'Three-step wizard: upload a PDF invoice, enter metadata + contract reference + line items, then review and submit.',
    route: '/vendor-invoice',
    createdAt: '2026-06-15',
    status: 'live',
  },
  {
    slug: 'my-work',
    title: 'Dashboard (COR landing)',
    description:
      'The COR’s landing dashboard, focused on the invoice workspace: a status summary of every invoice on the COR’s contracts above a queue of the ones awaiting review, each opening its full review page.',
    route: '/my-work',
    createdAt: '2026-07-13',
    status: 'live',
  },
  {
    slug: 'lib-pi-editing',
    title: 'LIB & PI document editing',
    description:
      'Unlock LIB and PI document edits when business rules allow: replace a file in place, keep its details, reset approvals, and alert the COR if it was approved.',
    route: '/lib-pi-editing',
    createdAt: '2026-07-23',
    ticket: 'CBF-8204',
    status: 'live',
  },
  {
    slug: 'search',
    title: 'Global search & command palette',
    description:
      'Omni-search command palette (⌘K) plus a full /search results page with faceted filtering.',
    route: '/search',
    createdAt: '2026-06-04',
    ticket: 'CBF-8117',
    status: 'live',
  },
];

/**
 * Prototypes in authored (display) order, optionally filtered by status.
 * The home page uses this to render active items first, then the live ones.
 */
export const prototypesByStatus = (status: PrototypeStatus): Prototype[] =>
  prototypes.filter((p) => p.status === status);
