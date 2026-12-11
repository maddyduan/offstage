// Deliverables — a first-class module organised by project.
// Each project (deal) shows its deliverables and the AI scripts written for it.
// The calendar stays exported for the /calendar deep link from the task desk.
import { useI18n } from '../i18n';
import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search, ChevronLeft, ChevronRight, ExternalLink, Sparkles,
  FileText, Layers3, MessageSquare, ChevronDown, ChevronUp,
} from 'lucide-react';
import { useStore } from '../data/store';
import type { DeliverableStatus, Deal } from '../data/types';
import { Badge, Button, Card, FilterTabs, EmptyState, Input, Select, statusTone, Avatar } from '../components/ui';

const STATUSES: (DeliverableStatus | 'attention' | 'all')[] = ['all', 'to_do', 'in_progress', 'submitted', 'approved', 'posted', 'attention'];

export function Deliverables() {
  const { t: tr, status: trStatus } = useI18n();
  const { db, updateDeliverable } = useStore();
  const nav = useNavigate();
  const [filter, setFilter] = useState('all');
  const [q, setQ] = useState('');
  const [openProjects, setOpenProjects] = useState<Record<string, boolean>>({});

  const match = (d: { title: string; needsAttention: boolean; status: DeliverableStatus }) =>
    (filter === 'all' || (filter === 'attention' ? d.needsAttention : d.status === filter)) &&
    d.title.toLowerCase().includes(q.toLowerCase());

  const counts = useMemo(() => Object.fromEntries(STATUSES.map(s => [s,
    s === 'all' ? db.deliverables.length
      : s === 'attention' ? db.deliverables.filter(d => d.needsAttention).length
      : db.deliverables.filter(d => d.status === s).length,
  ])), [db.deliverables]);

  // Group by deal. A project stays visible when it has a matching deliverable
  // or a script whose title matches — scripts belong to their project.
  const projects = useMemo(() => db.deals.map(deal => {
    const deliverables = db.deliverables.filter(d => d.dealId === deal.id && match(d));
    const scripts = db.scripts.filter(s => s.dealId === deal.id);
    return { deal, deliverables, scripts };
  }).filter(p => p.deliverables.length > 0 || p.scripts.length > 0), [db.deals, db.deliverables, db.scripts, filter, q]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold">{tr('Deliverables')}</h1>
          <p className="mt-0.5 text-xs text-muted">{tr('Every project, its content and the scripts written for it.')}</p>
        </div>
        <Button onClick={() => nav('/deals/new')}><ExternalLink className="h-4 w-4" /> {tr('Add via deal')}</Button>
      </div>

      <Card className="!p-0">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-4">
          <FilterTabs value={filter} onChange={setFilter}
            options={STATUSES.map(s => ({ value: s, label: s === 'all' ? tr('All') : s === 'attention' ? tr('Needs attention') : trStatus(s), count: counts[s] }))} />
          <div className="relative w-full max-w-xs pb-3">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-subtle" />
            <Input value={q} onChange={e => setQ(e.target.value)} placeholder={tr('Search deliverables…')} className="pl-9" aria-label={tr('Search deliverables')} />
          </div>
        </div>
      </Card>

      {projects.length === 0 ? (
        <EmptyState title={tr('No deliverables found')} hint={tr('Try a different filter or add a deliverable to a deal.')} />
      ) : (
        <div className="space-y-4">
          {projects.map(({ deal, deliverables, scripts }) => {
            const open = openProjects[deal.id] ?? true;
            const posted = db.deliverables.filter(d => d.dealId === deal.id && d.status === 'posted').length;
            const total = db.deliverables.filter(d => d.dealId === deal.id).length;
            return (
              <Card key={deal.id} className="!p-0">
                {/* Project header */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-3">
                  <button onClick={() => setOpenProjects(p => ({ ...p, [deal.id]: !open }))}
                    className="flex min-w-0 items-center gap-3 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent">
                    <Avatar name={deal.brandName} />
                    <span className="min-w-0">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="truncate text-sm font-medium text-text">{deal.brandName}</span>
                        <Badge tone={statusTone(deal.status)}>{trStatus(deal.status)}</Badge>
                      </span>
                      <span className="mt-0.5 block truncate text-xs text-muted">{deal.campaignTitle} · {tr('{posted} of {total} delivered', { posted, total })}</span>
                    </span>
                    {open ? <ChevronUp className="h-4 w-4 shrink-0 text-subtle" /> : <ChevronDown className="h-4 w-4 shrink-0 text-subtle" />}
                  </button>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button size="sm" variant="secondary" onClick={() => nav(`/deals?detail=${deal.id}`)}>
                      <Layers3 className="h-3.5 w-3.5" /> {tr('Open project')}
                    </Button>
                    <Button size="sm" variant="secondary" onClick={() => nav(`/messages?scope=deal:${deal.id}`)}>
                      <MessageSquare className="h-3.5 w-3.5" /> {tr('Chat & AI')}
                    </Button>
                    <Button size="sm" onClick={() => nav(`/scripts?deal=${deal.id}`)}>
                      <Sparkles className="h-3.5 w-3.5" /> {tr('New script')}
                    </Button>
                  </div>
                </div>

                {open && (
                  <div className="divide-y divide-border">
                    {/* Deliverables under this project */}
                    {deliverables.length > 0 ? (
                      <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                          <thead><tr className="border-b border-border text-left text-xs uppercase tracking-wide text-subtle">
                            <th className="px-5 py-2.5 font-semibold">{tr('Deliverable')}</th>
                            <th className="px-3 py-2.5 font-semibold">{tr('Draft due')}</th>
                            <th className="px-3 py-2.5 font-semibold">{tr('Post date')}</th>
                            <th className="px-3 py-2.5 font-semibold">{tr('Revisions')}</th>
                            <th className="px-3 py-2.5 font-semibold">{tr('Status & actions')}</th>
                          </tr></thead>
                          <tbody>{deliverables.map(d => (
                            <tr key={d.id} className="border-b border-border last:border-0 hover:bg-surface-alt">
                              <td className="px-5 py-3">
                                <div className="font-medium">{tr(d.title)}</div>
                                <div className="text-xs text-muted">{d.platforms.map(p => tr(p)).join(', ')} · {tr(d.contentType)}</div>
                              </td>
                              <td className="px-3 py-3 text-xs">{d.draftDueDate}</td>
                              <td className="px-3 py-3 text-xs text-muted">{d.postDate}</td>
                              <td className="px-3 py-3 text-xs">{d.revisionsCount}/{d.revisionLimit}{d.needsAttention && <Badge tone="danger">{tr('Attention')}</Badge>}</td>
                              <td className="px-3 py-3">
                                <Select value={d.status} onChange={e => updateDeliverable(d.id, { status: e.target.value as DeliverableStatus })}
                                  className="!h-8 !w-32 !text-xs" aria-label={tr('Status for {title}', { title: d.title })}>
                                  {(['to_do', 'in_progress', 'submitted', 'approved', 'posted'] as DeliverableStatus[]).map(s => <option key={s} value={s}>{trStatus(s)}</option>)}
                                </Select>
                              </td>
                            </tr>
                          ))}</tbody>
                        </table>
                      </div>
                    ) : (
                      <p className="px-5 py-3 text-xs text-muted">{tr('No deliverables match this filter.')}</p>
                    )}

                    {/* Scripts under this project */}
                    <div className="px-5 py-3">
                      <div className="mb-2 flex items-center gap-2">
                        <Sparkles className="h-3.5 w-3.5 text-accent" aria-hidden />
                        <h3 className="text-xs font-semibold uppercase tracking-wide text-subtle">{tr('AI scripts for this project')}</h3>
                        <span className="text-xs text-muted">({scripts.length})</span>
                      </div>
                      {scripts.length === 0 ? (
                        <p className="text-xs text-muted">{tr('No scripts yet for this project.')} <button onClick={() => nav(`/scripts?deal=${deal.id}`)} className="u-underline text-accent">{tr('Write one')}</button></p>
                      ) : (
                        <ul className="space-y-1.5">
                          {scripts.map(s => {
                            const title = tr(s.versions[0]?.title ?? 'Untitled');
                            return (
                              <li key={s.id}>
                                <button onClick={() => nav(`/scripts?deal=${deal.id}&script=${s.id}`)}
                                  className="flex w-full items-center gap-2 rounded-md border border-border px-3 py-2 text-left transition-colors hover:bg-surface-alt focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent">
                                  <FileText className="h-3.5 w-3.5 shrink-0 text-subtle" aria-hidden />
                                  <span className="min-w-0 flex-1 truncate text-xs text-text">{title}</span>
                                  <Badge tone="neutral">{tr('Version {n}', { n: s.versions.length })}</Badge>
                                  <span className="shrink-0 text-[10px] text-subtle">{s.createdAt.slice(0, 10)}</span>
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </div>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}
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
            <p className="mt-1 text-2xl font-semibold">8 December</p>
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
