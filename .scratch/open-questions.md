# Open questions

One place for every question the requirements work raises. IDs are permanent. Other files cite the ID and never restate the question.

Each question carries a proposed answer the work proceeds on: `Proposed: <behavior> — <reason> (confidence)`. `Needs you:` marks a fact nobody on the design side can infer; the assumption in use is given. `Answer:` is filled, with a date, when the user validates. `[cut]` changes which outcomes exist or which release they are in; `[detail]` only fills in a story.

Sources: `scope` is `docs/lib-mvp-scope.md` (2026-10-20); `discovery` is `docs/lib-discovery-requirements.md` (2026-12-08). Conflict numbers (C-n) are in `.scratch/lib-entry/requirements/inventory.md`.

## Product-wide

**Q-24** `[detail]` Where do the epic and stories go: Jira (prototype tickets here carry `CBF-nnnn` ids), GitHub issues on the build repo, or a document for the SME sign-off? Blocks: `export` only.
Needs you: the `story-export` skill posts GitHub issues and is not configured for this repo. Assumed meanwhile: the epic and stories stay as markdown drafts in `.scratch/lib-entry/requirements/`.
Answer:

## lib-entry

### What ships, and when (`[cut]`)

**Q-1** `[cut]` Two entry models are built, the grid (`/lib-entry`) and the spreadsheet view (`/lib-entry-spreadsheet`). Which one ships? (C-1) Blocks: nothing while requirements stay model-neutral; must be answered before `export`.
Partly answered (user, 2026-12-20; spec #2): exactly one ships, never both; which one is undecided.
In use meanwhile: outcomes and requirements are written for the budget, not for a model. A requirement only one model can meet is tagged `grid only` or `spreadsheet only`. If the spreadsheet view is chosen it must gain what it lacks today: the COR review loop, indirect setup, the published-rate claim, moving a line between sections, detaching a linked quantity, descriptions, the full check list and advisories, and subcontract details. If the grid is chosen, undo of a delete and duplicate a line are the spreadsheet ideas worth carrying over (`later`).
Answer:

**Q-2** `[cut]` Indirect: one rate (scope) or several rates by month with carry-forward, a typed rate and a per-section "indirect applied" choice (discovery §3.4, built)? And is indirect shown as one line per rate period or one blended line? (C-2, C-3, C-4)
Proposed: first release takes the discovery model as built: several rates, each month takes the rate that covers it, the last rate is carried forward with the disclaimer, the vendor picks which sections it applies to. The summary shows one indirect line per rate period, each computed on that period's share of the base, never a 0% month — discovery §10 says promote to v1 and every multi-year contract needs it (confidence: medium; carry-forward wording is CO question 8).
Answer:

**Q-3** `[cut]` Fringe: percent of salary with a 35.1% default (scope), or the three methods the SME sessions confirmed and the prototype builds? (C-7)
Proposed: first release has three methods chosen in Budget settings: benefit categories with one total each (the default), a percent per position, or none. The scope's model is replaced — discovery §3.3 is later and confirmed (confidence: high).
Answer:

**Q-4** `[cut]` May the COR edit values directly? Discovery §5 confirms it; scope and the prototype make the COR read-only. (C-8)
Proposed: first release, not yet prototyped: while a budget is in review the COR may edit any value the vendor can; each COR edit is recorded with who, when, old and new value, and listed for the vendor in the review panel — discovery §5 and §10 ("add COR edit with an audit note"). Which fields, and whether the vendor can reject an edit, stay open under this ID (confidence: medium).
Answer:

**Q-5** `[cut]` Mark severities: "Change required" and "Question" (built), or return vs comment without return (discovery §5)? Does the lighter one block resubmit? (C-9, C-10)
Proposed: two severities, "Change required" and "Comment". A budget is returned only if it has at least one "Change required" mark; a "Comment" never blocks resubmit or approval, and the vendor may tick it addressed. The submit check reads "Every change BPA required is addressed" — discovery §5 is the later, confirmed source (confidence: medium).
Answer:

**Q-6** `[cut]` Accounting codes: deferred (scope) or in v1 (discovery)? (C-12)
Proposed: first release has an optional free-text accounting code on every line, with no advisory and no import penalty for leaving it blank. The by-code summary and the filter by code are `later` — discovery §10 (confidence: high; required or optional is CO question 12).
Answer:

**Q-7** `[cut]` Published travel rates: in v1? And does picking a location fill the rate (discovery §3.5) or does the vendor claim the published rate in a dialog (built, with a stated reason)? Is a typed travel rate above GSA flagged? (C-13, C-14)
Proposed: first release, from an Administrator-maintained yearly table. Keep the prototype's explicit claim (the vendor types a rate or claims the published one for a location, year and season), because a silent default priced a misspelt city wrongly; add what discovery asks and the prototype lacks: a typed lodging or M&IE rate above the published rate for its location is flagged for the COR as a non-blocking advisory (confidence: medium; this departs from discovery §3.5's wording, so the SMEs should see it).
Answer:

**Q-8** `[cut]` Trips: scope cuts them, discovery keeps destination grouping with a subtotal, the prototype builds number of trips, 75% travel days, drag-to-group and a meeting-to-trip link. (C-15)
Proposed: first release has a destination group (one location, lines under it, a subtotal) and ungrouped travel lines that still need a location. Number of trips, the meeting link and drag-to-group are `later`. The 75% first and last day on M&IE is `undecided` until the COs answer (CO question 3); until then it is not applied by default (confidence: medium).
Answer:

**Q-9** `[cut]` Import from Excel and copy from another contract: both deferred in scope, both built, copy is the empty budget's recommended start. (C-16, C-17)
Proposed: both `later`. First release's empty budget offers "Start blank" only. When built, import reads real .xlsx files — discovery §10 keeps copy deferred ("schedule early in v2") and import is "explore, do not promise" (confidence: high for import, medium for copy).
Answer:

**Q-10** `[cut]` After approval: scope says locked, changes go through the contract change process; discovery §5 needs an unlock for CO-requested edits; the prototype has "Reopen review" and a whole change request flow that has had no discovery. (C-18)
Proposed: first release: an approved budget is read-only for the vendor; the COR can reopen it ("Reopen review"), which returns it to in review so it can be edited and re-approved, recorded with who and when. The change request flow (types, versions, "What changed", restore) and the renewal comparison are `later`, pending their own discovery session (confidence: medium).
Answer:

**Q-11** `[cut]` Subcontract detail: scope keeps name, type and an optional document and cuts bids, cost share and preparer; the prototype requires preparer and basis and, for a bid-out subcontract, the winning bid and its copy, citing a BPA requirements document. (C-19)
Needs you: whether BPA's "Line-Item Budget Requirements For Subcontractor Costs" makes the preparer, basis and bid copy mandatory. Assumed meanwhile: first release has name, type, vendor (optional), the work elements it supports as text, and an optional document; bid results, engineer's estimate, cost share and preparer are `later`.
Answer:

**Q-12** `[cut]` Does a subcontract's budget carry its own indirect at the subcontractor's rate? (C-20)
Proposed: yes, first release: selecting the subcontract's vendor brings that vendor's rate records and the same indirect setup as the parent; with no vendor selected the child has no indirect — discovery §3.11, confirmed (confidence: high).
Answer:

**Q-13** `[cut]` A subcontract's budget refuses lump sums and contingency, as "BPA's rule for subcontracts". No document states it. (C-21)
Needs you: whether that is a BPA rule. Assumed meanwhile: kept as built.
Answer:

**Q-14** `[cut]` Review polish the scope defers and the prototype builds: marks hidden from the vendor until the budget is returned, a return memo, a cycle number, a seven-item reason list. (C-11)
Proposed: first release keeps marks private until return and the return memo (optional), because they define what "return" does; the cycle number and review history are `later`. The reason list is a short fixed list whose wording the CORs supply (confidence: medium).
Answer:

**Q-15** `[cut]` Leftovers the scope cut: personnel administrative or technical split, rate steps on a position, drag to reorder, an adjustable capitalization threshold, work-element allocation per line. (C-24 to C-28)
Proposed: split and rate steps dropped (both documents). Reorder `later`. Capital equipment is its own block the vendor files into by hand; a fixed $5,000 per-item threshold only drives a non-blocking "Is this capital?" prompt, and the threshold is not adjustable by the vendor (discovery §3.8). Work-element allocation `later` (confidence: high, except the threshold figure: medium).
Answer:

**Q-16** `[cut]` The summary view (Entry or Summary toggle, totals per section), "Proposed" in discovery §3.1.
Proposed: `later` — proposed, not confirmed, and the rail already gives the totals (confidence: medium).
Answer:

**Q-17** `[cut]` The Excel workbook for COs (discovery §6) is called the primary CO deliverable and is not prototyped. Is it an outcome of this feature in the first release?
Proposed: yes, first release, written from discovery §6 and marked not prototyped: the COR downloads a workbook of the approved (or current) budget with a summary sheet, one row per line with quantity, unit, rate and total under a header row per section, indirect at the bottom with its applies-to note, and a sheet per subcontract; marks and the rail are not exported. Its template stays open until the CO workshop (confidence: medium).
Answer:

**Q-18** `[cut]` The contract header with stage and "whose turn" (scope defers it; the page sits under it).
Proposed: not this feature. It is `contract-nav`'s; this feature only supplies the budget's status to it (confidence: high).
Answer:

**Q-20** `[cut]` After COR approval, discovery §5 describes manager or area lead QC, then the CO through a link in Asset Suite, a stable link and file name, one bundled link, and the approved LIB reachable from the invoice tool. Which of these belong here and when?
Proposed: first release: the approved budget has a stable link that keeps working after it is reopened and re-approved. QC and CO steps are not statuses of the budget in the first release (they happen outside CBFish). The bundled link and the invoice-tool link are `later` and belong to other features (confidence: low).
Answer:

**Q-21** `[cut]` The budget's statuses. The prototype stores three review statuses and a separate stage switch that can contradict them; "draft" and "submitted" are not stored and submit locks nothing. (C-34, C-35)
Proposed: one status: Draft, In review, Returned, Approved. The Vendor edits in Draft and Returned only; submit moves Draft or Returned to In review; the COR returns or approves from In review; reopen moves Approved to In review. The vendor reads but cannot edit while In review or Approved — scope §Roles (confidence: high).
Answer:

**Q-22** `[cut]` A loaded-rate switch on a salary line (no fringe, no indirect) and an "Hour" time unit: neither is in the documents' lists, both serve discovery §3.2's hourly loaded rates. (C-31)
Proposed: both first release; time units are hour, day, week, pay period, month, year (confidence: medium).
Answer:

**Q-23** `[cut]` Grid furniture with no written record: the line details side panel, "Expand all" and "Collapse all", Budget settings opening itself at the first salary line.
Proposed: first release for the first two; the self-opening settings panel is dropped, and the fringe method is asked when the first position is added only if it was never set (confidence: medium).
Answer:

### Indirect requirements of 2026-12-20 (spec #3 to #15)

**Q-45** `[cut]` Where are an organization's indirect terms kept and who maintains them? The prototype reads rate records "managed under Data management → Vendor indirect rates" and treats them as someone else's. Spec #3 adds exclusions to those terms, which the records do not hold. Blocks: outcome 22.
Needs you (spec #16 confirms the terms must hold organization-specific exclusions): whether CBFish's existing indirect rate records can hold a base and a list of exclusions, and who enters them (Administrator, CO staff). Assumed meanwhile: a new first-release outcome, "Administrator keeps each organization's indirect terms and their history", owned by this feature until another owner is named.
Answer:

**Q-46** `[cut]` Spec #5 says a contract is connected to its terms from organization and dates; discovery §3.4 says the vendor picks the rates, may override the date ranges, and may type a rate. (C-39)
Proposed: the system connects them: every term of the organization in force during the period of performance applies to its months, with nothing to pick. The vendor's month override, an expired rate carried forward and a typed rate all become overrides under spec #9: allowed, flagged, with a recorded reason and the basis "a person's judgment" (confidence: medium; it reverses the picking the SMEs saw).
Answer:

**Q-47** `[cut]` Spec #8 separates what a cost is from how indirect treats it. Today treatment is expressed by filing: a Capital equipment block, a loaded-rate salary line. Discovery §3.8 confirms capital equipment as its own block. (C-38)
Proposed: cost type and treatment become two things on every line. Capital equipment stays a cost type (it is also what goes on the property inventory), and its exclusion from the base is a standard rule shown as the line's basis, not a consequence of where it is filed. A loaded rate stays a salary line whose treatment is "excluded: rate already includes indirect". Reports by cost type never change when a treatment does (confidence: medium).
Answer:

**Q-48** `[detail]` Spec #6 and #7: is the determination per line or per cost group, and what shapes can a partial exclusion take?
Partly answered (spec #16, 2026-12-20): per line, because organization-specific exclusions such as fish food or electricity are single lines inside a section.
Proposed: per line. Each line carries: applies in full, excluded in full, or partly subject, with the amount subject. Partial shapes: a cap per item (the first $25,000 of each subcontract), a fixed amount, a percent. The default comes from the organization's terms, then from the standard rule for the base (MTDC and so on), and a cost group switch remains as a shortcut that sets every line in the group (confidence: medium).
Answer:

**Q-51** `[detail]` How does the system know a line is one of the organization's excluded costs (spec #16)? "Fish food" is free text on a supplies line today.
Answered (spec #20, 2026-12-20): it does not, for now. The default is by cost group and a person overrides per line with a reason. Matching lines to named exclusions waits until the agreement can be read.
Proposed: an organization's terms list its exclusions by name. Each exclusion may be tied to a line kind where one exists (a vehicle cost kind, a travel kind), in which case matching lines are excluded automatically with the basis "the agreement". Where no kind exists (fish food among supplies), the vendor marks the line with one of the organization's named exclusions from a list on the line; that is still the agreement's basis, not an override, and needs no reason. Text is never matched by guesswork. The COR sees each excluded line with the named exclusion (confidence: medium).
Answer:

**Q-52** `[detail]` Capital equipment is left out of the base by type. Which dollar threshold decides the type: the budget's capitalization threshold, or the one in the organization's rate agreement? The sample's $9,800 sonde is filed as capital equipment, yet it is under the $10,000 equipment threshold of a newer agreement, where it would belong in the base.
Proposed: the threshold comes from the organization's indirect terms (spec #3) and is used for the indirect determination only. A line whose filing as equipment and whose indirect treatment disagree is shown as a difference to the COR, not refiled (spec #8).
Answer:

**Q-53** `[detail]` Spec #18: the prototype lets the vendor pick one of the agreement's named exclusions for a line without typing a reason (the basis is the agreement), and asks for a reason only for a person's exception. Is that right, or does every line-level exception need a reason?
Answered (spec #20, 2026-12-20): moot. There are no named exclusions to pick; every override needs a reason.
Proposed: as built. Naming the agreement's own exclusion is the reason.
Answer:

**Q-49** `[cut]` Spec #13: the same treatment through invoicing. Invoicing is another feature.
Proposed: this feature's part is to store, on the approved budget, each period's rate and base and each line's treatment and amount subject, and to compute indirect per rate period (never one blended rate), so an invoice in a given month can be checked against it. Applying it on invoices is invoice review's, listed as a dependency. This settles C-3 and Q-2's "one line per rate period" (confidence: high for the budget side).
Answer:

**Q-50** `[detail]` Spec #15: which changes may require a CCR or a mod? The rules are still being settled.
Needs you: the rule, when it exists. Assumed meanwhile: on an approved budget, any change to a line's indirect treatment, to the terms applied, to the sections used, or a move of money between sections raises a non-blocking notice "This change may need a contract action (CCR or mod). Check with your COR." and is listed for the COR; nothing is blocked and no threshold is applied.
Answer:

### Rules (`[detail]`)

**Q-19** `[detail]` Which submit checks and advisories does v1 have? The scope lists nine gates and three advisories; the prototype has eight checks plus the review check, and eight advisories. (C-22, C-23)
Proposed: checks: positions named; months within the contract period; travel lines have a destination; vehicle lines that need a type have one; lump-sum and vendor-defined lines are described; no line is $0; indirect covers the whole period (when the vendor has rates on file); total within the contract value; every required change addressed; every subcontract's budget passes the same checks. Advisories as built, minus "no accounting code" (Q-6) (confidence: medium).
Answer:

**Q-25** `[detail]` The indirect check is labelled "An approved indirect rate covers the whole period" and passes on a pending, expired or typed rate. (C-5)
Proposed: the check is "An indirect rate covers the whole period"; a pending, carried-forward or typed rate passes and raises an advisory naming it (confidence: high).
Answer:

**Q-26** `[detail]` Who may type an indirect rate by hand? Discovery confirms it for federal entities; the prototype offers it to any vendor with a rate record. (C-6)
Needs you: how CBFish knows a vendor is a federal entity. Assumed meanwhile: any vendor may type a rate; it is labelled "Entered by the vendor" and always raises an advisory for the COR.
Answer:

**Q-27** `[detail]` Can the COR approve while a "Change required" mark the vendor ticked addressed still exists? Today only deleting the mark allows it. Can the COR approve a returned budget, or return an approved one? Can marks be ticked after approval?
Proposed: the COR accepts or reopens each addressed mark; approve is blocked only by marks not yet accepted. Approve and return are available only In review; marks are read-only once Approved (confidence: medium).
Answer:

**Q-28** `[detail]` Empty sections and $0 lines: discovery says no $0 lines and no empty subcontract or indirect placeholders; a new line starts at $0 and a new budget shows empty sections. (C-29)
Proposed: a section appears once it has a line; the vendor adds a section from an "Add section" control. A new line may be $0 while being typed; "No line is $0" blocks submit. Indirect appears only when the vendor has rates on file (confidence: medium).
Answer:

**Q-29** `[detail]` Description and moving lines: discovery wants a free-text description on every line and lines movable between sections; the prototype has descriptions on some kinds and no move for subcontract or fringe lines. (C-30)
Proposed: every line has an optional description (required on lump-sum and vendor-defined lines). Any line except a fringe or subcontract line can move to another section, keeping name, description, amount and accounting code; the dialog says what is not kept (confidence: medium).
Answer:

**Q-30** `[detail]` Supplies blocks: office, field and capital (scope) or supplies and capital equipment (built)? (C-32)
Proposed: supplies and capital equipment, as built, until the COs answer CO question 5 (confidence: medium).
Answer:

**Q-32** `[detail]` The header prints FY2027 for a period starting 05/01/2026 while the default rate year is FY2026. Which fiscal year labels a contract? (C-36)
Proposed: the header's fiscal year comes from the contract record, unchanged by this feature; the default rate year is the federal fiscal year containing the period's first day, shown in the rate dialog (confidence: medium).
Answer:

**Q-33** `[detail]` What does submit do, step by step, and can the vendor withdraw a submitted budget?
Proposed: submit is enabled when every check passes; it asks for confirmation, sets In review, makes the budget read-only for the vendor, notifies the COR, and re-runs the checks on the server, listing any that fail. The vendor cannot withdraw; the COR returns it (confidence: medium).
Answer:

**Q-34** `[detail]` Marks on things that change: a marked line that is deleted, moved or belongs to a deleted trip; more than one mark per line; marks on a section, the indirect block or the whole budget; marks on a subcontract's budget.
Proposed: a marked line cannot be deleted while its mark is open (the vendor ticks it addressed with a note instead); a mark follows a moved line. One mark per line. A mark can also sit on the indirect block. Marks on a subcontract's lines appear in the parent's review list, and one return or approve covers parent and children — scope §COR review (confidence: medium).
Answer:

**Q-35** `[detail]` How does a vendor answer a mark beyond ticking it, and is there a review history?
Proposed: ticking addressed takes an optional reply the COR sees. History of earlier cycles is `later` (Q-14) (confidence: medium).
Answer:

**Q-31** `[detail]` Saving, failure, loading and two people at once. Nothing is saved in the prototype.
Proposed: each line saves when the vendor leaves it, with a "Saved" indicator; a failed save keeps what was typed, says "Not saved" on the line with a retry, and blocks submit. Totals come from the server. A budget open in two places shows the other person's saved changes on reload; if a line was changed elsewhere since it was loaded, the later save is refused with a message and the line reloads. A loading budget shows a skeleton; a budget that cannot load shows an error with retry — scope §Roles and the safe default (confidence: medium).
Answer:

**Q-36** `[detail]` Notifications: the scope lists two emails; discovery wants the COR told when the vendor says everything is addressed.
Proposed: email to the COR on submit and resubmit; email to the vendor's budget contacts on return and on approval, and on reopen. No notice for individual marks or COR edits before return (confidence: medium).
Answer:

**Q-37** `[detail]` Limits and numbers: negative quantities or rates, maximums, decimals, text lengths, whole dollars.
Proposed: quantities and rates are zero or more, quantities to two decimals (1.25 months, 0.7 pay periods), rates and amounts to the cent; a negative entry is refused with a message. Name 120 characters, description 500, accounting code 30, memo and notes 2,000. Display is whole dollars; whether amounts are rounded per line is CO question 4 and stays `undecided` (confidence: low on the figures).
Answer:

**Q-38** `[detail]` Deleting: a line deletes at once with no undo; a trip or section asks; switching the fringe method replaces every fringe line with one line of warning; what happens to a quantity that follows a deleted position.
Proposed: deleting a line offers undo for a few seconds; deleting a trip, a section or a subcontract (with its budget) asks first and says how many lines go. Switching fringe method asks first and says the typed fringe lines will be removed. A quantity following a deleted line keeps its last value, stops following and is flagged on the line (confidence: medium).
Answer:

**Q-39** `[detail]` The contract value may be late, a placeholder or 0, and may be revised (discovery §4).
Proposed: with no contract value, or 0, the rail shows "Contract value not set yet", shows no percent, and the "within the contract value" check blocks submit with that reason. A revised value is picked up on load and re-runs the check; an approved budget now over the value is flagged to the COR, not changed (confidence: medium).
Answer:

**Q-40** `[detail]` Rate tables: who maintains them, what a claim does when its year has no table, and what happens to a submitted or approved budget when a table is refreshed.
Proposed: the Administrator replaces the per diem and vehicle tables each fiscal year (the admin screen is its own story, `later` if tables are loaded by the build team at first). A claim stores the rate it resolved to, so later table changes never change a saved line. A year with no table cannot be chosen; the dialog says so and offers the latest year (confidence: medium).
Answer:

**Q-41** `[detail]` Permissions and audit: which vendor users may edit and submit, which CORs may review, what someone without access sees, and what is recorded.
Needs you: CBFish's existing rule for who can act on a contract. Assumed meanwhile: anyone with edit rights on the contract for the vendor may edit and submit; the contract's COR (or anyone with COR rights on it) may mark, edit, return, approve and reopen; others with read access see the budget read-only; no access means the page is not reachable. Submit, return, approve, reopen and every COR edit record who and when.
Answer:

**Q-42** `[detail]` Subcontract housekeeping: naming a new subcontract, deleting one, when its total reaches the parent line, the attached document, locking.
Proposed: "Add subcontract" asks for a name and creates the line and its budget; the name is editable on the subcontract's page. The child's total updates the parent line on every save. Deleting the line deletes the budget after confirmation. One optional document, PDF or Office file up to 25 MB, downloadable by the COR. The child follows the parent's status (confidence: medium; file limits low).
Answer:

**Q-43** `[detail]` Scale and access: 15 subcontracts and hundreds of lines; keyboard and screen reader; narrow screens.
Proposed: standing requirements: every action has a keyboard path and meets WCAG 2.1 AA; the page stays usable at 1280px wide and is not designed for phones; a budget of 15 subcontracts and 500 lines stays responsive — no source names a standard, so these need confirming (confidence: low).
Answer:

**Q-44** `[detail]` The thirteen CO questions in discovery §8 (checklist version, fringe breakdown, 75% M&IE, whole dollars, office vs field equipment, vehicle detail, building insurance, carry-forward wording, system-enforced indirect checks, Excel formulas and contents, what must be updated after award, accounting codes, where the CO reviews).
Needs you: these are the COs' to answer at the joint session. Assumed meanwhile, each stated where it applies: Q-2 (8, 9), Q-3 (2), Q-6 (12), Q-8 (3), Q-17 (10, 13), Q-30 (5), Q-37 (4). Questions 1, 6, 7 and 11 change no requirement yet.
Answer:

**Q-54** `[detail]` Lump-sum pay items on a construction subcontract. The form refuses a lump sum on any subcontract line, following BPA's subcontractor budget requirements, but a sample construction bid schedule prices about half its items as "1 LS" (mobilization, erosion control). Is there an exception for construction pay items? (spec #63, WB-21) Blocks: WB-21 only.
Needs you: a CO or SME answer. Assumed meanwhile: the rule stands, and the template's bid schedule shows lump-sum rows only as an example.
Answer:

**Q-55** `[detail]` The CORs' shortlist for the COs, received 2026-12-29: ten assumptions (A1 to A10) on rounding, transfer thresholds and layout, closeout, indirect rate changes and placeholders, position titles, per diem, the minimum fringe format, and COR billing codes. Listed with what the form and template do today in `docs/lib-workbook-requirements.md`, "COR assumptions waiting on the contracting officers". Several repeat Q-44. Blocks: WB-12; the whole-dollar rule (Q-37); a COR billing code.
Needs you: the COs' answers. Assumed meanwhile: the template rounds every line to whole dollars and the form keeps cents; the form holds only the contractor's own code.
Answer:

## Answered

(none yet)
