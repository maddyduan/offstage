// S11 Deliverables list + S12 Calendar. Dual dates, inline status, color legend.
import { useI18n } from '../i18n';
import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, ArrowUpDown, ChevronLeft, ChevronRight, ExternalLink } from 'lucide-react';
import { useStore, money } from '../data/store';
import type { DeliverableStatus } from '../data/types';
import { Badge, Button, Card, FilterTabs, EmptyState, Input, Select, statusTone, niceStatus } from '../components/ui';

const STATUSES: (DeliverableStatus | 'attention' | 'all')[] = ['all', 'to_do', 'in_progress', 'submitted', 'approved', 'posted', 'attention'];

export function Deliverables() {
  const { t: tr, status: trStatus, lang: trLang, pick: pick } = useI18n();
  const { db, updateDeliverable } = useStore();
  const nav = useNavigate();
  const [filter, setFilter] = useState('all');
  const [q, setQ] = useState('');
  const [sortAsc, setSortAsc] = useState(true);
  const counts = useMemo(() => Object.fromEntries(STATUSES.map(s => [s, s === 'all' ? db.deliverables.length : s === 'attention' ? db.deliverables.filter(d => d.needsAttention).length : db.deliverables.filter(d => d.status === s).length])), [db.deliverables]);
  const rows = db.deliverables.filter(d => (filter === 'all' || (filter === 'attention' ? d.needsAttention : d.status === filter)) && d.title.toLowerCase().includes(q.toLowerCase())).sort((a, b) => sortAsc ? a.draftDueDate.localeCompare(b.draftDueDate) : b.draftDueDate.localeCompare(a.draftDueDate));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="text-lg font-semibold">{tr('Deliverables')}</h1><p className="mt-0.5 text-xs text-muted">{tr('Every piece of content, with its draft and post dates.')}</p></div>
        <Button onClick={() => nav('/deals/new')}><ExternalLink className="h-4 w-4" /> {tr('Add via deal')}</Button>
      </div>
      <Card className="!p-0">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-4">
          <FilterTabs value={filter} onChange={setFilter} options={STATUSES.map(s => ({ value: s, label: s === 'all' ? tr('All') : s === 'attention' ? tr('Needs attention') : trStatus(s), count: counts[s] }))} />
          <div className="flex gap-2 pb-3">
            <div className="relative w-48"><Search className="absolute left-3 top-2.5 h-4 w-4 text-subtle" /><Input value={q} onChange={e => setQ(e.target.value)} placeholder="Search…" className="pl-9" aria-label={tr('Search deliverables')} /></div>
            <Button variant="secondary" size="md" onClick={() => setSortAsc(v => !v)} aria-label={tr('Toggle sort order')}><ArrowUpDown className="h-4 w-4" /></Button>
          </div>
        </div>
        {rows.length === 0 ? <EmptyState title={tr('No deliverables found')} hint={tr('Try a different filter or add a deliverable to a deal.')} /> : (
          <div className="overflow-x-auto"><table className="w-full text-sm">
            <thead><tr className="border-b border-border text-left text-xs uppercase tracking-wide text-subtle"><th className="px-5 py-2.5 font-semibold">{tr('Deliverable')}</th><th className="px-3 py-2.5 font-semibold">{tr('Brand')}</th><th className="px-3 py-2.5 font-semibold">{tr('Draft due')}</th><th className="px-3 py-2.5 font-semibold">{tr('Post date')}</th><th className="px-3 py-2.5 font-semibold">{tr('Revisions')}</th><th className="px-3 py-2.5 font-semibold">{tr('Status & actions')}</th></tr></thead>
            <tbody>{rows.map(d => {
              const deal = db.deals.find(x => x.id === d.dealId);
              return <tr key={d.id} className="border-b border-border last:border-0 hover:bg-surface-alt">
                <td className="px-5 py-3"><div className="font-medium">{tr(d.title)}</div><div className="text-xs text-muted">{d.platforms.map(p => tr(p)).join(', ')} · {tr(d.contentType)}</div></td>
                <td className="px-3 py-3 text-muted">{deal?.brandName ?? '—'}</td>
                <td className="px-3 py-3 text-xs">{d.draftDueDate}</td><td className="px-3 py-3 text-xs text-muted">{d.postDate}</td>
                <td className="px-3 py-3 text-xs">{d.revisionsCount}/{d.revisionLimit}{d.needsAttention && <Badge tone="danger">{tr('Attention')}</Badge>}</td>
                <td className="px-3 py-3"><div className="flex items-center gap-2">
                  <Select value={d.status} onChange={e => updateDeliverable(d.id, { status: e.target.value as DeliverableStatus })} className="!h-8 !w-32 !text-xs" aria-label={tr('Status for {title}', { title: d.title })}>
                    {(['to_do', 'in_progress', 'submitted', 'approved', 'posted'] as DeliverableStatus[]).map(s => <option key={s} value={s}>{trStatus(s)}</option>)}
                  </Select>
                  <button onClick={() => nav(`/deals?detail=${d.dealId}`)} className="text-xs text-accent hover:underline">{tr('Open deal')}</button>
                </div></td>
              </tr>;
            })}</tbody>
          </table></div>
        )}
      </Card>
    </div>
  );
}

export function Calendar() {
  const { t: tr, status: trStatus, lang: trLang, pick: pick } = useI18n();
  const { db } = useStore();
  const today = '2026-12-08';
  const soon = addDaysLocal(today, 7);
  const dueToday = db.deliverables.filter(d => d.postDate === today && d.status !== 'posted').length;
  const overdue = db.deliverables.filter(d => d.postDate < today && d.status !== 'posted').length;
  const next7 = db.deliverables.filter(d => d.postDate >= today && d.postDate <= soon && d.status !== 'posted').length;
  const upcoming = [...db.deliverables].filter(d => d.postDate >= today).sort((a, b) => a.postDate.localeCompare(b.postDate)).slice(0, 6);

  // December 2026 grid (month view); cells colored by deadline state.
  const firstWeekday = new Date('2026-12-01T00:00:00Z').getUTCDay();
  const daysInMonth = 31;
  const cells: (number | null)[] = [...Array(firstWeekday).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];
  const eventsByDay = new Map<number, typeof db.deliverables>();
  db.deliverables.forEach(d => { const day = parseInt(d.postDate.slice(8), 10); if (d.postDate.startsWith('2026-12')) eventsByDay.set(day, [...(eventsByDay.get(day) ?? []), d]); });

  const dayTone = (day: number) => {
    const iso = `2026-12-${String(day).padStart(2, '0')}`;
    if (iso === today) return 'ring-2 ring-accent';
    if (iso < today && eventsByDay.has(day)) return 'bg-danger-soft text-danger';
    if (eventsByDay.has(day)) return 'bg-warning-bg text-orange';
    return '';
  };

  return (
    <div className="space-y-5">
      <div><h1 className="text-lg font-semibold">{tr('Calendar')}</h1><p className="mt-0.5 text-xs text-muted">{tr('All your content deadlines in one place.')}</p></div>
      <div className="grid gap-4 lg:grid-cols-[288px_1fr]">
        <div className="space-y-4">
          <Card>
            <p className="text-xs font-semibold uppercase tracking-wide text-subtle">{tr('Today')}</p>
            <p className="mt-1 text-2xl font-semibold">{tr('8 December')}</p>
            <div className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-muted">{tr('Due today')}</span><span className="font-semibold">{dueToday}</span></div>
              <div className="flex justify-between"><span className="text-muted">{tr('Overdue')}</span><span className="font-semibold text-danger">{overdue}</span></div>
              <div className="flex justify-between"><span className="text-muted">{tr('Next 7 days')}</span><span className="font-semibold">{next7}</span></div>
            </div>
            <div className="mt-4 border-t border-border pt-3"><p className="mb-2 text-xs font-semibold uppercase tracking-wide text-subtle">{tr('Upcoming')}</p>
              {upcoming.length === 0 ? <p className="text-xs text-muted">{tr('Nothing upcoming.')}</p> : <ul className="space-y-2">{upcoming.map(d => <li key={d.id} className="flex justify-between gap-2 text-xs"><span className="truncate">{d.title}</span><span className="shrink-0 text-muted">{d.postDate.slice(5)}</span></li>)}</ul>}
            </div>
          </Card>
          <Card><p className="mb-2 text-xs font-semibold uppercase tracking-wide text-subtle">{tr('Legend')}</p>
            <ul className="space-y-1.5 text-xs text-muted">
              <li><span className="mr-2 inline-block h-3 w-3 rounded-sm ring-2 ring-accent" />{tr('Today')}</li>
              <li><span className="mr-2 inline-block h-3 w-3 rounded-sm bg-danger-soft" />{tr('Overdue')}</li>
              <li><span className="mr-2 inline-block h-3 w-3 rounded-sm bg-warning-bg" />{tr('Due soon')}</li>
              <li><span className="mr-2 inline-block h-3 w-3 rounded-sm bg-success-soft" />{tr('Completed')}</li>
            </ul>
          </Card>
        </div>
        <Card>
          <div className="mb-4 flex items-center justify-between"><h2 className="text-base font-semibold">{tr('December 2026')}</h2><div className="flex gap-1"><button aria-label={tr('Previous month')} className="rounded-md p-1.5 text-muted hover:bg-surface-alt"><ChevronLeft className="h-4 w-4" /></button><button aria-label={tr('Next month')} className="rounded-md p-1.5 text-muted hover:bg-surface-alt"><ChevronRight className="h-4 w-4" /></button></div></div>
          <div className="grid grid-cols-7 gap-1 text-center">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => <div key={d} className="pb-2 text-xs font-semibold text-subtle">{d}</div>)}
            {cells.map((day, i) => <div key={i} className={`min-h-16 rounded-md border border-border p-1 text-left ${day ? dayTone(day) : 'bg-surface-alt/30'}`}>
              {day && <><span className="text-xs font-medium">{day}</span>
                {(eventsByDay.get(day) ?? []).slice(0, 2).map(d => <div key={d.id} className="mt-0.5 truncate rounded-sm bg-accent-soft px-1 py-0.5 text-[10px] text-accent" title={d.title}>{d.title}</div>)}
              </>}
            </div>)}
          </div>
        </Card>
      </div>
    </div>
  );
}

function addDaysLocal(iso: string, n: number) { const d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }