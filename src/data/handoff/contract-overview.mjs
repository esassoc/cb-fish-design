// Handoff spec for /contract-overview: the contract header in use on the
// Overview tab (labeled Workflow in the tab strip), and the sections under it.
// Consumed only by the hub handoff CLI (npx handoff).

/** @type {{ sections: import('./search.mjs').HandoffSection[] }} */
export default {
  data: {
    fixture: 'src/data/contract-shell.mjs',
    enums: {
      phase: ['pre-award', 'active', 'closeout', 'closed'],
      'action owner': ['vendor', 'cor', 'bpa'],
      'demo state': ['vendor-action', 'cor-action', 'bpa', 'quiet', 'closeout'],
    },
    notes: [
      'Contacts, work elements and activity are in src/data/contract-overview.mjs.',
      'All names, dates and amounts are invented for the prototype. Its "today" is fixed at 2026-10-20.',
    ],
  },
  sections: [
    {
      label: 'Contract header',
      selector: '.cbf-cs__head',
      intent:
        'The header every contract page shares. It says which contract this is and what phase it is in, who the next action is assigned to, and what that action is.',
      decisions: [
        'The next action belongs to the contract, so it is the same on every tab. Actions that belong to one tab go in that tab’s own toolbar.',
        'Assigned to you: the most urgent action, its due date, one primary button, and a menu for the rest. Assigned to someone else: what they owe and when, with no button.',
        'When nothing is due the line stays and names the next scheduled thing, so the layout does not jump.',
        'An action can belong to BPA staff who never sign in, such as a CO signature. It has no button for anyone, but the header still shows what the contract is waiting on.',
        'Actions are computed from workflow state. v1 has no hand-made to-dos.',
      ],
      gotchas: [
        'Every role and state combination is in the server HTML. CSS shows one, from data-cbf-role and data-contract-state on <html>.',
        'This page has no prototype controls. It opens in the state last picked on /lib-entry, or use ?state=<demo state>.',
        'Links to pages the prototype does not build carry #goto:<tab>/<page> and show a message.',
      ],
      acceptance: ['The header, the task list and the tab badges agree for every role and state.'],
      js: ['src/components/contract-shell/cbf-contract-shell.astro', 'src/data/contract-shell.mjs'],
    },
    {
      label: 'Workflow view',
      selector: '#contract-workflow',
      intent:
        'Where the contract stands: its phase, the contract-wide tracks such as invoices and an open change request, and a grid of work elements against compliance, budget, reporting and milestones.',
      decisions: [
        'Setup, issuance and closeout show a stage strip. Implementation is only a label with the month of the period.',
        'Each grid cell links to that work element in the matching section.',
        'It comes first and spans the full width, because the grid needs the room.',
      ],
      js: ['src/components/contract-shell/cbf-contract-workflow.astro'],
    },
    {
      label: 'Tasks',
      selector: '#contract-tasks',
      intent:
        'Every open task on the contract, for the vendor, the COR and BPA, with who it is assigned to and when it is due.',
      decisions: [
        'The header shows one task. This is where its "View all tasks" lands.',
        'The viewer’s own tasks come first and read "You".',
        'An overdue task carries a badge beside its date.',
      ],
      js: ['src/components/contract-shell/cbf-contract-tasks.astro', 'src/data/contract-shell.mjs'],
    },
    {
      label: 'Status',
      selector: '#contract-status',
      intent:
        'Whether anything is off track: deliverables, environmental compliance, status reports and budget, each a figure that links to the tab with the detail.',
      decisions: [
        'The Overview summarizes and links. The full grids live on their own tabs.',
        'Budget compares the share of the contract value spent with the share of the period gone.',
      ],
      gotchas: ['The running balance is left out on purpose until how it is calculated is settled.'],
      js: ['src/components/contract-shell/cbf-contract-health.astro', 'src/data/contract-overview.mjs'],
    },
    {
      label: 'Scope',
      selector: '#contract-scope',
      intent:
        'What the contract pays for: its work elements rolled up by accrual category, with each category’s share of the budget, largest first.',
      decisions: ['The work element grid stays on the Scope tab. This links there and to the SOW report.'],
      js: ['src/components/contract-shell/cbf-contract-scope-summary.astro'],
    },
    {
      label: 'Recent activity',
      selector: '#contract-activity',
      intent: 'The last handoffs between the vendor and BPA, newest first. The header shows only the latest one.',
      js: ['src/components/contract-shell/cbf-contract-activity.astro'],
    },
    {
      label: 'Key contacts',
      selector: '#contract-contacts',
      intent:
        'The five people you reach for on a contract, with email and phone: COR, contracting officer, environmental compliance lead, and the vendor’s contract manager and technical contact.',
      decisions: ['The full contact table opens in a side drawer.'],
      js: ['src/components/contract-shell/cbf-contract-people.astro'],
    },
    {
      label: 'Contract details',
      selector: '#contract-basics',
      intent: 'The facts people use to place a contract: period, value, status, type, pricing method, renewal and work order.',
      decisions: ['All the Basics fields from today’s Contract Summary, and the map, open in a side drawer.'],
      gotchas: ['The drawer is opened by script in cbf-contract-people, so this section needs Key contacts on the same page.'],
      js: ['src/components/contract-shell/cbf-contract-details.astro'],
    },
  ],
};
