// S16 Clients list + S17 New Client + S21 Client detail (inferred).
import { useI18n } from '../i18n';
import React, { useMemo, useState } from 'react';
import { Search, Plus, SlidersHorizontal, Mail, Phone, Sparkles } from 'lucide-react';
import { useStore, money } from '../data/store';
import { pickClientConversation, scopeKey } from '../data/conversations';
import { NewClientModal } from '../components/NewClientModal';
import { ThreadPanel } from './DealMessages';
import { Badge, Button, Card, Modal, EmptyState, Input, Select, Avatar, statusTone } from '../components/ui';

export default function Clients() {
  const { t: tr, status: trStatus } = useI18n();
  const { db } = useStore();
  const [q, setQ] = useState('');
  const [company, setCompany] = useState('all');
  const [open, setOpen] = useState(false);
  const [detail, setDetail] = useState<string | null>(null);
  const [chatFor, setChatFor] = useState<string | null>(null);
  const companies = [...new Set(db.clients.map(c => c.company).filter(Boolean))];
  const rows = db.clients.filter(c => (company === 'all' || c.company === company) && (c.name.toLowerCase().includes(q.toLowerCase()) || c.company.toLowerCase().includes(q.toLowerCase())));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="text-lg font-semibold">{tr('Clients')}</h1><p className="mt-0.5 text-xs text-muted">{tr('People and brands you work with, with their billing details.')}</p></div>
        <Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> {tr('Add Client')}</Button>
      </div>
      <Card className="!p-0">
        <div className="flex flex-wrap items-center gap-3 px-5 py-4">
          <div className="relative flex-1 min-w-[200px]"><Search className="absolute left-3 top-2.5 h-4 w-4 text-subtle" /><Input value={q} onChange={e => setQ(e.target.value)} placeholder={tr('Search clients…')} className="pl-9" aria-label={tr('Search clients')} /></div>
          <div className="flex items-center gap-2"><SlidersHorizontal className="h-4 w-4 text-subtle" /><Select value={company} onChange={e => setCompany(e.target.value)} className="w-44" aria-label={tr('Filter by company')}><option value="all">{tr('All companies')}</option>{companies.map(c => <option key={c}>{c}</option>)}</Select></div>
        </div>
        {rows.length === 0 ? <EmptyState title={tr('No clients found')} hint={tr('Add a client to start storing billing details.')} action={<Button size="sm" onClick={() => setOpen(true)}>{tr('Add client')}</Button>} /> : (
          <div className="overflow-x-auto"><table className="w-full text-sm">
            <thead><tr className="border-b border-border text-left text-xs uppercase tracking-wide text-subtle"><th className="px-5 py-2.5 font-semibold">{tr('Name')}</th><th className="px-3 py-2.5 font-semibold">{tr('Company')}</th><th className="px-3 py-2.5 font-semibold">{tr('Email')}</th><th className="px-3 py-2.5 font-semibold">{tr('Phone')}</th><th className="px-3 py-2.5 font-semibold">{tr('Deals')}</th><th className="px-5 py-2.5 text-right font-semibold">{tr('Actions')}</th></tr></thead>
            <tbody>{rows.map(c => <tr key={c.id} tabIndex={0} onClick={() => setDetail(c.id)} onKeyDown={e => { if (e.key === 'Enter') setDetail(c.id); }} className="cursor-pointer border-b border-border last:border-0 hover:bg-surface-alt focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent">
              <td className="px-5 py-3"><span className="flex items-center gap-2 font-medium"><Avatar name={c.name} />{c.name}</span></td>
              <td className="px-3 py-3 text-muted">{c.company || '—'}</td><td className="px-3 py-3 text-muted">{c.email}</td><td className="px-3 py-3 text-muted">{c.phone || '—'}</td>
              <td className="px-3 py-3">{db.deals.filter(d => d.clientId === c.id).length}</td>
              <td className="px-5 py-3 text-right">
                {c.onPlatform ? (
                  <Button size="sm" onClick={e => { e.stopPropagation(); setChatFor(c.id); }}
                    onKeyDown={e => e.stopPropagation()}
                    aria-label={tr('Chat & AI — {brand}', { brand: c.company || c.name })}
                    title={tr('Chat with {brand}', { brand: c.company || c.name })}>
                    <Sparkles className="h-3.5 w-3.5" /> {tr('Chat & AI')}
                  </Button>
                ) : (
                  <span title={tr('This brand is not on the platform yet, so in-app chat is unavailable.')}
                    className="inline-flex h-9 cursor-not-allowed items-center rounded-md border border-border bg-surface-alt px-2 text-[11px] text-subtle">
                    {tr('Not onboarded')}
                  </span>
                )}
              </td>
            </tr>)}</tbody>
          </table></div>
        )}
      </Card>
      {open && <NewClientModal onClose={() => setOpen(false)} />}
      {detail && <ClientDetail id={detail} onClose={() => setDetail(null)} onChat={() => setChatFor(detail)} />}
      {chatFor && <ClientChatModal clientId={chatFor} onClose={() => setChatFor(null)} />}
    </div>
  );
}

/** Chat entry for a brand: opens the thread with its most recent conversation. */
function ClientChatModal({ clientId, onClose }: { clientId: string; onClose: () => void }) {
  const { t: tr } = useI18n();
  const { db } = useStore();
  const client = db.clients.find(c => c.id === clientId);
  const scope = useMemo(() => pickClientConversation(db, clientId), [db, clientId]);
  if (!client) return null;
  return (
    <Modal open onClose={onClose} title={tr('Chat with {brand}', { brand: client.company || client.name })}
      subtitle={tr('Chat now and use the AI assistant to help negotiate — available at every stage for onboarded brands.')} size="md">
      {scope ? (
        <ThreadPanel key={scopeKey(scope)} scope={scope} />
      ) : (
        <EmptyState
          title={tr('No conversation to open yet')}
          hint={tr('Create a prospect or a deal for this brand first, then you can chat here.')}
        />
      )}
    </Modal>
  );
}

function ClientDetail({ id, onClose, onChat }: { id: string; onClose: () => void; onChat: () => void }) {
  const { t: tr, status: trStatus } = useI18n();
  const { db } = useStore();
  const c = db.clients.find(x => x.id === id)!;
  const deals = db.deals.filter(d => d.clientId === id);
  return (
    <Modal open onClose={onClose} title={c.name} subtitle={c.company} size="md">
      <div className="space-y-5">
        <div className="flex flex-wrap gap-2">
          {c.onPlatform && (
            <Button size="sm" onClick={onChat}
              aria-label={tr('Chat & AI — {brand}', { brand: c.company || c.name })}
              title={tr('Chat with {brand}', { brand: c.company || c.name })}>
              <Sparkles className="h-3.5 w-3.5" /> {tr('Chat & AI')}
            </Button>
          )}
          <a href={`mailto:${c.email}`} className="inline-flex items-center gap-1 rounded-md border border-border px-3 py-1.5 text-xs hover:bg-surface-alt"><Mail className="h-3.5 w-3.5" />{tr('Email')}</a>{c.phone && <a href={`tel:${c.phone}`} className="inline-flex items-center gap-1 rounded-md border border-border px-3 py-1.5 text-xs hover:bg-surface-alt"><Phone className="h-3.5 w-3.5" />{tr('Call')}</a>}
        </div>
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div><p className="text-xs text-muted">{tr('Email')}</p><p>{c.email || '—'}</p></div><div><p className="text-xs text-muted">{tr('Phone')}</p><p>{c.phone || '—'}</p></div>
          <div><p className="text-xs text-muted">{tr('Role')}</p><p>{c.role || '—'}</p></div><div><p className="text-xs text-muted">{tr('VAT / Tax ID')}</p><p>{c.vatTaxId || '—'}</p></div>
          <div className="col-span-2"><p className="text-xs text-muted">{tr('Billing address')}</p><p>{c.billingAddress || '—'}</p></div>
        </div>
        <div><h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-subtle">{tr('Deal history ({count})', { count: deals.length })}</h3>
          {deals.length === 0 ? <p className="text-xs text-muted">{tr('No deals yet.')}</p> : <ul className="space-y-1.5">{deals.map(d => <li key={d.id} className="flex items-center justify-between rounded-md border border-border px-3 py-2"><span className="text-sm">{d.campaignTitle || d.brandName}</span><div className="flex items-center gap-2"><span className="text-xs text-muted">{money(d.dealTotalCents, d.currency)}</span><Badge tone={statusTone(d.status)}>{trStatus(d.status)}</Badge></div></li>)}</ul>}
        </div>
      </div>
    </Modal>
  );
}
