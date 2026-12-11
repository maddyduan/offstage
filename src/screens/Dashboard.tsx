// S06 Dashboard — six KPI cards + six widgets. Copy written fresh.
import { useI18n } from '../i18n';
import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Target, Clock3, Handshake, TrendingUp, Wallet, ReceiptText, ArrowRight, Plus, Sparkles } from 'lucide-react';
import { useStore, money, dealPaymentSummary, invoiceTotals } from '../data/store';
import { conversations } from '../data/conversations';
import { Badge, Button, Card, StatCard, EmptyState, statusTone, niceStatus, Avatar } from '../components/ui';

export default function Dashboard() {
  const { t: tr, status: trStatus, lang: trLang, pick: pick } = useI18n();
  const { db } = useStore();
  const nav = useNavigate();

  const activeProspects = db.prospects.filter(p => !p.archived && p.stage !== 'confirmed').length;
  const openDeals = db.deals.filter(d => !['completed', 'paid', 'cancelled'].includes(d.status)).length;
  const today = '2026-12-08';
  const soon = new Date(today + 'T00:00:00Z'); soon.setUTCDate(soon.getUTCDate() + 7);
  const dueThisWeek = db.deliverables.filter(d => d.postDate >= today && d.postDate <= soon.toISOString().slice(0, 10)).length;
  const expectedPipeline = db.deals.filter(d => !['paid', 'cancelled'].includes(d.status)).reduce((s, d) => s + d.dealTotalCents, 0);
  const monthlyIncome = db.invoices.filter(i => ['paid', 'partial'].includes(i.status)).reduce((s, i) => s + i.amountPaidCents, 0);
  const monthlyExpenses = db.expenses.reduce((s, e) => s + e.amountCents, 0);

  const upcoming = [...db.deliverables].filter(d => d.status !== 'posted').sort((a, b) => a.draftDueDate.localeCompare(b.draftDueDate)).slice(0, 4);
  const unpaid = db.invoices.filter(i => ['sent', 'overdue', 'partial'].includes(i.status)).slice(0, 4);
  const activePros = db.prospects.filter(p => !p.archived).slice(0, 4);
  const openDealsList = db.deals.filter(d => !['paid', 'completed'].includes(d.status)).slice(0, 4);
  const week = [...db.deliverables].filter(d => d.postDate >= today && d.postDate <= soon.toISOString().slice(0, 10)).slice(0, 5);
  const topClients = [...db.clients].sort((a, b) => db.deals.filter(d => d.clientId === b.id).length - db.deals.filter(d => d.clientId === a.id).length).slice(0, 4);

  // Chat widget: unread threads first, otherwise the most recent ones.
  const chats = useMemo(() => conversations(db), [db]);
  const unreadChats = chats.filter(c => c.unread);
  const chatRows = unreadChats.length > 0 ? unreadChats.slice(0, 4) : chats.slice(0, 4);

  const kpis = [
    { label: 'Active prospects', value: String(activeProspects), icon: <Target className="h-4 w-4 text-accent" /> },
    { label: 'Due this week', value: String(dueThisWeek), icon: <Clock3 className="h-4 w-4 text-orange" /> },
    { label: 'Open deals', value: String(openDeals), icon: <Handshake className="h-4 w-4 text-info" /> },
    { label: 'Expected pipeline', value: money(expectedPipeline), icon: <TrendingUp className="h-4 w-4 text-accent" /> },
    { label: 'Monthly income', value: money(monthlyIncome), icon: <Wallet className="h-4 w-4 text-success" /> },
    { label: 'Monthly expenses', value: money(monthlyExpenses), icon: <ReceiptText className="h-4 w-4 text-orange" /> },
  ];

  return (
    <div className="space-y-6">
      <div className="u-enter flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-medium tracking-tight">{tr('Good afternoon, Maddy')}</h1>
          <p className="mt-0.5 text-xs text-muted">{tr('Tuesday, December 8 · Here\'s what\'s happening')}</p>
        </div>
        <Button onClick={() => nav('/deals/new')}><Plus className="h-4 w-4" /> {tr('Add Deal')}</Button>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        {kpis.map(k => <StatCard key={k.label} {...k} label={tr(k.label)} />)}
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_288px]">
        <div className="min-w-0 space-y-4">
          <Widget title={tr('Conversations that need you')} action={tr('View all')} onAction={() => nav('/messages')}>
            {chatRows.length === 0 ? (
              <EmptyState title={tr('No conversations yet')} hint={tr('Link a prospect or a deal to an onboarded brand to start chatting here.')} />
            ) : (
              <>
                {unreadChats.length === 0 && (
                  <p className="mb-2 flex items-center gap-1 text-xs text-muted">
                    <Sparkles className="h-3 w-3 text-accent" aria-hidden />{tr('No unread chats — showing the most recent ones.')}
                  </p>
                )}
                <ul className="divide-y divide-border">
                  {chatRows.map(c => (
                    <li key={c.key}>
                      {/* The accessible name must stay brand-level. axe 2.5.3 counts every
                          visible text node inside the button, so the preview and status are
                          kept out of the name and exposed as the description instead. */}
                      <button onClick={() => nav(`/messages?scope=${c.key}`)}
                        aria-describedby={`chat-preview-${c.key} chat-status-${c.key}`}
                        className="flex w-full items-center justify-between gap-3 rounded-sm py-2.5 text-left transition-colors hover:bg-surface-alt focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent">
                        <div className="flex min-w-0 items-center gap-2">
                          <Avatar name={c.brandName} />
                          <div className="min-w-0">
                            <p className="truncate text-sm text-text">{c.brandName}</p>
                            <p id={`chat-preview-${c.key}`} aria-hidden="true" className="truncate text-xs text-muted">{c.lastMessage ? c.lastMessage.body : tr('No messages yet.')}</p>
                          </div>
                        </div>
                        <div id={`chat-status-${c.key}`} aria-hidden="true" className="flex shrink-0 items-center gap-2">
                          {c.unread && <span className="h-2 w-2 rounded-pill bg-danger" />}
                          <Badge tone={statusTone(c.status)}>{trStatus(c.status)}</Badge>
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </Widget>

          <Widget title={tr('Upcoming deliverables')} action={tr('View all')} onAction={() => nav('/deliverables')}>
            {upcoming.length === 0 ? <EmptyState title={tr('Nothing due yet')} hint={tr('Add a deliverable to see it here.')} /> : (
              <ul className="divide-y divide-border">
                {upcoming.map(d => {
                  const deal = db.deals.find(x => x.id === d.dealId);
                  return (
                    <li key={d.id} className="flex items-center justify-between gap-3 py-2.5">
                      <div className="min-w-0"><p className="truncate text-sm text-text">{tr(d.title)}</p><p className="text-xs text-muted">{deal?.brandName ?? '—'} · {tr('draft due {date}', { date: d.draftDueDate })}</p></div>
                      <Badge tone={statusTone(d.status)}>{trStatus(d.status)}</Badge>
                    </li>
                  );
                })}
              </ul>
            )}
          </Widget>

          <Widget title={tr('Unpaid invoices')} action={tr('View all')} onAction={() => nav('/invoices')}>
            {unpaid.length === 0 ? <EmptyState title={tr('All settled')} hint={tr('No outstanding invoices right now.')} /> : (
              <ul className="divide-y divide-border">
                {unpaid.map(i => {
                  const total = invoiceTotals(i).totalCents;
                  return (
                    <li key={i.id} className="flex items-center justify-between gap-3 py-2.5">
                      <div><p className="text-sm text-text">{i.invoiceNumber}</p><p className="text-xs text-muted">{db.clients.find(c => c.id === i.clientId)?.company ?? '—'}</p></div>
                      <div className="flex items-center gap-3"><span className="text-sm font-semibold">{money(total - i.amountPaidCents, i.currency)}</span><Badge tone={statusTone(i.status)}>{trStatus(i.status)}</Badge></div>
                    </li>
                  );
                })}
              </ul>
            )}
          </Widget>
        </div>

        <div className="min-w-0 space-y-4">
          <Widget title={tr('Active prospects')} action={tr('View all')} onAction={() => nav('/prospects')}>
            {activePros.length === 0 ? <EmptyState title={tr('No prospects')} action={<Button size="sm" onClick={() => nav('/prospects/new')}>{tr('Add prospect')}</Button>} /> : (
              <ul className="space-y-2">{activePros.map(p => <li key={p.id} className="flex items-center gap-2"><Avatar name={p.brandName} /><span className="truncate text-sm">{p.brandName}</span></li>)}</ul>
            )}
          </Widget>
          <Widget title={tr('Open deals')} action={tr('View all')} onAction={() => nav('/deals')}>
            {openDealsList.length === 0 ? <EmptyState title={tr('No open deals')} action={<Button size="sm" onClick={() => nav('/deals/new')}>{tr('Add deal')}</Button>} /> : (
              <ul className="space-y-2">{openDealsList.map(d => (
                <li key={d.id} className="flex items-center justify-between gap-2"><span className="truncate text-sm">{d.brandName}</span><span className="shrink-0 text-xs text-muted">{money(d.dealTotalCents, d.currency)}</span></li>
              ))}</ul>
            )}
          </Widget>
          <Widget title={tr('Next 7 days')}>
            {week.length === 0 ? <p className="py-4 text-center text-xs text-muted">{tr('Nothing scheduled.')}</p> : (
              <ul className="space-y-2">{week.map(d => <li key={d.id} className="flex items-center justify-between text-xs"><span className="truncate">{tr(d.title)}</span><span className="shrink-0 text-muted">{d.postDate.slice(5)}</span></li>)}</ul>
            )}
          </Widget>
          <Widget title={tr('Top clients')}>
            {topClients.length === 0 ? <p className="py-4 text-center text-xs text-muted">{tr('No clients yet.')}</p> : (
              <ul className="space-y-2">{topClients.map(c => <li key={c.id} className="flex items-center justify-between"><span className="flex items-center gap-2 truncate text-xs"><Avatar name={c.name} />{c.company}</span><span className="shrink-0 text-xs text-muted">{tr('{count} deals', { count: db.deals.filter(d => d.clientId === c.id).length })}</span></li>)}</ul>
            )}
          </Widget>
        </div>
      </div>
    </div>
  );
}

function Widget({ title, action, onAction, children }: { title: string; action?: string; onAction?: () => void; children: React.ReactNode }) {
  const { t: tr, status: trStatus, lang: trLang, pick: pick } = useI18n();
  return (
    <Card>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-medium">{title}</h2>
        {action && <button onClick={onAction} className="u-underline flex items-center gap-1 text-xs text-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent">{action}<ArrowRight className="h-3 w-3" /></button>}
      </div>
      {children}
    </Card>
  );
}
