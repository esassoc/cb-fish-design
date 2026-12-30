# Stage: check

Prove nothing fell through between the prototype and the outcomes, and that every outcome would pass the build team's triage. If the feature's stories are already posted, run the `story-export` skill's `fetch` first so the check reads what the tracker holds.

## Coverage matrix

Write `<out>/coverage.md`: one row per inventory item (every `OBJ`, `SCR`, `STA`, `ACN`, `RUL`, and every numbered spec decision), with the outcome and requirement that covers it, or the reason it is not covered (`out of scope: dropped in interview`, `owned by <feature>`, `prototype artifact`, `outside this build`). An item is covered when an outcome lists it under `Covers` and one of that outcome's requirements cites it; a `relies on` citation does not count. A spec decision is covered through the inventory items that name it as their source; a decision in range with no inventory item is a finding. Actors are covered by the map's goals. Do not check this by reading. Run `python3 <skill-dir>/scripts/coverage.py <out> <spec> <open-questions file> --template <skill-dir>/assets/coverage.md --write`: it builds the matrix, the counts per outcome and the lint list, checks that requirement numbers are unique and stable, and holds no feature-specific knowledge (exclusions come from the map's own tables). Without `--write` it only prints the findings, which is the quick check to run after any edit to a draft.

The script cannot judge whether a tester can run each UAT script in one sitting, from its own Preconditions and the fixtures. Check that by reading, outcome by outcome, and list what fails under **Added by hand** in coverage.md (the script keeps that section on a re-run). When many outcomes fail for the same reason, the cause is usually the sample data, not the grouping: a sample that mixes several outcomes' changes cannot test any one of them.

```markdown
| Item | Statement | Covered by | Or excluded because |
|---|---|---|---|
| RUL-7 | Unsure readings are left empty and flagged | 03 R14 | |
| ACN-12 | Speech input | | dropped (interview 2026-11-23) |
```

## Definition of ready

The build team's triage checks every exported story against a definition of ready, and sends back as `needs-info` any that fail. Apply the same checklist here, so outcomes arrive ready.

**Read it from the tracker first.** It lives in the tracker repo's `docs/issue-workflow.md` (the adapter says where), in a section named "Definition of ready": `gh api "repos/<tracker>/contents/docs/issue-workflow.md?ref=main" -H "Accept: application/vnd.github.raw"`. When that section exists it wins: apply it as written, and if it differs from the list below, tell the user so this file can be brought into line. Until it exists, apply this copy (from the tracker's triage story):

1. Each requirement is a numbered checkbox (`- [ ] **R<n>.**`), in user language, with a provenance tag and a source (the Trace table).
2. No requirement is still `inferred` or `proposed`: each was validated before export.
3. There is a UAT script (or, for a stub, the reason there is none).
4. The story is one actor and one outcome.
5. Open questions are "None.", or each is a `Q-n` the open-questions file holds, linked from the epic.

An outcome that fails one is fixed here, not posted to fail triage. A `needs-info` outcome with a real open question is allowed to go out as `needs-info`, and the export counts them.

## Lint

The script lists every violation it can find under **Findings**:

- an inventory item with neither a covering requirement nor an exclusion;
- a requirement number used twice in the feature, or a posted requirement that is no longer in any outcome;
- a requirement with no scenario, or a scenario that cites no requirement;
- a requirement still tagged `inferred` or `proposed` (it holds the export), or one with no open question beside it;
- a requirement that reads like a build detail (tables, columns, endpoints, components): a judgement, checked by reading;
- a pointer (`relies on R12`, `R12`) to a requirement number the feature does not have;
- an outcome with more than one actor, or with no "As a" line;
- an outcome whose release is `undecided`;
- an ID in an outcome's `Covers` that none of its requirements cites;
- the map and the draft headers disagreeing on an outcome's journey, release or covers, or a draft naming a journey the epic does not have;
- an outcome with open questions whose status is not `needs-info`, or an Open questions line with no `Q-n`;
- a draft that still carries a `Blocked by` or `Type: enabler` line from the old cut;
- an outcome that mentions a prototype artifact as a requirement (local storage, mock data).

Read for what the script cannot see:

- a control an outcome shows without saying what it does;
- a UAT script that cannot be run in one sitting from its own Preconditions and Test data;
- a term that is not in the glossary used as if it were.

Fix what is mechanical. Show the user the rest; each is fixed or explicitly accepted, and an accepted finding is recorded in coverage.md with the date. A finding against the definition of ready is never accepted: it is fixed, or the outcome is held back from export.

## Cold read

Pick the two outcomes you judge weakest. For each, start a fresh subagent with only that draft and its companions (the epic file, terms, fixtures), told to open nothing else, and ask it to state what it would build, how it would test it, and every question it would need answered first. Sort what comes back three ways. A question the draft already flags as open is expected. A question about how to build it (schemas, interfaces, components, what to build first) is the team's and not a defect. What remains are defects: an unacknowledged question about behavior, an unexplained term, a UAT step that cannot be performed, and prototype detail presented as a requirement. A blunt reader always returns a long list; the draft passes when that last group is empty, not when the list is. Ask the reader for its overall verdict too: the target is "could start, and knows exactly what is open". Each defect is in the draft or the template; fix the draft, and if the same gap would recur, tell the user what to change in the template.

## Done when

The matrix has no unmapped row, every outcome meets the definition of ready, and the findings list is empty or every entry is accepted by the user.
