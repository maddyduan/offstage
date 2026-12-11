// Payments hub — the money, not the paperwork.
//
// Ordered by what a creator needs today: money that is late or lands today
// (with the action that collects it), the unfinished work standing between
// them and the rest of their money, and only then the full payment ledger.
// Invoices still exist — they are the document behind each row, not the
// organising idea.
import { useI18n } from '../i18n';
import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, FilePlus, Clock, Zap, ArrowRight, CheckCircle2 } from 'lucide-react';
import { useStore, money } from '../data/store';
import {
  paymentRows, dueNowRows, sumOutstanding, collectedCents, unlockTasks,
  type PaymentRow, type UnlockTask,
} from '../data/payments';
import { Badge, Button, Card, FilterTabs, EmptyState, Input, Avatar, Segmented, type BadgeTone } from '../components/ui';
import { InvoicePaymentActions } from './InvoicePayment';

type FilterKey = 'all' | 'to_collect' | 'overdue' | 'paid' | 'draft';
const FILTERS: FilterKey[] = ['all', 'to_collect', 'overdue', 'paid', 'draft'];

const FILTER_LABEL: Record<FilterKey, string> = {
  all: 'All payments',
  to_collect: 'To collect',
  overdue: 'Overdue',
  paid: 'Paid',
  draft: 'Drafts',
};

const inFilter = (row: PaymentRow, filter: FilterKey): boolean => {
  switch (filter) {
    case 'all': return true;
    case 'to_collect': return row.outstandingCents > 0 && row.bucket !== 'draft' && row.bucket !== 'voided';
    case 'overdue': return row.bucket === 'overdue';
    case 'paid': return row.bucket === 'paid';
    case 'draft': return row.bucket === 'draft';
  }
};

const BUCKET_TONE: Record<PaymentRow['bucket'], BadgeTone> = {
  overdue: 'danger', due_today: 'warn', due_soon: 'warn', later: 'neutral',
  draft: 'neutral', paid: 'success', voided: 'danger',
};

export default function Payments() {
  const { t: tr } = useI18n();
  const { db } = useStore();
  const nav = useNavigate();
  const [filter, setFilter] = useState<FilterKey>('all');
  const [q, setQ] = useState('');
  const [view, setView] = useState<'collect' | 'invoices'>('collect');

  const rows = useMemo(() => paymentRows(db), [db]);
  const tasks = useMemo(() => unlockTasks(db), [db]);
  const dueNow = dueNowRows(rows);
  const instantReady = rows.filter(r => r.canInstant);

  const counts = Object.fromEntries(FILTERS.map(f => [f, rows.filter(r => inFilter(r, f)).length])) as Record<FilterKey, number>;
  const needle = q.trim().toLowerCase();
  const visible = rows.filter(r => inFilter(r, filter) && (
    !needle
    || r.invoice.invoiceNumber.toLowerCase().includes(needle)
    || (r.client?.company.toLowerCase().includes(needle) ?? false)
  ));

  return (
    <div className="space-y-6">
      <div className="u-enter flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold">{tr('Payments')}</h1>
          <p className="mt-0.5 text-xs text-muted">{tr('What you can collect today, and the work that unlocks the rest.')}</p>
        </div>
        <Button variant="secondary" onClick={() => nav('/invoices/new')}>
          <FilePlus className="h-4 w-4" /> {tr('New invoice')}
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <MoneyStat
          icon={<Clock className="h-4 w-4 text-danger" aria-hidden />}
          label={tr('Due now')}
          value={money(sumOutstanding(dueNow))}
          hint={dueNow.length === 0 ? tr('Nothing late or due today') : tr('{count} payments late or due today', { count: dueNow.length })}
        />
        <MoneyStat
          icon={<Zap className="h-4 w-4 text-accent" aria-hidden />}
          label={tr('Ready to take now')}
          value={money(sumOutstanding(instantReady))}
          hint={instantReady.length === 0 ? tr('No instant payout available') : tr('{count} payments from on-platform brands', { count: instantReady.length })}
        />
        <MoneyStat
          icon={<CheckCircle2 className="h-4 w-4 text-success" aria-hidden />}
          label={tr('Collected so far')}
          value={money(collectedCents(db))}
          hint={tr('Money already in your account')}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented ariaLabel={tr('Payment views')} value={view} onChange={setView}
          options={[{ value: 'collect', label: tr('Collect') }, { value: 'invoices', label: tr('Invoices & billing') }]} />
        <span className="text-xs text-muted">
          {view === 'collect' ? tr('Money that needs you today') : tr('Every invoice, from draft to paid')}
        </span>
      </div>

      {view === 'collect' && (
      <>
      {/* 1. The reason to be here: money that is late or lands today. */}
      <section aria-labelledby="due-now" className="space-y-3">
        <div className="flex items-baseline justify-between gap-3">
          <h2 id="due-now" className="text-sm font-medium">{tr('Collect today')}</h2>
          <span className="text-xs text-muted">{tr('{count} payments', { count: dueNow.length })}</span>
        </div>
        {dueNow.length === 0 ? (
          <Card><EmptyState title={tr('Nothing due today')} hint={tr('No payment is late or due today.')} /></Card>
        ) : (
          <div className="space-y-3">{dueNow.map(row => <DueNowCard key={row.invoice.id} row={row} />)}</div>
        )}
      </section>

      {/* 2. Today's work: each row is an action that moves money. */}
      <section aria-labelledby="unlock" className="space-y-3">
        <div>
          <h2 id="unlock" className="text-sm font-medium">{tr('Work that unlocks your money')}</h2>
          <p className="mt-0.5 text-xs text-muted">{tr('Finish these and the money behind them can move.')}</p>
        </div>
        {tasks.length === 0 ? (
          <Card><EmptyState title={tr('Nothing is blocking your money')} hint={tr('Every deal with open work has already been billed.')} /></Card>
        ) : (
          <Card className="!p-0">
            <ul className="divide-y divide-border">
              {tasks.map(task => <TaskRow key={task.key} task={task} />)}
            </ul>
          </Card>
        )}
      </section>

      </>
      )}

      {/* 3. Everything else, with the invoice as the supporting document. */}
      <section aria-labelledby="ledger" className="space-y-3">
        <h2 id="ledger" className="text-sm font-medium">{view === 'invoices' ? tr('All invoices') : tr('All payments')}</h2>
        <Card className="!p-0">
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-4">
            <FilterTabs
              value={filter}
              onChange={v => setFilter(v as FilterKey)}
              options={FILTERS.map(f => ({ value: f, label: tr(FILTER_LABEL[f]), count: counts[f] }))}
            />
            <div className="relative w-full max-w-xs pb-3">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-subtle" />
              <Input value={q} onChange={e => setQ(e.target.value)} placeholder={tr('Search brand or invoice…')} className="pl-9" aria-label={tr('Search payments')} />
            </div>
          </div>
          {visible.length === 0 ? (
            <EmptyState title={tr('No payments found')} hint={tr('Try another filter, or create an invoice to start collecting.')} action={<Button size="sm" onClick={() => nav('/invoices/new')}>{tr('New invoice')}</Button>} />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-subtle">
                    <th className="px-5 py-2.5 font-semibold">{tr('Brand')}</th>
                    <th className="px-3 py-2.5 font-semibold">{tr('To collect')}</th>
                    <th className="px-3 py-2.5 font-semibold">{tr('Status')}</th>
                    <th className="px-3 py-2.5 font-semibold">{tr('Due')}</th>
                    <th className="px-3 py-2.5 font-semibold">{tr('Payment')}</th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map(row => {
                    const { invoice } = row;
                    return (
                      <tr key={invoice.id} className="border-b border-border last:border-0 hover:bg-surface-alt">
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-2">
                            <span className="text-sm">{row.client?.company ?? '—'}</span>
                            {row.client?.onPlatform && <Badge tone="success">{tr('On platform')}</Badge>}
                          </div>
                          <div className="text-xs text-muted">
                            {row.deal?.campaignTitle ? `${row.deal.campaignTitle} · ` : ''}{invoice.invoiceNumber}
                          </div>
                        </td>
                        <td className="px-3 py-3"><ToCollectCell row={row} /></td>
                        <td className="whitespace-nowrap px-3 py-3"><Badge tone={BUCKET_TONE[row.bucket]}>{bucketLabel(row, tr)}</Badge></td>
                        <td className="px-3 py-3 text-xs text-muted">{invoice.dueDate}</td>
                        <td className="px-3 py-3"><InvoicePaymentActions invoice={invoice} /></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </section>
    </div>
  );
}

function bucketLabel(row: PaymentRow, tr: (text: string, vars?: Record<string, string | number>) => string): string {
  switch (row.bucket) {
    case 'overdue': return tr('Overdue by {days} days', { days: Math.abs(row.daysToDue) });
    case 'due_today': return tr('Due today');
    case 'due_soon': return tr('Due in {days} days', { days: row.daysToDue });
    case 'later': return tr('Not due yet');
    case 'draft': return tr('Draft — not sent');
    case 'paid': return tr('Paid');
    case 'voided': return tr('Voided');
  }
}

/** What is still collectable, with the reason when it is not (yet). */
function ToCollectCell({ row }: { row: PaymentRow }) {
  const { t: tr } = useI18n();
  const { invoice } = row;

  if (row.bucket === 'paid') {
    return (
      <>
        <span className="text-muted">—</span>
        <span className="mt-0.5 block text-[10px] font-normal text-muted">
          {tr('{amount} collected', { amount: money(row.totalCents, invoice.currency) })}
        </span>
      </>
    );
  }

  // Drafts and voided invoices can carry an amount, but nothing is owed on them yet.
  if (row.outstandingCents <= 0) {
    return (
      <>
        <span className="text-muted">{money(row.totalCents, invoice.currency)}</span>
        <span className="mt-0.5 block text-[10px] font-normal text-muted">
          {row.bucket === 'voided' ? tr('Voided') : tr('Not sent yet')}
        </span>
      </>
    );
  }

  return (
    <>
      <span className="font-medium">{money(row.outstandingCents, invoice.currency)}</span>
      {invoice.amountPaidCents > 0 && (
        <span className="mt-0.5 block text-[10px] font-normal text-muted">
          {tr('{amount} already paid', { amount: money(invoice.amountPaidCents, invoice.currency) })}
        </span>
      )}
      {row.bucket === 'draft' && (
        <span className="mt-0.5 block text-[10px] font-normal text-muted">{tr('Not sent yet')}</span>
      )}
    </>
  );
}

function MoneyStat({ icon, label, value, hint }: { icon: React.ReactNode; label: string; value: string; hint: string }) {  return (
    <Card className="!p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-lg font-semibold text-text">{value}</div>
          <div className="mt-0.5 text-xs text-muted">{label}</div>
          <div className="mt-1 text-[11px] text-subtle">{hint}</div>
        </div>
        {icon}
      </div>
    </Card>
  );
}

function DueNowCard({ row }: { row: PaymentRow }) {
  const { t: tr } = useI18n();
  const { invoice, client, deal } = row;
  const overdue = row.bucket === 'overdue';
  return (
    <Card className="!p-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 items-start gap-3">
          <Avatar name={client?.company ?? invoice.invoiceNumber} />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-medium text-text">{client?.company ?? '—'}</p>
              <Badge tone={overdue ? 'danger' : 'warn'}>
                {overdue ? tr('Overdue by {days} days', { days: Math.abs(row.daysToDue) }) : tr('Due today')}
              </Badge>
              {client?.onPlatform && <Badge tone="success">{tr('On platform')}</Badge>}
            </div>
            <p className="mt-0.5 text-xs text-muted">
              {overdue ? tr('Was due {date}', { date: invoice.dueDate }) : tr('Due {date}', { date: invoice.dueDate })}
              {deal?.campaignTitle ? ` · ${deal.campaignTitle}` : ''}
            </p>
            <p className="mt-0.5 text-[11px] text-subtle">{invoice.invoiceNumber}</p>
          </div>
        </div>
        <div className="sm:text-right">
          <p className="text-lg font-semibold text-text">{money(row.outstandingCents, invoice.currency)}</p>
          {invoice.amountPaidCents > 0 && (
            <p className="text-xs text-muted">{tr('{amount} already paid', { amount: money(invoice.amountPaidCents, invoice.currency) })}</p>
          )}
        </div>
      </div>
      <div className="mt-3 border-t border-border pt-3">
        <InvoicePaymentActions invoice={invoice} />
      </div>
    </Card>
  );
}

function TaskRow({ task }: { task: UnlockTask }) {
  const { t: tr } = useI18n();
  const nav = useNavigate();
  const { deal, client, deliverable } = task;

  const moneyTone: BadgeTone = task.moneyContext === 'overdue' ? 'danger' : task.moneyContext === 'outstanding' ? 'warn' : 'neutral';
  // The money is the deal's, not the single task's — say so, or two rows on the
  // same deal read as two separate amounts.
  const moneyLabel = task.moneyContext === 'overdue'
    ? tr('{amount} overdue on this deal', { amount: money(task.moneyCents, deal.currency) })
    : task.moneyContext === 'outstanding'
      ? tr('{amount} outstanding on this deal', { amount: money(task.moneyCents, deal.currency) })
      : tr('{amount} unbilled', { amount: money(task.moneyCents, deal.currency) });

  if (task.kind === 'invoice') {
    return (
      <li className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
        <div className="min-w-0">
          <p className="text-sm text-text">{tr('Bill {brand} for approved work', { brand: client?.company ?? deal.brandName })}</p>
          <p className="mt-0.5 text-xs text-muted">{deal.campaignTitle}</p>
        </div>
        <div className="flex items-center gap-3">
          <Badge tone={moneyTone}>{moneyLabel}</Badge>
          <Button size="sm" onClick={() => nav('/invoices/new')}>{tr('Create invoice')}</Button>
        </div>
      </li>
    );
  }

  return (
    <li className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
      <div className="flex min-w-0 items-start gap-3">
        <Avatar name={client?.company ?? deal.brandName} />
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm text-text">{tr(deliverable!.title)}</p>
            {task.urgent && <Badge tone="danger">{task.daysLate > 0 ? tr('{days} days late', { days: task.daysLate }) : tr('Needs attention')}</Badge>}
          </div>
          <p className="mt-0.5 text-xs text-muted">
            {client?.company ?? deal.brandName} · {tr('draft due {date}', { date: deliverable!.draftDueDate })}
          </p>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <Badge tone={moneyTone}>{moneyLabel}</Badge>
        <Button size="sm" variant="secondary" onClick={() => nav(`/deals?detail=${deal.id}`)}>
          {tr('Open deal')} <ArrowRight className="h-3.5 w-3.5" />
        </Button>
      </div>
    </li>
  );
}
