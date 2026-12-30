// COR review of a vendor Line Item Budget — the review model behind /lib-entry.
//
// INVENTED, NOT DERIVED. Reviewer names, dates, comment text and the reason
// taxonomy below are fictional, composed for this prototype alongside the budget
// itself in src/data/lib-entry.mjs.
//
// ── THE TWO SIDES OF ONE DOCUMENT ───────────────────────────────────────────
// The LIB entry screen is the SAME screen for two people:
//
//   VENDOR  types the budget, watches the reconciliation rail, submits it.
//   BPA COR reads the submitted budget, MARKS the lines that are wrong, says
//           what has to change, and either RETURNS it for revision or APPROVES.
//
// So a review is not a separate document — it is a layer of marks ON the budget,
// anchored to cost-line ids. That anchoring is the whole design claim: "fix the
// Boise lodging rate" is useless as an email and obvious as a mark on the row.
//
// ── WHAT A MARK CARRIES ─────────────────────────────────────────────────────
// A flag is { lineId, severity, reason, note, author, date }. Once it has gone
// to the vendor in a return it also carries sent: true. A mark is about a
// LINE: there is no way to mark one cell, so nothing on screen points at one.
//   severity  'required' blocks approval; 'question' asks the vendor to explain
//             without necessarily changing a number. Both are returned together;
//             only 'required' counts against the vendor's resubmit gate.
//   reason    a code from REASONS — the taxonomy the COR picks from, so a
//             returned budget can be counted and reported on, not just read.
//   note      what the vendor must actually DO. Free text, and the one part the
//             COR always writes.
//
// ── STATUS ──────────────────────────────────────────────────────────────────
//   'in-review'  the COR is marking. Marks are PRIVATE — the vendor sees none of
//                them until the review is issued. That privacy is deliberate: a
//                half-finished review read as a work list is worse than no review.
//   'returned'   the COR issued the review. The vendor now sees every mark, works
//                through them, and marks each one addressed before resubmitting.
//   'approved'   the COR accepted the budget. Marks stay visible as the record.
//
// The prototype SEEDS a returned review so both roles have something real on
// screen the moment the page loads: three required changes and one question,
// each on a line where the failure is genuinely visible in the grid.
//
// ── PERSISTENCE ─────────────────────────────────────────────────────────────
// The role switch reloads the page (the two roles render different markup), so
// the review has to survive a reload or the COR's marks would vanish on the way
// to the vendor's screen — which is exactly the handoff being prototyped. It
// lives in sessionStorage: real enough to demo the round trip, gone when the tab
// closes. Every accessor is guarded for SSR, where there is no window.

import { contract } from './lib-entry.mjs';

/** Severities, in the order a reviewer thinks about them. */
export const SEVERITIES = {
  REQUIRED: 'required',
  QUESTION: 'question',
};

export const severityMeta = {
  [SEVERITIES.REQUIRED]: {
    label: 'Change required',
    short: 'Required',
    /** esa-badge variant. */
    variant: 'danger',
    hint: 'Blocks approval until the vendor changes this line.',
  },
  [SEVERITIES.QUESTION]: {
    label: 'Question',
    short: 'Question',
    variant: 'warning',
    hint: 'Asks the vendor to explain this line. It may not need to change.',
  },
};

/**
 * The reason taxonomy. A COR picks one; the note says what to do about it. Codes
 * exist so returned budgets can be counted by reason across contracts, which is
 * the reporting a free-text-only review can never support.
 */
export const REASONS = [
  { key: 'rate-over-ceiling', label: 'Rate exceeds the published rate' },
  { key: 'documentation', label: 'Supporting documentation required' },
  { key: 'wrong-category', label: 'Cost category is wrong' },
  { key: 'quantity', label: 'Quantity or unit needs justification' },
  { key: 'unallowable', label: 'Cost appears unallowable on this contract' },
  { key: 'indirect', label: 'Indirect treatment is wrong' },
  { key: 'other', label: 'Other — see the note' },
];

export const reasonLabel = (key) => REASONS.find((r) => r.key === key)?.label ?? 'Other — see the note';

// ── Versions and change requests (docs/lib-ccr-requirements.md) ─────────────
// An approved budget is a version. It is changed only through a change request
// the COR opens; the budget being changed is the next version, and it replaces
// the one in force when the COR records that the amendment was issued.
//   review.versions       the versions that have been in force, oldest first:
//                         { n, on, total, lines: { [id]: { label, amount, category } } }
//   review.change         the open change request, or null:
//                         { kind, reason, newValue, openedOn, base: { total, lines } }
//   review.contractValue  the contract value once a change has moved it, or null
const noChange = () => ({ versions: [], change: null, contractValue: null });

/** What a change request is (CCR-4). */
export const CHANGE_KINDS = [
  { key: 'budget', label: 'Change to the budget', help: 'The vendor adds, changes or removes line items. The total can move.' },
  { key: 'transfer', label: 'Line item transfer', help: 'The vendor moves money between line items. The total must stay the same.' },
  { key: 'none', label: 'No change to the budget', help: 'The current budget carries forward as the next version. The vendor has nothing to do.' },
];
export const changeKind = (key) => CHANGE_KINDS.find((k) => k.key === key) ?? CHANGE_KINDS[0];

/** The version in force, or 0 before the first approval. */
export const versionInForce = (review) =>
  review.status === 'approved' && !review.change ? Math.max(1, (review.versions ?? []).length) : (review.versions ?? []).length;
/**
 * A change request the COR opened and the vendor has not started (CCR-31). The
 * budget on screen is still the approved version, in force and read-only; the
 * next version begins, as a draft, when the vendor starts the change. A change
 * that does not touch the budget has nothing to start.
 */
export const changeWaiting = (review) =>
  !!review.change && !review.change.begun && review.change.kind !== 'none' && review.status === 'approved';
/** The version on screen: the one in force, or the one being drafted and reviewed. */
export const versionOf = (review) =>
  (review.status === 'approved' && !review.change) || changeWaiting(review) ? versionInForce(review) : (review.versions ?? []).length + 1;

/** Who is reviewing, and the dates that bracket the round trip. */
export const reviewMeta = {
  reviewer: contract.bpaCor,
  reviewerRole: 'BPA Contracting Officer’s Representative',
  vendorContact: contract.contractManager,
  submittedOn: '07/28/2026',
  returnedOn: '08/03/2026',
  /**
   * "Now" for this prototype. Marks made during a demo are stamped with it rather
   * than with the machine clock, so the seeded review and a freshly-added mark sit
   * on one coherent timeline instead of drifting apart by however long this file
   * has been on disk.
   */
  today: '08/05/2026',
  /** MOCK. The contracting officer who signs off after the COR approves. */
  contractingOfficer: 'Halvard Nyberg',
  /** MOCK. When the budget is due to BPA. Not a real contract term. */
  dueOn: '08/14/2026',
  /** MOCK, and a placeholder for a real BPA figure: how long a review takes. */
  reviewTarget: '10 business days',
};

/**
 * The seeded review. Every flag sits on a line whose problem is visible in the
 * grid, so the mark and the evidence are on screen together.
 */
export const seedReview = () => ({
  status: 'returned',
  memo:
    'Two changes are required before this budget can be approved, and one line needs an ' +
    'explanation. The GSA lodging rate is the same finding as the first cycle. Please ' +
    'address it before resubmitting.',
  flags: [
    {
      /* The Boise lodging line — trv-4 since Travel was regrouped by trip. */
      lineId: 'trv-4',
      severity: SEVERITIES.REQUIRED,
      reason: 'rate-over-ceiling',
      /* Rewritten for the typed-rate model: there is no ceiling to be "over" any
         more, so the COR's question is the one the new row actually raises —
         this line claims no published rate, and the number is above the one that
         is published for Boise. That is allowed, and it has to be justified. */
      note:
        'Boise lodging is entered at $189 and claims no standard rate. FY2026 publishes $178 ' +
        'for Boise in the Apr–Oct peak season the September workshop falls in — either claim it, ' +
        'or attach the approved lodging exception for the difference.',
      author: contract.bpaCor,
      date: '08/03/2026',
    },
    {
      lineId: 'sub-1',
      severity: SEVERITIES.REQUIRED,
      reason: 'documentation',
      note:
        'Attach the cost/price analysis and the selection memo for the genetics laboratory. A ' +
        '$28,000 subcontract cannot be approved on the lump alone.',
      author: contract.bpaCor,
      date: '08/03/2026',
    },
    {
      lineId: 'sup-f2',
      severity: SEVERITIES.QUESTION,
      reason: 'quantity',
      note:
        '2,400 PIT tags is well above the juvenile tagging target in the SOW. Confirm the number ' +
        'against work element 157, or point me at the change that raised it.',
      author: contract.bpaCor,
      date: '08/03/2026',
    },
  ],
  /** Line ids the VENDOR has marked as dealt with since the return. */
  addressed: [],
  /** What has happened to this budget, oldest first. Each entry is also the
      email that told the other side it was their turn (see emailFor). */
  history: [
    { kind: 'submitted', when: '07/14/2026' },
    { kind: 'returned', when: '07/20/2026' },
    { kind: 'resubmitted', when: '07/28/2026' },
    { kind: 'returned', when: '08/03/2026' },
  ],
  /** The vendor's reason for each thing "Noted for the COR", by note key. */
  notes: {},
  /** What the vendor wrote when asking for a submitted budget back, or ''. */
  pullback: '',
  /** The budget as it stood when it was last returned: { [lineId]: { label, amount } }.
      What the COR's "what changed" is measured against. */
  snapshot: null,
  /** The contract this budget was copied from, until the vendor dismisses the note. */
  copiedFrom: '',
  /** The same contract, kept after the note is dismissed: what Submit checks
      an untouched copy against. */
  copied: '',
  /** Who signed off and when, once the COR records it: { by, on }. */
  signoff: null,
  ...noChange(),
});

// ── A mark is a short exchange (decisions 51 and 56) ────────────────────────
// The COR marks a line; the vendor changes the line, REPLIES, or attaches a
// document; the COR ACCEPTS it. A mark is ADDRESSED when the vendor has done one
// of those three things, never because they said so. An accepted mark stays on
// the record and no longer blocks approval.
//   flag.changed   the line differs from what it was when the budget was returned
//   flag.reply     the vendor's answer
//   flag.files     names of the documents the vendor attached to the answer
//   flag.accepted  the COR has accepted the fix or the answer

/** Which round of review this is: one per time the budget went to BPA. */
export const cycleOf = (review) =>
  Math.max(1, (review.history ?? []).filter((e) => e.kind === 'submitted' || e.kind === 'resubmitted').length);

/**
 * The sample review as it would stand at a given stage: what the stage lens
 * shows when it jumps to a stage the budget on screen has not reached by itself.
 * `jump` tells the review panel this is a jump, not an event to put on the record.
 */
const SAMPLE_RESPONSES = {
  'trv-4': { reply: 'The workshop hotel is the only one within walking distance of the venue. The approved lodging exception is attached.', files: ['lodging-exception-approval.pdf'] },
  'sub-1': { files: ['genetics-lab-cost-price-analysis.pdf', 'genetics-lab-selection-memo.pdf'] },
  'sup-f2': { reply: 'The count covers two release groups of 1,200 fish each, under work element 157.' },
};
/** A returned review as it comes back resubmitted when the stage lens, not the
    vendor, moves it on: the marks have been sent, and if the vendor did nothing
    about any of them the sample's answers stand in. */
export const resubmittedSample = (review) => {
  const untouched = !(review.flags ?? []).some((f) => f.reply || (f.files ?? []).length || f.changed);
  return { ...review, flags: (review.flags ?? []).map((f) => ({ ...f, sent: true, ...(untouched ? (SAMPLE_RESPONSES[f.lineId] ?? {}) : {}) })) };
};
export const reviewAt = (status) => {
  const seed = seedReview();
  if (status === 'not-started' || status === 'draft') return { ...blankReview(), status, jump: true };
  const more = [];
  if (status !== 'returned') more.push({ kind: 'resubmitted', when: reviewMeta.today });
  if (status === 'cor-approved' || status === 'approved') more.push({ kind: 'cor-approved', when: reviewMeta.today });
  if (status === 'approved') more.push({ kind: 'approved', when: reviewMeta.today });
  /* Past the return, the sample's marks have been to the vendor and come back
     answered, each in a different way, so the COR has something to settle:
     a reply with a document, a document alone, and an answer to a question. */
  const flags = seed.flags.map((f) => ({ ...f, sent: true, ...(status === 'returned' ? {} : (SAMPLE_RESPONSES[f.lineId] ?? {})) }));
  return {
    ...seed,
    flags,
    status,
    history: [...seed.history, ...more],
    signoff: status === 'approved' ? { by: reviewMeta.contractingOfficer, on: reviewMeta.today } : null,
    jump: true,
  };
};

// ── History and the emails ──────────────────────────────────────────────────
/** Which event a change of status is. */
export const eventFor = (prev, next) => {
  if (prev === next) return null;
  if (next === 'in-review') return prev === 'returned' ? 'resubmitted' : prev === 'draft' || prev === 'not-started' ? 'submitted' : 'reopened';
  if (next === 'returned') return 'returned';
  if (next === 'cor-approved') return 'cor-approved';
  if (next === 'approved') return 'approved';
  return null;
};
export const EVENT_LABEL = {
  submitted: 'Submitted to BPA',
  resubmitted: 'Resubmitted to BPA',
  returned: 'Returned for revision',
  'cor-approved': 'Approved by the COR',
  approved: 'Signed off by the contracting officer',
  'to-co': 'Sent to the contracting officer for sign-off',
  'change-opened': 'Change request opened by the COR',
  'change-withdrawn': 'Change request withdrawn by the COR',
  amended: 'Amendment issued',
  reopened: 'Review reopened by the COR',
  reminder: 'Reminder sent to the vendor',
  pullback: 'Vendor asked for the budget back',
};
/** Add an event to a review's history, stamped with the prototype's "today". */
export const logEvent = (review, kind) => {
  review.history = [...(review.history ?? []), { kind, when: reviewMeta.today }];
  return review;
};
/**
 * The email an event sends: who it tells that it is their turn. PROTOTYPE COPY,
 * a preview only; nothing is sent. Returns null for an event with no email.
 */
export const emailFor = (kind, review) => {
  const cor = reviewMeta.reviewer;
  const vendor = reviewMeta.vendorContact;
  const name = `the line item budget for contract ${contract.number}`;
  const c = reviewCounts(review);
  const marks = `${c.total} marked line${c.total === 1 ? '' : 's'}`;
  switch (kind) {
    case 'submitted':
      return { to: cor, subject: `Line item budget submitted: ${contract.number}`, body: [`${vendor} of ${contract.sponsor} submitted ${name}.`, 'It is ready for your review in CBFish.'] };
    case 'resubmitted':
      return { to: cor, subject: `Line item budget resubmitted: ${contract.number}`, body: [`${vendor} resubmitted ${name}.`, `CBFish shows what changed since you returned it, and the vendor’s reply on each marked line.`] };
    case 'returned':
      return { to: vendor, subject: `Line item budget returned: ${contract.number}`, body: [`${cor} returned ${name} with ${marks}.`, review.memo || '', 'Open the budget in CBFish to see each marked line, fix it, and resubmit.'].filter(Boolean) };
    case 'cor-approved':
      return { to: vendor, subject: `Line item budget approved by the COR: ${contract.number}`, body: [`${cor} approved ${name}.`, 'It now waits for the contracting officer’s sign-off. Nothing is needed from you.'] };
    case 'to-co':
      return { to: reviewMeta.contractingOfficer, subject: `Line item budget ready for sign-off: ${contract.number}`, body: [`${cor} approved ${name}.`, 'It is ready for your sign-off.'] };
    case 'approved':
      return { to: vendor, subject: `Line item budget approved: ${contract.number}`, body: [`${review.signoff?.by ?? 'The contracting officer'} signed off on ${name}${review.signoff?.on ? ` on ${review.signoff.on}` : ''}.`, 'The budget is approved. You can read or print it in CBFish.'] };
    case 'change-opened':
      return { to: vendor, subject: `Change request opened: ${contract.number}`, body: review.change?.kind === 'none'
        ? [`${cor} opened a change request on ${name} that does not change the budget.`, 'Nothing is needed from you.']
        : [`${cor} opened a change request on ${name}.`, review.change?.reason ? `Reason: ${review.change.reason}` : '', 'You can now change the budget in CBFish and submit it. The approved version stays in force until the amendment is issued.'].filter(Boolean) };
    case 'change-withdrawn':
      return { to: vendor, subject: `Change request withdrawn: ${contract.number}`, body: [`${cor} withdrew the change request on ${name}.`, 'The changed budget was discarded. The approved version is still in force.'] };
    case 'amended':
      return { to: vendor, subject: `Line item budget amended: ${contract.number}`, body: [`The amendment to ${name} was issued${review.signoff?.on ? ` on ${review.signoff.on}` : ''}.`, `Version ${versionInForce(review)} is now in force. You can read or print it in CBFish.`] };
    case 'reminder':
      return { to: vendor, subject: `Line item budget due ${reviewMeta.dueOn}: ${contract.number}`, body: [`${cor} is waiting for ${name}.`, `It is due ${reviewMeta.dueOn}.`] };
    case 'pullback':
      return { to: cor, subject: `Request to return the line item budget: ${contract.number}`, body: [`${vendor} asked you to return ${name} so they can change it.`, review.pullback ? `“${review.pullback}”` : ''].filter(Boolean) };
    default:
      return null;
  }
};

/**
 * A budget nobody has reviewed yet — what the demo's "Clear all entries" control
 * leaves behind (see src/data/lib-demo.mjs). It is a draft: the vendor is still
 * entering it, there are no marks on it, and the rail's review gate does not apply.
 */
export const blankReview = () => ({
  status: 'draft',
  memo: '',
  flags: [],
  addressed: [],
  history: [],
  notes: {},
  pullback: '',
  snapshot: null,
  copiedFrom: '',
  copied: '',
  signoff: null,
  ...noChange(),
});

// ── Derived state ───────────────────────────────────────────────────────────

export const flagFor = (review, lineId) => (review.flags ?? []).find((f) => f.lineId === lineId) ?? null;

/** A mark is addressed when the vendor changed the line, replied, or attached
    a document. It is worked out, not ticked (decision 56). */
export const isAddressed = (review, lineId) => {
  const f = flagFor(review, lineId);
  return !!f && (!!f.accepted || !!f.changed || !!String(f.reply ?? '').trim() || (f.files ?? []).length > 0);
};

/**
 * The budget's statuses (decisions 40 and 50), in the order a budget moves
 * through them. 'not-started' is before there is a budget at all: the vendor has
 * not yet chosen where its lines come from. The key is `review.status`; 'in-review' is the one the screen calls
 * Submitted. The vendor changes a budget in Draft and Returned.
 */
export const LIB_STATUSES = [
  { key: 'not-started', label: 'Not started', who: 'No budget yet. The vendor has not begun one.' },
  { key: 'draft', label: 'Draft', who: 'The vendor is entering it. BPA has not seen it.' },
  { key: 'in-review', label: 'Submitted', who: 'With the COR for review. The vendor can’t change it.' },
  { key: 'returned', label: 'Returned', who: 'Back with the vendor, with the COR’s marks to address.' },
  { key: 'cor-approved', label: 'COR approved', who: 'Waiting for the contracting officer’s sign-off.' },
  { key: 'approved', label: 'Approved', who: 'Signed off by the contracting officer. In force.' },
];

/** The vendor changes a budget in Draft and Returned, and nowhere else. */
export const vendorCanEdit = (review) => review.status === 'draft' || review.status === 'returned';

/** Why the vendor cannot change the budget, or '' when they can. */
export const vendorLockWhy = (review) =>
  review.status === 'in-review' ? 'This budget is with BPA for review. It can’t be changed unless BPA returns it.'
  : review.status === 'cor-approved' ? (review.change
      ? `The COR approved this change. It can’t be changed. Version ${versionInForce(review)} stays in force until the amendment is issued.`
      : 'The COR approved this budget. It is waiting for the contracting officer’s sign-off and can’t be changed.')
  : changeWaiting(review) ? 'This is the approved budget. To edit it, select Start the change.'
  : review.status === 'approved' ? 'This budget is approved. To change it, ask your COR to open a change request.'
  : '';

/** Approved by the COR, whether or not the contracting officer has signed off yet. */
export const isApproved = (review) => review.status === 'approved' || review.status === 'cor-approved';

/**
 * Marks exist to get a budget changed (decision 49). They are on screen only
 * while that can still happen: for the COR while reviewing or after returning,
 * for the vendor once returned. A draft has none and an approved budget shows
 * none; the flags stay in the data, so reopening a review brings them back.
 */
export const marksLive = (review) => review.status === 'in-review' || review.status === 'returned';
/** True when the vendor is allowed to see the marks at all. */
export const isIssued = (review) => review.status === 'returned';

export const requiredFlags = (review) =>
  (review.flags ?? []).filter((f) => f.severity === SEVERITIES.REQUIRED);
/** What stands between the COR and approving: a required change not yet accepted. */
export const blockingFlags = (review) => requiredFlags(review).filter((f) => !f.accepted);

export const questionFlags = (review) =>
  (review.flags ?? []).filter((f) => f.severity === SEVERITIES.QUESTION);

/**
 * The counts every surface quotes. `outstanding` is what stands between the
 * vendor and resubmitting: any flag, of either severity, not yet marked
 * addressed — a question the vendor ignores is a returned budget next cycle too.
 */
export const reviewCounts = (review) => {
  const flags = review.flags ?? [];
  const outstanding = flags.filter((f) => !isAddressed(review, f.lineId));
  return {
    total: flags.length,
    required: requiredFlags(review).length,
    questions: questionFlags(review).length,
    addressed: flags.length - outstanding.length,
    outstanding: outstanding.length,
  };
};

/** When the latest of these events happened, from the budget's history. */
const lastWhen = (review, kinds, fallback) =>
  [...(review.history ?? [])].reverse().find((e) => kinds.includes(e.kind))?.when ?? fallback;

/** One line of status, written for whichever role is reading it. */
export const statusText = (review, role) => {
  const c = reviewCounts(review);
  if (review.status === 'not-started') {
    return role === 'cor' ? `The vendor has not started this budget yet. It is due ${reviewMeta.dueOn}.` : `This budget has not been started. It is due to BPA by ${reviewMeta.dueOn}.`;
  }
  /* A change request in progress: the same stages, said for a change. */
  if (review.change && review.status === 'draft') {
    return role === 'cor'
      ? (review.change.by === 'vendor' ? 'The vendor started a line item transfer and has not submitted it yet.' : 'The vendor has not submitted the changed budget yet.')
      : review.change.by === 'vendor'
      ? 'You started a line item transfer. Move money between line items, then submit it. The total must stay the same.'
      : `${reviewMeta.reviewer} opened a change request. Change the budget and submit it.`;
  }
  if (review.change && review.status === 'cor-approved') {
    const v = versionInForce(review);
    return role === 'cor'
      ? `You approved this change. Version ${v} stays in force until you record that the amendment was issued.`
      : `The COR approved this change. Version ${v} stays in force until the amendment is issued.`;
  }
  if (review.status === 'draft') {
    return role === 'cor' ? `The vendor has not submitted this budget yet. It is due ${reviewMeta.dueOn}.` : `This budget has not been submitted to BPA yet. It is due ${reviewMeta.dueOn}.`;
  }
  if (review.status === 'cor-approved') {
    return role === 'cor'
      ? 'You approved this budget. It is waiting for the contracting officer’s sign-off.'
      : 'The COR approved this budget. It is waiting for the contracting officer’s sign-off and can’t be changed.';
  }
  if (review.status === 'approved') {
    return role === 'cor'
      ? `Version ${versionInForce(review)} is in force. ${review.signoff?.by ?? 'The contracting officer'} signed${review.signoff?.on ? ` on ${review.signoff.on}` : ''}.${review.change ? '' : ' To let the vendor change it, start a change request.'}`
      : changeWaiting(review)
      ? `${reviewMeta.reviewer}, your COR, opened a change request on ${review.change.openedOn} for a ${changeKind(review.change.kind).label.toLowerCase()}. Their reason:`
      : `Version ${versionInForce(review)} is in force. To move money between line items, start a line item transfer. For any other change, ask your COR, ${reviewMeta.reviewer}, to start a change request.`;
  }
  if (review.status === 'returned') {
    return role === 'cor'
      ? `Returned to ${reviewMeta.vendorContact} on ${lastWhen(review, ['returned'], reviewMeta.returnedOn)}. ${c.addressed} of ${c.total} marked line${c.total === 1 ? '' : 's'} addressed so far.`
      : `${reviewMeta.reviewer} returned this budget on ${lastWhen(review, ['returned'], reviewMeta.returnedOn)}. ${c.outstanding} of ${c.total} marked line${c.total === 1 ? '' : 's'} still need${c.outstanding === 1 ? 's' : ''} a change or a reply.`;
  }
  return role === 'cor'
    ? `In review. ${c.total} mark${c.total === 1 ? '' : 's'} so far. The vendor sees them only if you return the budget.`
    : `Submitted ${lastWhen(review, ['submitted', 'resubmitted'], reviewMeta.submittedOn)}. ${reviewMeta.reviewer} is reviewing it; BPA aims to answer within ${reviewMeta.reviewTarget}. You can’t change it unless BPA returns it.`;
};

export const statusBadge = (review) => {
  if (review.status === 'approved') return { value: 'Approved', variant: 'success' };
  if (review.status === 'cor-approved') return { value: 'COR approved', variant: 'info' };
  if (review.status === 'not-started') return { value: 'Not started', variant: 'info' };
  if (review.status === 'draft') return { value: 'Draft', variant: 'info' };
  if (review.status === 'returned') return { value: 'Returned for revision', variant: 'warning' };
  return { value: 'In review', variant: 'info' };
};

// ── Roles ───────────────────────────────────────────────────────────────────

export const ROLES = [
  { key: 'vendor', label: 'Vendor', who: contract.sponsor },
  { key: 'cor', label: 'BPA COR', who: contract.bpaCor },
];

export const roleMeta = (role) => ROLES.find((r) => r.key === role) ?? ROLES[0];

// ── Persistence (sessionStorage; SSR-safe) ──────────────────────────────────

export const REVIEW_KEY = 'cbf-lib-review';
export const ROLE_KEY = 'cbf-lib-role';

const canStore = () => typeof window !== 'undefined' && !!window.sessionStorage;

/** The review as it stands. Falls back to the seed on SSR or a cold tab. */
export function loadReview() {
  if (!canStore()) return seedReview();
  try {
    const raw = window.sessionStorage.getItem(REVIEW_KEY);
    if (!raw) return seedReview();
    const parsed = JSON.parse(raw);
    return {
      ...seedReview(),
      ...parsed,
      flags: Array.isArray(parsed.flags) ? parsed.flags : [],
      addressed: Array.isArray(parsed.addressed) ? parsed.addressed : [],
      history: Array.isArray(parsed.history) ? parsed.history : seedReview().history,
      versions: Array.isArray(parsed.versions) ? parsed.versions : [],
      notes: parsed.notes && typeof parsed.notes === 'object' ? parsed.notes : {},
    };
  } catch {
    return seedReview();
  }
}

export function saveReview(review) {
  if (!canStore()) return review;
  try {
    window.sessionStorage.setItem(REVIEW_KEY, JSON.stringify(review));
  } catch {
    /* a full or blocked store must never break the screen */
  }
  return review;
}

export function resetReview() {
  if (canStore()) {
    try {
      window.sessionStorage.removeItem(REVIEW_KEY);
    } catch {
      /* ignore */
    }
  }
  return seedReview();
}

/**
 * The one broadcast every review surface listens to. The cost grid, the review
 * console and the reconciliation rail all repaint from this — nobody reads
 * another component's DOM.
 */
export function fireReview(review) {
  if (typeof document === 'undefined') return;
  document.dispatchEvent(
    new CustomEvent('cbf-lib:review', {
      detail: { review, counts: reviewCounts(review) },
    }),
  );
}

/**
 * The review panel's heading: what is happening to the budget now, for whoever
 * is looking. It names the stage, so the heading and the status badge agree.
 */
export const reviewTitle = (review, role) => {
  const cor = role === 'cor';
  const change = !!review.change;
  switch (review.status) {
    case 'in-review': return cor ? (change ? 'Review this change' : 'Review this budget') : 'With BPA for review';
    case 'returned': return cor ? 'Returned to the vendor' : 'Returned for revision';
    case 'cor-approved': return change
      ? (cor ? 'Waiting for the amendment' : 'Change approved by the COR')
      : (cor ? 'Waiting for the contracting officer’s sign-off' : 'Approved by the COR');
    case 'approved': return changeWaiting(review) ? (cor ? 'Approved budget, change request open' : 'Change request open') : 'Approved budget';
    case 'draft': if (change) return review.change.by === 'vendor' ? (cor ? 'Waiting for the vendor’s transfer' : 'Line item transfer, not submitted') : cor ? 'Waiting for the vendor’s changes' : 'Changed budget, not submitted';
    // falls through
    default: return cor ? 'Your review of this budget' : 'BPA review of this budget';
  }
};

