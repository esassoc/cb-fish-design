# Line item budget: contracting officer's workbook requirements

Requirements for the Excel workbook the contracting officer receives, and for what
the budget form must capture so the workbook can be generated. Written 2026-12-29
from the decisions in `.scratch/lib-entry/spec.md` (numbers in brackets) and from a
template synthesized from four sample budgets sent by three contractors. Where a
requirement fills a gap the decisions leave, it is marked **(proposed)** and is not
yet agreed.

The template is `.scratch/lib-export-template/LIB-export-template.xlsx`. Every figure
in it is example data.

## Scope

Covered:

- what the workbook contains: a core every workbook has, and blocks that appear
  only when the budget holds what they show
- what the form must capture that it does not capture today (section D)

Not covered:

- who produces the workbook and when; that is decisions 44 and 59
- the entry screens for the new inputs in section D; none is designed
- reading a workbook back into the form

## People

| Who | What they do with the workbook |
| --- | --- |
| Contracting officer | Reads it. Has no access to CBFish [26]. |
| BPA COR | Produces it from the budget, and produces a fresh one after any change the contracting officer asks for [44]. |
| Vendor | Enters the budget the workbook is generated from. Never edits the workbook. |

## Requirements

### A. Generating the workbook

| # | Requirement | From |
| --- | --- | --- |
| WB-1 | Every contracting officer receives the same template: a fixed core, plus optional blocks. | 63 |
| WB-2 | The workbook is generated from the budget as entered in the form. Nothing is typed into the workbook. | 63 |
| WB-3 | Anything the workbook shows, the form captures. | 63 |
| WB-4 | The workbook does not show work elements, on a line or as a total. | 64 |
| WB-5 | An optional block appears when the budget holds what it shows, and is left out otherwise. Nobody switches blocks on or off. | **(proposed)** |
| WB-6 | Totals and amounts in the workbook are formulas, so the contracting officer can see how each figure is reached. | **(proposed)**; Q-44 |
| WB-34 | The workbook opens on a summary, and every detail sheet rolls up to a figure on it. A reader who wants only the totals never has to open a detail sheet. | 69 |

### B. Core: in every workbook

| # | Requirement | From |
| --- | --- | --- |
| WB-7 | A header gives the contractor, project number and title, contract number, change request number, and the start and end of the performance period. | 63 |
| WB-8 | A summary gives one row per cost category, the direct cost subtotal, indirect, and the budget total. | 63 |
| WB-9 | The line items give one row per budget line: category, description, up to two quantities each with its unit, rate, what the rate is per, amount, and a note. | 63 |
| WB-10 | The indirect sheet gives one row per rate period: its label, dates, rate, the months of the performance period it covers, its status, and its amount. It states which cost categories are in the base. | 63 |

### C. Optional blocks

| # | Requirement | From |
| --- | --- | --- |
| WB-11 | When a line carries the contractor's own accounting code, the summary and the line items show it. | 63 |
| WB-12 | For a change request, the summary and the line items show the original amount, the change, and the current amount side by side. | 63 **(proposed)**; CCR Q5 |
| WB-13 | The summary shows fringe as totals. When the vendor entered fringe by position and component, a fringe detail sheet shows each position against each component. | 69 |
| WB-14 | Each subcontract has a sheet of its own: who it is with, how it is procured, its budget, and its total. The main budget carries it as one line. The sheet shows the budget the way it was itemized: by cost category, as an estimate by task (WB-15), or as a bid schedule (WB-16). | 63; **(proposed)** that it is one of the three |
| WB-15 | A subcontract sheet can carry an estimate by task, and its budget lines take their quantities from it. | 63 |
| WB-16 | A construction subcontract can be shown as a bid schedule: item number, description, quantity, unit, unit price, extended price, BPA's share and the other funders' share. Only BPA's share is carried to the main budget. | 63 |
| WB-17 | A reconciliation shows the contract value, less items funded outside the budget, against the budget total. | 63 |

### D. What the form must capture

Each of these is something the template shows and the form does not hold today [66].

| # | Requirement | From |
| --- | --- | --- |
| WB-18 | The budget carries the contractor's own reference for it, labelled "Internal budget number" in the form. It is optional. | 66 |
| WB-19 | The workbook's header shows the budget's version and the date the workbook was produced. The version is the budget's own [34]; the date is not entered. | 66 **(proposed)** |
| WB-20 | Each line on a construction subcontract's budget carries an item number. | 66 |
| WB-21 | A construction subcontract's pay item can be a lump sum. Today a lump sum is refused on every subcontract line. | 66; Q-54 |
| WB-22 | A cost-shared subcontract holds BPA's share so that every line shows BPA's share and the other funders' share. Today it holds one amount for the whole subcontract. | 66 |
| WB-23 | BPA's share is entered once for the subcontract, as a percentage, and applied to each line. | **(proposed)** |
| WB-24 | The budget holds a list of items funded outside it, each with a description and an amount. The budget is reconciled to the contract value less those items. | 66 |
| WB-25 | A subcontract holds an estimate by task. Tasks can be grouped into phases. Each task gives hours for each labor class, miles, lodging nights, meal days, and supplies. | 66 |
| WB-26 | The estimate holds one rate for each labor class and each travel cost. The subcontract's budget lines are worked out from the tasks and are not entered separately. | 66 **(proposed)** |

How the prototype answers them, none of it agreed yet:

| # | Requirement | From |
| --- | --- | --- |
| WB-29 | A subcontract's budget is itemized one of three ways, chosen on the subcontract: by cost category, as an estimate by task, or as a bid schedule of pay items. Only the one chosen is entered. | **(proposed)** |
| WB-30 | A pay item's number is its place in the bid schedule. It is not typed. | **(proposed)**; meets WB-20 |
| WB-31 | A lump-sum pay item is allowed and pointed out on the subcontract's page. It does not block the subcontract. Nothing carries the note to the COR's review yet. | **(proposed)**; Q-54 |
| WB-32 | BPA's share can still be entered as one amount when it is not one percentage. Lines then show no split. | **(proposed)** |
| WB-33 | An item funded outside the budget with no amount is not kept. | **(proposed)** |

Two more are held only in part today:

| # | Requirement | From |
| --- | --- | --- |
| WB-27 | Fringe can be entered for each position by component. It is optional: a vendor who budgets fringe as category totals or as a rate per position is not asked for it. Today the form holds benefit categories for the whole budget, or a percentage per position. | 69; Q-3 |
| WB-28 | Every line can carry a note. Today travel lines carry a purpose and some lines a description. | 63; CCR-19 |

## Open questions

| # | Question | Who answers |
| --- | --- | --- |
| Q1 | Can a construction pay item be a lump sum, when BPA's subcontractor budget requirements refuse lump sums? (Q-54) | Contracting officers |
| Q2 | Are amounts rounded to whole dollars? The template rounds each line and each indirect amount; two of the four samples keep cents on some lines. (Q-44) | Contracting officers |
| Q3 | Are subcontracts and capital equipment outside the indirect base by default? The template follows the one sample that states its base; the form already works the base out from the rate agreement [17 to 20]. | Product |
| Q4 | Does a contracting officer need the estimate by task behind a design subcontract, or only its budget lines? One contractor sent it for every design subcontract. | Contracting officers |
| Q5 | Is BPA's share always one percentage across a subcontract (WB-23), or can it differ line by line? | Contracting officers |
| Q6 | Which contracting officer reads which optional block? The samples are not yet matched to their officers, so a block may reflect a contractor's habit and not an officer's need. | Product |

## COR assumptions waiting on the contracting officers

Received 2026-12-29 as the CORs' shortlist, "Technical specifications requiring CO
clarification". Each is something the CORs assume or do today and want the
contracting officers to confirm. The shortlist's images did not come through, so
anything it showed only in a picture is not recorded here. Several repeat
discovery §8, noted in the last column.

| # | What the CORs assume or do | What they ask the CO | What the form and the template do today | Asked before |
| --- | --- | --- | --- | --- |
| A1 | A contract award is in whole dollars. | Which level must be whole dollars: only the budget total, each category total, or every line? Must the workbook use rounding formulas to get there? | The template rounds every line and every indirect amount to whole dollars with a rounding formula (the third option). The form keeps cents on every line, so the two disagree today. | §8.4; Q-37; Q2 above |
| A2 | A budget is an estimate, and a line item transfer brings it back in line. | What percentage difference between the estimate and what is invoiced makes a transfer mandatory? | The form has no threshold. The 5% rule and transfer routing are outside the first release (CCR scope). | §8.11; CCR Q4 |
| A3 | The budget might be the closing record. | Is the budget updated as a final financial report at closeout, or do the work element budget and the final invoice serve as the record of spending by category? | Nothing at closeout. A budget changes only through a change request (CCR-1). | §8.11 |
| A4 | A transfer shows the original value, the net change, the revised total, and optional comments. | Confirm the four columns. | The template has the first three as optional columns and a notes column (WB-12). What the workbook shows for a change is not agreed. | CCR Q5 |
| A5 | A rate change during the contract is documented, and spread across every category it applies to by the share of the period it covers. | Is the share-of-period method enough, or must each line carry its own rate split to follow seasonal spending? | The template uses the share-of-period method (WB-10). One sample splits the rate on every line; the template does not. | Q-2 |
| A6 | A future rate is carried as a placeholder at the current approved rate, marked with an asterisk and a guidance note. A transfer replaces it when the new rate is approved; if none is approved it may fall to the 10% de minimis rate; the note comes off once it is approved. | Confirm the wording and the de minimis fallback. | The template marks a rate period "Placeholder" or "Approved" but carries no guidance note. The form carries the last rate forward with a disclaimer. | §8.8; Q-2 |
| A7 | Personnel rows list position titles, not employees' names. | Confirm. | The form and the template use position titles. One sample names employees. | New |
| A8 | Travel uses the per diem rate of the exact destination, for the season of travel, with the first and last days at 75%. | Confirm all three. | The form does all three from the published rate tables. The template shows the result as ordinary lines. | §8.3; Q-8 |
| A9 | Fringe has to be reasonable and tied to staff compensation. The recommended minimum is one percentage of total direct labor with a short narrative of the benefits it covers. Itemizing is optional: a percentage for each benefit across the total, or a breakdown for each position. | What is the least the budget must show? | The form offers a total per benefit, a percentage per position, or none. It holds no narrative of covered benefits, no percentage per benefit, and no breakdown by position (WB-27). | §8.2; Q-3 |
| A10 | CORs add billing codes to a budget because contractors' terms do not match BPA's invoice categories. | Are those codes required, or an optional good practice? | The form holds the contractor's own accounting code on a line. It has no code a COR adds, and nothing that maps a line to a BPA invoice category. | §8.12; Q-6 |

What these change if the contracting officers confirm them:

- A1 decides whether the form rounds as it prices, or only the workbook rounds. Until then the template and the form disagree.
- A4 would settle WB-12 and add a comments column for a change.
- A6 would add a guidance note to the template's indirect sheet.
- A9 would add a fringe narrative to the form. It also names the breakdown by position as acceptable and optional, which is what decision 69 already says.
- A10 is a different code from the one the form holds: a BPA billing code the COR adds, not the contractor's own. If it is required, the form needs a second code and somewhere for the COR to enter it.

## Gaps by actor (2026-12-29)

What each actor still lacks, across the whole line item budget and not only the
workbook. Drawn from this document, `docs/lib-ccr-requirements.md` and
`.scratch/open-questions.md` (the Q- numbers). The screens were not audited again
for this list. A gap is something required or asked for that has no agreed
requirement, no design, or nothing built.

### Contracting officers

| # | Gap | Kind | Tracked as |
| --- | --- | --- | --- |
| G-1 | Nothing produces the workbook. The template exists only as a file. | not built | WB-1, WB-2; Q-17 |
| G-2 | No contracting officer has confirmed any part of the template. | not agreed | Open questions above; Q-44, Q-55 |
| G-3 | Which contracting officer reads which optional sheet is unknown, so a sheet may reflect a contractor's habit and not an officer's need. | not agreed | Q6 above |
| G-4 | What the workbook shows for a change request or a transfer. | not agreed | WB-12; CCR Q5; A4 |
| G-5 | How the workbook reaches the contracting officer: the link, the file name, and the manager or area lead check before it. | not agreed | Q-20 |
| G-6 | Fringe for each position against each benefit has no source in the form. | not built | WB-27; A9 |
| G-7 | A note on every line has no source in the form. | not built | WB-28 |
| G-8 | A rate not yet approved carries no guidance note. | not agreed | A6 |

### CORs

| # | Gap | Kind | Tracked as |
| --- | --- | --- | --- |
| G-9 | Changing a value directly on a submitted budget, with the change shown to the vendor. Required; not designed or built. CCR-24 depends on it. | not built | Q-4; CCR "Not covered by a decision yet" |
| G-10 | Downloading the workbook for the contracting officer, and a fresh one after each change they ask for. | not built | G-1; decision 44 |
| G-11 | A billing code the COR adds to map a line to a BPA invoice category. The form holds only the contractor's own code. | not agreed | A10; Q-6 |
| G-12 | A lump-sum pay item is pointed out on the subcontract's page and nowhere in the COR's review. | not built | WB-31; Q-54 |
| G-13 | The difference between estimate and invoice that makes a transfer mandatory, and routing for transfers. | not agreed | A2; CCR scope |
| G-14 | Whether the budget is updated as the final record at closeout. | not agreed | A3 |
| G-15 | Review edge cases: approving while a mark the vendor ticked still stands; marks on a line that is deleted or moved; marks on a section or a subcontract. | not agreed | Q-27, Q-34 |
| G-16 | Being told when the vendor says everything is addressed. | not agreed | Q-36 |
| G-17 | A second change request while one is open. It is prevented only by hiding the door. | not built | CCR-8; CCR Q7 |
| G-18 | Recording the change request's number against the budget. | not agreed | CCR Q6 |

### Vendors

| # | Gap | Kind | Tracked as |
| --- | --- | --- | --- |
| G-19 | Amounts keep cents in the form and are rounded in the workbook, so the vendor's total and the contracting officer's can differ. | not agreed | A1; Q-37; Q2 above |
| G-20 | On the spreadsheet entry model a subcontract has no type, preparer, cost share, bid schedule or estimate by task. | not built | "Not built" below |
| G-21 | A narrative of the benefits a fringe rate covers. | not agreed | A9 |
| G-22 | A note or description on every kind of line. | not built | WB-28; Q-29 |
| G-23 | Asking for a change to an approved budget. It happens outside the system; the budget only tells the vendor to ask their COR. | decided, by design | CCR-2, CCR-3 |
| G-24 | Withdrawing a submitted budget, and what submit does step by step. | not agreed | Q-33 |
| G-25 | Answering a mark beyond ticking it, and a history of the review. | not agreed | Q-35 |
| G-26 | An item funded outside the budget that is given a description and no amount is dropped on save without a word. | built, needs a decision | WB-33 |
| G-27 | BPA's share on each line when a subcontract is itemized by cost category or by task. Only the bid schedule shows it. | not built | "Not built" below |

### Everyone

| # | Gap | Kind | Tracked as |
| --- | --- | --- | --- |
| G-28 | Which entry model ships, the grid or the spreadsheet view. | not agreed | Q-1 |
| G-29 | Saving, failure, loading, and two people editing at once. The prototype saves nothing. | not designed | Q-31 |
| G-30 | Who may edit, submit and review, what someone without access sees, and what is recorded. | not agreed | Q-41 |
| G-31 | The budget's statuses, and what each one locks. | not agreed | Q-21 |
| G-32 | Which version invoices are checked against while a change is open. | not agreed | CCR "Not covered by a decision yet"; Q-49 |

## Prototype status (2026-12-29)

**The workbook is generated in the prototype.** "Download workbook" in the status
card over the budget (from COR approval on) and in Versions (for each version)
writes a real .xlsx from the budget: WB-2, WB-7, WB-8, WB-9, WB-11, and WB-12 for a
version that changed an earlier one. Not yet in the generated file: WB-10 (indirect
sheet), WB-13 to WB-16 (fringe detail, subcontract sheets, task estimate, bid
schedule) and the items funded outside the budget in WB-17. Nothing sends the file
to the contracting officer: the COR downloads it and sends it.

Nothing that produces the workbook is built. The template exists only as the file
named at the top.

Built, for the inputs in section D:

| Requirement | Where |
| --- | --- |
| WB-18, the internal budget number | Budget settings (`cbf-lib-settings.astro`), on both `/lib-entry` and `/lib-entry-spreadsheet` |
| WB-24, items funded outside the budget | Budget settings, on both pages. The running total, the "within the contract value" check and the change request panel all measure against the contract value less these items |
| WB-20, WB-21, item numbers and lump sums | The bid schedule on a subcontract's page (`cbf-lib-sub-pay-items.astro`) |
| WB-22, WB-23, BPA's share on each line | A percentage in the subcontract's cost share (`cbf-lib-subcontract-details.astro`); the bid schedule shows BPA's share and the other funders' share on each item |
| WB-25, WB-26, the estimate by task | A subcontract's page (`cbf-lib-sub-task-estimate.astro`) |

Open the subcontract page at `/lib-entry/subcontract/sub-sheet-1` and change "How the
budget is itemized" to see a worked example of each.

Not built:

- WB-19: the version and the date are the workbook's to print; nothing is entered.
- WB-27: fringe by position and component. The template's Fringe detail sheet has nothing in the form to fill it.
- WB-28: a note on every line.
- The subcontract inputs on the spreadsheet entry model. Its subcontract is a
  budget inside the table, with no type, preparer, cost share or bid results, so
  it has nowhere to put the three ways of itemizing either. This gap is older than
  this document.
- BPA's share on each line when the subcontract is itemized by cost category or by
  task. The percentage is held, so the workbook can work each line's share out;
  only the bid schedule shows it on screen.

Cost share and bid results were already tagged MVP+ on the subcontract page, from
the scope document's cut. The percentage sits inside that tag. The three ways of
itemizing, the budget number and the items funded outside the budget are not
tagged.
