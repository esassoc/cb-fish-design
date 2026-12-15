# Contract overview

Source prototype: https://esassoc.github.io/cb-fish-design/contract-overview/

The shared contract header in use on the Overview tab: who the next action is assigned to, the full task list for both sides, and the contract’s summary and contacts. Same contract and header as the LIB.

## Data

- Fixture: `src/data/contract-shell.mjs`
- Contacts, work elements and activity are in src/data/contract-overview.mjs.
- All names, dates and amounts are invented for the prototype. Its "today" is fixed at 2026-10-20.

`phase`: `pre-award` · `active` · `closeout` · `closed`

`action owner`: `vendor` · `cor` · `bpa`

`demo state`: `vendor-action` · `cor-action` · `bpa` · `quiet` · `closeout`

| Section | What it is | Spec | Screenshots |
|---|---|---|---|
| Contract header | The header every contract page shares. | [contract-header.md](https://esassoc.github.io/cb-fish-design/handoff/contract-overview/claude/contract-header.md) 29 KB | [desktop](https://esassoc.github.io/cb-fish-design/handoff/contract-overview/claude/contract-header.desktop.png) · [phone](https://esassoc.github.io/cb-fish-design/handoff/contract-overview/claude/contract-header.phone.png) |
| Workflow view | Where the contract stands: its phase, the contract-wide tracks such as invoices and an open change request, and a grid of work elements against compliance, bud… | [workflow-view.md](https://esassoc.github.io/cb-fish-design/handoff/contract-overview/claude/workflow-view.md) 26 KB | [desktop](https://esassoc.github.io/cb-fish-design/handoff/contract-overview/claude/workflow-view.desktop.png) · [phone](https://esassoc.github.io/cb-fish-design/handoff/contract-overview/claude/workflow-view.phone.png) |
| Tasks | Every open task on the contract, for the vendor, the COR and BPA, with who it is assigned to and when it is due. | [tasks.md](https://esassoc.github.io/cb-fish-design/handoff/contract-overview/claude/tasks.md) 11 KB | [desktop](https://esassoc.github.io/cb-fish-design/handoff/contract-overview/claude/tasks.desktop.png) · [phone](https://esassoc.github.io/cb-fish-design/handoff/contract-overview/claude/tasks.phone.png) |
| Status | Whether anything is off track: deliverables, environmental compliance, status reports and budget, each a figure that links to the tab with the detail. | [status.md](https://esassoc.github.io/cb-fish-design/handoff/contract-overview/claude/status.md) 12 KB | [desktop](https://esassoc.github.io/cb-fish-design/handoff/contract-overview/claude/status.desktop.png) · [phone](https://esassoc.github.io/cb-fish-design/handoff/contract-overview/claude/status.phone.png) |
| Scope | What the contract pays for: its work elements rolled up by accrual category, with each category’s share of the budget, largest first. | [scope.md](https://esassoc.github.io/cb-fish-design/handoff/contract-overview/claude/scope.md) 12 KB | [desktop](https://esassoc.github.io/cb-fish-design/handoff/contract-overview/claude/scope.desktop.png) · [phone](https://esassoc.github.io/cb-fish-design/handoff/contract-overview/claude/scope.phone.png) |
| Recent activity | The last handoffs between the vendor and BPA, newest first. | [recent-activity.md](https://esassoc.github.io/cb-fish-design/handoff/contract-overview/claude/recent-activity.md) 7.1 KB | [desktop](https://esassoc.github.io/cb-fish-design/handoff/contract-overview/claude/recent-activity.desktop.png) · [phone](https://esassoc.github.io/cb-fish-design/handoff/contract-overview/claude/recent-activity.phone.png) |
| Key contacts | The five people you reach for on a contract, with email and phone: COR, contracting officer, environmental compliance lead, and the vendor’s contract manager a… | [key-contacts.md](https://esassoc.github.io/cb-fish-design/handoff/contract-overview/claude/key-contacts.md) 18 KB | [desktop](https://esassoc.github.io/cb-fish-design/handoff/contract-overview/claude/key-contacts.desktop.png) · [phone](https://esassoc.github.io/cb-fish-design/handoff/contract-overview/claude/key-contacts.phone.png) |
| Contract details | The facts people use to place a contract: period, value, status, type, pricing method, renewal and work order. | [contract-details.md](https://esassoc.github.io/cb-fish-design/handoff/contract-overview/claude/contract-details.md) 23 KB | [desktop](https://esassoc.github.io/cb-fish-design/handoff/contract-overview/claude/contract-details.desktop.png) · [phone](https://esassoc.github.io/cb-fish-design/handoff/contract-overview/claude/contract-details.phone.png) |
