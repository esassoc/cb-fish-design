# Line item budget: change request (CCR) requirements

Requirements for changing an approved line item budget through a contract change
request, for the first release. Written 2026-12-29 from the decisions in
`.scratch/lib-entry/spec.md` (numbers in brackets). Where a requirement fills a gap
the decisions leave, it is marked **(proposed)** and is not yet agreed.

## Scope

In the first release [24, 25]:

- changing the budget of an ongoing contract through a change request
- a line item transfer, which uses the same mechanism [32]
- a change request that does not change the budget [37]

Not in the first release:

- the vendor starting or requesting a change in the system [27]
- the 5% rule and approval routing for transfers [32]
- the change request's own process outside the budget: its number, its routing,
  its other content [31]
- the workbook the contracting officer receives [38]

## People

| Who | What they do in a change request |
| --- | --- |
| Vendor | Changes the budget once the COR has opened a change request, submits it, answers the COR's marks. |
| BPA COR | Opens the change request, reviews the changed budget, approves or returns it, records that the amendment was issued, or withdraws the change request. |
| Contracting officer | Signs the amendment outside CBFish. Has no access to the system [26]. |

## Requirements

### A. Opening a change request

| # | Requirement | From |
| --- | --- | --- |
| CCR-1 | An approved budget can be changed only through a change request. | 24, 27 |
| CCR-2 | Only the COR can open a change request. The vendor asks for one outside the system. | 27 |
| CCR-3 | The vendor's approved budget tells them to ask their COR when they need a change. | 27 **(proposed wording)** |
| CCR-4 | When opening a change request the COR chooses what it is: a change to the budget, a line item transfer, or a change that does not touch the budget. | 32, 37 |
| CCR-5 | The COR gives one reason for the whole change. It is required. | 33 |
| CCR-6 | When the change moves the contract value, the COR enters the new value while opening the change request. | 36 |
| CCR-7 | Opening a change request tells the vendor by email that they can now change the budget. | 26 |
| CCR-8 | Only one change request can be open on a budget at a time. | **(proposed)** |

### B. Versions

| # | Requirement | From |
| --- | --- | --- |
| CCR-9 | The first approved budget is version 1. Each change that takes effect is the next number. | 34 |
| CCR-10 | The budget being changed is shown as the next version, and its status says where it is (Draft, Submitted, Returned, COR approved). | 34, 40 |
| CCR-11 | Edits made during a review, by the vendor, the COR or for the contracting officer, do not create versions. | 34 |
| CCR-12 | While a change request is open, the approved version stays in force. | 30, 35 |
| CCR-13 | Earlier versions can be opened to read. They cannot be changed. | 28 |
| CCR-14 | A changed budget looks like any other budget, labelled with its version. | 28 |

### C. Changing the budget

| # | Requirement | From |
| --- | --- | --- |
| CCR-31 | When a change request is open and the vendor has not begun it, the status card over the approved budget states what the COR asked for and why, and offers one way in: start from the approved version. It names that version, its number of line items and its total. There is no separate screen: the approved budget stays on the page under that card, read-only and labelled with its version: it is still the budget in force. The next version becomes a Draft only when the vendor starts the change. | 72, 73 |
| CCR-32 | That way in exists only on an approved budget with a change request open. The other ways of starting a budget (copy another contract's, import, empty) are not offered beside it: a change is a difference from the approved version, and a line item transfer has nothing to move money between without its lines. | 72 |
| CCR-33 | A vendor can start a line item transfer themselves on an approved budget, without a change request from the COR. They give a reason. The next version is a Draft at once, and CCR-18 applies. They can discard it until they submit it. | 78 |
| CCR-34 | While a change is open, each line that differs from the version in force says so on the line: what it was, or that it is new. On an approved later version, the same marks can be switched on. | 79 |
| CCR-35 | Two versions can be compared in full: every line added, removed, moved to another cost category or changed, with each changed field's earlier and current value (name, type, quantity, unit, staff, rate, what the rate is per, fringe rate, accounting code, indirect treatment and its reason, note), each category's subtotal, indirect costs, the budget total, and the budget settings that changed (contract value, indirect rate and base, default fringe rate). A line whose amount moved only because another line or a setting did says so. The version being drafted can be compared with the version in force before it is submitted. | 80 |
| CCR-36 | With changes shown on the budget itself, each cost category's heading says how many of its lines changed, were added, removed or moved in and what its subtotal was, so a folded category still shows it has changes; removed lines and changed settings are listed above the lines. The Excel file for a later version carries a "What changed" sheet, one changed field to a row. | 80 |
| CCR-15 | Once the vendor has started the change, they can change the budget the same way they entered it: add, edit and delete line items. | 26, 27, 72 |
| CCR-16 | While the new version is drafted and reviewed, both the vendor and the COR see what differs from the version in force: lines added, removed and changed, with the amount before and after, and the totals of both versions. | 28 |
| CCR-17 | When the contract value changes, the budget is checked against the new value, and the current value is shown beside it. | 36 |
| CCR-18 | In a line item transfer the budget total must equal the total of the version in force. The vendor cannot submit until it does. | 32 |
| CCR-19 | A note on a changed line is optional. | 33 |
| CCR-20 | In a change request that does not change the budget, the current budget is carried forward as the next version and the vendor has nothing to do. | 37 |

### D. Review and approval

| # | Requirement | From |
| --- | --- | --- |
| CCR-21 | A changed budget goes through the same process as a new one: the vendor submits, the COR reviews and marks lines, returns it or approves it, and each handoff sends an email. | 26 |
| CCR-22 | There is no reject. A changed budget is returned until it can be approved. | 30 |
| CCR-23 | The COR can withdraw a change request at any point before it takes effect. Withdrawing discards the changed budget and leaves the approved version in force. The vendor is told. | 30 |
| CCR-24 | When the COR changes a value on a submitted budget, the vendor does not have to accept it. | 29 |
| CCR-25 | After the COR approves, the budget goes to the contracting officer outside CBFish, as for a new budget. | 26, 38 |

### E. Taking effect

| # | Requirement | From |
| --- | --- | --- |
| CCR-26 | The new version replaces the version in force when the COR records that the amendment was issued. Approval alone does not replace it. | 35 |
| CCR-27 | The COR records who signed and the date the amendment was issued. | 35 **(proposed fields)** |
| CCR-28 | Once the new version is in force, the budget shows what it is now and which version it is. It no longer shows what changed. | 28 |
| CCR-29 | When a change that moved the contract value takes effect, the new value is the contract value from then on. | 36 **(proposed)** |
| CCR-30 | The vendor is told by email when the new version is in force. | 26 |

## Acceptance scenarios

**Open a change request**
Given an approved budget at version 1 and no open change request,
when the COR opens a change request with the reason "Add a second field season",
then the budget shows version 2 as a draft, the vendor can edit it, version 1 is
still in force, and the vendor receives an email.

**See what changed**
Given an open change request and a vendor who raised one line from $1,512 to $1,800
and added a line of $2,000,
when the vendor or the COR looks at the change request,
then it lists the first line as "was $1,512, now $1,800", the second as added at
$2,000, and the totals of version 1 and version 2 with the net change.

**Line item transfer**
Given a change request opened as a line item transfer,
when the vendor's total differs from the total of version 1,
then the vendor cannot submit, and the reason given is that the total must match
version 1.

**Change of contract value**
Given a change request opened with a new contract value of $330,000 on a contract
of $312,500,
when the vendor budgets $325,000,
then the budget is within the contract value, and both values are shown.

**No change to the budget**
Given a change request opened as one that does not change the budget,
when it is opened,
then the vendor cannot edit, version 2 carries the same lines as version 1, and the
COR's next step is to record the amendment.

**Withdraw**
Given an open change request with changes in it,
when the COR withdraws it and confirms,
then the changed budget is discarded, version 1 is in force and unchanged, no
change request is open, and the vendor receives an email.

**Take effect**
Given a changed budget the COR has approved,
when the COR records that the amendment was issued,
then version 2 is in force, version 1 can be opened to read, and the budget no
longer shows what changed.

## Open questions

| # | Question | Who answers |
| --- | --- | --- |
| Q1 | Is one reason for the whole change enough, with line notes optional? [33] | Contracting officers |
| Q2 | Does the new version take effect when the amendment is issued, and not before? [35] | Contracting officers |
| Q3 | Is the contracting officer's sign-off on a change the same act as issuing the amendment, or a separate step before it? This document treats them as one step recorded by the COR. | Contracting officers |
| Q4 | Which changes need a change request or a modification at all? [15, Q-50] | BPA |
| Q5 | What does the contracting officer's workbook show for a change? [38] | Still to be designed |
| Q6 | Does the budget record the change request's number, so it can be traced to the request's own process? [31] | Product |
| Q7 | Can a second change request be opened while one is open? This document says no (CCR-8). | Product |
| Q8 | Should a change with no differences from the version in force be allowed to be submitted? | Product |
| Q9 | What are the change types beyond the three here? The earlier prototype listed "New indirect rate" as its own type. | BPA |

## Not covered by a decision yet

- The COR changing values directly on a submitted budget, with what was changed
  shown to the vendor [26, 29]. It is required but not designed or built.
- Billing: which version invoices are checked against while a change is open.
  CCR-12 implies the version in force.

## Prototype status (2026-12-29)

Built on both pages (`/lib-entry` and `/lib-entry-spreadsheet`) by
`cbf-lib-change-request.astro`: CCR-1 to CCR-7, CCR-9 to CCR-18, CCR-20 to CCR-23,
CCR-25 to CCR-30. CCR-31 and CCR-32 are built in `cbf-lib-review-panel.astro`, the status card
over the budget. Open either page with `?role=cor&lib=approved` to start.

Not built: CCR-8 is true only because the door is hidden while a change is open;
CCR-19 (a line note) has no field of its own; CCR-24 depends on the COR changing
values directly, which is not built.

Prototype limits: an earlier version opens as a list of lines and amounts, not as
the full budget. Lines are not kept across a page load, so withdrawing reloads the
sample budget instead of restoring the exact approved lines. The emails are
previews with mock wording.

## What this replaces

`.scratch/lib-entry/requirements/inventory.md` (2026-12-20) describes the earlier
grid prototype's change panel and contradicts the decisions above. Its change
request entries are superseded by this document: OBJ-5005, SCR-5004, SCR-5006,
SCR-5007, STA-5024, STA-5026, STA-5039, STA-5040, ACN-5006 to ACN-5012, and
RUL-5030 to RUL-5037. In particular RUL-5032 ("only the vendor starts a change
request") is reversed by CCR-2, and RUL-5033's three types are replaced by CCR-4.
