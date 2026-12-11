// S13 Invoices list + S14 Select a Deal + S15 New Invoice.
import { useI18n } from '../i18n';
import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Plus, FileText, Check } from 'lucide-react';
import { useStore, money, invoiceTotals, deriveInvoiceStatus, TERM_DAYS, addDays, getClient } from '../data/store';
import type { InvoiceStatus, PaymentTerms, Currency, LineItem } from '../data/types';
import { Badge, Button, Card, Modal, FilterTabs, EmptyState, Input, Select, Textarea, Field, Segmented, Alert, statusTone, niceStatus } from '../components/ui';
import { InvoicePaymentActions } from './InvoicePayment';

const STATUSES: (InvoiceStatus | 'all')[] = ['all', 'draft', 'sent', 'overdue', 'partial', 'paid', 'voided'];
const nice = (s: string) => s.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());

export function Invoices() {
  const { t: tr, status: trStatus, lang: trLang, pick: pick } = useI18n();
  const { db } = useStore();
  const nav = useNavigate();
  const [filter, setFilter] = useState('all');
  const [q, setQ] = useState('');
  const counts = useMemo(() => Object.fromEntries(STATUSES.map(s => [s, s === 'all' ? db.invoices.length : db.invoices.filter(i => deriveInvoiceStatus(i) === s).length])), [db.invoices]);
  const rows = db.invoices.filter(i => (filter === 'all' || deriveInvoiceStatus(i) === filter) && (i.invoiceNumber.toLowerCase().includes(q.toLowerCase()) || db.clients.find(c => c.id === i.clientId)?.company.toLowerCase().includes(q.toLowerCase())));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="text-lg font-semibold">{tr('Invoices')}</h1><p className="mt-0.5 text-xs text-muted">{tr('Create invoices and keep track of what\'s been paid.')}</p></div>
        <Button onClick={() => nav('/invoices/new')}><Plus className="h-4 w-4" /> {tr('New Invoice')}</Button>
      </div>
      <Card className="!p-0">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-4">
          <FilterTabs value={filter} onChange={setFilter} options={STATUSES.map(s => ({ value: s, label: s === 'all' ? tr('All') : trStatus(s), count: counts[s] }))} />
          <div className="relative w-full max-w-xs pb-3"><Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-subtle" /><Input value={q} onChange={e => setQ(e.target.value)} placeholder={tr('Search invoices…')} className="pl-9" aria-label={tr('Search invoices')} /></div>
        </div>
        {rows.length === 0 ? <EmptyState title={tr('No invoices found')} hint={tr('Create an invoice to start tracking payments.')} action={<Button size="sm" onClick={() => nav('/invoices/new')}>{tr('New Invoice')}</Button>} /> : (
          <div className="overflow-x-auto"><table className="w-full text-sm">
            <thead><tr className="border-b border-border text-left text-xs uppercase tracking-wide text-subtle">
              <th className="px-5 py-2.5 font-semibold">{tr('Invoice #')}</th><th className="px-3 py-2.5 font-semibold">{tr('Client / Deal')}</th>
              <th className="px-3 py-2.5 font-semibold">{tr('Amount')}</th><th className="px-3 py-2.5 font-semibold">{tr('Status')}</th>
              <th className="px-3 py-2.5 font-semibold">{tr('Created')}</th><th className="px-3 py-2.5 font-semibold">{tr('Sent')}</th><th className="px-3 py-2.5 font-semibold">{tr('Paid')}</th>
              <th className="px-3 py-2.5 font-semibold">{tr('Payment')}</th>
            </tr></thead>
            <tbody>{rows.map(i => {
              const st = deriveInvoiceStatus(i);
              const client = getClient(db, i.clientId);
              return (
                <tr key={i.id} className="border-b border-border last:border-0 hover:bg-surface-alt">
                  <td className="px-5 py-3 font-medium">{i.invoiceNumber}{i.attachmentName && <span className="mt-0.5 block text-[10px] font-normal text-subtle">PDF · {i.attachmentName}</span>}</td>
                  <td className="px-3 py-3">
                    <div className="flex items-center gap-2">
                      <span className="text-sm">{client?.company ?? '—'}</span>
                      {client?.onPlatform && <Badge tone="success">{tr('On platform')}</Badge>}
                    </div>
                    <div className="text-xs text-muted">{db.deals.find(d => d.id === i.dealId)?.brandName ?? tr('No deal')}</div>
                  </td>
                  <td className="px-3 py-3 font-medium">{money(invoiceTotals(i).totalCents, i.currency)}</td>
                  <td className="px-3 py-3"><Badge tone={statusTone(st)}>{trStatus(st)}</Badge></td>
                  <td className="px-3 py-3 text-xs text-muted">{i.issueDate}</td>
                  <td className="px-3 py-3 text-xs text-muted">{i.sentAt?.slice(0, 10) ?? '—'}</td>
                  <td className="px-3 py-3 text-xs text-muted">{i.paidAt?.slice(0, 10) ?? '—'}</td>
                  <td className="px-3 py-3"><InvoicePaymentActions invoice={i} /></td>
                </tr>
              );
            })}</tbody>
          </table></div>
        )}
      </Card>
    </div>
  );
}

export function NewInvoice() {
  const { t: tr, status: trStatus, lang: trLang, pick: pick } = useI18n();
  const { db, createInvoice, updateInvoice } = useStore();
  const nav = useNavigate();
  const profileComplete = !!(db.businessProfile.businessName && db.businessProfile.streetAddress);
  const [tab, setTab] = useState<'build' | 'upload'>('build');
  const [dealPickerOpen, setDealPickerOpen] = useState(tab === 'build');
  const [clientId, setClientId] = useState('');
  const [dealId, setDealId] = useState('');
  const [issueDate, setIssueDate] = useState('2026-12-08');
  const [terms, setTerms] = useState<PaymentTerms>('net_30');
  const [currency, setCurrency] = useState<Currency>('USD');
  const [taxRate, setTaxRate] = useState(0);
  const [discountCents, setDiscountCents] = useState(0);
  const [clientNotes, setClientNotes] = useState('');
  const [lineItems, setLineItems] = useState<LineItem[]>([]);
  const [uploadedFile, setUploadedFile] = useState<{ name: string; size: number } | null>(null);
  const [uploadAmountCents, setUploadAmountCents] = useState(0);
  const dueDate = addDays(issueDate, TERM_DAYS[terms]);

  const chooseDeal = (id: string | null) => {
    if (id) {
      setDealId(id);
      const deal = db.deals.find(d => d.id === id)!;
      setClientId(deal.clientId); setCurrency(deal.currency);
      const dl = db.deliverables.filter(d => d.dealId === id);
      setLineItems(dl.map(d => ({ id: d.id, description: d.title, quantity: 1, unitPriceCents: d.rateCents })));
    }
    setDealPickerOpen(false);
  };

  const totals = lineItems.reduce((s, l) => s + Math.round(l.quantity * l.unitPriceCents), 0);
  const discount = Math.min(discountCents, totals);
  const tax = Math.round((totals - discount) * taxRate);
  const canSubmit = tab === 'build'
    ? !!(clientId && lineItems.length > 0)
    : !!(clientId && uploadedFile && uploadAmountCents > 0);

  const save = (send: boolean) => {
    if (!canSubmit) return;
    const inv = createInvoice({
      clientId, dealId: dealId || undefined, issueDate, paymentTerms: terms, dueDate,
      currency, taxRate, discountCents, clientNotes, status: 'draft',
      lineItems: tab === 'build' ? lineItems : [{
        id: Math.random().toString(36).slice(2),
        description: uploadedFile!.name, quantity: 1, unitPriceCents: uploadAmountCents,
      }],
      amountPaidCents: 0,
      payoutStatus: 'pending',
      attachmentName: tab === 'upload' ? uploadedFile!.name : undefined,
    });
    if (send) updateInvoice(inv.id, { status: 'sent', sentAt: new Date().toISOString() });
    nav('/invoices');
  };

  return (
    <div className="space-y-5 pb-24">
      <div><h1 className="text-lg font-semibold">{tr('New invoice')}</h1><p className="mt-0.5 text-xs text-muted">{tr('Build an invoice from a deal, or start from scratch.')}</p></div>

      {!profileComplete && (
        <Alert tone="warn">{tr('Your profile is incomplete. The invoice PDF may be missing your business name or address.')} <button onClick={() => nav('/settings/business-profile')} className="font-semibold text-accent hover:underline">{tr('Complete your profile')}</button></Alert>
      )}

      <Card>
        <Segmented ariaLabel={tr('Invoice mode')} value={tab} onChange={v => { setTab(v); if (v === 'upload') setDealPickerOpen(false); }} options={[{ value: 'build', label: tr('Build invoice') }, { value: 'upload', label: tr('Upload existing') }]} />
        {tab === 'upload' ? (
          <div className="mt-5 space-y-5">
            <label className="flex cursor-pointer flex-col items-center gap-2 rounded-md border border-dashed border-border-input px-4 py-10 text-sm text-muted hover:bg-surface-alt">
              <FileText className="h-6 w-6 text-subtle" />
              {uploadedFile ? uploadedFile.name : tr('Drop a PDF invoice here, or click to browse')}
              <input type="file" accept="application/pdf" className="sr-only" aria-label={tr('Upload an invoice PDF')}
                onChange={e => { const f = e.target.files?.[0]; setUploadedFile(f ? { name: f.name, size: f.size } : null); }} />
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={tr('Client')} required><Select value={clientId} onChange={e => setClientId(e.target.value)}><option value="">{tr('Select a client')}</option>{db.clients.map(c => <option key={c.id} value={c.id}>{c.name} · {c.company}</option>)}</Select></Field>
              <Field label={tr('Deal (optional)')}><button onClick={() => setDealPickerOpen(true)} className="flex h-10 w-full items-center justify-between rounded-md border border-border-input bg-surface px-3 text-sm text-left hover:bg-surface-alt">{dealId ? db.deals.find(d => d.id === dealId)?.brandName : tr('Select a deal')}<span className="text-xs text-accent">{tr('Choose')}</span></button></Field>
              <Field label={tr('Issue date')} required><Input type="date" value={issueDate} onChange={e => setIssueDate(e.target.value)} /></Field>
              <Field label={tr('Payment terms')} help={tr('Due date is calculated automatically: {date}', { date: dueDate })}><Select value={terms} onChange={e => setTerms(e.target.value as PaymentTerms)}>{['due_on_receipt', 'net_7', 'net_15', 'net_30', 'net_60', 'net_90'].map(t => <option key={t} value={t}>{trStatus(t)}</option>)}</Select></Field>
              <Field label={tr('Currency')}><Select value={currency} onChange={e => setCurrency(e.target.value as Currency)}><option>USD</option><option>EUR</option><option>GBP</option><option>HKD</option><option>JPY</option></Select></Field>
              <Field label={tr('Amount')} required help={tr('Enter the amount shown on the uploaded PDF.')}><Input value={uploadAmountCents ? uploadAmountCents / 100 : ''} onChange={e => setUploadAmountCents(Math.round(parseFloat(e.target.value || '0') * 100))} placeholder="0.00" inputMode="decimal" /></Field>
            </div>
            <Field label={tr('Client notes (visible to client)')}><Textarea max={5000} value={clientNotes} onChange={e => setClientNotes(e.target.value)} placeholder={tr('A short thank-you or payment note…')} /></Field>
          </div>
        ) : (
          <div className="mt-5 space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={tr('Client')} required><Select value={clientId} onChange={e => setClientId(e.target.value)}><option value="">{tr('Select a client')}</option>{db.clients.map(c => <option key={c.id} value={c.id}>{c.name} · {c.company}</option>)}</Select></Field>
              <Field label={tr('Deal (optional)')}><button onClick={() => setDealPickerOpen(true)} className="flex h-10 w-full items-center justify-between rounded-md border border-border-input bg-surface px-3 text-sm text-left hover:bg-surface-alt">{dealId ? db.deals.find(d => d.id === dealId)?.brandName : tr('Select a deal')}<span className="text-xs text-accent">{tr('Choose')}</span></button></Field>
              <Field label={tr('Issue date')} required><Input type="date" value={issueDate} onChange={e => setIssueDate(e.target.value)} /></Field>
              <Field label={tr('Payment terms')} help={tr('Due date is calculated automatically: {date}', { date: dueDate })}><Select value={terms} onChange={e => setTerms(e.target.value as PaymentTerms)}>{['due_on_receipt', 'net_7', 'net_15', 'net_30', 'net_60', 'net_90'].map(t => <option key={t} value={t}>{trStatus(t)}</option>)}</Select></Field>
              <Field label={tr('Currency')}><Select value={currency} onChange={e => setCurrency(e.target.value as Currency)}><option>USD</option><option>EUR</option><option>GBP</option><option>HKD</option><option>JPY</option></Select></Field>
              <Field label={tr('Tax rate (%)')}><Input type="number" min={0} max={100} step="0.5" value={taxRate * 100} onChange={e => setTaxRate(parseFloat(e.target.value || '0') / 100)} /></Field>
              <Field label={tr('Discount')} help={tr('Flat amount off the subtotal, applied before tax.')}><Input type="number" min={0} step="0.01" value={discountCents / 100} onChange={e => setDiscountCents(Math.round(parseFloat(e.target.value || '0') * 100))} /></Field>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between"><h3 className="text-sm font-semibold">{tr('Line items')}</h3><Button size="sm" variant="secondary" onClick={() => setLineItems(ls => [...ls, { id: Math.random().toString(36).slice(2), description: '', quantity: 1, unitPriceCents: 0 }])}><Plus className="h-3.5 w-3.5" /> {tr('Add line')}</Button></div>
              {lineItems.length === 0 ? <p className="rounded-md border border-dashed border-border px-4 py-6 text-center text-xs text-muted">{tr('No line items yet. Select a deal to populate, or add one manually.')}</p> : (
                <div className="space-y-2">{lineItems.map((l, i) => (
                  <div key={l.id} className="grid grid-cols-[1fr_70px_100px_auto] gap-2">
                    <Input value={tr(l.description)} onChange={e => setLineItems(ls => ls.map((x, j) => j === i ? { ...x, description: e.target.value } : x))} placeholder={tr('Description')} aria-label={tr('Line {n} description', { n: i + 1 })} />
                    <Input type="number" min={0.01} step="0.01" value={l.quantity} onChange={e => setLineItems(ls => ls.map((x, j) => j === i ? { ...x, quantity: parseFloat(e.target.value || '1') } : x))} aria-label={tr('Line {n} quantity', { n: i + 1 })} />
                    <Input type="number" min={0} step="0.01" value={l.unitPriceCents / 100} onChange={e => setLineItems(ls => ls.map((x, j) => j === i ? { ...x, unitPriceCents: Math.round(parseFloat(e.target.value || '0') * 100) } : x))} aria-label={tr('Line {n} rate', { n: i + 1 })} />
                    <button onClick={() => setLineItems(ls => ls.filter((_, j) => j !== i))} aria-label={tr('Remove line {n}', { n: i + 1 })} className="text-muted hover:text-danger">✕</button>
                  </div>
                ))}</div>
              )}
              <div className="mt-3 ml-auto max-w-xs space-y-1 text-sm">
                <div className="flex justify-between text-muted"><span>{tr('Subtotal')}</span><span>{money(totals, currency)}</span></div>
                <div className="flex justify-between text-muted"><span>{tr('Discount')}</span><span>-{money(discount, currency)}</span></div>
                <div className="flex justify-between text-muted"><span>{tr('Tax ({rate}%)', { rate: taxRate * 100 })}</span><span>{money(tax, currency)}</span></div>
                <div className="flex justify-between border-t border-border pt-1 font-semibold"><span>{tr('Total')}</span><span>{money(totals - discount + tax, currency)}</span></div>
              </div>
            </div>

            <Field label={tr('Client notes (visible to client)')}><Textarea max={5000} value={clientNotes} onChange={e => setClientNotes(e.target.value)} placeholder={tr('A short thank-you or payment note…')} /></Field>
          </div>
        )}
      </Card>

      <div className="fixed inset-x-0 bottom-0 z-20 flex justify-end gap-2 border-t border-border bg-surface p-4">
        <Button variant="secondary" onClick={() => nav('/invoices')}>{tr('Cancel')}</Button>
        <Button variant="secondary" onClick={() => save(false)} disabled={!canSubmit}>{tr('Save as draft')}</Button>
        <Button onClick={() => save(true)} disabled={!canSubmit}>{tr('Create & send')}</Button>
      </div>

      <Modal open={dealPickerOpen} onClose={() => setDealPickerOpen(false)} title={tr('Select a deal')} subtitle={tr('Link a deal to prefill line items')} size="sm">
        <div className="relative mb-3"><Search className="absolute left-3 top-2.5 h-4 w-4 text-subtle" /><Input placeholder={tr('Search deals…')} className="pl-9" aria-label={tr('Search deals')} /></div>
        <ul className="max-h-72 space-y-1 overflow-y-auto">
          {db.deals.filter(d => d.status !== 'paid').map(d => <li key={d.id}><button onClick={() => chooseDeal(d.id)} className="flex w-full items-center justify-between rounded-md px-3 py-2 text-left hover:bg-surface-alt"><span><span className="text-sm font-medium">{d.brandName}</span><span className="ml-2 text-xs text-muted">{money(d.dealTotalCents, d.currency)}</span></span>{dealId === d.id && <Check className="h-4 w-4 text-accent" />}</button></li>)}
        </ul>
        <button onClick={() => chooseDeal(null)} className="mt-3 text-sm text-accent hover:underline">{tr('or continue without a deal →')}</button>
      </Modal>
    </div>
  );
}
