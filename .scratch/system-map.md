# System map

Updated: 2026-12-20

The level above a feature: what the features are, what they share, and who owns each shared thing. A behavior has one owner; other features depend on it.

**Coverage: partial.** Only the line item budget (LIB) routes have been mapped, as the entry point for the `lib-entry` harvest. The repo's other prototypes (`soy`, `project-nav`, `contract-nav`, `capital-program`, `project-budgets`, `crs-commitments`, `map-sow` and the rest of `src/data/prototypes.ts`) are listed under "Not yet mapped" and get rows when the `map` stage is run for the whole product. Read for this pass: `src/data/prototypes.ts`, the header and imports of each `src/pages/lib-*` route, `docs/lib-mvp-scope.md`, `docs/lib-discovery-requirements.md`.

## Features

| Slug | Goal | Actors | Routes | Spec | State |
|---|---|---|---|---|---|
| `lib-entry` | A vendor enters a contract's line item budget in a structured form that validates and totals it, and a COR reviews, returns or approves it | Vendor, COR; CO reads an export; Administrator maintains rate tables | `/lib-entry`, `/lib-entry/subcontract/<sheet>`, `/lib-entry-spreadsheet` | `.scratch/lib-entry/spec.md` #1–2; `docs/lib-mvp-scope.md` (v1 scope) and `docs/lib-discovery-requirements.md` (SME sessions) stand in | exploring |
| `lib-pi-editing` | Replace an attached LIB or property inventory document file and reset its approvals (CBF-8204) | Vendor, COR | `/lib-pi-editing` | none; `docs/lib-mvp-scope.md` "Out of scope" names it as a separate feature | exploring |
| `contract-overview` | The contract's overview tab: who the next action is with, the task list for both sides | Vendor, COR | `/contract-overview` | none | exploring |

## Cross-cutting specs

| Spec | Applies to | Becomes |
|---|---|---|
| `docs/copy-style.md` (sentence case, proper nouns, acronyms) | every feature | standing requirements |

## Not features

| Route | Kind (experiment, alternative, redirect, stub, static-site artifact) | Relates to feature | Note |
|---|---|---|---|
| `/lib-mvp`, `/lib-mvp/subcontract/<sheet>` | alternative | `lib-entry` | The v1 cut decided 2026-10-20. Superseded as the source for requirements (user, 2026-12-20): requirements are written from `/lib-entry` and split by release. Its scope doc still sets what is `first`. |
| `/lib-entry-sheet`, `/lib-entry-wizard` | removed | `lib-entry` | Side-sheet and wizard entry models, removed 2026-12-14 (`docs/lib-mvp-scope.md`). |
| `/design-system/**`, `/patterns/**`, `/` | not the product | | Per the adapter. |

## Not yet mapped

Every other route under `src/pages/`. No shared thing below has been checked against them.

## Shared objects

| Object | Lifecycle owned by | Read by |
|---|---|---|
| Contract (number, vendor, period of performance, contract value, stage) | not owned by a LIB feature; the contract record | `lib-entry`, `lib-pi-editing`, `contract-overview` |
| Line item budget | `lib-entry` | `contract-overview` (next action), invoice review (latest approved LIB, discovery §5) |
| Indirect rate record (a vendor's rates, effective dates, approval) | unowned: CBFish's existing indirect rate records (discovery §3.4) | `lib-entry` |
| GSA rate tables (per diem, vehicle) | unowned: Administrator-maintained static tables (scope "Vehicle rate prefill", discovery §3.5) | `lib-entry` |

## Shared surfaces

| Surface | Owned by | Used by |
|---|---|---|
| Contract record header and menus (`cbf-contract-frame`) | `contract-nav` (not yet mapped) | `lib-entry`, `contract-overview` |
| Role switch, lens switch (`cbf-role-switch`, `cbf-lens-switch`) | prototype devices, not product | `lib-entry` and others |

## Shared rules

| Rule | Owned by | Obeyed by | Source |
|---|---|---|---|
| The budget total may not exceed the contract value | `lib-entry` | `contract-overview` | scope "Submit gates" 7 |
| Once approved, a budget changes only through the contract change process | `lib-entry` states the lock; the change process itself is unowned | `lib-pi-editing` | scope "Roles, state, saving"; discovery §3.4 (CCR and line item transfer flows out of discovery scope) |

## Waiting on answers

Open questions that change this map, by ID (the questions themselves live in the open-questions file): Q-1 (which entry model ships), Q-18 (contract header ownership), Q-20 (what follows COR approval).
