// The per-row "Actions" dropdown every CBFish grid uses instead of edit/delete/
// download icons (see .claude/skills/cbfish-patterns). actionsColumn() returns
// the locked-first AG Grid column; clicking its button opens one shared
// esa-dropdown-menu.
//
// The menu lives on <body>, not in the cell: AG Grid rows clip anything
// positioned inside them, and esa-dropdown-menu positions its panel inside
// itself. Real CBFish portals its menu the same way.
//
// The trigger is a real esa-button, cloned from the <template> that
// cbf-grid-toolbar renders, so a grid using this column needs that toolbar.
import '@esa/ecology/esa-dropdown-menu';
import type { EsaDropdownMenu, EsaMenuItem } from '@esa/ecology/esa-dropdown-menu';
import type { ColDef } from 'ag-grid-community';
import { ACTIONS_COL_ID } from './grid-chrome';

export interface GridAction extends Omit<EsaMenuItem, 'action' | 'icon' | 'divider'> {
  run: () => void;
}

/** Roughly how tall one menu item is, to tell whether the menu fits below its button. */
const ITEM_HEIGHT = 44;

let menu: EsaDropdownMenu | null = null;
let openTrigger: HTMLElement | null = null;
let currentActions: GridAction[] = [];

function closeMenu(): void {
  if (menu) menu.open = false;
}

function getMenu(): EsaDropdownMenu {
  if (menu) return menu;
  const el = document.createElement('esa-dropdown-menu') as EsaDropdownMenu;
  Object.assign(el.style, { position: 'fixed', zIndex: 'var(--z-modal, 400)' });
  // The host has no trigger inside, so no width for the panel to size against.
  el.style.setProperty('--dropdown-menu-min-width', 'max-content');
  // …and its empty trigger still takes a line's height, which would push the panel down.
  el.style.lineHeight = '0';
  el.addEventListener('menu-action', (e) => {
    currentActions[Number((e as CustomEvent<string>).detail)]?.run();
  });
  // `open` reflects, so the attribute is the one signal that covers every way
  // the menu closes (Escape, outside click, item chosen).
  new MutationObserver(() => {
    if (el.open || !openTrigger) return;
    openTrigger.setAttribute('aria-expanded', 'false');
    // Only reclaim focus the menu dropped; an action may have moved it to a dialog.
    if (document.activeElement === document.body || document.activeElement === el) openTrigger.focus();
    openTrigger = null;
  }).observe(el, { attributes: true, attributeFilter: ['open'] });
  // The menu is fixed, so it would drift from its row once anything scrolls.
  window.addEventListener('scroll', (e) => {
    if (e.target !== el) closeMenu();
  }, true);
  window.addEventListener('resize', closeMenu);
  document.body.append(el);
  menu = el;
  return el;
}

function openMenu(trigger: HTMLElement, actions: GridAction[]): void {
  const el = getMenu();
  const rect = trigger.getBoundingClientRect();
  const needed = actions.length * ITEM_HEIGHT + 16;
  const above = window.innerHeight - rect.bottom < needed && rect.top > needed;
  el.style.left = `${rect.left}px`;
  el.style.top = `${above ? rect.top : rect.bottom}px`;
  el.position = above ? 'above-start' : 'below-start';
  currentActions = actions;
  el.items = actions.map(({ label, disabled, variant }, i) => ({ label, disabled, variant, action: String(i) }));
  openTrigger = trigger;
  trigger.setAttribute('aria-expanded', 'true');
  el.open = true;
}

/**
 * The Actions column. `actionsFor` runs when the button is clicked, so it always
 * sees the row's current state; return [] for a row with nothing to do and the
 * cell stays empty. Mark an action that is unavailable for now as `disabled`
 * rather than leaving it out.
 */
export function actionsColumn<T>(root: HTMLElement, actionsFor: (row: T) => GridAction[]): ColDef<T> {
  const template = root.querySelector<HTMLTemplateElement>('template[data-grid-actions-trigger]');
  return {
    headerName: 'Actions', colId: ACTIONS_COL_ID, width: 120, minWidth: 120, maxWidth: 120, flex: 0,
    sortable: false, resizable: false, filter: false, suppressMovable: true, lockPosition: 'left',
    getQuickFilterText: () => '',
    // AG Grid moves focus on Enter, so the button would never get its click.
    suppressKeyboardEvent: ({ event }) => event.key === 'Enter' || event.key === ' ',
    cellRenderer: (p: { data?: T }) => {
      if (!p.data || !template || !actionsFor(p.data).length) return '';
      const row = p.data;
      const cell = document.createElement('span');
      cell.append(template.content.cloneNode(true));
      const button = cell.querySelector('button');
      if (!button) return '';
      // An outside click closes the open menu before this button's own click
      // arrives, so remember on press whether this row's menu was the open one.
      let wasOpen = false;
      button.addEventListener('pointerdown', () => { wasOpen = openTrigger === button; });
      button.addEventListener('click', () => {
        if (!wasOpen) openMenu(button, actionsFor(row));
        wasOpen = false;
      });
      return cell;
    },
  };
}
