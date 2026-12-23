---
name: cbfish-patterns
description: How the real, modernized CBFish app looks and behaves, so prototypes match it — date formats, the grid Actions dropdown (not per-row icon buttons), grid toolbar and footer, button icons, status pills, dialogs, currency. Load before building or changing ANY prototype screen in this repo, alongside component-first, and during /new-prototype, /design-qa and design reviews. Triggers on grids, tables, row actions, edit/delete icons, date columns or date fields, CSV download, status columns, and "make it match CBFish / the real site".
---

# CBFish patterns

`component-first` decides which lego to use. This skill decides how CBFish uses
it. Where they differ, CBFish wins, unless the prototype is deliberately
proposing a new pattern. In that case say so in the component's header comment
and tell the user.

Checked against the CBFish source in December 2026.

## Check the real page first

1. **Look for the page in the CBFish app before designing it.** The checkout is
   a sibling of this repo's main checkout (`C:/git/esassoc/CBFish` on Windows).
   Views are in `Gemini/Source/Taurus.WebCore/Views/`. Names differ from the UI:
   CRS commitments are `BiologicalOpinionCommitment`.
2. **Copy only from modern pages.** Many pages, and some tabs of modernized
   areas, are still legacy. A grid is modern if its spec derives from
   `TaurusAgGridSpec`; a view is modern if it uses `<ecology-*>` tags or the
   `WebPageModernWithThirdBreadcrumbIteration` layout. `DhtmlxGrid`, `btn btn-*`
   and `glyphicon` mean legacy: take the content, not the look.
3. **Read CBFish's own skills for detail**: `gemini-ag-grid`, `gemini-modern-ui`
   and `gemini-ecology-page`, in `Gemini/.claude/skills/`.
4. **Existing prototypes are not evidence of what CBFish does.** Several predate
   this skill (see "Known mismatches").

If the checkout isn't on this machine, use the rules below and say you couldn't
check the real page.

This repo is public and CBFish is private. Cite file paths; don't paste its
source or data here.

## Dates

| Where | Format | Example |
|-------|--------|---------|
| Everywhere a date is shown | `MM/DD/YYYY`, zero-padded | `03/01/2025` |
| Date and time | `MM/DD/YYYY h:mm AM/PM` | `03/01/2025 2:05 PM` |
| Date field | types and shows `MM/DD/YYYY` | `03/01/2025` |

- Don't use `Mar 1, 2025`, `March 1, 2025`, `3/1/2025` or an ISO date in the UI.
- Source: `ToStringDate` and `ToStringDateTime` in `Taurus.Common/StringFormats.cs`.
- Use `bcn-date-picker` for date fields. It masks to `MM/DD/YYYY` like the real
  picker; `esa-date-picker` is a native input whose format follows the browser.
- A missing date is blank. Use `N/A` only where the real page does, such as a
  commitment with no document due date.
- Date columns sort by date, with blanks last when ascending.

## Grid row actions

Rows with actions get **one "Actions" dropdown button**, never a set of pencil,
trash or download icons.

- The column is first, headed `Actions`, about 120px wide. It can't be sorted or
  moved, and it is left out of the CSV.
- The trigger is a small secondary button reading `Actions` with a chevron. It
  is not a kebab or a bare icon.
- Menu items are text only: `Edit`, `Delete`, `Upload document`. Menus with five
  or more items get a "Search actions…" box at the top.
- Leave the cell empty when the user can't do anything to that row. An action
  that is unavailable for now stays in the menu, greyed out.
- Edit and Delete open dialogs.
- Opening the record is not an action: link its number or title instead.
- Source: `Taurus.WebCore/Common/TaurusAgGridSpecActionsColumnExtensions.cs` and
  `EcologyGridActionsDropdown.js`.

**Building it here:** use `actionsColumn()` from
`src/components/shared/grid-actions.ts`, on a grid whose root contains
`<CbfGridToolbar>`. Don't put `esa-dropdown-menu` in a cell: AG Grid rows clip it.
The helper opens one menu outside the grid instead, as CBFish does. It has no
"Search actions…" box yet; add that there if a menu reaches five items.

## Grid toolbar and footer

- **Top row, full grids only:** `Customize` on the left, for showing and hiding
  columns.
- **Toolbar, left:** a search box with the placeholder `Search grid...`,
  then `Clear filters`, disabled until there is something to clear.
- **Toolbar, right:** the create button (primary, plus icon), then `Download` and
  `Expand` (secondary, icon and text).
- **Each column has its own filter** in a row under the header.
- **Below the grid:** `Reset grid to default` on the left; on the right, the counts
  `Total records: 16 CRS commitments` and, when filtered,
  `Filtered records: 3 CRS commitments`.
- `Download` is a labelled button in the toolbar, not an icon in the footer. It
  exports every row, ignoring filters, with the columns shown.
- A small grid with fixed columns beside a bigger one can drop search, Download
  and Customize.

**Building it here:** put `cbf-grid-toolbar.astro` above the grid and
`cbf-grid-footer.astro` below it (both in `src/components/shared/`), and pass
`records: { singular, plural }` to `wireDataGrid`. If the page has filter chips
above the grid, pass `pageFilters` too, so Clear filters and Reset also clear
them. `cbf-crs-commitments-grid.astro` is the example to copy. `Customize` isn't
built yet.

## Buttons and icons

- Buttons are text first. Add an icon only where CBFish has one: plus on create,
  the download arrow on Download, a file on print or report links, and the
  grid's own controls (Customize, Clear filters, Expand, Reset). Edit, Save,
  Cancel and Delete have no icon.
- Icon-only buttons are for close, remove, drag to reorder, copy and flag, always
  with an accessible label. Never use them for edit, delete or download in a grid.
- One primary button per toolbar or dialog; the rest are secondary.

## Status, numbers and dialogs

- **Status in a grid** is a small pill. For commitments: In progress is info,
  Delayed is warning, Complete is success, and everything else is neutral.
- **Currency** shows whole dollars (`$1,234`). Show cents only where the page is
  about exact amounts, such as an invoice.
- **Dialog titles** name the action and object: `Create new CRS commitment`,
  `Edit CRS commitment`. The buttons are `Save` and `Cancel`; a delete dialog's
  button is `Delete`.
- Text follows `docs/copy-style.md`, including sentence-case column headers.

## Known mismatches in this repo

Don't copy these. Fix one when you are already changing that screen, and delete
its line here once it is gone.

- Grids that call `wireDataGrid` without `records` still have no column filters or
  reset, export only the filtered rows, and count as "Showing 3 of 16". These
  include the RM&E, program results and BiOp annual review grids.

## Review checklist

- [ ] Compared with the real page, or said it wasn't available
- [ ] Every visible date is `MM/DD/YYYY`
- [ ] Row actions are one Actions dropdown, first column, text items
- [ ] No icon-only edit, delete or download in a grid
- [ ] Download is a labelled toolbar button
- [ ] Any intended departure from CBFish is noted in the code and told to the user
