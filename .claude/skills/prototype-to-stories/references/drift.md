# Baseline, status, sync, reopen

Requirements must not drift from the prototype, and experimenting must stay free. So each feature has a state in `<out>/manifest.json`:

- `exploring` (default): the prototype is still changing. Nothing is checked and nothing is reported.
- `baselined`: the user has said "I'm done". The stories describe this snapshot, and later changes to the feature's owned files are detected.

`scripts/drift.py` does the bookkeeping so it is fast and repeatable. Run it from the repo root with `python3 <skill-dir>/scripts/drift.py`.

## baseline

The user's "I'm done making changes" signal. It can run before or after stories exist; stories written against an un-baselined feature have nothing to detect drift from, so baseline no later than the end of `write`.

If the manifest already has a baseline and stories exist, the user means `sync`; run that instead.

1. Confirm the manifest's `scope` still matches the feature's owned files (new files since harvest are the usual miss).
2. `drift.py baseline <out>`. This hashes every file in scope, records the commit, sets the state and bumps the revision.
3. Snapshots, if the adapter has them on: capture one screenshot per `SCR` and `STA` in the inventory into `<out>/snapshots/r<revision>/`, named by inventory ID. Set each story's `Snapshot` line to the screens it covers.
4. Update the feature's state in the system map.

## status

`drift.py status <search-root>` lists every baselined feature whose owned files changed, were added or were removed since its baseline. Add `--quiet` for one line per drifted feature and no output otherwise; that form is what a session-start hook runs.

Status reports changed files, not changed requirements. A refactor shows up here; `sync` is what decides whether it matters.

## sync

Keep this repo's documentation of the feature true in both directions: bring in what changed on the tracker, then turn what changed in the prototype into **new** stories. The issues are the source of truth, so nothing here undoes what was changed or decided there, and nothing posted is rewritten from here.

1. If the manifest records posted stories, run the `story-export` skill's `fetch` first. It reads every issue into the working copy, adopts stories made on GitHub under the epic, and reports what changed there since it was last read: requirements added, edited or removed, other text changed, with a diff per story.
2. **Bring the tracker's changes into the documentation.** For each change `fetch` reports, update the feature's spec and, when the change is to what a user sees, the prototype, so this repo describes the feature as the issues now do. Record each behaviour change with the `decision-log` skill, citing the issue and the requirement IDs. Show the user these entries, and the prototype changes, before they are committed. The issue's text wins: where the prototype disagrees with it, change the prototype, or ask the user (step 6); never the issue.
3. **Read the build team's decisions.** Run the `story-export` skill's `decisions`. For each new entry marked **behaviour**, record it in the feature's spec with `decision-log`: cite the epic's issue number and the requirement IDs it names, quote or restate it as reads best, and note which prototype behaviour it overrides, if any, and update the prototype to match. Show the user these entries before they are committed. Build-only entries need nothing. Then run `decisions --mark-seen`. From here on, a recorded decision outranks the prototype: a prototype change that contradicts one is a question for the user (step 6), never an update.
4. `drift.py status <out> --json` for the changed, added and removed files.
5. For each, read the change: `git diff <baseline commit> -- <file>` when the baseline has a commit, otherwise read the file against the inventory items that cite it.
6. Find the affected inventory items (those whose source is in a changed file) and re-harvest only those, plus anything new in added files. Harvest's rules apply. Classify each change:
   - **cosmetic**: no inventory statement changes. Nothing to do.
   - **changed**: an item's statement changes.
   - **new**: a new item.
   - **removed**: an item no longer exists.
7. If a change contradicts a `decided` item, a change brought in from the tracker in step 2 or a decision recorded in step 3, or you cannot tell whether a behavior change is intended, ask the user before applying it. Otherwise proceed.
8. **Map each affected item to requirement IDs**: the requirements whose Trace rows cite it. The manifest's `export.requirements` says which story and issue hold each one. Then apply, requirement by requirement. **A posted story is never edited here**: its file is the issue as last read, and the export never writes to an existing issue.
   - **The requirement is in a posted story**: write a new outcome that opens with an `**Amends:** story NN (#issue)` line. A changed requirement is restated there under a new number, saying which it replaces (`replaces R12`); the old number stays where it is. If the story is still in triage on the tracker, tell the user it could instead be edited on the issue itself; that is the team's call, made there.
   - **The requirement is in a draft not yet posted**: edit it in place, keeping its number, with its scenarios and UAT steps, and bump the draft's `Revision`.
   - **New behavior** gets the next free requirement number (`plan` checks it against the numbers used on the tracker) and goes into a draft it belongs to if that draft still passes the group tests (one actor, one sitting), otherwise into a new outcome with the next free number. It never goes into a posted story.
   - **A requirement whose behavior is gone**: in a draft, remove it; its number is never reused. In a posted story, write an Amends outcome that says it no longer holds. An outcome whose behavior is entirely gone gets `Status: withdrawn` and a one-line reason if it is a draft; a posted one is closed by the team on the tracker, so tell the user.
9. Append to `<out>/changelog.md`:

```markdown
## r<new revision> · <date>
Brought in from the tracker: <issues>, <requirement IDs> (spec #n)
Build decisions recorded: <epic issue>, <requirement IDs> (spec #n)
Prototype changes: <files>
- R14 (story 04, #issue): changed on the tracker; spec and prototype updated to match.
- R250 in new story 24: <statement>. (ACN-21 new)
- R31 (story 06, #issue): new story 25 amends it with R251.
- R18 (draft story 12) removed: <reason>. Number retired.
- No requirement change: <cosmetic files>
```

10. Run the `check` stage again.
11. `drift.py baseline <out>` to move the baseline, and re-capture snapshots for the affected screens only.
12. Tell the user what changed, in the changelog's terms. If the adapter names a tracker, new and Amends stories are only drafts until they are exported: run the `story-export` skill (its `plan`, then `push` on the user's yes). The export sends only those; it never rewrites a posted story.

Sync runs both ways and in that order: the tracker into the documentation first (steps 1 to 3), then the prototype into new stories (steps 4 to 8). What was changed or decided on the tracker is never overwritten from here; each disagreement with the prototype is shown to the user.

## reopen

`drift.py reopen <out>` sets the feature back to `exploring` for another round of experiments, and status goes quiet for it. Update the system map. The posted stories stay as they are and the old baseline is kept. When the user is done again, run `sync`, not `baseline`: sync diffs against the kept baseline (`status --json` reports it for a reopened feature too) and sets the new baseline as its last step. Running `baseline` first would overwrite the hashes sync needs.
