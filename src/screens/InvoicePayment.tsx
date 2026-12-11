// Invoice payment actions: payment link (always available) and instant payout
// (only when the brand is on the platform). Money is computed in the store.
import { useI18n } from '../i18n';
import React, { useState } from 'react';
import { Link2, Zap, Copy, Check, ExternalLink, Ban } from 'lucide-react';
import { useStore, money, invoiceTotals, payoutOptions, getClient, getActiveLink } from '../data/store';
import type { Invoice } from '../data/types';
import { Button, Modal, Badge, Alert } from '../components/ui';

export function InvoicePaymentActions({ invoice }: { invoice: Invoice }) {
  const { t: tr, status: trStatus, lang: trLang, pick: pick } = useI18n();
  const { db, generatePaymentLink, revokePaymentLink, requestInstantPayout } = useStore();
  const [copied, setCopied] = useState(false);
  const [payoutOpen, setPayoutOpen] = useState(false);

  const client = getClient(db, invoice.clientId);
  const link = getActiveLink(db, invoice.id);
  const t = invoiceTotals(invoice);
  const outstanding = Math.max(0, t.totalCents - invoice.amountPaidCents);
  // Nothing left to collect: paid in full, or a draft with no amount on it yet.
  const settled = invoice.payoutStatus === 'settled' || invoice.status === 'paid' || outstanding <= 0;
  const canInstant = !!client?.onPlatform && outstanding > 0 && invoice.payoutStatus === 'pending';

  const url = link ? `${location.origin}${location.pathname}#/pay/${link.token}` : '';
  const copy = () => {
    if (!url) return;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      {link ? (
        <>
          <Button size="sm" variant="secondary" onClick={copy}>
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? tr('Copied') : tr('Copy link')}
          </Button>
          <a href={`#/pay/${link.token}`} target="_blank" rel="noreferrer"
            className="inline-flex h-8 items-center gap-1 rounded-md border border-border-input bg-surface px-3 text-xs font-semibold text-text hover:bg-surface-alt">
            <ExternalLink className="h-3.5 w-3.5" /> {tr('Open link')}          </a>
          <Button size="sm" variant="ghost" onClick={() => revokePaymentLink(link.token)}>
            <Ban className="h-3.5 w-3.5" /> {tr('Revoke')}          </Button>
        </>
      ) : (
        <Button size="sm" variant="secondary" onClick={() => generatePaymentLink(invoice.id)} disabled={settled}>
          <Link2 className="h-3.5 w-3.5" /> {tr('Generate payment link')}        </Button>
      )}

      {client?.onPlatform ? (
        <Button size="sm" onClick={() => setPayoutOpen(true)} disabled={!canInstant}>
          <Zap className="h-3.5 w-3.5" /> {tr('Get paid now')}        </Button>
      ) : (
        <Badge tone="neutral">{tr('Brand not on platform — paid on terms')}</Badge>
      )}

      {(invoice.payoutStatus === 'settled' || invoice.payoutStatus === 'instant_requested') && (
        <span className="inline-flex items-center gap-1">
          <Badge tone="success">{tr(invoice.payoutStatus === 'settled' ? 'Instant payout settled' : 'Instant payout requested')}</Badge>
          {/* Once the brand has paid in full there is no advance left to quote. */}
          {payoutOptions(invoice).instantNetCents > 0 && (
            <span className="text-[10px] text-muted">{money(payoutOptions(invoice).instantNetCents, invoice.currency)}</span>
          )}
        </span>
      )}

      {payoutOpen && <InstantPayoutModal invoice={invoice} onClose={() => setPayoutOpen(false)} onConfirm={() => { requestInstantPayout(invoice.id); setPayoutOpen(false); }} />}
    </div>
  );
}

export function InstantPayoutModal({ invoice, onClose, onConfirm }: { invoice: Invoice; onClose: () => void; onConfirm: () => void }) {
  const { t: tr, status: trStatus, lang: trLang, pick: pick } = useI18n();
  const o = payoutOptions(invoice);
  return (
    <Modal open onClose={onClose} title={tr('Get paid now')} subtitle={tr('Skip the payment terms. The platform advances the money.')} size="sm"
      footer={<><Button variant="secondary" onClick={onClose}>{tr('Cancel')}</Button><Button onClick={onConfirm}><Zap className="h-3.5 w-3.5" /> {tr('Request {amount}', { amount: money(o.instantNetCents, invoice.currency) })}</Button></>}>
      <div className="space-y-4">
        <p className="text-sm text-muted">
          {tr('The brand pays on {terms}.', { terms: trStatus(invoice.paymentTerms) })} {tr('You can wait for that, or take the money now for a fee.')}
        </p>

        {/* Side-by-side so the creator chooses with the numbers in front of them */}
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-md border border-border p-3">
            <p className="text-xs text-muted">{tr('Wait for terms')}</p>
            <p className="mt-1 text-lg font-semibold">{money(o.onTermsCents, invoice.currency)}</p>
            <p className="mt-1 text-xs text-subtle">{tr('on {date}', { date: invoice.dueDate })}</p>
            <p className="mt-2 text-xs text-muted">{tr('No fee')}</p>
          </div>
          <div className="rounded-md border border-accent bg-accent-soft p-3">
            <p className="text-xs text-accent">{tr('Get paid now')}</p>
            <p className="mt-1 text-lg font-semibold text-accent">{money(o.instantNetCents, invoice.currency)}</p>
            <p className="mt-1 text-xs text-subtle">{tr('today')}</p>
            <p className="mt-2 text-xs text-accent">{tr('Fee {amount} ({rate}%)', { amount: money(o.instantFeeCents, invoice.currency), rate: o.feeRate * 100 })}</p>
          </div>
        </div>

        <Alert tone="warn">
          <strong>{tr('Demo — simulated payout.')}</strong> {tr('In production this is invoice factoring: the platform advances the money and carries the risk if the brand never pays. The fee, recourse terms and licensing need a legal review before launch.')}        </Alert>
      </div>
    </Modal>
  );
}
