// Payment-centric view of the same data the invoice screens use.
//
// An invoice is a document. What a creator actually needs is the money: what
// is collectable today, what is late, and which piece of unfinished work is
// standing between them and the money. These selectors answer that, so the
// Payments screen never has to re-derive it from invoice statuses.
import type { Client, Deal, Deliverable, Invoice, PaymentLink } from './types';
import { DEMO_TODAY, invoiceTotals, payoutOptions, getActiveLink, type DB } from './store';

/** Where a payment sits relative to today. Ordered most urgent first. */
export type PaymentBucket =
  | 'overdue' | 'due_today' | 'due_soon' | 'later' | 'draft' | 'paid' | 'voided';

export interface PaymentRow {
  invoice: Invoice;
  client?: Client;
  deal?: Deal;
  totalCents: number;
  /** What is still owed. Zero once the money is in. */
  outstandingCents: number;
  bucket: PaymentBucket;
  /** Days until the due date; negative when the money is already late. */
  daysToDue: number;
  /** Active no-login payment link, if one has been generated. */
  link?: PaymentLink;
  /** On-platform brand + money outstanding + nothing already advanced. */
  canInstant: boolean;
  /** What an instant payout would actually put in the creator's hand. */
  instantNetCents: number;
}

const BUCKET_ORDER: PaymentBucket[] = ['overdue', 'due_today', 'due_soon', 'later', 'draft', 'paid', 'voided'];

export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(to + 'T00:00:00Z') - Date.parse(from + 'T00:00:00Z')) / 864e5);
}

/** Every invoice as a payment, most urgent first. */
export function paymentRows(db: DB, today: string = DEMO_TODAY): PaymentRow[] {
  return db.invoices.map(invoice => {
    const client = db.clients.find(c => c.id === invoice.clientId);
    const deal = db.deals.find(d => d.id === invoice.dealId);
    const totalCents = invoiceTotals(invoice).totalCents;
    const outstandingCents = Math.max(0, totalCents - invoice.amountPaidCents);
    const daysToDue = daysBetween(today, invoice.dueDate);
    const bucket: PaymentBucket =
      invoice.status === 'voided' ? 'voided'
        : invoice.status === 'draft' ? 'draft'
          : outstandingCents <= 0 ? 'paid'
            : daysToDue < 0 ? 'overdue'
              : daysToDue === 0 ? 'due_today'
                : daysToDue <= 7 ? 'due_soon'
                  : 'later';
    const canInstant = !!client?.onPlatform
      && outstandingCents > 0
      && invoice.payoutStatus === 'pending'
      && invoice.status !== 'draft'
      && invoice.status !== 'voided';
    return {
      invoice, client, deal, totalCents, outstandingCents, bucket, daysToDue,
      link: getActiveLink(db, invoice.id),
      canInstant,
      instantNetCents: payoutOptions(invoice).instantNetCents,
    };
  }).sort((a, b) =>
    BUCKET_ORDER.indexOf(a.bucket) - BUCKET_ORDER.indexOf(b.bucket) || a.daysToDue - b.daysToDue);
}

/** Money that is late or lands today — the reason to open the page at all. */
export function dueNowRows(rows: PaymentRow[]): PaymentRow[] {
  return rows.filter(r => r.bucket === 'overdue' || r.bucket === 'due_today');
}

export function sumOutstanding(rows: PaymentRow[]): number {
  return rows.reduce((s, r) => s + r.outstandingCents, 0);
}

/** Money already in the creator's hands (partial payments count). */
export function collectedCents(db: DB): number {
  return db.invoices
    .filter(i => i.status !== 'voided')
    .reduce((s, i) => s + i.amountPaidCents, 0);
}

// ---------- work that unlocks payment ----------

export type UnlockKind = 'deliverable' | 'invoice';

/** How the money on a task relates to it. */
export type MoneyContext = 'overdue' | 'outstanding' | 'unbilled';

export interface UnlockTask {
  key: string;
  kind: UnlockKind;
  deal: Deal;
  client?: Client;
  /** Only for kind === 'deliverable'. */
  deliverable?: Deliverable;
  /** The money this task is standing between the creator and. */
  moneyCents: number;
  moneyContext: MoneyContext;
  /** Needs attention right now: flagged by the creator, or already past its draft date. */
  urgent: boolean;
  /** Days past the draft due date; 0 when still in time. */
  daysLate: number;
  sortDate: string;
}

/**
 * Unfinished work on deals that still owe money, plus approved work that has
 * never been billed. This is the "what do I have to do today" half of the
 * payments hub: every row is an action that moves money.
 */
export function unlockTasks(db: DB, today: string = DEMO_TODAY): UnlockTask[] {
  const rows = paymentRows(db, today);
  const tasks: UnlockTask[] = [];

  for (const deal of db.deals) {
    const client = db.clients.find(c => c.id === deal.clientId);
    const dealRows = rows.filter(r => r.deal?.id === deal.id);
    const live = dealRows.filter(r => r.bucket !== 'draft' && r.bucket !== 'voided');
    const outstanding = sumOutstanding(live.filter(r => r.bucket !== 'paid'));
    const hasOverdue = live.some(r => r.bucket === 'overdue');
    const billed = live.reduce((s, r) => s + r.totalCents, 0);
    const dealDeliverables = db.deliverables.filter(d => d.dealId === deal.id);
    const approvedWork = dealDeliverables
      .filter(d => d.status === 'approved' || d.status === 'posted')
      .reduce((s, d) => s + d.rateCents, 0);

    // Work still in flight: the brand does not owe until it is approved.
    for (const deliverable of dealDeliverables.filter(d => d.status !== 'approved' && d.status !== 'posted')) {
      const daysLate = Math.max(0, -daysBetween(today, deliverable.draftDueDate));
      tasks.push({
        key: `dl-${deliverable.id}`,
        kind: 'deliverable',
        deal, client, deliverable,
        moneyCents: outstanding > 0 ? outstanding : deliverable.rateCents,
        moneyContext: outstanding > 0 ? (hasOverdue ? 'overdue' : 'outstanding') : 'unbilled',
        urgent: deliverable.needsAttention || daysLate > 0,
        daysLate,
        sortDate: deliverable.draftDueDate,
      });
    }

    // Approved work nobody has asked to be paid for yet.
    if (approvedWork > billed) {
      tasks.push({
        key: `inv-${deal.id}`,
        kind: 'invoice',
        deal, client,
        moneyCents: approvedWork - billed,
        moneyContext: 'unbilled',
        urgent: false,
        daysLate: 0,
        sortDate: today,
      });
    }
  }

  return tasks.sort((a, b) =>
    Number(b.urgent) - Number(a.urgent) || a.sortDate.localeCompare(b.sortDate));
}
