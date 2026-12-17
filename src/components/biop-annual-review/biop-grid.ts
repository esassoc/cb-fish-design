// Shared cell helpers for the BiOp annual review grids (attention list,
// metrics grid, rollup, nearby work). Number formatting by measure, and badge
// cells that CLONE real esa-badge markup rendered by cbf-biop-badge-templates
// (an AG Grid cell renderer runs at runtime, where .astro legos don't exist,
// so the lego's server-rendered output is cloned rather than re-drawn).
import { measureById, FLAG_LABELS, STATUS_LABELS } from '../../data/biop-annual-review.mjs';

const fmtCache = new Map<number, Intl.NumberFormat>();
export function fmt(value: number | null | undefined, decimals = 2): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '';
  if (!fmtCache.has(decimals)) fmtCache.set(decimals, new Intl.NumberFormat('en-US', { maximumFractionDigits: decimals }));
  return fmtCache.get(decimals)!.format(value);
}

export function fmtMeasure(value: number | null | undefined, measureId: number): string {
  return fmt(value, measureById(measureId)?.decimals ?? 2);
}

/** Clone the server-rendered badge for a key (flag-missing, status-confirmed, …). */
function badge(key: string): HTMLElement | null {
  const tpl = document.querySelector<HTMLTemplateElement>(`template[data-biop-badge="${key}"]`);
  return (tpl?.content.firstElementChild?.cloneNode(true) as HTMLElement) ?? null;
}

// Most severe first: a value that can't be right, then a missing one, then one
// that's merely far from plan, then a final-year change since the draft.
const FLAG_ORDER = ['range', 'missing', 'variance', 'changed'];

/**
 * One badge per cell, never a wrapped stack: the most severe flag, then a
 * neutral "+N" for the rest. Every flag is still in the tooltip and the
 * accessible name, and the Check column sorts by how many flags a row has.
 */
export function flagCell(flags: string[], edited = false): HTMLElement {
  const wrap = document.createElement('span');
  wrap.className = 'cbf-biop-badges';
  const sorted = [...flags].sort((a, b) => FLAG_ORDER.indexOf(a) - FLAG_ORDER.indexOf(b));
  const keys = [...sorted.map((f) => `flag-${f}`), ...(edited ? ['flag-edited'] : [])];
  const first = keys[0] ? badge(keys[0]) : null;
  if (first) wrap.append(first);
  if (keys.length > 1) {
    const more = badge('flag-more');
    const text = more?.querySelector('.esa-badge__text');
    if (more && text) {
      text.textContent = `+${keys.length - 1}`;
      wrap.append(more);
    }
  }
  const label = [...sorted.map((f) => FLAG_LABELS[f as keyof typeof FLAG_LABELS]), edited ? 'Corrected in review' : ''].filter(Boolean).join(', ');
  if (label) {
    wrap.title = label;
    wrap.setAttribute('aria-label', label);
  }
  return wrap;
}

export function statusCell(status: string): HTMLElement {
  return badge(`status-${status}`) ?? Object.assign(document.createElement('span'), { textContent: STATUS_LABELS[status as keyof typeof STATUS_LABELS] ?? status });
}

/**
 * Disable or enable an esa-button from script. The lego's disabled look lives
 * on its wrapper (`esa-button--disabled`), so toggling only the native
 * button's attribute leaves it looking live.
 */
export function setButtonDisabled(native: HTMLElement, disabled: boolean): void {
  native.toggleAttribute('disabled', disabled);
  if (disabled) native.setAttribute('aria-disabled', 'true');
  else native.removeAttribute('aria-disabled');
  native.closest('.esa-button')?.classList.toggle('esa-button--disabled', disabled);
}
