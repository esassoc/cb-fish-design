# LIB MVP

Source prototype: https://esassoc.github.io/cb-fish-design/lib-mvp/

The LIB grid cut down to the v1 build scope: standard categories, one indirect rate, child LIBs for subcontracts, and the full COR review loop. Scope in docs/lib-mvp-scope.md.

## Data

- Fixture: `src/data/lib-mvp.mjs`
- Client store: `src/lib/lib-mvp-view.ts`
- The review model (status, marks, addressed ticks) is src/data/lib-mvp-review.mjs.
- All names, dates and amounts are invented for the prototype.
- sessionStorage stands in for the backend. In production totals are computed server-side.

`line shape`: `qty-rate` · `pct-of-base` · `lump`

`review status`: `draft` · `in-review` · `returned` · `approved`

`mark severity`: `required` · `question`

`indirect base`: `mtdc` · `tdc` · `sw` · `swf`

| Section | What it is | Spec | Screenshots |
|---|---|---|---|
| Reconciliation rail | What the vendor watches while they type: the running total against the Contract Value, the submit gates that still fail, the advisories the COR will see, and t… | [reconciliation-rail.md](https://esassoc.github.io/cb-fish-design/handoff/lib-mvp/claude/reconciliation-rail.md) 10 KB, 2 parts | [desktop](https://esassoc.github.io/cb-fish-design/handoff/lib-mvp/claude/reconciliation-rail.desktop.png) · [phone](https://esassoc.github.io/cb-fish-design/handoff/lib-mvp/claude/reconciliation-rail.phone.png) |
| Review panel | One review seen from both sides. | [review-panel.md](https://esassoc.github.io/cb-fish-design/handoff/lib-mvp/claude/review-panel.md) 10 KB, 2 parts | [desktop](https://esassoc.github.io/cb-fish-design/handoff/lib-mvp/claude/review-panel.desktop.png) · [phone](https://esassoc.github.io/cb-fish-design/handoff/lib-mvp/claude/review-panel.phone.png) |
| Indirect rate | The one indirect rate this budget is charged at, on a single line: rate, agreement, base and status. | [indirect-rate.md](https://esassoc.github.io/cb-fish-design/handoff/lib-mvp/claude/indirect-rate.md) 29 KB | [desktop](https://esassoc.github.io/cb-fish-design/handoff/lib-mvp/claude/indirect-rate.desktop.png) · [phone](https://esassoc.github.io/cb-fish-design/handoff/lib-mvp/claude/indirect-rate.phone.png) |
| Cost grid | Where the vendor enters the budget: nine standard categories of cost lines, edited inline, with subtotals and a total that includes indirect and subcontracts. | [cost-grid.md](https://esassoc.github.io/cb-fish-design/handoff/lib-mvp/claude/cost-grid.md) 11 KB, 3 parts | [desktop](https://esassoc.github.io/cb-fish-design/handoff/lib-mvp/claude/cost-grid.desktop.png) · [phone](https://esassoc.github.io/cb-fish-design/handoff/lib-mvp/claude/cost-grid.phone.png) |
