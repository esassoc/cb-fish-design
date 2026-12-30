# Requirements adapter

Read by the `prototype-to-stories`, `decision-log`, `feature-kickoff` and `story-export` skills (ported from `esassoc/firma2-design` on 2026-12-20). It holds every path and convention that is specific to this repo.

## Prototype
- Routes: `src/pages/` (one prototype per top-level route; sub-routes in a folder of the same name)
- Components: `src/components/` (one folder per prototype, such as `lib-entry/`, `soy/`; `shared/`, `patterns/` and `contract-nav/` are shared)
- Data and logic: `src/data/`, `src/lib/`, and page scripts in `public/scripts/`
- Registry of prototypes: `src/data/prototypes.ts`
- Routes that are not the product: `/` (the spoke's index), `/design-system/**`, `/patterns/**`
- Experiments (never baselined): none named. A superseded build of a feature is listed in the system map as an *alternative*.
- Deployed prototype: https://esassoc.github.io/cb-fish-design
- How to run it: `npm run dev` serves at `/` (port varies). `npm run build && npx astro preview` serves under `/cb-fish-design/`.
- Usual prototype artifacts: browser-local stores in `src/lib/*-store.ts` and `localStorage`; invented seed data in `src/data/*.mjs`; role, stage and lens switchers (`cbf-role-switch`, `cbf-lens-switch`, the `*-demo-controls` components and the contract frame's floating prototype controls); a hard-coded current user and contract; static rate tables standing in for admin-maintained data (`src/data/gsa-per-diem.json`).

## Unfinished screens
- None named by the user yet. Features marked `exploring` in the system map may be unfinished.
- Something missing from an unfinished screen is unfinished work, not a decision and not a bug. Propose the obvious completion, tag it `proposed`, and say it is not yet prototyped.

## Context documents
- Glossary: none. `docs/copy-style.md` holds the proper-noun and acronym list and the sentence-case rule; requirements quote labels in sentence case.
- Decision records: none (`docs/adr/` does not exist). Dated scope documents stand in: `docs/lib-mvp-scope.md`.
- Navigation model: `src/data/app-nav.ts` (site), `src/data/contract-nav-v4.mjs` and `src/data/lib-entry-nav.mjs` (contract record)
- Actors: `docs/lib-discovery-requirements.md` §1 and §5 for LIB; none product-wide
- Roles and permissions: none
- Actor vocabulary for stories: Vendor (the contractor's staff who enter the budget), COR (the BPA contracting officer's representative who reviews it), CO (the BPA contracting officer; has no CBFish account), Administrator (maintains rate tables and settings). A role is what a tester can sign in as; the CO is never the actor of a story, only the reader of an export.
- Feature specs: `.scratch/<feature>/spec.md` (numbered Decisions tables). None exist yet; `docs/lib-mvp-scope.md`, `docs/lib-discovery-requirements.md` and `docs/capital-program-prd.md` predate the convention and are cited by section.
- Other domain docs: `docs/system-improvement-ledger.md`, `docs/hub-issues.md` (design-system bugs, not product requirements), `NEEDS.md`
- Session transcripts (backup only): `~/.claude/projects/-Users-mauricio-Documents-GitHub-cb-fish-design/*.jsonl`

## Output
- Per feature (`<out>`): `.scratch/<feature>/requirements/`
- Committed there: `inventory.md`, `outcome-map.md`, `terms.md`, `fixtures.md`, `coverage.md`, `changelog.md`, `manifest.json`. Not committed (ignored by git): `epic.md` and `stories/`, the working copy of the tracker's issues.
- Private companion: `docs/private/requirements/<feature>/` (gitignored)
- System map: `.scratch/system-map.md`
- Open questions: `.scratch/open-questions.md`
- Public repo: **yes** (`esassoc/cb-fish-design` is public, and so is the deployed site). Nothing client-sensitive in `<out>`, the spec or `src/`: no pricing, no contact details, no real tenant values. Named SME attributions already published in `docs/lib-discovery-requirements.md` may be cited by section, not restated.

## Conventions
- Status strings: `needs-triage` (drafted), `needs-info` (has open questions), `withdrawn`. Anything further is the tracker's.
- Release values: `first`, `later`; `undecided` only while its question is open (check reports it). For LIB, `first` is v1 as `docs/lib-mvp-scope.md` defines it, amended by `docs/lib-discovery-requirements.md` §10.
- Snapshots: off. No browser tooling is installed in the repo.
- Tracker: undecided. Prototype tickets here carry Jira ids (`CBF-nnnn`). The `story-export` skill and its `export.py` are written for GitHub issues on `esassoc/projectfirma2` and are **not configured for this repo**: do not run `export` or `fetch` until the tracker, its templates, labels and milestones are written here. Until then `<out>/epic.md` and `<out>/stories/` are the deliverable, and the "fetch before you change an exported feature" rule does not apply because nothing has been exported.
- One feature is one epic. What the outcome map calls journeys (E-A, E-B) are sections inside it, and each outcome is one story.
- Handoff: this repo hands over requirements grouped by outcome, each with its release. Build size, order and blockers are the build team's.
- Data model: none (`docs/data-model.md` does not exist). The data-model steps in `feature-kickoff` and `decision-log` are skipped until one is started.
- Copy: every label quoted in a requirement follows `docs/copy-style.md` (sentence case; `CBFish` one word; acronyms uppercase).
