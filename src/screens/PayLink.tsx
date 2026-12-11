// Feature 3 — no-login payment link page, modelled on AllScale's invoice link.
// The payer is a brand, not a logged-in user, so this route sits outside AppShell.
// DEMO ONLY: no money moves. Every amount comes from the fake data layer.
import { LanguageSwitcher, useI18n } from '../i18n';
import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Lock, Check, CreditCard, Building2, Smartphone, ShieldCheck, ArrowLeft } from 'lucide-react';
import { useStore, money, invoiceTotals, getLinkByToken, getClient } from '../data/store';
import type { PayMethod } from '../data/types';
import { Button, Badge, Card } from '../components/ui';

const METHODS: { id: PayMethod; label: string; hint: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'card', label: 'Card', hint: 'Visa, Mastercard, Amex', icon: CreditCard },
  { id: 'ach', label: 'ACH', hint: 'US bank transfer', icon: Building2 },
  { id: 'apple_pay', label: 'Apple Pay', hint: 'Instant', icon: Smartphone },
];

export default function PayLink() {
  const { t: tr, status: trStatus, lang: trLang, pick: pick } = useI18n();
  const { token } = useParams<{ token: string }>();
  const { db, payViaLink } = useStore();
  const [method, setMethod] = useState<PayMethod>('card');
  const [paying, setPaying] = useState(false);

  const link = getLinkByToken(db, token);
  const invoice = link ? db.invoices.find(i => i.id === link.invoiceId) : undefined;
  const client = invoice ? getClient(db, invoice.clientId) : undefined;

  if (!link || !invoice) {
    return (
      <Shell>
        <Card className="mx-auto max-w-lg text-center">
          <h1 className="text-lg font-semibold">{tr('This payment link is not valid')}</h1>
          <p className="mt-2 text-sm text-muted">{tr('The link may have been revoked or mistyped. Ask the sender for a fresh link.')}</p>
          <Link to="/invoices" className="mt-4 inline-flex items-center gap-1 text-sm text-accent hover:underline">
            <ArrowLeft className="h-4 w-4" /> {tr('Back to invoices')}          </Link>
        </Card>
      </Shell>
    );
  }

  const t = invoiceTotals(invoice);
  const outstanding = Math.max(0, t.totalCents - invoice.amountPaidCents);
  const isPaid = link.status === 'paid' || derivePaid(invoice, outstanding);
  const isRevoked = link.status === 'revoked';
  const expired = new Date(link.expiresAt) < new Date();

  const pay = () => {
    setPaying(true);
    // Simulated latency so the demo reads as a real checkout.
    setTimeout(() => { payViaLink(link.token, method); setPaying(false); }, 700);
  };

  return (
    <Shell>
      <div className="mx-auto max-w-lg space-y-4">
        <Card className="!p-0 overflow-hidden">
          {/* Header */}
          <div className="border-b border-border bg-surface-alt px-6 py-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs text-muted">{tr('Invoice from')}</p>
                <p className="text-base font-semibold">{db.businessProfile.fullName || 'Your creator'}</p>
                <p className="mt-0.5 text-xs text-muted">{db.businessProfile.businessEmail}</p>
              </div>
              <div className="text-right">
                <p className="text-xs font-medium text-muted">{invoice.invoiceNumber}</p>
                <p className="mt-0.5 text-xs text-muted">{tr('Due {date}', { date: invoice.dueDate })}</p>
              </div>
            </div>
          </div>

          <div className="space-y-5 p-6">
            {/* Line items */}
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-subtle">
                  <th className="pb-2 font-semibold">{tr('Item')}</th>
                  <th className="pb-2 text-right font-semibold">{tr('Qty')}</th>
                  <th className="pb-2 text-right font-semibold">{tr('Amount')}</th>
                </tr>
              </thead>
              <tbody>
                {invoice.lineItems.map(li => (
                  <tr key={li.id} className="border-b border-border last:border-0">
                    <td className="py-2.5">{tr(li.description)}</td>
                    <td className="py-2.5 text-right text-muted">{li.quantity}</td>
                    <td className="py-2.5 text-right font-medium">{money(Math.round(li.quantity * li.unitPriceCents), invoice.currency)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Totals — same row order as AllScale */}
            <div className="space-y-1.5 border-t border-border pt-4 text-sm">
              <Row label={tr('Subtotal')} value={money(t.subtotalCents, invoice.currency)} />
              <Row label={tr('Discount')} value={`-${money(t.discountCents, invoice.currency)}`} />
              <Row label={tr('Tax ({rate}%)', { rate: invoice.taxRate * 100 })} value={money(t.taxCents, invoice.currency)} />
              <div className="flex justify-between border-t border-border pt-2 text-base font-semibold">
                <span>{tr('Total ({currency})', { currency: invoice.currency })}</span>
                <span>{money(t.totalCents, invoice.currency)}</span>
              </div>
              {invoice.amountPaidCents > 0 && (
                <Row label={tr('Already paid')} value={`-${money(invoice.amountPaidCents, invoice.currency)}`} />
              )}
              {invoice.amountPaidCents > 0 && (
                <div className="flex justify-between pt-1 text-sm font-semibold">
                  <span>{tr('Amount due')}</span>
                  <span>{money(outstanding, invoice.currency)}</span>
                </div>
              )}
            </div>

            {/* Fee breakdown — "no hidden charges" */}
            <div className="rounded-md border border-border bg-surface-alt p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-subtle">{tr('Fee breakdown')}</p>
              <div className="mt-2 space-y-1 text-sm">
                <Row label={tr('Platform fee to payer')} value={money(0, invoice.currency)} />
                <Row label={tr('You pay')} value={money(outstanding, invoice.currency)} strong />
              </div>
              <p className="mt-2 text-xs text-muted">{tr('No hidden charges. The amount above is the full amount charged.')}</p>
            </div>

            {invoice.clientNotes && (
              <p className="rounded-md bg-surface-alt px-3 py-2 text-xs text-muted">{tr(invoice.clientNotes)}</p>
            )}

            {/* State */}
            {isPaid ? (
              <div className="rounded-md border border-success bg-success-soft p-4 text-center" role="status">
                <div className="mx-auto flex h-9 w-9 items-center justify-center rounded-pill bg-success text-white">
                  <Check className="h-5 w-5" />
                </div>
                <p className="mt-2 text-sm font-semibold text-success-text">{tr('Payment received')}</p>
                <p className="mt-1 text-xs text-muted">
                  {tr('{amount} paid', { amount: money(t.totalCents, invoice.currency) })}{link.payMethod ? ' ' + tr('paid by {method}.', { method: tr(labelOf(link.payMethod)) }) : ''}
                  {client?.onPlatform
                    ? ' ' + tr('The creator was paid out immediately.')
                    : ' ' + tr('The creator is paid on the invoice terms.')}
                </p>
              </div>
            ) : isRevoked ? (
              <div className="rounded-md border border-danger bg-danger-soft p-4 text-center text-sm text-danger">{tr('This payment link was revoked by the sender.')}              </div>
            ) : expired ? (
              <div className="rounded-md border border-warning-strong bg-warning-bg p-4 text-center text-sm text-warning">
                {tr('This link expired on {date}.', { date: link.expiresAt.slice(0, 10) })}
              </div>
            ) : (
              <>
                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-subtle">{tr('Pay with')}</p>
                  <div role="radiogroup" aria-label={tr('Payment method')} className="grid grid-cols-3 gap-2">
                    {METHODS.map(m => (
                      <button key={m.id} role="radio" aria-checked={method === m.id} onClick={() => setMethod(m.id)}
                        className={`flex flex-col items-center gap-1 rounded-md border px-3 py-3 text-xs transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent ${method === m.id ? 'border-accent bg-accent-soft font-semibold text-accent' : 'border-border-input bg-surface text-muted hover:bg-surface-alt'}`}>
                        <m.icon className="h-4 w-4" aria-hidden />
                        {tr(m.label)}
                        <span className="text-[10px] font-normal text-subtle">{tr(m.hint)}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <Button size="lg" className="w-full" loading={paying} onClick={pay} disabled={outstanding <= 0}>
                  <Lock className="h-4 w-4" /> {tr('Pay')} {money(outstanding, invoice.currency)}
                </Button>

                <p className="text-center text-xs text-subtle">
                  {tr('No account needed. You are paying as {company}.', { company: client?.company ?? tr('guest') })}
                </p>
              </>
            )}
          </div>
        </Card>

        <p className="flex items-center justify-center gap-1.5 text-center text-xs text-subtle">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden />{tr('Demo — simulated payment. No real money moves and no card is charged.')}        </p>
      </div>
    </Shell>
  );
}

function derivePaid(invoice: { status: string }, outstanding: number) {
  return invoice.status === 'paid' || outstanding <= 0;
}

function labelOf(m: PayMethod) {
  return m === 'card' ? 'card' : m === 'ach' ? 'ACH' : 'Apple Pay';
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  const { t: tr, status: trStatus, lang: trLang, pick: pick } = useI18n();
  return (
    <div className={`flex justify-between ${strong ? 'font-semibold text-text' : 'text-muted'}`}>
      <span>{label}</span><span>{value}</span>
    </div>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  const { t: tr, status: trStatus, lang: trLang, pick: pick } = useI18n();
  return (
    <div className="relative min-h-screen bg-bg px-4 py-10">
      <div className="absolute right-4 top-4"><LanguageSwitcher /></div>
      <div className="mb-6 flex items-center justify-center gap-2">
        <svg viewBox="0 0 32 32" className="h-7 w-7" aria-hidden><circle cx="16" cy="16" r="15" fill="var(--accent)" /><path d="M12 8v16" stroke="var(--accent-soft)" strokeWidth="2.5" strokeLinecap="round" /><path d="M16.5 12h6M16.5 20h6" stroke="var(--on-accent)" strokeWidth="2" strokeLinecap="round" /></svg>
        <span className="text-sm font-bold tracking-tight">Offstage</span>
        <Badge tone="neutral">{tr('Payment link')}</Badge>
      </div>
      {children}
    </div>
  );
}
