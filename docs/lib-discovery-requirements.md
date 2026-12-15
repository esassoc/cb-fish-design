# LIB discovery — requirements and feedback from the SME transcripts

Synthesized 2026-12-08 from three recorded sessions: the project kickoff
(Rodrigo, Ryan, Russ, Tori, Liz, Dave, Jen, Tracy, Hunter, Gloria), and two
COR subject-matter-expert deep dives on the `/lib-entry` prototype (Russ,
Tori, Jen, Tracy, Gloria, Hunter; Ryan joined the second).

Each item is tagged with where it came from and how settled it is:

| Tag | Meaning |
|---|---|
| **Confirmed** | SMEs agreed; safe to build to |
| **Proposed** | Raised and liked, but not yet decided |
| **CO question** | Only the contracting officers can answer; see the CO question list |
| **Deferred** | Agreed to leave out of v1 but keep room for |

Where an item conflicts with [`lib-mvp-scope.md`](lib-mvp-scope.md) (decided
2026-10-20), it is called out at the end.

---

## 1. Project framing

- **Why this exists.** Jonathan Finer's manual QA/QC of line item budgets is
  gone. Budgets carried over from prior years have math errors and stale lines.
  An AI extraction approach was refused by BPA IT, so the system is a
  hard-coded, structured form.
- **The paradigm shift.** The vendor is the one who enters the budget, the same
  way the vendor uploads the invoice. CORs must stop entering budgets on the
  vendor's behalf. Rodrigo and Ryan own that message to vendors; it needs
  visible management backing or the work falls back onto CORs.
- **MVP stance.** Discovery ends in a signed-off v1 list. Anything a SME
  asks for "because the CO wants it" gets a *why*, and goes to the COs for
  confirmation before it is built. Default to the simplest shape most vendors
  already use.
- **Core use cases.** Russ has a report of the ~20 vendors that make up ~95% of
  spend. Model the categories, fringe and indirect shapes on how *those*
  vendors budget, not on the long tail.
- **The CO QA/QC checklist is the minimum bar.** Russ is sending the current
  version. Several past requirements (first/last-day per diem split, GSA rate
  check on vehicles) are no longer on it, so do not build to the old one.
- **Sample budgets.** SMEs are sending an "average" LIB and the worst ones they
  have (Grande Ronde Model Watershed with 15 per-work-element tabs, Nez Perce,
  Yakama, IDFG, Umatilla, WWBWC). Use them as test fixtures.

## 2. Timeline and rollout

- Discovery and v1 confirmation: now through mid-January 2027, one hour a week
  with Russ, Tori, Jen (Tracy optional). Mornings 8–10 work best.
- Requirements and stories sign-off: add **COs** to the sign-off list. They
  hold approval authority over budgets; the messaging to them must say that
  authority is unchanged.
- CO availability drops sharply after Q3 (new agency-wide contract management
  system). Get CO decisions before then.
- Communication and training: March–April. Training budget may carry over
  from ESA's unused current-year budget; Rodrigo and Liz to settle offline.
- Release and buffer: April–June. June 1 collides with the end-of-SOY process,
  and October 1 starts need LIBs ~150 days earlier, so:
  - **Confirmed** — the first year is a **soft, optional rollout**, not a hard
    cutover. Both formats are accepted while vendors migrate.
  - **Proposed** (Tori) — a **data migration** of LIBs for contracts in issued
    status as of a cut date (e.g. 2027-01-01) into the new format, to shorten
    the dual-format period. Scope and cost unknown; worth a sizing.
- CO involvement: joint meetings with CORs and COs, never separate side
  conversations (Ryan). COs are an informed partner, but expect them to weigh
  in. Bring them a point of view to react to, not an open question: the
  **Excel the system produces for them** is the thing to workshop.

## 3. Budget structure

### 3.1 Sections (categories)

- **Confirmed** — a section exists only if it carries different rules or has to
  be reported separately. Current set: personnel salary, fringe, travel,
  professional meetings and training, vehicles, supplies and equipment, rent
  and utilities, other direct costs, subcontracts, indirect.
- **Confirmed** — fringe is treated as its **own section** below salary, the way
  most vendor spreadsheets lay it out.
- **Confirmed** — **no $0 lines.** A LIB cannot contain a zero-value line, so
  every pre-seeded section or line must be **deletable** (or sections appear
  only when the vendor adds to them). Subcontract and indirect in particular
  must not appear as empty placeholders.
- **Confirmed** — lines can be **moved between sections** and deleted.
- **Confirmed** — every line, in every section, has a **free-text description**
  in addition to any pick list value.
- **Proposed** — a **summary view** (totals per section, like the summary tab of
  a vendor workbook) distinct from the expanded entry view.

### 3.2 Personnel

- **Confirmed** — **one bucket.** Drop the technical / administrative split; no
  SME has seen it. Management once asked for an overhead roll-up, which is a
  later analytics feature, not an entry requirement. A full-time / part-time /
  seasonal distinction is what vendors actually use, and is also not required.
- **Confirmed** — time units: days, weeks, months, years, **and pay period**
  (26 per year; fractional values like 0.7 PP occur).
- Rate is a single rate per position; hourly loaded rates (fringe and indirect
  baked in) are common for professional services and must be enterable with
  no fringe and no indirect.

### 3.3 Fringe

How vendors show fringe, roughly by share of SME contracts:

| Shape | Share | Who |
|---|---|---|
| Itemized by benefit type, per employee | ~40% | Nez Perce, IDFG, ODFW |
| Itemized by benefit type, applied to total personnel | ~40% | Umatilla (lump for permanent staff) |
| Single percent per position | ~10% | Yakama (largest partner by dollars) |
| None / bundled into hourly rate | ~10% | professional services, construction |

- **Confirmed** — **v1 fringe = a fringe section below personnel with benefit
  categories, one total per category covering all staff.** Standard category
  list (retirement / 401k, health insurance, life insurance, social security
  or FICA, other insurance) plus a custom-named category. Vendors who itemize
  per employee keep that in their own workbook; BPA only needs the totals.
- **Confirmed** — alternatively a **single percent per position** must still
  work (Yakama).
- **Confirmed** — **"No fringe" is a valid state** and must be frictionless.
- **CO question** — does the CO actually need the benefit-type breakdown, or
  only the fringe total?
- Full-time and temporary staff often carry different fringe; the category
  totals approach absorbs that without per-employee rows.

### 3.4 Indirect

- Indirect is an administrative overhead charge (payroll, IT, GIS, legal) on
  top of direct costs. It is shown at the **bottom** of the budget with a
  note stating which sections it applies to.
- **Confirmed** — rates come from CBFish's indirect rate records for the
  vendor. Show the **active rate(s) and the most recent expired rate** by
  default, with a **show more** for the rest (some vendors have ~30).
- **Confirmed** — the vendor picks **which sections the rate applies to**
  (IDFG: personnel + fringe only; Yakama: personnel, fringe, travel, supplies,
  but not subcontracts or major equipment).
- **Confirmed** — a **badge on each section header** showing "indirect applied"
  (toggleable there), so the reader does not have to scroll to the indirect
  block to know.
- **Confirmed** — **multiple rates across the period of performance.** A
  contract spanning two rate years (e.g. 26.75% then 27.40%) applies each rate
  to its months. The system should propose the date split from rate effective
  dates; the vendor can **override the date ranges**.
- **Confirmed** — **no rate on file for part of the period: carry the last
  rate forward as a placeholder**, with the CO-approved disclaimer language
  ("subject to change on approval of a new indirect rate"). Do not assume 0%.
  Expired rates stay selectable for this reason (Yakama still bills on its 2024
  rate).
- **Confirmed** — **federal entities (e.g. NOAA) may use any rate**, so a
  manually typed rate must be possible.
- **Confirmed** — a vendor with **no indirect rate on file** never sees the
  indirect option. State construction subcontracts also carry no indirect.
- **Confirmed** — when a new rate arrives mid-contract, the **vendor** creates a
  line item transfer / CCR, selects the new rate and adjusts the date ranges
  (uncheck old, check new, totals update). CCR and line item transfer flows
  themselves are **out of discovery scope so far** and need their own session.
- **Confirmed** — the bottom summary shows the indirect base, **one indirect
  line per rate period**, the base text, and an expandable view of the math.
- Get CO feedback on the indirect configuration UI once it is tidier.

### 3.5 Travel

- **Confirmed** — the **destination grouping** stays: one location entered
  once, lines added under it, with a per-destination subtotal. A location is
  required on every line because it drives the GSA lookup. Ungrouped lines
  are still possible, but still need a location.
- **Confirmed** — the location field must accept **"CONUS" / "standard"** and
  surface the standard rate.
- **Confirmed** — line types: lodging, meals and per diem, airfare, POV
  mileage, car rental, ground transport (taxi, rideshare), parking, and
  **other (free text)**. Registration fees belong under meetings and training.
  Bulk "camp" food for week-long field work goes under supplies, not travel.
- **Confirmed** — picking a location **auto-fills the GSA rate**; the vendor
  verifies and may override. Flag a rate **above** GSA; below GSA is fine.
- **Confirmed** — **default rate year = the fiscal year in which the period of
  performance starts.** Vendor may pick another year per line. The next
  fiscal year's rates usually do not exist yet for multi-year contracts.
- **Confirmed** — v1 rate source is a **static table refreshed yearly by an
  admin** (download from GSA each October), not a live API. Seasonal rates
  (Bend in summer) must be representable.
- **Confirmed** — no requirement to name **who** travels; headcount is enough.
- **CO question** — first/last travel day at 75% M&IE. Dropped from the new
  checklist, but at least one CO still rejects budgets without it. Needs one
  answer for all COs.

### 3.6 Professional meetings and training

- Line types: registration, tuition, subscriptions, training stipend (per
  person per month), other.
- **Confirmed** — keep **tuition separate** from registration. Tuition is
  restricted and triggers CO scrutiny; do not let it hide inside registration.

### 3.7 Vehicles

- Cost kinds: GSA lease (monthly), GSA lease mileage, commercial lease /
  rental, motor pool, liability insurance, maintenance and repair, fuel,
  other. Rental trucks are common; GSA lease vs rental is the main
  distinction.
- **Confirmed** — the vehicle-type pick list must be **alphabetized and
  type-ahead**, and allow a **custom type** when nothing fits.
- **Confirmed** — **fuel needs no vehicle type**; it is a monthly cost. Also
  used for aircraft and (increasingly) drones.
- **Confirmed** — fractional months (e.g. 1.25) are valid.
- **Confirmed** — every vehicle line has a description text field; the pick
  list is not a substitute.
- **CO question** — one CO demanded VIN, insurance, mileage by month and
  similar detail. Is that a general requirement or one CO's preference?

### 3.8 Supplies and equipment

- Lines are itemized (qty × unit cost) or lump sum (must be described).
- **Confirmed** — **capital equipment is its own block.** Do not auto-move a
  line when it crosses the capitalization threshold: fifteen $1,000 units that
  total $15,000 are not capital. A **non-blocking prompt** ("is this capital?")
  near the threshold is acceptable.
- Lines can be moved between expensed and capital by the vendor.
- **CO question** — do **office** and **field** equipment have to be separate
  sub-blocks? Every existing template splits them (different vendor codes),
  but no one knows if it is required.

### 3.9 Rent and utilities

- Item × months × monthly cost. No sub-types needed.
- **CO question** — where does **building insurance** go (vehicle liability
  insurance already lives under vehicles)?

### 3.10 Other direct costs

- Honorariums and other (item × qty × cost). Nothing special flagged.

### 3.11 Subcontracts

- A subcontract is a line on the parent LIB with a **child LIB** behind it,
  reached from an **"Add subcontract"** action (not a pre-seeded line).
- **Confirmed** — the child mirrors the parent form. Some children have **no
  fringe** (hourly loaded) and some have **their own indirect rate** (PSMFC
  under the IDFG contract), so the child keeps the indirect block, driven by
  the **child's vendor**.
- **Confirmed** — the **subcontract vendor is often unknown** at budget time
  (competitive bid, engineer's estimate). The child must work with no vendor
  selected and therefore no vendor-linked indirect. If known, selecting the
  vendor pulls their rates.
- **Confirmed** — the header (FY, project number, CR number, period of
  performance) is the **same on every child** and auto-filled from the
  contract. There is no requirement for a separate subcontract date range.
- **Confirmed** — the only work-element requirement is that a subcontract
  **states in text which work elements it supports**. Per-line allocation to
  work elements is not required and not common.
- Worst case to test: a contract that is entirely subcontracts, with ~15
  children.

### 3.12 Accounting codes

- **Proposed, liked** — an optional **vendor accounting code per line** (e.g.
  travel = 61278), rolled up into a by-code summary with filters. CORs match
  invoice codes to the budget today by hand; this is cheap to collect now and
  enables invoice-vs-budget checks later. Confirm with the checklist before
  making it required.

## 4. Totals and reconciliation

- **Confirmed** — the reconciliation rail (running total vs contract value,
  direct / indirect split, mirroring the invoicing UI) is well liked.
- **Confirmed** — the **contract value is entered by the COR** from Asset
  Suite when the CR starts. It is often late or revised; it may be a
  placeholder (even 0) and the LIB is redone when it changes. Vendors should
  see it while building the budget.
- **Confirmed** — the bottom summary: direct costs, indirect base and rate
  line(s), total; each total expandable to show the math.
- **CO question** — **whole dollars.** Some COs require a ROUND on every
  cell; others only the final total. The system can enforce one rule once the
  COs pick it.

## 5. Review and approval workflow

- **Confirmed** — COR marks lines with a note; two severities: **return**
  (red, unacceptable, must come back) vs **comment without return** (yellow,
  accepted with caveats the vendor should address).
- **Confirmed** — **the COR must be able to edit values directly** (a rate
  typo, a description the CO asked for), with the change communicated, instead
  of a comment round-trip. Vendors go on vacation; CORs cannot be blocked.
  Screen-sharing with a new vendor and typing for them is a real scenario.
- **Confirmed** — the vendor needs a way to say **"everything is addressed,
  look again"**, and the COR needs a notification of it. Partial responses
  must be visible as partial.
- **Confirmed** — **go to line** from a mark; a review summary panel listing all
  marks with who / when.
- **Confirmed** — vendors know COR approval is **not final**; the CO does a
  last check.
- **Confirmed** — the approval chain after the COR: **manager or area lead QC
  → CO via a hyperlink in the Asset Suite scope document**. If the CO asks for
  edits, the approved LIB must be **unlockable and editable**, then
  re-approved.
- **Confirmed** — the approved LIB needs a **stable link and stable file name**
  so the Asset Suite hyperlink does not have to be re-pasted after edits.
- **Proposed** (Russ) — **one CBFish link** that bundles the transmittal memo,
  SOW PDF, LIB and property inventory, instead of three separate hyperlinks in
  the scope document.
- **Confirmed** — the **latest approved LIB is available from the invoice
  tool**, for both CORs and vendors' invoicing teams. Cross-linking
  invoice ↔ LIB ↔ indirect rate is one of the most valued invoicing features.

## 6. Outputs for COs

- **Confirmed** — COs do not have CBFish accounts. The system must **generate
  an Excel workbook** (not a flat CSV) in a template the COs agree to. Russ
  expects them to want to see the equations; if the system does the math,
  cell formulas may be unnecessary, but that is theirs to confirm.
- Shape: dark header row per section (personnel and salary, fringe…), one
  row per line with quantity, unit, rate, total; indirect at the bottom with
  its applies-to note; per-subcontract sheets; summary sheet. Review marks
  and the rail are **not** exported.
- **Proposed** — a **print / PDF view** of the approved budget and of the
  validation summary, for reviewers who want a second window open.
- Next step already agreed: build an **Excel export prototype** and workshop
  it with the two COs Bill assigned, with CORs in the room.

## 7. Vendor burden and data entry

- **Confirmed** — vendors will see this as more work the first year. Reduce
  it where possible, but the requirement stands: vendor enters, system
  validates.
- **Confirmed** — **copy from a previous contract or year** is the main
  year-two burden reducer. Mauricio to champion it.
- **Proposed** — **Excel import** that suggests lines from an uploaded
  workbook, like invoice parsing. Non-AI only (BPA IT refused AI; the invoice
  parser is deterministic PDF parsing, and Excel layouts vary far more).
  Rodrigo is checking whether the new corporate ChatGPT licence changes the
  AI ruling. Explore, do not promise.
- **Confirmed** — pre-filled defaults wherever possible (GSA rate from
  location, header from contract, indirect from vendor record) so the vendor
  verifies rather than types.
- Legacy budgets in Excel will coexist with new ones during the soft rollout;
  CORs need to read both.

## 8. Open questions for the COs

Compiled for the joint COR + CO session. Russ has already emailed several to
Ryan.

1. Which **QA/QC checklist** version is authoritative, and is everything on it
   mandatory?
2. **Fringe**: total only, or itemized by benefit type? Per employee ever?
3. **Per diem**: first/last day at 75% M&IE — required or dropped?
4. **Whole dollars**: round every cell, or only totals?
5. **Equipment**: must office and field equipment be separate?
6. **Vehicles**: is VIN / insurance / monthly mileage detail a general
   requirement?
7. **Insurance**: where does building insurance belong?
8. **Indirect gap**: confirm the carry-forward-with-disclaimer language and
   that the system may apply it automatically.
9. **Indirect rate check**: acceptable to have the system enforce rate /
   base / date-range correctness instead of the CO re-checking?
10. **Excel export**: do COs need live formulas, or is a system-computed sheet
    acceptable? What exactly must the workbook contain?
11. **Line item budget definition**: BPA policy language only says "best
    estimate". What *must* be updated after award (line item transfers at X%,
    end-of-contract update), and where is that written?
12. **Accounting codes**: required column or optional convenience?
13. **Approval flow**: does the CO review in CBFish (would need accounts) or
    only via the exported workbook and the Asset Suite link?

## 9. Prototype feedback, direct

- Reconciliation rail and running totals: strongly positive ("just really like it").
- Indirect configuration: right idea; needs date partitioning, show-more,
  manual rate, and per-section badges.
- Personnel: remove tech / admin split; add pay period.
- Travel destination grouping: keep.
- Vehicle type list: alphabetize, type-ahead, custom.
- Fuel line: drop the vehicle type dependency.
- Every line: add description text.
- Subcontract and indirect: must not appear as empty default sections.
- Review flow: add COR direct-edit and the comment-without-return severity.
- Summary block: one indirect line per rate period; expandable math.
- "You are very close to a minimum viable product" (Russ).

## 10. Conflicts with `lib-mvp-scope.md` (2026-10-20)

| Scope doc says | Transcripts say | Suggested resolution |
|---|---|---|
| **One** indirect rate | Multiple rates with date partitioning is how every multi-year contract works; carry-forward placeholder for gaps | Promote to v1, or v1 ships with a documented workaround |
| Fringe = % of salary, per-line override | v1 fringe = benefit-category totals section, or a single % per position | Replace the fringe model |
| Accounting codes deferred to v2 | Cheap optional column, CORs want it now | Add as an optional field in v1; the summary view can wait |
| GSA per-diem lookup deferred | Static admin-maintained yearly table is acceptable for v1 (same mechanism already in scope for vehicle rates) | Extend the static-table approach to lodging and M&IE |
| Budget read-only for the vendor while with the COR; COR only marks | COR must be able to edit values directly | Add COR edit with an audit note |
| Marks: Required / Question | Return (red) vs comment-without-return (yellow) | Rename and align; add a "ready for re-review" signal |
| No Excel export mentioned | The Excel workbook for COs is the primary CO deliverable | Add to v1 as a must |
| Subcontract child has no indirect block | Subcontractors can carry their own indirect rate | Keep the indirect block on the child, keyed to the child's vendor |
| Trips as containers cut | Destination grouping (one location, lines beneath, subtotal) is wanted | Keep the lightweight grouping; keep the rest cut |
| Position time units: unspecified | Add pay period | Add |
| Copy from another contract deferred | Main year-two burden reducer | Keep deferred but schedule early in v2 |

## 11. Follow-ups already owed

- Russ: current CO QA/QC checklist; five complex LIBs; the indirect-rate
  variation he did not get to.
- Ryan: names of the two COs Bill assigned; schedule the joint session.
- Rodrigo / Liz: training budget carry-over; AI ruling follow-up.
- Mauricio: update the prototype per section 9; inventory CO questions
  (section 8); build the Excel export prototype for the CO workshop; send the
  schedule spreadsheet to everyone.
- Gloria / Tori: wrangle calendars for the first-week-of-December session.
