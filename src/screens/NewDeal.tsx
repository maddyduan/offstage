// S10 New Deal / Edit Deal + S20 Add Deliverable. Recon: brand/client, commercial,
// contract status (5), usage rights (4), exclusivity, references, deliverables.
// The same editor serves /deals/new and /deals/:id/edit so the two never drift.
import { useI18n } from '../i18n';
import React, { useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { Plus, Link2, Paperclip, X } from 'lucide-react';
import { useStore, money } from '../data/store';
import type { ContractStatus, ContentType, Platform, Currency, Deliverable, DeliverableStatus } from '../data/types';
import { Button, Card, Field, Input, Select, Textarea, Segmented, ChipGroup, Switch, EmptyState } from '../components/ui';

const PLATFORMS: Platform[] = ['instagram', 'tiktok', 'youtube', 'youtube_shorts', 'facebook', 'pinterest', 'x_twitter', 'linkedin'];
const CONTENT_TYPES: ContentType[] = ['reel', 'story', 'post', 'carousel', 'photo'];

interface Incoming {
  prospectId?: string;
  brandName?: string;
  clientId?: string;
  notes?: string;
}

interface DraftDeliverable {
  key: string;
  dealDeliverableId?: string;
  revisionsCount?: number;
  status?: DeliverableStatus;
  needsAttention?: boolean;
  platforms: Platform[]; contentType: ContentType; title: string; rateCents: number;
  draftDueDate: string; postDate: string; revisionLimit: number; notes: string;
}
const emptyDeliverable = (): DraftDeliverable => ({ key: Math.random().toString(36).slice(2), platforms: [], contentType: 'reel', title: '', rateCents: 0, draftDueDate: '', postDate: '', revisionLimit: 1, notes: '' });
const fromDeliverable = (d: Deliverable): DraftDeliverable => ({
  key: d.id, dealDeliverableId: d.id, platforms: [...d.platforms],
  contentType: d.contentType, title: d.title, rateCents: d.rateCents,
  draftDueDate: d.draftDueDate, postDate: d.postDate, revisionLimit: d.revisionLimit,
  revisionsCount: d.revisionsCount, status: d.status, needsAttention: d.needsAttention, notes: d.notes,
});

export default function NewDeal() {
  const loc = useLocation();
  const incoming = (loc.state as Incoming | null) ?? undefined;
  return <DealEditor incoming={incoming} />;
}

export function EditDeal() {
  const { id } = useParams<{ id: string }>();
  const nav = useNavigate();
  const { t: tr } = useI18n();
  const { db } = useStore();
  if (!id || !db.deals.some(d => d.id === id)) {
    return (
      <div className="space-y-5">
        <EmptyState title={tr('No deals found')} hint={tr('Try a different filter, or start a new collaboration.')}
          action={<Button onClick={() => nav('/deals')}>{tr('Deals')}</Button>} />
      </div>
    );
  }
  return <DealEditor dealId={id} />;
}

function DealEditor({ dealId, incoming }: { dealId?: string; incoming?: Incoming }) {
  const { t: tr, status: trStatus, lang: trLang, pick: pick } = useI18n();
  const { db, createDeal, updateDeal, updateProspect, createDeliverable, updateDeliverable, deleteDeliverable, linkProspectThreadToDeal } = useStore();
  const nav = useNavigate();
  const deal = dealId ? db.deals.find(d => d.id === dealId) : undefined;
  const existing = dealId ? db.deliverables.filter(d => d.dealId === dealId) : [];

  const [brandName, setBrandName] = useState(() => deal?.brandName ?? incoming?.brandName ?? '');
  const [campaignTitle, setCampaignTitle] = useState(() => deal?.campaignTitle ?? '');
  const [clientId, setClientId] = useState(() => deal?.clientId ?? incoming?.clientId ?? '');
  const [pricingType, setPricingType] = useState<'fixed' | 'per_deliverable'>(() => deal?.pricingType ?? 'per_deliverable');
  const [currency, setCurrency] = useState<Currency>(() => deal?.currency ?? 'USD');
  const [fixedTotal, setFixedTotal] = useState(() => deal?.pricingType === 'fixed' ? String(deal.dealTotalCents / 100) : '');
  const [contractStatus, setContractStatus] = useState<ContractStatus>(() => deal?.contractStatus ?? 'not_required');
  const [exclusivity, setExclusivity] = useState<'none' | 'has'>(() => deal?.exclusivity ?? 'none');
  const [usage, setUsage] = useState(() => deal?.usage ?? { organic: true, paidAds: false, whitelisting: false, fullBuyout: false });
  const [referenceLinks, setReferenceLinks] = useState<string[]>(() => deal?.referenceLinks ?? []);
  const [newLink, setNewLink] = useState('');
  const [notes, setNotes] = useState(() => deal?.notes ?? incoming?.notes ?? '');
  const [deliverables, setDeliverables] = useState<DraftDeliverable[]>(() => existing.length ? existing.map(fromDeliverable) : [emptyDeliverable()]);

  const lineTotal = deliverables.reduce((s, d) => s + d.rateCents, 0);
  const total = pricingType === 'fixed' ? Math.round(parseFloat(fixedTotal || '0') * 100) : lineTotal;
  const canSubmit = brandName.trim() && clientId;

  const submit = () => {
    if (!canSubmit) return;
    const fields = {
      clientId, brandName: brandName.trim(), campaignTitle: campaignTitle.trim(),
      pricingType, currency, dealTotalCents: total, contractStatus, exclusivity, usage,
      referenceLinks, notes,
    };

    if (dealId && deal) {
      // Edit: keep the original status, then sync deliverables so per_deliverable totals stay honest.
      updateDeal(dealId, fields);
      const drafts = deliverables.filter(d => d.dealDeliverableId || (d.platforms.length && d.title.trim()));
      const kept = new Set(drafts.map(d => d.dealDeliverableId).filter(Boolean) as string[]);
      db.deliverables.filter(d => d.dealId === dealId && !kept.has(d.id)).forEach(d => deleteDeliverable(d.id));
      drafts.forEach(d => {
        const payload = {
          dealId, platforms: d.platforms, contentType: d.contentType, title: d.title.trim(),
          rateCents: d.rateCents, currency,
          draftDueDate: d.draftDueDate || '2026-12-15', postDate: d.postDate || '2026-12-20',
          revisionLimit: d.revisionLimit, revisionsCount: d.revisionsCount ?? 0,
          status: (d.status ?? 'to_do') as DeliverableStatus,
          needsAttention: d.needsAttention ?? false, notes: d.notes,
        };
        if (d.dealDeliverableId) updateDeliverable(d.dealDeliverableId, payload);
        else createDeliverable(payload);
      });
    } else {
      // Create: a converted prospect is linked back and closed out as confirmed.
      const prospectId = incoming?.prospectId;
      const created = createDeal({ ...fields, prospectId, status: 'confirmed' });
      deliverables.forEach(d => {
        if (!d.platforms.length || !d.title.trim()) return;
        createDeliverable({
          dealId: created.id, platforms: d.platforms, contentType: d.contentType, title: d.title.trim(),
          rateCents: d.rateCents, currency,
          draftDueDate: d.draftDueDate || '2026-12-15', postDate: d.postDate || '2026-12-20',
          revisionLimit: d.revisionLimit, revisionsCount: 0,
          status: 'to_do', needsAttention: false, notes: d.notes,
        });
      });
      if (prospectId) {
        updateProspect(prospectId, { stage: 'confirmed' });
        // Carry the pre-deal chat and assistant notes onto the new deal so the
        // conversation continues in one thread across the whole project.
        linkProspectThreadToDeal(prospectId, created.id);
      }
    }
    nav('/deals');
  };

  const patchD = (key: string, patch: Partial<DraftDeliverable>) => setDeliverables(ds => ds.map(d => d.key === key ? { ...d, ...patch } : d));

  return (
    <div className="space-y-5 pb-24">
      <div>
        <h1 className="text-lg font-semibold">{tr(dealId ? 'Edit deal' : 'New deal')}</h1>
        <p className="mt-0.5 text-xs text-muted">{tr(dealId ? 'Update the terms of this collaboration.' : 'Record a brand collaboration and its terms.')}</p>
      </div>

      <Card>
        <h2 className="mb-4 text-sm font-semibold">{tr('Brand & client')}</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={tr('Brand name')} required><Input value={brandName} onChange={e => setBrandName(e.target.value)} placeholder="e.g. Northwind" /></Field>
          <Field label={tr('Campaign title')}><Input value={campaignTitle} onChange={e => setCampaignTitle(e.target.value)} placeholder="e.g. Winter launch" /></Field>
          <Field label={tr('Client')} required><Select value={clientId} onChange={e => setClientId(e.target.value)}><option value="">{tr('Select a client')}</option>{db.clients.map(c => <option key={c.id} value={c.id}>{c.name} · {c.company}</option>)}</Select></Field>
        </div>
      </Card>

      <Card>
        <h2 className="mb-4 text-sm font-semibold">{tr('Commercial')}</h2>
        <div className="space-y-4">
          <Field label={tr('Pricing')}><Segmented ariaLabel={tr('Pricing type')} value={pricingType} onChange={setPricingType} options={[{ value: 'fixed', label: tr('Fixed price') }, { value: 'per_deliverable', label: tr('Per deliverable') }]} /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={tr('Currency')}><Select value={currency} onChange={e => setCurrency(e.target.value as Currency)}><option>USD</option><option>EUR</option><option>GBP</option><option>HKD</option><option>JPY</option></Select></Field>
            {pricingType === 'fixed' && <Field label={tr('Deal total')} help={tr('Enter the agreed total amount')}><Input value={fixedTotal} onChange={e => setFixedTotal(e.target.value)} placeholder="0.00" inputMode="decimal" /></Field>}
          </div>
        </div>
      </Card>

      <Card>
        <h2 className="mb-4 text-sm font-semibold">{tr('Contract')}</h2>
        <div className="space-y-4">
          <Field label={tr('Contract status')}><Segmented ariaLabel={tr('Contract status')} value={contractStatus} onChange={v => setContractStatus(v as ContractStatus)} options={(['not_required', 'not_sent', 'sent', 'signed', 'declined'] as ContractStatus[]).map(s => ({ value: s, label: trStatus(s) }))} /></Field>
          <Field label={tr('Exclusivity')}><Segmented ariaLabel={tr('Exclusivity')} value={exclusivity} onChange={setExclusivity} options={[{ value: 'none', label: tr('No exclusivity') }, { value: 'has', label: tr('Has exclusivity') }]} /></Field>
        </div>
      </Card>

      <Card>
        <h2 className="mb-2 text-sm font-semibold">{tr('Usage rights')}</h2>
        <p className="mb-2 text-xs text-muted">{tr('Select the rights included in this deal.')}</p>
        <div className="divide-y divide-border">
          <Switch label={tr('Organic')} description={tr('Post on owned channels with no paid promotion.')} checked={usage.organic} onChange={v => setUsage(u => ({ ...u, organic: v }))} />
          <Switch label={tr('Paid ads')} description={tr('Brand may boost the content as a paid ad.')} checked={usage.paidAds} onChange={v => setUsage(u => ({ ...u, paidAds: v }))} />
          <Switch label={tr('Whitelisting')} description={tr('Brand may run ads through the creator\'s handle.')} checked={usage.whitelisting} onChange={v => setUsage(u => ({ ...u, whitelisting: v }))} />
          <Switch label={tr('Full buyout')} description={tr('Brand takes full ownership of the content.')} checked={usage.fullBuyout} onChange={v => setUsage(u => ({ ...u, fullBuyout: v }))} />
        </div>
      </Card>

      <Card>
        <h2 className="mb-3 text-sm font-semibold">{tr('References & attachments')}</h2>
        <div className="space-y-2">
          {referenceLinks.map((link, i) => <div key={i} className="flex items-center justify-between rounded-md border border-border px-3 py-2 text-xs"><span className="flex items-center gap-2 truncate"><Link2 className="h-3.5 w-3.5 text-subtle" />{link}</span><button onClick={() => setReferenceLinks(ls => ls.filter((_, j) => j !== i))} aria-label={tr('Remove link')} className="text-muted hover:text-danger"><X className="h-3.5 w-3.5" /></button></div>)}
          <div className="flex gap-2"><Input value={newLink} onChange={e => setNewLink(e.target.value)} placeholder={tr('Paste a link')} /><Button variant="secondary" onClick={() => { if (newLink.trim()) { setReferenceLinks(l => [...l, newLink.trim()]); setNewLink(''); } }}><Plus className="h-4 w-4" /> {tr('Add link')}</Button></div>
          <label className="flex cursor-pointer items-center gap-2 rounded-md border border-dashed border-border-input px-3 py-4 text-xs text-muted hover:bg-surface-alt">
            <Paperclip className="h-4 w-4" /> {tr('Attach a file (max 5MB)')}            <input type="file" className="sr-only" aria-label={tr('Attach a file')} />
          </label>
        </div>
      </Card>

      <Card>
        <div className="mb-3 flex items-center justify-between"><h2 className="text-sm font-semibold">{tr('Deliverables')}</h2>{pricingType === 'per_deliverable' && <span className="text-xs text-muted">Total: {money(lineTotal, currency)}</span>}</div>
        <div className="space-y-4">
          {deliverables.map((d, idx) => (
            <div key={d.key} className="rounded-md border border-border p-4">
              <div className="mb-3 flex items-center justify-between"><span className="text-xs font-semibold text-subtle">{tr('Deliverable {n}', { n: idx + 1 })}</span>{deliverables.length > 1 && <button onClick={() => setDeliverables(ds => ds.filter(x => x.key !== d.key))} aria-label={tr('Remove deliverable')} className="text-muted hover:text-danger"><X className="h-4 w-4" /></button>}</div>
              <div className="space-y-4">
                <Field label={tr('Platforms')} required><ChipGroup ariaLabel={tr('Platforms for deliverable {n}', { n: idx + 1 })} options={PLATFORMS.map(p => ({ value: p, label: tr(p) }))} value={d.platforms} onChange={v => patchD(d.key, { platforms: v as Platform[] })} /></Field>
                <Field label={tr('Content type')} required><ChipGroup ariaLabel={tr('Content type for deliverable {n}', { n: idx + 1 })} options={CONTENT_TYPES.map(c => ({ value: c, label: tr(c) }))} multi={false} value={[d.contentType]} onChange={v => patchD(d.key, { contentType: v[0] as ContentType })} /></Field>
                <Field label={tr('Title')} help={tr('Multiple deliverables of the same type can have different titles.')}><Input value={d.title} onChange={e => patchD(d.key, { title: e.target.value })} placeholder="e.g. Product teaser reel" /></Field>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label={tr('Rate')} help={tr('Required for an accurate deal total.')}><Input value={d.rateCents ? d.rateCents / 100 : ''} onChange={e => patchD(d.key, { rateCents: Math.round(parseFloat(e.target.value || '0') * 100) })} placeholder="0.00" inputMode="decimal" /></Field>
                  <Field label={tr('Revision limit')}><Input type="number" min={0} value={d.revisionLimit} onChange={e => patchD(d.key, { revisionLimit: parseInt(e.target.value || '0') })} /></Field>
                  <Field label={tr('Draft due date')}><Input type="date" value={d.draftDueDate} onChange={e => patchD(d.key, { draftDueDate: e.target.value })} /></Field>
                  <Field label={tr('Post date')}><Input type="date" value={d.postDate} onChange={e => patchD(d.key, { postDate: e.target.value })} /></Field>
                </div>
                <Field label={tr('Notes')}><Textarea max={5000} value={d.notes} onChange={e => patchD(d.key, { notes: e.target.value })} placeholder={tr('Anything the creator should know…')} /></Field>
              </div>
            </div>
          ))}
          <Button variant="secondary" onClick={() => setDeliverables(ds => [...ds, emptyDeliverable()])}><Plus className="h-4 w-4" /> {tr('Add deliverable')}</Button>
        </div>
      </Card>

      <Card><Field label={tr('Notes')}><Textarea max={5000} value={notes} onChange={e => setNotes(e.target.value)} placeholder={tr('Internal notes about this deal…')} /></Field></Card>

      <div className="fixed inset-x-0 bottom-0 z-20 flex justify-end gap-2 border-t border-border bg-surface p-4">
        <Button variant="secondary" onClick={() => nav('/deals')}>{tr('Cancel')}</Button>
        <Button onClick={submit} disabled={!canSubmit}>{tr(dealId ? 'Save' : 'Create deal')}</Button>
      </div>
    </div>
  );
}
