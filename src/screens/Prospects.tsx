// S07 Prospects list + S08 New/Edit Prospect modal.
// Every prospect supports three row actions: Edit, change Stage, Delete.
import { useI18n } from '../i18n';
import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Plus, Pencil, Trash2, Sparkles } from 'lucide-react';
import { useStore, getClient } from '../data/store';
import { NewClientModal } from '../components/NewClientModal';
import { ProspectMessages } from './DealMessages';
import type { Prospect, ProspectStage } from '../data/types';
import { Badge, Button, Card, Modal, FilterTabs, EmptyState, Input, Select, Segmented, Textarea, Field, statusTone, Avatar } from '../components/ui';

const STAGES: (ProspectStage | 'all')[] = ['all', 'to_pitch', 'pitched', 'in_conversation', 'negotiating', 'confirmed', 'follow_up'];
const PLATFORMS = ['Instagram', 'TikTok', 'YouTube', 'LinkedIn', 'Email', 'Other'];

export default function Prospects() {
  const { t: tr, status: trStatus, lang: trLang, pick: pick } = useI18n();
  const { db, createProspect, updateProspect, deleteProspect } = useStore();
  const nav = useNavigate();
  const [filter, setFilter] = useState('all');
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Prospect | null>(null);
  const [deleting, setDeleting] = useState<Prospect | null>(null);
  const [chatting, setChatting] = useState<Prospect | null>(null);

  const counts = useMemo(() => Object.fromEntries(STAGES.map(s => [s, s === 'all' ? db.prospects.filter(p => !p.archived).length : db.prospects.filter(p => p.stage === s && !p.archived).length])), [db.prospects]);
  const rows = db.prospects.filter(p => !p.archived && (filter === 'all' || p.stage === filter) && p.brandName.toLowerCase().includes(q.toLowerCase()));

  // Reaching "confirmed" promotes the whole prospect into the New Deal form.
  const dealState = (p: Pick<Prospect, 'id' | 'brandName' | 'clientId' | 'notes'>) => ({
    prospectId: p.id, brandName: p.brandName, clientId: p.clientId, notes: p.notes,
  });
  const changeStage = (p: Prospect, stage: ProspectStage) => {
    if (stage === 'confirmed' && p.stage !== 'confirmed') {
      updateProspect(p.id, { stage: 'confirmed' });
      nav('/deals/new', { state: dealState(p) });
      return;
    }
    updateProspect(p.id, { stage });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="text-lg font-semibold">{tr('Prospects')}</h1><p className="mt-0.5 text-xs text-muted">{tr('Brands you\'re reaching out to, before they become deals.')}</p></div>
        <Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> {tr('New Prospect')}</Button>
      </div>
      <Card className="!p-0">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-4">
          <FilterTabs value={filter} onChange={setFilter} options={STAGES.map(s => ({ value: s, label: s === 'all' ? tr('All') : trStatus(s), count: counts[s] }))} />
          <div className="relative w-full max-w-xs pb-3"><Search className="absolute left-3 top-2.5 h-4 w-4 text-subtle" /><Input value={q} onChange={e => setQ(e.target.value)} placeholder={tr('Search prospects…')} className="pl-9" aria-label={tr('Search prospects')} /></div>
        </div>
        {rows.length === 0 ? <EmptyState title={tr('No prospects yet')} hint={tr('Track a potential brand collaboration here.')} action={<Button size="sm" onClick={() => setOpen(true)}>{tr('Add prospect')}</Button>} /> : (
          <div className="overflow-x-auto"><table className="w-full text-sm">
            <thead><tr className="border-b border-border text-left text-xs uppercase tracking-wide text-subtle"><th className="px-5 py-2.5 font-semibold">{tr('Brand')}</th><th className="px-3 py-2.5 font-semibold">{tr('Source')}</th><th className="px-3 py-2.5 font-semibold">{tr('Platform')}</th><th className="px-3 py-2.5 font-semibold">{tr('Stage')}</th><th className="px-3 py-2.5 font-semibold">{tr('Priority')}</th><th className="px-3 py-2.5 font-semibold">{tr('Follow-up')}</th><th className="px-3 py-2.5 text-right font-semibold">{tr('Actions')}</th></tr></thead>
            <tbody>{rows.map(p => {
              const onboarded = !!getClient(db, p.clientId)?.onPlatform;
              return <tr key={p.id} className="border-b border-border last:border-0 hover:bg-surface-alt">
              <td className="px-5 py-3"><span className="flex items-center gap-2 font-medium"><Avatar name={p.brandName} />{p.brandName}</span></td>
              <td className="px-3 py-3 text-xs text-muted capitalize">{tr(p.source)}</td>
              <td className="px-3 py-3 text-xs text-muted">{p.contactPlatform || '—'}</td>
              <td className="px-3 py-3"><Badge tone={statusTone(p.stage)}>{trStatus(p.stage)}</Badge></td>
              <td className="px-3 py-3"><span className={`text-xs font-semibold ${p.priority === 'high' ? 'text-danger' : p.priority === 'medium' ? 'text-orange' : 'text-muted'}`}>{trStatus(p.priority)}</span></td>
              <td className="px-3 py-3 text-xs text-muted">{p.followUpDate || '—'}</td>
              <td className="px-3 py-3">
                <div className="flex items-center justify-end gap-1">
                  {onboarded ? (
                    <Button size="sm" onClick={() => setChatting(p)}
                      aria-label={tr('Chat & AI — {brand}', { brand: p.brandName })}
                      title={tr('Chat with {brand}', { brand: p.brandName })}>
                      <Sparkles className="h-3.5 w-3.5" /> {tr('Chat & AI')}
                    </Button>
                  ) : (
                    <span title={tr('This brand is not on the platform yet, so in-app chat is unavailable.')}
                      className="inline-flex h-9 cursor-not-allowed items-center rounded-md border border-border bg-surface-alt px-2 text-[11px] text-subtle">
                      {tr('Not onboarded')}
                    </span>
                  )}
                  <button onClick={() => setEditing(p)} aria-label={tr('Edit {brand}', { brand: p.brandName })} title={tr('Edit')}
                    className="rounded-sm p-1.5 text-muted hover:bg-surface-alt hover:text-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"><Pencil className="h-3.5 w-3.5" /></button>
                  <Select value={p.stage} onChange={e => changeStage(p, e.target.value as ProspectStage)}
                    className="h-8 w-auto min-w-[104px] py-0 text-xs" aria-label={tr('Change stage for {brand}', { brand: p.brandName })}>
                    {STAGES.filter(s => s !== 'all').map(s => <option key={s} value={s}>{trStatus(s)}</option>)}
                  </Select>
                  <button onClick={() => setDeleting(p)} aria-label={tr('Delete {brand}', { brand: p.brandName })} title={tr('Delete')}
                    className="rounded-sm p-1.5 text-muted hover:bg-danger-soft hover:text-danger focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
              </td>
            </tr>;
            })}</tbody>
          </table></div>
        )}
      </Card>
      {open && <ProspectModal onClose={() => setOpen(false)} onSave={p => { createProspect(p); setOpen(false); }} onConvert={p => { const created = createProspect(p); setOpen(false); nav('/deals/new', { state: dealState(created) }); }} />}
      {editing && <ProspectModal initial={editing} onClose={() => setEditing(null)} onSave={p => {
        updateProspect(editing.id, p);
        setEditing(null);
        if (p.stage === 'confirmed' && editing.stage !== 'confirmed') nav('/deals/new', { state: dealState({ ...p, id: editing.id }) });
      }} />}
      {chatting && (
        <Modal open onClose={() => setChatting(null)} title={tr('Chat with {brand}', { brand: chatting.brandName })}
          subtitle={tr('Chat now and use the AI assistant to help negotiate — available at every stage for onboarded brands.')} size="md">
          <ProspectMessages prospectId={chatting.id} />
        </Modal>
      )}
      {deleting && (
        <Modal open onClose={() => setDeleting(null)} title={tr('Delete prospect')} size="sm"
          footer={<><Button variant="secondary" onClick={() => setDeleting(null)}>{tr('Cancel')}</Button><Button variant="danger" onClick={() => { deleteProspect(deleting.id); setDeleting(null); }}>{tr('Delete')}</Button></>}>
          <p className="text-sm text-muted">{tr('Delete “{brand}” from your prospects? This cannot be undone.', { brand: deleting.brandName })}</p>
        </Modal>
      )}
    </div>
  );
}

function ProspectModal({ onClose, onSave, onConvert, initial }: {
  onClose: () => void;
  onSave: (p: Omit<Prospect, 'id'>) => void;
  onConvert?: (p: Omit<Prospect, 'id'>) => void;
  initial?: Prospect;
}) {
  const { t: tr, status: trStatus, lang: trLang, pick: pick } = useI18n();
  const { db } = useStore();
  const editing = !!initial;
  const [brandName, setBrandName] = useState(initial?.brandName ?? '');
  const [clientId, setClientId] = useState(initial?.clientId ?? '');
  const [source, setSource] = useState<'inbound' | 'outbound'>(initial?.source ?? 'outbound');
  const [stage, setStage] = useState<ProspectStage>(initial?.stage ?? 'to_pitch');
  const [contactPlatform, setContactPlatform] = useState(initial?.contactPlatform ?? 'Instagram');
  const [priority, setPriority] = useState<'low' | 'medium' | 'high'>(initial?.priority ?? 'medium');
  const [followUpDate, setFollowUpDate] = useState(initial?.followUpDate ?? '');
  const [notes, setNotes] = useState(initial?.notes ?? '');
  const [clientModalOpen, setClientModalOpen] = useState(false);
  const data = { brandName: brandName.trim(), clientId: clientId || undefined, source, stage, contactPlatform, priority, followUpDate: followUpDate || undefined, notes, archived: initial?.archived ?? false };
  const ok = !!brandName.trim();
  return (
    <>
    <Modal open onClose={onClose} title={editing ? tr('Edit prospect') : tr('New prospect')}
      subtitle={editing ? tr('Update the details of this potential brand collaboration') : tr('Log a potential brand collaboration')} size="sm"
      footer={<>
        <Button variant="secondary" onClick={onClose}>{tr('Cancel')}</Button>
        {editing ? (
          <Button onClick={() => ok && onSave(data)} disabled={!ok}>{tr('Save changes')}</Button>
        ) : (
          <>
            <Button variant="secondary" onClick={() => ok && onSave(data)} disabled={!ok}>{tr('Add prospect')}</Button>
            {onConvert && <Button onClick={() => ok && onConvert(data)} disabled={!ok}>{tr('Add & convert to deal')}</Button>}
          </>
        )}
      </>}>
      <div className="space-y-4">
        <Field label={tr('Brand name')} required><Input value={brandName} onChange={e => setBrandName(e.target.value)} placeholder="e.g. Atlas Coffee" /></Field>
        <Field label={tr('Client (optional)')}>
          <Select value={clientId} onChange={e => { if (e.target.value === '__new__') { setClientModalOpen(true); return; } setClientId(e.target.value); }}>
            <option value="">{tr('No client yet')}</option>
            {db.clients.map(c => <option key={c.id} value={c.id}>{c.name} · {c.company}</option>)}
            <option value="__new__">＋ {tr('Create new client')}</option>
          </Select>
        </Field>
        <Field label={tr('Source')}><Segmented ariaLabel={tr('Source')} value={source} onChange={setSource} options={[{ value: 'outbound', label: tr('Outbound') }, { value: 'inbound', label: tr('Inbound') }]} /></Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label={tr('Stage')}><Select value={stage} onChange={e => setStage(e.target.value as ProspectStage)}>{STAGES.filter(s => s !== 'all').map(s => <option key={s} value={s}>{trStatus(s)}</option>)}</Select></Field>
          <Field label={tr('Contact platform')}><Select value={contactPlatform} onChange={e => setContactPlatform(e.target.value)}>{PLATFORMS.map(p => <option key={p}>{tr(p)}</option>)}</Select></Field>
        </div>
        <Field label={tr('Priority')}><Segmented ariaLabel={tr('Priority')} value={priority} onChange={setPriority} options={[{ value: 'low', label: tr('Low') }, { value: 'medium', label: tr('Medium') }, { value: 'high', label: tr('High') }]} /></Field>
        <Field label={tr('Follow-up date')}><Input type="date" value={followUpDate} onChange={e => setFollowUpDate(e.target.value)} /></Field>
        <Field label={tr('Notes')}><Textarea max={5000} value={notes} onChange={e => setNotes(e.target.value)} placeholder={tr('Context about this opportunity…')} /></Field>
      </div>
    </Modal>
    {clientModalOpen && <NewClientModal onClose={() => setClientModalOpen(false)} onCreated={c => setClientId(c.id)} />}
    </>
  );
}
