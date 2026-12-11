// Task desk — the day's actions first, with a compact calendar beside them.
// Everything is derived from live store data; "today" is the demo anchor.
import { useI18n } from '../i18n';
import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ListTodo, Clock3, Handshake, Wallet, ArrowRight, Plus, Sparkles,
  MessageSquare, CircleDollarSign, Clapperboard,
} from 'lucide-react';
import { useStore, money, invoiceTotals, DEMO_TODAY } from '../data/store';
import { conversations } from '../data/conversations';
import { paymentRows, dueNowRows } from '../data/payments';
import { Badge, Button, Card, StatCard, EmptyState, statusTone, Avatar } from '../components/ui';

type ActionKind = 'deliverable' | 'payment' | 'chat';
interface DayAction {
  key: string;
  kind: ActionKind;
  title: string;
  meta: string;
  tone: 'danger' | 'warn' | 'info';
  badge: string;
  to: string;
}

function addDays(iso: string, n: number) {
  const d = new Date(iso + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export default function Dashboard() {
  const { t: tr, status: trStatus } = useI18n();
  const { db } = useStore();
  const nav = useNavigate();
  const today = DEMO_TODAY;
  const weekEnd = addDays(today, 7);

  // ---- Today's actions: overdue first, then due today, then unread chats ----
  const actions = useMemo<DayAction[]>(() => {
    const out: DayAction[] = [];

    db.deliverables.filter(d => d.status !== 'posted').forEach(d => {
      const deal = db.deals.find(x => x.id === d.dealId);
      if (d.draftDueDate === today) {
        out.push({ key: `dl-${d.id}`, kind: 'deliverable', title: tr(d.title),
          meta: `${deal?.brandName ?? '—'} · ${tr('Draft due today')}`, tone: 'warn',
          badge: tr('Due today'), to: `/deliverables?detail=${d.id}` });
      } else if (d.draftDueDate < today) {
        const days = Math.round((Date.parse(today) - Date.parse(d.draftDueDate)) / 86400000);
        out.push({ key: `dl-${d.id}`, kind: 'deliverable', title: tr(d.title),
          meta: `${deal?.brandName ?? '—'} · ${tr('draft due {date}', { date: d.draftDueDate })}`, tone: 'danger',
          badge: tr('{days} days late', { days }), to: `/deliverables?detail=${d.id}` });
      }
      if (d.postDate === today) {
        out.push({ key: `post-${d.id}`, kind: 'deliverable', title: tr(d.title),
          meta: `${deal?.brandName ?? '—'} · ${tr('Publish today')}`, tone: 'info',
          badge: tr('Post today'), to: `/deliverables?detail=${d.id}` });
      }
    });

    dueNowRows(paymentRows(db)).forEach(row => {
      out.push({ key: `inv-${row.invoice.id}`, kind: 'payment',
        title: row.client?.company ?? row.invoice.invoiceNumber,
        meta: `${money(row.outstandingCents, row.invoice.currency)} · ${row.invoice.invoiceNumber}`,
        tone: row.bucket === 'overdue' ? 'danger' : 'warn',
        badge: row.bucket === 'overdue' ? tr('Overdue') : tr('Due today'),
        to: '/payments' });
    });

    conversations(db).filter(c => c.unread).forEach(c => {
      out.push({ key: `chat-${c.key}`, kind: 'chat', title: c.brandName,
        meta: tr('Brand replied — open the conversation'), tone: 'info',
        badge: tr('Unread'), to: `/messages?scope=${c.key}` });
    });

    const order: Record<DayAction['tone'], number> = { danger: 0, warn: 1, info: 2 };
    return out.sort((a, b) => order[a.tone] - order[b.tone]);
  }, [db, tr]);

  const ACTION_ICON: Record<ActionKind, React.ElementType> = {
    deliverable: Clapperboard, payment: CircleDollarSign, chat: MessageSquare,
  };
  const ACTION_LABEL: Record<ActionKind, string> = {
    deliverable: tr('Delivery'), payment: tr('Payment'), chat: tr('Message'),
  };

  // ---- Compact month calendar ----
  const calYear = 2026;
  const calMonth = 12;
  const firstWeekday = new Date(Date.UTC(calYear, calMonth - 1, 1)).getUTCDay();
  const daysInMonth = new Date(Date.UTC(calYear, calMonth, 0)).getUTCDate();
  const cells: (number | null)[] = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  const eventsByDay = new Map<number, number>();
  db.deliverables.forEach(d => {
    if (!d.postDate.startsWith(`${calYear}-${String(calMonth).padStart(2, '0')}`)) return;
    const day = parseInt(d.postDate.slice(8), 10);
    eventsByDay.set(day, (eventsByDay.get(day) ?? 0) + 1);
  });
  const dayTone = (day: number) => {
    const iso = `${calYear}-${String(calMonth).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    if (iso === today) return 'bg-accent text-on-accent';
    if (iso < today && eventsByDay.has(day)) return 'bg-danger-soft text-danger';
    if (eventsByDay.has(day)) return 'bg-accent-soft text-accent';
    return '';
  };

  // ---- Supporting widgets ----
  const openDeals = db.deals.filter(d => !['completed', 'paid', 'cancelled'].includes(d.status)).length;
  const collected = db.invoices.reduce((s, i) => s + i.amountPaidCents, 0);
  const dueThisWeek = db.deliverables.filter(d => d.postDate >= today && d.postDate <= weekEnd).length;
  const chats = useMemo(() => conversations(db), [db]);
  const unreadChats = chats.filter(c => c.unread);
  const chatRows = unreadChats.length > 0 ? unreadChats.slice(0, 4) : chats.slice(0, 4);
  const unpaid = db.invoices.filter(i => ['sent', 'overdue', 'partial'].includes(i.status)).slice(0, 4);
  const upcoming = [...db.deliverables].filter(d => d.status !== 'posted').sort((a, b) => a.draftDueDate.localeCompare(b.draftDueDate)).slice(0, 5);

  return (
    <div className="space-y-6">
      <div className="u-enter flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-medium tracking-tight">{tr('Good afternoon, Maddy')}</h1>
          <p className="mt-0.5 text-xs text-muted">{tr('Tuesday, December 8 · Here\'s what\'s happening')}</p>
        </div>
        <Button onClick={() => nav('/deals/new')}><Plus className="h-4 w-4" /> {tr('Add Deal')}</Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label={tr("Today's actions")} value={String(actions.length)} icon={<ListTodo className="h-4 w-4 text-accent" />} />
        <StatCard label={tr('Due this week')} value={String(dueThisWeek)} icon={<Clock3 className="h-4 w-4 text-orange" />} />
        <StatCard label={tr('Open deals')} value={String(openDeals)} icon={<Handshake className="h-4 w-4 text-info" />} />
        <StatCard label={tr('Collected so far')} value={money(collected)} icon={<Wallet className="h-4 w-4 text-success" />} />
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
        <Card className="!p-0 min-w-0">
          <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-3">
            <div>
              <h2 className="text-sm font-medium">{tr("Today's actions")}</h2>
              <p className="mt-0.5 text-xs text-muted">{tr('Overdue and due today, in one place.')}</p>
            </div>
            <Badge tone={actions.length > 0 ? 'danger' : 'success'}>{actions.length}</Badge>
          </div>
          {actions.length === 0 ? (
            <EmptyState title={tr("You're all caught up")} hint={tr('Nothing overdue or due today.')} />
          ) : (
            <ul className="divide-y divide-border">
              {actions.map(a => {
                const Icon = ACTION_ICON[a.kind];
                return (
                  <li key={a.key}>
                    <button onClick={() => nav(a.to)}
                      aria-describedby={`act-${a.key}`}
                      className="flex w-full items-center gap-3 px-5 py-3 text-left transition-colors hover:bg-surface-alt focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent">
                      <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md ${a.tone === 'danger' ? 'bg-danger-soft text-danger' : a.tone === 'warn' ? 'bg-warning-bg text-orange' : 'bg-accent-soft text-accent'}`}>
                        <Icon className="h-4 w-4" aria-hidden />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-2">
                          <span className="truncate text-sm text-text">{a.title}</span>
                          <span className="text-[10px] uppercase tracking-wide text-subtle">{ACTION_LABEL[a.kind]}</span>
                        </span>
                        <span id={`act-${a.key}`} className="mt-0.5 block truncate text-xs text-muted">{a.meta}</span>
                      </span>
                      <Badge tone={a.tone}>{a.badge}</Badge>
                      <ArrowRight className="h-4 w-4 shrink-0 text-subtle" aria-hidden />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card>
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="text-sm font-medium">{tr('December 2026')}</h2>
            <button onClick={() => nav('/calendar')} className="u-underline shrink-0 text-xs text-accent">{tr('Open calendar')}</button>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center">
            {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => <div key={i} className="pb-1 text-[11px] font-semibold text-subtle">{d}</div>)}
            {cells.map((day, i) => (
              <div key={i} className={`flex h-7 items-center justify-center rounded-md text-xs ${day ? dayTone(day) : ''}`}>
                {day && <span>{day}</span>}
              </div>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap gap-3 border-t border-border pt-3 text-[10px] text-muted">
            <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-accent" />{tr('Today')}</span>
            <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-accent-soft" />{tr('Due soon')}</span>
            <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-danger-soft" />{tr('Overdue')}</span>
          </div>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_288px]">
        <div className="min-w-0 space-y-4">
          <Widget title={tr('Conversations that need you')} action={tr('View all')} onAction={() => nav('/messages')}>
            {chatRows.length === 0 ? (
              <EmptyState title={tr('No conversations yet')} hint={tr('Link a deal to an onboarded brand to start chatting here.')} />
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

          <Widget title={tr('Money to collect')} action={tr('View all')} onAction={() => nav('/payments')}>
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
        </div>
      </div>
    </div>
  );
}

function Widget({ title, action, onAction, children }: { title: string; action?: string; onAction?: () => void; children: React.ReactNode }) {
  return (
    <Card>
      <div className="mb-2 flex items-center justify-between gap-3">
        <h2 className="text-sm font-medium">{title}</h2>
        {action && <button onClick={onAction} className="u-underline shrink-0 text-xs text-accent">{action}</button>}
      </div>
      {children}
    </Card>
  );
}
