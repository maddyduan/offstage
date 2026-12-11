// Fake data layer. Function signatures mirror the API routes in architecture.md.
// Swap this module's internals for fetch() calls when replica-backend is ready;
// screen code imports only these hooks/functions and never touches storage.
import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import type {
  Client, Prospect, Deal, Deliverable, Invoice, Expense,
  BusinessProfile, PaymentMethod, NotificationSettings,
  ScriptRecord, ScriptVersion, Message, AiSuggestion, PaymentLink, PayMethod,
} from './types';
import {
  seedClients, seedProspects, seedDeals, seedDeliverables, seedInvoices,
  seedExpenses, seedBusinessProfile, seedPaymentMethods, seedNotificationSettings,
  seedScripts, seedMessages, seedAiSuggestions, seedPaymentLinks,
} from './seed';

const KEY = 'offstage.v2';

export interface DB {
  clients: Client[]; prospects: Prospect[]; deals: Deal[]; deliverables: Deliverable[];
  invoices: Invoice[]; expenses: Expense[]; businessProfile: BusinessProfile;
  paymentMethods: PaymentMethod[]; notificationSettings: NotificationSettings;
  invoiceSeq: number;
  scripts: ScriptRecord[]; messages: Message[]; aiSuggestions: AiSuggestion[];
  paymentLinks: PaymentLink[];
}

const initial: DB = {
  clients: seedClients, prospects: seedProspects, deals: seedDeals,
  deliverables: seedDeliverables, invoices: seedInvoices, expenses: seedExpenses,
  businessProfile: seedBusinessProfile, paymentMethods: seedPaymentMethods,
  notificationSettings: seedNotificationSettings, invoiceSeq: 6,
  scripts: seedScripts, messages: seedMessages, aiSuggestions: seedAiSuggestions,
  paymentLinks: seedPaymentLinks,
};

function load(): DB {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...initial, ...JSON.parse(raw) };
  } catch { /* fall through to seed */ }
  return structuredClone(initial);
}
function save(db: DB) {
  try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { /* quota */ }
}

// ---- money helpers (mirror schema.sql triggers) ----
/**
 * Demo clock. Every seed date (deliverable due dates, invoice due dates) is
 * authored around this day, so "today", "overdue" and "due in N days" stay
 * stable no matter when the demo is opened. Swap for the real date when the
 * data layer becomes a backend.
 */
export const DEMO_TODAY = '2026-12-08';

export const TERM_DAYS: Record<string, number> = {
  due_on_receipt: 0, net_7: 7, net_15: 15, net_30: 30, net_60: 60, net_90: 90,
};
export function addDays(iso: string, days: number): string {
  const d = new Date(iso + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
export function invoiceTotals(inv: Invoice) {
  const subtotal = inv.lineItems.reduce((s, li) => s + Math.round(li.quantity * li.unitPriceCents), 0);
  const discount = Math.min(inv.discountCents ?? 0, subtotal);
  const taxable = subtotal - discount;
  const tax = Math.round(taxable * inv.taxRate);
  return { subtotalCents: subtotal, discountCents: discount, taxCents: tax, totalCents: taxable + tax };
}

/** Default fee charged for instant payout. Demo value only — real rate needs a licence review. */
export const INSTANT_FEE_RATE = 0.025;

/** What the creator receives under each payout choice. Money is computed here, never in a screen. */
export function payoutOptions(inv: Invoice) {
  const { totalCents } = invoiceTotals(inv);
  const outstanding = Math.max(0, totalCents - inv.amountPaidCents);
  const feeCents = Math.round(outstanding * INSTANT_FEE_RATE);
  return {
    outstandingCents: outstanding,
    onTermsCents: outstanding,
    instantFeeCents: feeCents,
    instantNetCents: outstanding - feeCents,
    feeRate: INSTANT_FEE_RATE,
  };
}
export function deriveInvoiceStatus(inv: Invoice): Invoice['status'] {
  if (inv.status === 'voided' || inv.status === 'draft') return inv.status;
  const { totalCents } = invoiceTotals(inv);
  if (inv.amountPaidCents >= totalCents && totalCents > 0) return 'paid';
  if (inv.amountPaidCents > 0) return 'partial';
  return inv.status;
}
export function dealPaymentSummary(dealId: string, invoices: Invoice[]) {
  const linked = invoices.filter(i => i.dealId === dealId && i.status !== 'voided');
  const invoiced = linked.reduce((s, i) => s + invoiceTotals(i).totalCents, 0);
  const paid = linked.reduce((s, i) => s + i.amountPaidCents, 0);
  const draft = linked.filter(i => i.status === 'draft').reduce((s, i) => s + invoiceTotals(i).totalCents, 0);
  return { invoiced, paid, unpaid: invoiced - paid, draft, count: linked.length };
}
export function money(cents: number, currency = 'USD'): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency, maximumFractionDigits: 2 }).format(cents / 100);
}

// ---- context ----
interface StoreApi {
  db: DB;
  reset: () => void;
  createClient: (c: Omit<Client, 'id'>) => Client;
  createProspect: (p: Omit<Prospect, 'id'>) => Prospect;
  updateProspect: (id: string, patch: Partial<Prospect>) => void;
  deleteProspect: (id: string) => void;
  createDeal: (d: Omit<Deal, 'id'>) => Deal;
  updateDeal: (id: string, patch: Partial<Deal>) => void;
  createDeliverable: (d: Omit<Deliverable, 'id'>) => Deliverable;
  updateDeliverable: (id: string, patch: Partial<Deliverable>) => void;
  deleteDeliverable: (id: string) => void;
  createInvoice: (i: Omit<Invoice, 'id' | 'invoiceNumber'>) => Invoice;
  updateInvoice: (id: string, patch: Partial<Invoice>) => void;
  createExpense: (e: Omit<Expense, 'id'>) => Expense;
  updateBusinessProfile: (patch: Partial<BusinessProfile>) => void;
  addPaymentMethod: (p: Omit<PaymentMethod, 'id'>) => PaymentMethod;
  deletePaymentMethod: (id: string) => void;
  updateNotificationSettings: (patch: Partial<NotificationSettings>) => void;
  // Feature 1 — AI scripts
  createScript: (s: Omit<ScriptRecord, 'id' | 'createdAt'>) => ScriptRecord;
  updateScriptVersion: (scriptId: string, versionId: string, patch: Partial<ScriptVersion>) => void;
  replaceScriptVersions: (scriptId: string, versions: ScriptVersion[]) => void;
  deleteScript: (id: string) => void;
  // Feature 2 — messaging
  sendMessage: (m: Omit<Message, 'id' | 'createdAt'>) => Message;
  /** Move a prospect's thread and assistant notes onto the deal it became. */
  linkProspectThreadToDeal: (prospectId: string, dealId: string) => void;
  // Feature 3 — payment links and payout
  generatePaymentLink: (invoiceId: string) => PaymentLink;
  revokePaymentLink: (token: string) => void;
  payViaLink: (token: string, method: PayMethod) => void;
  requestInstantPayout: (invoiceId: string) => void;
}
const Ctx = createContext<StoreApi | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [db, setDb] = useState<DB>(load);
  useEffect(() => save(db), [db]);
  const mutate = useCallback((fn: (d: DB) => DB) => setDb(prev => { const next = fn(structuredClone(prev)); return next; }), []);
  const uid = () => Math.random().toString(36).slice(2, 10);

  const api: StoreApi = {
    db,
    reset: () => setDb(structuredClone(initial)),
    createClient: c => { const x = { ...c, id: uid() }; mutate(d => { d.clients.unshift(x); return d; }); return x; },
    createProspect: p => { const x = { ...p, id: uid() }; mutate(d => { d.prospects.unshift(x); return d; }); return x; },
    updateProspect: (id, patch) => mutate(d => { d.prospects = d.prospects.map(p => p.id === id ? { ...p, ...patch } : p); return d; }),
    deleteProspect: id => mutate(d => { d.prospects = d.prospects.filter(p => p.id !== id); return d; }),
    createDeal: d0 => {
      const x = { ...d0, id: uid() };
      mutate(d => {
        d.deals.unshift(x);
        if (x.pricingType === 'per_deliverable') {
          x.dealTotalCents = d.deliverables.filter(dl => dl.dealId === x.id).reduce((s, dl) => s + dl.rateCents, 0);
        }
        return d;
      });
      return x;
    },
    updateDeal: (id, patch) => mutate(d => { d.deals = d.deals.map(x => x.id === id ? { ...x, ...patch } : x); return d; }),
    createDeliverable: d0 => {
      const x = { ...d0, id: uid() };
      mutate(d => {
        d.deliverables.push(x);
        const deal = d.deals.find(dd => dd.id === x.dealId);
        if (deal && deal.pricingType === 'per_deliverable') {
          deal.dealTotalCents = d.deliverables.filter(dl => dl.dealId === deal.id).reduce((s, dl) => s + dl.rateCents, 0);
        }
        return d;
      });
      return x;
    },
    updateDeliverable: (id, patch) => mutate(d => {
      d.deliverables = d.deliverables.map(x => x.id === id ? { ...x, ...patch } : x);
      const dl = d.deliverables.find(x => x.id === id);
      if (dl) {
        const deal = d.deals.find(dd => dd.id === dl.dealId);
        if (deal && deal.pricingType === 'per_deliverable') {
          deal.dealTotalCents = d.deliverables.filter(z => z.dealId === deal.id).reduce((s, z) => s + z.rateCents, 0);
        }
      }
      return d;
    }),
    deleteDeliverable: id => mutate(d => {
      const dl = d.deliverables.find(x => x.id === id);
      d.deliverables = d.deliverables.filter(x => x.id !== id);
      const deal = dl ? d.deals.find(dd => dd.id === dl.dealId) : undefined;
      if (deal && deal.pricingType === 'per_deliverable') {
        deal.dealTotalCents = d.deliverables.filter(z => z.dealId === deal.id).reduce((s, z) => s + z.rateCents, 0);
      }
      return d;
    }),
    createInvoice: i0 => {
      const x = { ...i0, id: uid(), invoiceNumber: `INV-2026-${String(db.invoiceSeq + 1).padStart(4, '0')}` };
      mutate(d => { d.invoices.unshift(x); d.invoiceSeq += 1; return d; });
      return x;
    },
    updateInvoice: (id, patch) => mutate(d => {
      d.invoices = d.invoices.map(i => {
        if (i.id !== id) return i;
        const next = { ...i, ...patch };
        const t = invoiceTotals(next);
        next.status = deriveInvoiceStatus(next);
        if (next.status === 'paid' && !next.paidAt) next.paidAt = new Date().toISOString();
        void t;
        return next;
      });
      return d;
    }),
    createExpense: e => { const x = { ...e, id: uid() }; mutate(d => { d.expenses.unshift(x); return d; }); return x; },
    updateBusinessProfile: patch => mutate(d => { d.businessProfile = { ...d.businessProfile, ...patch }; return d; }),
    addPaymentMethod: p => { const x = { ...p, id: uid() }; mutate(d => { d.paymentMethods.push(x); return d; }); return x; },
    deletePaymentMethod: id => mutate(d => { d.paymentMethods = d.paymentMethods.filter(p => p.id !== id); return d; }),
    updateNotificationSettings: patch => mutate(d => { d.notificationSettings = { ...d.notificationSettings, ...patch }; return d; }),

    // ---- Feature 1: AI scripts ----
    createScript: s0 => {
      const x: ScriptRecord = { ...s0, id: uid(), createdAt: new Date().toISOString() };
      mutate(d => { d.scripts.unshift(x); d.scripts = d.scripts.slice(0, 20); return d; });
      return x;
    },
    updateScriptVersion: (scriptId, versionId, patch) => mutate(d => {
      d.scripts = d.scripts.map(s => s.id !== scriptId ? s : {
        ...s, versions: s.versions.map(v => v.id === versionId ? { ...v, ...patch } : v),
      });
      return d;
    }),
    replaceScriptVersions: (scriptId, versions) => mutate(d => {
      d.scripts = d.scripts.map(s => s.id === scriptId ? { ...s, versions } : s);
      return d;
    }),
    deleteScript: id => mutate(d => { d.scripts = d.scripts.filter(s => s.id !== id); return d; }),

    // ---- Feature 2: messaging ----
    sendMessage: m0 => {
      const x: Message = { ...m0, id: uid(), createdAt: new Date().toISOString() };
      mutate(d => { d.messages.push(x); return d; });
      return x;
    },
    linkProspectThreadToDeal: (prospectId, dealId) => mutate(d => {
      d.messages = d.messages.map(m => m.prospectId === prospectId
        ? { ...m, dealId, prospectId: undefined } : m);
      d.aiSuggestions = d.aiSuggestions.map(s => s.prospectId === prospectId
        ? { ...s, dealId, prospectId: undefined } : s);
      return d;
    }),

    // ---- Feature 3: payment links and payout ----
    generatePaymentLink: invoiceId => {
      const token = `demo-${Math.random().toString(36).slice(2, 10)}`;
      const now = new Date();
      const link: PaymentLink = {
        token, invoiceId,
        createdAt: now.toISOString(),
        expiresAt: new Date(now.getTime() + 30 * 864e5).toISOString(),
        status: 'active',
      };
      mutate(d => {
        // One active link per invoice: revoke any previous one.
        d.paymentLinks = d.paymentLinks.map(l => l.invoiceId === invoiceId && l.status === 'active' ? { ...l, status: 'revoked' as const } : l);
        d.paymentLinks.unshift(link);
        d.invoices = d.invoices.map(i => i.id === invoiceId ? { ...i, paymentLinkToken: token, paymentLinkCreatedAt: link.createdAt } : i);
        return d;
      });
      return link;
    },
    revokePaymentLink: token => mutate(d => {
      d.paymentLinks = d.paymentLinks.map(l => l.token === token ? { ...l, status: 'revoked' as const } : l);
      d.invoices = d.invoices.map(i => i.paymentLinkToken === token ? { ...i, paymentLinkToken: undefined } : i);
      return d;
    }),
    payViaLink: (token, method) => mutate(d => {
      const link = d.paymentLinks.find(l => l.token === token);
      if (!link || link.status !== 'active') return d;
      const now = new Date().toISOString();
      d.paymentLinks = d.paymentLinks.map(l => l.token === token ? { ...l, status: 'paid' as const, paidAt: now, payMethod: method } : l);
      d.invoices = d.invoices.map(i => {
        if (i.id !== link.invoiceId) return i;
        const total = invoiceTotals(i).totalCents;
        const next = { ...i, amountPaidCents: total, status: 'paid' as const, paidAt: now };
        // An on-platform brand settles immediately; otherwise the creator waits for terms.
        const client = d.clients.find(c => c.id === i.clientId);
        // A creator who already took an advance must not be reset to pending.
        if (next.payoutStatus !== 'settled' && next.payoutStatus !== 'instant_requested') {
          next.payoutStatus = client?.onPlatform ? 'settled' : 'pending';
        }
        return next;
      });
      return d;
    }),
    requestInstantPayout: invoiceId => mutate(d => {
      // Demo factoring: the platform advances the money now, so the flow ends at settled.
      d.invoices = d.invoices.map(i => {
        if (i.id !== invoiceId) return i;
        const o = payoutOptions(i);
        return {
          ...i,
          payoutStatus: 'settled' as const,
          instantFeeRate: INSTANT_FEE_RATE,
          payoutSettledAt: new Date().toISOString(),
          instantFeeCents: o.instantFeeCents,
        };
      });
      return d;
    }),
  };

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export function useStore(): StoreApi {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}

// Convenience selectors
export const getClient = (db: DB, id?: string) => db.clients.find(c => c.id === id);
export const getDeal = (db: DB, id?: string) => db.deals.find(d => d.id === id);
export const getLinkByToken = (db: DB, token?: string) => db.paymentLinks.find(l => l.token === token);
export const getActiveLink = (db: DB, invoiceId: string) =>
  db.paymentLinks.find(l => l.invoiceId === invoiceId && l.status === 'active');
export const dealMessages = (db: DB, dealId: string) =>
  db.messages.filter(m => m.dealId === dealId);
export const dealSuggestions = (db: DB, dealId: string) =>
  db.aiSuggestions.filter(s => s.dealId === dealId);
export const prospectMessages = (db: DB, prospectId: string) =>
  db.messages.filter(m => m.prospectId === prospectId);
export const prospectSuggestions = (db: DB, prospectId: string) =>
  db.aiSuggestions.filter(s => s.prospectId === prospectId);
