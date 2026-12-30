# Stage: group

Group the inventory into **outcomes**: what one actor gets done, which a tester can sign off in one sitting. The output is an outline, one line per outcome, that the user approves before anything is written. `slice` is the old name of this stage and still starts it.

This stage decides who and what for, and what ships first. It does not decide how the work is built: size, build order, what blocks what, and how an outcome splits into pull requests are the build team's, settled in their epic planning with the code in front of them. Nothing here or in any later stage writes them.

On the tracker, each outcome becomes one story issue. In this skill's own files it is an outcome.

## Method, in order

1. **Boundary.** Remove everything the system map says another feature owns; list each by ID as a dependency. Remove items the interview marked `dropped`. When this feature owns a behavior that appears inside another feature's surface (a source shown on that feature's review rows), it stays here and names that surface as a dependency.
2. **Actors and goals.** For each actor, list what they are trying to get done in this feature, as outcomes ("get last quarter's numbers onto the record"), not as screens. The actor is a role a tester can sign in as (the adapter's actor vocabulary).
3. **Backbone.** For each goal, lay out the steps the user goes through in order. This row of steps is the backbone of the map. It describes the user's path, not a build order.
4. **Hang the inventory.** Place every remaining action, state and rule under the step it belongs to; objects and screens go with the first outcome that needs them, and actors are covered by the goals table. Anything that fits nowhere means a missing step or a missing goal.
5. **Candidate outcomes.** Under each goal, group what one actor needs to reach it.
6. **Test each outcome.** It passes when all are true:
   - **one actor, one goal**: a tester signs in as one role. Two roles means two outcomes;
   - **one sitting**: a tester can sign it off from start to finish without stopping for something else to happen. Two sittings means two outcomes;
   - a tester could say pass or fail without asking what was meant;
   - its own effect can be seen: if the only way to observe what it does is through another outcome, the two are one outcome.

   When an outcome fails, cut it along the user's path, trying these in order and stopping at the first that gives pieces that each pass: workflow step, role, business-rule variation, happy path vs exception, input or data type, operation (create, view, edit, remove). Never cut along technical layers, and never to make a piece smaller to build. An outcome with one or two trivial rules is merged into its neighbour, unless it differs in actor or in release.
7. **Relying on another outcome.** An outcome may use what another outcome provides (a record that one creates and this one edits). That is content, not order: the requirement that relies on it cites the other's requirement by ID once requirements exist (`relies on R12`), and the inventory item stays with the outcome that owns it.
8. **Faked capabilities.** Each prototype artifact stands in for a real capability. Do not make an outcome for a capability nobody can see (storage, an integration, a migration). What a person sees of it (how long a reading takes to appear, what happens when it fails) is a requirement of the outcome that shows it. Whether the build needs separate enabler work is the build team's call.
9. **Standing requirements.** Rules every outcome must meet (accessibility, phone layout, audit, permissions pattern) go once in the Standing requirements section of `<out>/epic.md`, numbered `SR-n`. Outcomes cite them by number. A rule that every outcome must obey is standing; a rule that touches only some lives in the one outcome that tests it. Standing rules are listed in the map as covered by standing requirements, so coverage still accounts for them. If no source names an accessibility standard or an audit rule, say so there and file a question. Do not write standing requirements about partial delivery ("a control another story owns is absent until it ships"): what ships when is the build team's.
10. **Journeys.** (On the tracker these are sections inside the feature's one epic issue; see write.) Group outcomes into journeys only if the feature has more than about 8 outcomes or more than one actor journey. Cut journeys along what a user is trying to do, never along technical layers. Otherwise the feature has one journey.
11. **Release.** Give each outcome a `Release`, `first` or `later`, from the interview's answers. An outcome holds one release value: split it where its items differ. `undecided` is allowed only while its question is open, and check reports it.

## Coverage before approval

Every in-scope inventory item must appear under exactly one outcome's `Covers`, or under standing requirements, dependencies or out of scope, each by ID. Record under **Open questions by outcome** which Q-IDs each outcome touches; those outcomes will be written as `needs-info`. List any orphan at the bottom of the map; an orphan is a missing outcome or an item that should have been struck.

## Format

Use [assets/outcome-map.md](../assets/outcome-map.md), written to `<out>/outcome-map.md`. Outcomes are numbered `01`, `02`, … in the order of the backbone. The number is an ID, not a build order, and is never reused or changed.

A feature that still has a `story-map.md` and no `outcome-map.md` was cut the old way (build order and blockers). Regroup it with this stage before writing or checking: keep each story's number where the same outcome survives, and keep every requirement number its drafts already carry.

## Splitting or merging after writing

Writing is where an outcome's real shape shows. When a written outcome turns out to need two roles or two sittings, split it by the cuts in step 6. When two turn out to be one, merge them. The original keeps its number, its file and the narrowed scope; a new outcome takes the next free number. **Requirements move with their IDs unchanged**: never renumber, never reuse a number, and leave the gap. Scenarios move with the requirement they prove. Every `relies on` and Out of scope pointer in other outcomes is corrected. An inventory item whose parts fall on both sides is itself split: the original keeps its ID and the narrowed statement, the other part gets a new ID, and each outcome covers its own. An outcome never ends up covering nothing. The map gets a dated line recording the change. A change that only repackages approved scope needs no new approval; one that adds, drops or moves scope between releases does.

Size alone is never a reason to split. A long outcome a tester can sign off in one sitting stays whole; if it is too big to build in one go, the build team slices it.

## Approval

Show the user the map and ask whether the outcomes are right for the people who will use them: the right actors, goals a user would recognise, the right release for each. Point out the groupings you were least sure of and any orphan. Apply their changes and show it again until they approve. Record the approval date in the map.

## Done when

Every in-scope inventory item sits under exactly one outcome and the map carries an approval date.
