# Coverage — {{FEATURE}}

Checked: {{DATE}}
Outcomes: {{NSTORIES}} · Requirements: {{NREQS}} (highest number ever used: R{{LASTREQ}}) · Open questions they cite: {{NQUESTIONS}}

## How this was verified

By `scripts/coverage.py`, which parses the inventory, the outcome map, the epic and every draft. An item counts as covered only when an outcome lists it under `Covers` and that outcome's Trace table gives it to a requirement; a `relies on` citation does not count. An item with no covering requirement must be excluded by the map (standing requirements, dependencies on other features, out of scope) or struck in the inventory. A spec decision is covered through the inventory items that name it as their source.

Not checked by script: whether a requirement states its inventory item correctly, glossary use, and whether each UAT script can be run in one sitting. Those are for the cold read and the reviewer. The definition of ready is checked by the script where it can be, and by reading for the rest (see the check stage).

## Result

{{SUMMARY}}

Screens, states, actions and rules together: {{TOTAL}}.

## Screens

{{SCR}}

## States

{{STA}}

## Actions

{{ACN}}

## Rules

{{RUL}}

## Objects

{{OBJ}}

## Actors

{{ACT}}

## Spec decisions

{{DECISIONS}}

## Counts per outcome

{{COUNTS}}

Scenario and line counts are signals, not limits: how the work is sized and ordered is the build team's.

## Findings

{{LINT}}

## Accepted by the user

None yet. Each finding the user accepts is listed here with the date.

## Added by hand

Findings the script cannot see (for example, a UAT script that cannot be run in one sitting). Kept when the script rewrites this file.
