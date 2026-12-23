// Shared AG Grid chrome — the token-mapped theme, small formatting helpers,
// and the common grid-bootstrap wiring every themed AG Grid in this spoke
// needs. Promoted from crs-commitments/ to shared/ when
// cbf-rme-work-elements-grid became a second feature area to consume it
// (same promotion cbf-report-tabs went through) — nothing here was ever
// CRS-specific, only its old folder was. wireDataGrid() was added when a
// third grid made the create/search/CSV/count-footer bootstrap (previously
// copy-pasted into each grid's own client script) start drifting apart —
// flagged by the /design-qa decomposition review.
import { createGrid, ModuleRegistry, AllCommunityModule, themeQuartz, type ColDef, type ColGroupDef, type GridApi, type GridOptions } from 'ag-grid-community';

ModuleRegistry.registerModules([AllCommunityModule]);

// AG Grid Theming API mapped onto the spoke's semantic tokens — every themed
// grid reads like the rest of the surfaces instead of shipping its own palette.
export const cbfGridTheme = themeQuartz.withParams({
  fontFamily: 'inherit',
  fontSize: '14px',
  foregroundColor: 'var(--color-content-default)',
  backgroundColor: 'var(--color-background-elevation-raised)',
  headerBackgroundColor: 'var(--color-background-elevation-sunken, transparent)',
  headerTextColor: 'var(--color-content-default-secondary)',
  headerFontWeight: 600,
  borderColor: 'var(--color-border-default)',
  rowHoverColor: 'var(--color-background-brand-subtle)',
  accentColor: 'var(--color-background-brand)',
  wrapperBorderRadius: 0,
  borderRadius: 'var(--radius-100, 4px)',
});

/** Renders a Date as CBFish shows every date: "10/01/2020" (see .claude/skills/cbfish-patterns). */
export const gridDateFormatter = new Intl.DateTimeFormat('en-US', {
  month: '2-digit',
  day: '2-digit',
  year: 'numeric',
});

/** Parses a source MM/DD/YYYY string to a Date so date columns sort chronologically; blank/invalid -> null. */
export function asGridDate(s?: string): Date | null {
  if (!s) return null;
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** Escapes text dropped into a cellRenderer's HTML string. */
export function escGridHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** Column id of the row Actions menu (grid-actions.ts), which Download leaves out. */
export const ACTIONS_COL_ID = 'actions';

export interface DataGridWiring<T> {
  root: HTMLElement;
  /** Selector for the empty div AG Grid mounts into. */
  gridSelector: string;
  /** Selector for the <script type="application/json"> element carrying serialized row data. */
  dataSelector: string;
  columnDefs: (ColDef | ColGroupDef)[];
  /** Plural noun for the count footer, e.g. "commitments" -> "Showing 3 of 16 commitments". Unused with `records`. */
  countNoun?: string;
  csvFileName: string;
  searchSelector?: string;
  countSelector?: string;
  csvSelector?: string;
  /**
   * Opt in to the full CBFish grid chrome: render cbf-grid-toolbar and
   * cbf-grid-footer inside `root` and name what a row is. Replaces the
   * search/count/csv selectors and `countNoun`, adds a filter under each
   * column header, and makes search cover every column.
   */
  records?: { singular: string; plural: string };
  /** With `records`: filters the page owns outside the grid, such as chips, so Clear filters covers them too. */
  pageFilters?: { active: () => boolean; clear: () => void };
  /** Read-only grids (no cell editing) suppress the cell focus ring; editable grids need it. */
  suppressCellFocus?: boolean;
  /** Extra grid-level callbacks a specific grid needs on top of the common
   *  bootstrap (isExternalFilterPresent/doesExternalFilterPass for chip
   *  filters, onCellValueChanged for inline editing, etc.). Merged in after
   *  the common options — must not redeclare rowData/columnDefs/onModelUpdated. */
  gridOptions?: Partial<GridOptions<T>>;
}

export interface DataGridHandle<T> {
  gridApi: GridApi<T>;
  /** The live row-data array — mutate in place (unshift/push) then call
   *  gridApi.applyTransaction and bump countState.total to keep the footer in sync. */
  data: T[];
  countState: { total: number };
}

/**
 * Wires up the create-grid + quick-search + CSV-export + count-footer
 * bootstrap every themed AG Grid data grid in this spoke shares. A caller
 * still owns and passes its own columnDefs and any grid-specific extras
 * (external chip filters, cell-edit callbacks) via `gridOptions` — this only
 * owns the parts that were identical across all three grids.
 */
export function wireDataGrid<T = unknown>(opts: DataGridWiring<T>): DataGridHandle<T> | null {
  const gridHost = opts.root.querySelector<HTMLElement>(opts.gridSelector);
  const dataEl = opts.root.querySelector<HTMLScriptElement>(opts.dataSelector);
  if (!gridHost || !dataEl) return null;

  const data: T[] = JSON.parse(dataEl.textContent ?? '[]');
  const countState = { total: data.length };

  const search = opts.searchSelector ? opts.root.querySelector<HTMLInputElement>(opts.searchSelector) : null;
  const count = opts.countSelector ? opts.root.querySelector<HTMLElement>(opts.countSelector) : null;
  const csvBtn = opts.csvSelector ? opts.root.querySelector<HTMLElement>(opts.csvSelector) : null;

  let gridApi: GridApi<T>;
  let refreshChrome: (() => void) | null = null;
  gridApi = createGrid(gridHost, {
    theme: cbfGridTheme,
    rowData: data,
    domLayout: 'autoHeight',
    animateRows: false,
    // Room for the Actions button (a small esa-button) with space around it.
    ...(opts.records ? { rowHeight: 46 } : {}),
    suppressCellFocus: opts.suppressCellFocus ?? false,
    defaultColDef: { sortable: true, resizable: true, suppressHeaderMenuButton: true, ...(opts.records ? (RECORDS_COL_DEF as ColDef<T>) : { getQuickFilterText: () => '' }) },
    columnDefs: opts.columnDefs,
    onModelUpdated: () => {
      refreshChrome?.();
      let shown = 0;
      gridApi.forEachNodeAfterFilterAndSort(() => { shown += 1; });
      if (count) count.textContent = `Showing ${shown} of ${countState.total} ${opts.countNoun}`;
    },
    ...opts.gridOptions,
  });

  search?.addEventListener('input', () => {
    gridApi.setGridOption('quickFilterText', (search.value ?? '').trim());
  });

  csvBtn?.addEventListener('click', () => {
    gridApi.exportDataAsCsv({ fileName: opts.csvFileName });
  });

  if (opts.records) {
    refreshChrome = wireRecordsChrome(opts, opts.records, gridApi);
    refreshChrome();
  }

  return { gridApi, data, countState };
}

/** Column defaults for a grid with the full CBFish chrome. */
const RECORDS_COL_DEF: ColDef = {
  filter: true,
  floatingFilter: true,
  wrapHeaderText: true,
  autoHeaderHeight: true,
  // Search what the reader sees, so "03/01/2025" finds a date.
  getQuickFilterText: (p) => (p.value instanceof Date ? gridDateFormatter.format(p.value) : String(p.value ?? '')),
};

/** Wires cbf-grid-toolbar and cbf-grid-footer; returns the function that refreshes their counts and state. */
function wireRecordsChrome<T>(
  opts: DataGridWiring<T>,
  records: { singular: string; plural: string },
  gridApi: GridApi<T>,
): () => void {
  const { root, pageFilters } = opts;
  const find = <E extends HTMLElement = HTMLElement>(hook: string) => root.querySelector<E>(`[data-grid-${hook}]`);
  const search = find<HTMLInputElement>('search');
  const clear = find<HTMLButtonElement>('clear');
  const expand = find<HTMLButtonElement>('expand');
  const total = find('total');
  const filtered = find('filtered');

  const countText = (n: number) => `${n} ${n === 1 ? records.singular : records.plural}`;

  const refresh = () => {
    let all = 0;
    gridApi.forEachLeafNode(() => { all += 1; });
    const active = !!search?.value.trim() || gridApi.isColumnFilterPresent() || !!pageFilters?.active();
    if (total) total.textContent = `Total records: ${countText(all)}`;
    if (filtered) {
      filtered.hidden = !active;
      filtered.textContent = active ? `Filtered records: ${countText(gridApi.getDisplayedRowCount())}` : '';
    }
    if (clear) {
      clear.disabled = !active;
      // esa-button's dimmed look is a class on its wrapper, set at render time.
      clear.closest('.esa-button')?.classList.toggle('esa-button--disabled', !active);
    }
  };

  const clearFilters = () => {
    if (search) search.value = '';
    pageFilters?.clear();
    gridApi.setGridOption('quickFilterText', '');
    gridApi.setFilterModel(null);
    gridApi.onFilterChanged();
  };

  search?.addEventListener('input', () => {
    gridApi.setGridOption('quickFilterText', search.value.trim());
    refresh();
  });
  clear?.addEventListener('click', clearFilters);
  find('reset')?.addEventListener('click', () => {
    gridApi.resetColumnState();
    clearFilters();
  });
  find('download')?.addEventListener('click', () => {
    gridApi.exportDataAsCsv({
      fileName: opts.csvFileName,
      exportedRows: 'all',
      columnKeys: gridApi.getAllDisplayedColumns().filter((c) => c.getColId() !== ACTIONS_COL_ID),
    });
  });

  const setExpanded = (on: boolean) => {
    root.classList.toggle('cbf-data-grid--expanded', on);
    document.documentElement.classList.toggle('cbf-data-grid-lock', on);
    expand?.setAttribute('aria-pressed', String(on));
    const label = expand?.querySelector('.esa-button__label') ?? expand;
    const text = [...(label?.childNodes ?? [])].find((n) => n.nodeType === Node.TEXT_NODE && n.textContent?.trim());
    if (text) text.textContent = on ? 'Collapse' : 'Expand';
  };
  expand?.addEventListener('click', () => setExpanded(!root.classList.contains('cbf-data-grid--expanded')));
  // Escape collapses, unless it is closing a dialog, menu or picker first.
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || e.defaultPrevented || !root.classList.contains('cbf-data-grid--expanded')) return;
    if (document.querySelector('esa-dialog[open], esa-confirm-dialog[open], esa-dropdown-menu[open]')) return;
    setExpanded(false);
  });

  return refresh;
}
