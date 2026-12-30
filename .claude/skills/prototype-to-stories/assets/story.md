# NN — <Actor> <outcome>

Release: <first | later>
Status: <status string>
Revision: 1
Snapshot: not yet captured
Read with: `../epic.md` (journeys, standing requirements) · `../terms.md` · `../fixtures.md`
Look up IDs in: `../inventory.md` (OBJ, SCR, STA, ACN, RUL) · <open-questions file> (Q-n) · <spec> (spec #n)

<!-- spec:start -->

**Journey:** <E-A> — <journey title, as in the epic>
**Covers:** <inventory IDs>
**Sources:** <prototype route, or "not in the prototype">; <spec decision numbers, or "none">
**Can start:** <all, or requirement numbers>. Waiting: <requirement numbers> on <Q-n, or a feature not built>.

## Story

As a <actor>, I want <capability>, so that <reason>.

## Description

<Two to five sentences: where this sits in the workflow, what comes before and after.>

## Requirements

<!-- Numbers are unique across the feature and never change: an outcome may hold R14, R15, R31. -->

- [ ] **R14.** <One observable behavior or rule, in user language.>

- [ ] **R15.** …

Standing requirements apply: <SR numbers> (see the epic's Standing requirements).

## Out of scope

- <What a reader might assume is included> — see story NN.

## Needs to know from elsewhere

- <rule, in one line> — owned by <R-number and story NN, or feature>

## Scenarios

**S1 — <name>** (proves R14)
- Given <starting condition with concrete data>
- When <one action>
- Then <observable result>

## UAT script

Preconditions: <who is signed in, what exists>
Test data: <fixture name in `fixtures.md`, and the rows used>
Reset: <how to get back to the starting state>

| # | Do this | You should see |
|---|---|---|
| 1 | | |

## Open questions

- Q-n — <which requirement or step it would change, and how>

<details>
<summary>Notes for whoever builds it</summary>

| Requirement | Tag | Inventory IDs |
|---|---|---|
| R14 | <shown, decided, decided not built> | <inventory IDs; relies on R-number for another outcome's item> |

- Prototype files: <paths>
- Data shapes: <as the prototype models them>
- Do not copy: <prototype artifacts that fake a real capability>

</details>

<!-- spec:end -->
