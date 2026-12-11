// S09 Deals list + S18 Deal detail modal. Recon: 9 status filters, table columns,
// payment progress bar, invoice-total mismatch warning.
import { useI18n } from '../i18n';
import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Search, Plus, ExternalLink, Mail, Phone, Pencil, ArrowUpRight, Sparkles, Lock } from 'lucide-react';
import { useStore, money, dealPaymentSummary, invoiceTotals, getClient } from '../data/store';
import type { DealStatus } from '../data/types';
import { Badge, Button, Card, Modal, FilterTabs, EmptyState, Input, ProgressBar, statusTone, niceStatus, Avatar } from '../components/ui';
import { DealMessages } from './DealMessages';

const STATUSES: (DealStatus | 'all')[] = ['all', 'confirmed', 'in_progress', 'due_soon', 'overdue', 'completed', 'cancelled', 'invoiced', 'paid'];

export default function Deals() {
  const { t: tr, status: trStatus, lang: trLang, pick: pick } = useI18n();
  const { db } = useStore();
  const nav = useNavigate();
  const [params, setParams] = useSearchParams();
  const [filter, setFilter] = useState('all');
  const [q, setQ] = useState('');
  const [selected, setSelected] = useState<string | null>(() => params.get('detail'));

  useEffect(() => {
    const id = params.get('detail');
    if (!id) return;
    if (db.deals.some(d => d.id === id)) setSelected(id);
    else { setSelected(null); setParams({}, { replace: true }); }
  }, [params, db.deals]);

  const openDetail = (id: string) => { setSelected(id); setParams({ detail: id }); };
  const closeDetail = () => { setSelected(null); setParams({}, { replace: true }); };

  const counts = useMemo(() => Object.fromEntries(STATUSES.map(s => [s, s === 'all' ? db.deals.length : db.deals.filter(d => d.status === s).length])), [db.deals]);
  const rows = db.deals.filter(d => (filter === 'all' || d.status === filter) && d.brandName.toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="text-lg font-semibold">{tr('Deals')}</h1><p className="mt-0.5 text-xs text-muted">{tr('Every brand collaboration, from pitch to paid.')}</p></div>
        <Button onClick={() => nav('/deals/new')}><Plus className="h-4 w-4" /> {tr('New Deal')}</Button>
      </div>

      <Card className="!p-0">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-4">
          <FilterTabs value={filter} onChange={setFilter} options={STATUSES.map(s => ({ value: s, label: s === 'all' ? tr('All') : trStatus(s), count: counts[s] }))} />
          <div className="relative w-full max-w-xs pb-3">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-subtle" />
            <Input value={q} onChange={e => setQ(e.target.value)} placeholder={tr('Search deals…')} className="pl-9" aria-label={tr('Search deals')} />
          </div>
        </div>
        {rows.length === 0 ? <EmptyState title={tr('No deals found')} hint={tr('Try a different filter, or start a new collaboration.')} action={<Button size="sm" onClick={() => nav('/deals/new')}>{tr('New Deal')}</Button>} /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="border-b border-border text-left text-xs uppercase tracking-wide text-subtle">
                <th className="px-5 py-2.5 font-semibold">{tr('Brand')}</th><th className="px-3 py-2.5 font-semibold">{tr('Platforms')}</th>
                <th className="px-3 py-2.5 font-semibold">{tr('Total')}</th><th className="px-3 py-2.5 font-semibold">{tr('Status')}</th>
                <th className="px-3 py-2.5 font-semibold">{tr('Deadline')}</th><th className="px-3 py-2.5 font-semibold">{tr('Payment')}</th>
              </tr></thead>
              <tbody>
                {rows.map(d => {
                  const dl = db.deliverables.filter(x => x.dealId === d.id);
                  const platforms = [...new Set(dl.flatMap(x => x.platforms))];
                  const sum = dealPaymentSummary(d.id, db.invoices);
                  const deadline = dl.length ? dl.sort((a, b) => a.postDate.localeCompare(b.postDate))[0].postDate : '—';
                  return (
                    <tr key={d.id} tabIndex={0} onClick={() => openDetail(d.id)} onKeyDown={e => { if (e.key === 'Enter') openDetail(d.id); }}
                      className="cursor-pointer border-b border-border last:border-0 hover:bg-surface-alt focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent">
                      <td className="px-5 py-3"><div className="flex items-center gap-2"><Avatar name={d.brandName} /><div><div className="font-medium text-text">{d.brandName}</div><div className="text-xs text-muted">{d.campaignTitle}</div></div></div></td>
                      <td className="px-3 py-3 text-xs text-muted">{platforms.length ? platforms.slice(0, 2).join(', ') + (platforms.length > 2 ? ` +${platforms.length - 2}` : '') : '—'}</td>
                      <td className="px-3 py-3 font-medium">{money(d.dealTotalCents, d.currency)}</td>
                      <td className="px-3 py-3"><Badge tone={statusTone(d.status)}>{trStatus(d.status)}</Badge></td>
                      <td className="px-3 py-3 text-xs text-muted">{deadline}</td>
                      <td className="px-3 py-3"><div className="w-24"><ProgressBar value={sum.paid} max={d.dealTotalCents} tone={sum.paid >= d.dealTotalCents ? 'success' : 'accent'} label={tr('Payment progress')} /><span className="mt-1 block text-[10px] text-muted">{tr('{amount} paid', { amount: money(sum.paid, d.currency) })}</span></div></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {selected && <DealDetail id={selected} onClose={closeDetail} onEdit={() => nav(`/deals/${selected}/edit`)} />}
    </div>
  );
}

export function DealDetail({ id, onClose, onEdit }: { id: string; onClose: () => void; onEdit: () => void }) {
  const { t: tr, status: trStatus, lang: trLang, pick: pick } = useI18n();
  const { db } = useStore();
  const nav = useNavigate();
  const [tab, setTab] = useState<'overview' | 'messages'>('overview');
  const deal = db.deals.find(d => d.id === id);
  if (!deal) return null;
  const client = getClient(db, deal.clientId);
  const deliverables = db.deliverables.filter(d => d.dealId === id);
  const sum = dealPaymentSummary(id, db.invoices);
  const posted = deliverables.filter(d => d.status === 'posted').length;
  const mismatch = sum.invoiced !== deal.dealTotalCents;
  const msgCount = db.messages.filter(m => m.dealId === id && m.author !== 'system').length;

  return (
    <Modal open onClose={onClose} title={deal.brandName} subtitle={deal.campaignTitle} size="md"
      footer={<>
        <Button variant="secondary" onClick={() => { nav('/invoices/new'); onClose(); }}>{tr('Manage Invoices')}</Button>
        <Button variant="secondary" onClick={onEdit}><Pencil className="h-3.5 w-3.5" /> {tr('Edit')}</Button>
        <Button onClick={() => setTab('messages')} disabled={!client?.onPlatform}
          title={client?.onPlatform ? tr('Chat & AI assistant') : tr('Chat & AI is available once this brand is on the platform.')}>
          <Sparkles className="h-3.5 w-3.5" /> {tr('Chat & AI')}
        </Button>
      </>}>
      <div className="space-y-5">
        <div className="flex flex-wrap items-center gap-3">
          <Badge tone={statusTone(deal.status)}>{trStatus(deal.status)}</Badge>
          <span className="text-lg font-semibold">{money(deal.dealTotalCents, deal.currency)}</span>
          <span className="text-xs text-muted">{tr(deal.pricingType === 'fixed' ? 'Fixed price' : 'Per deliverable')} · {deal.currency}</span>
        </div>

        <FilterTabs value={tab} onChange={v => setTab(v as 'overview' | 'messages')}
          options={[
            { value: 'overview', label: tr('Overview') },
            {
              value: 'messages', count: msgCount,
              label: (
                <span className="inline-flex items-center gap-1"
                  title={client?.onPlatform ? undefined : tr('Read-only: this brand is not on the platform yet.')}>
                  {client?.onPlatform
                    ? <Sparkles className="h-3.5 w-3.5" aria-hidden />
                    : <Lock className="h-3.5 w-3.5" aria-hidden />}
                  {tr('Chat & AI')}
                </span>
              ),
            },
          ]} />

        {tab === 'messages' ? <DealMessages dealId={id} /> : (
        <>
        {/* Client */}
        <section>
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-subtle">{tr('Client')}</h3>
          <div className="flex items-center justify-between rounded-md border border-border p-3">
            <div className="flex items-center gap-2"><Avatar name={client?.name ?? '—'} /><div><p className="text-sm font-medium">{client?.name}</p><p className="text-xs text-muted">{client?.company}</p></div></div>
            <div className="flex gap-1">
              <a href={`mailto:${client?.email}`} aria-label={tr('Email client')} className="rounded-md p-2 text-muted hover:bg-surface-alt"><Mail className="h-4 w-4" /></a>
              <a href={`tel:${client?.phone}`} aria-label={tr('Call client')} className="rounded-md p-2 text-muted hover:bg-surface-alt"><Phone className="h-4 w-4" /></a>
            </div>
          </div>
        </section>

        {/* Deliverables */}
        <section>
          <div className="mb-2 flex items-center justify-between"><h3 className="text-xs font-semibold uppercase tracking-wide text-subtle">{tr('Deliverables')}</h3><span className="text-xs text-muted">{tr('{posted}/{total} posted', { posted, total: deliverables.length })}</span></div>
          {deliverables.length === 0 ? <p className="text-xs text-muted">{tr('No deliverables yet.')}</p> : (
            <ul className="space-y-1.5">
              {deliverables.map(d => <li key={d.id} className="flex items-center justify-between gap-3 rounded-md border border-border px-3 py-2">
                <div className="min-w-0"><p className="truncate text-sm">{tr(d.title)}</p><p className="text-xs text-muted">{d.platforms.map(p => tr(p)).join(', ')} · {tr('post {date}', { date: d.postDate })}</p></div>
                <span className="shrink-0 text-xs text-muted">{money(d.rateCents, d.currency)}</span>
              </li>)}
            </ul>
          )}
        </section>

        {/* Payment */}
        <section>
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-subtle">{tr('Payment')}</h3>
          <div className="rounded-md border border-border p-4">
            <div className="mb-2 flex justify-between text-xs text-muted"><span>{tr('Unpaid')}</span><span>{tr('Invoiced')}</span><span>{tr('Paid')}</span></div>
            <ProgressBar value={sum.paid} max={deal.dealTotalCents} tone={sum.paid >= deal.dealTotalCents ? 'success' : 'accent'} label={tr('Payment progress')} />
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[[tr('Total invoiced'), sum.invoiced], [tr('Paid'), sum.paid], [tr('Unpaid'), sum.unpaid], [tr('Draft'), sum.draft]].map(([l, v]) => (
                <div key={l as string}><p className="text-xs text-muted">{l}</p><p className="text-sm font-semibold">{money(v as number, deal.currency)}</p></div>
              ))}
            </div>
            {sum.draft > 0 && <p className="mt-2 text-xs text-muted">{tr('{count} draft', { count: db.invoices.filter(i => i.dealId === id && i.status === 'draft').length })}</p>}
            {mismatch && (
              <div className="mt-3 flex items-start gap-2 rounded-md border border-warning-strong bg-warning-bg px-3 py-2 text-sm text-warning" role="alert">
                <span aria-hidden>⚠</span><span>{tr('Invoice total ({invoiced}) differs from deal total ({dealTotal})', { invoiced: money(sum.invoiced, deal.currency), dealTotal: money(deal.dealTotalCents, deal.currency) })}</span>
              </div>
            )}
          </div>
        </section>
        </>
        )}
      </div>
    </Modal>
  );
}
