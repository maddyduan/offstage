// Feature 2 — conversation thread with a brand, plus an AI assistant panel.
// HARD RULE: the assistant only ever writes a draft into the composer.
// It never sends. The creator edits and presses Send.
// Shared by the deal thread and the pre-deal prospect thread (onboarded brands).
import { useI18n } from '../i18n';
import React, { useEffect, useRef, useState } from 'react';
import {
  Sparkles, Send, ArrowLeftRight, FileText, Bot, Building2, Handshake,
  Lightbulb, ListChecks, ChevronDown, ChevronUp,
} from 'lucide-react';
import { useStore, money, dealMessages, dealSuggestions, prospectMessages, prospectSuggestions, getClient } from '../data/store';
import type { AiAction, AiSuggestion } from '../data/types';
import { Button, Badge, Textarea, Alert, EmptyState } from '../components/ui';

const ACTIONS: { id: AiAction; label: string; hint: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'brand_analysis', label: 'Brand analysis', hint: 'Size, history, payment behaviour', icon: Building2 },
  { id: 'negotiate', label: 'Negotiate', hint: 'Range plus wording', icon: Handshake },
  { id: 'coach', label: 'What to say', hint: 'Next-message coaching', icon: Lightbulb },
  { id: 'summarise', label: 'Summarise', hint: 'Where the thread stands', icon: ListChecks },
];

type Scope = { kind: 'deal'; id: string } | { kind: 'prospect'; id: string };

/** Demo assistant for an existing deal: reads the deal's own seed data. No model call. */
function buildDealSuggestion(
  action: AiAction,
  dealId: string,
  db: ReturnType<typeof useStore>['db'],
  tr: ReturnType<typeof useI18n>['t'],
  status: ReturnType<typeof useI18n>['status'],
): AiSuggestion {
  const deal = db.deals.find(d => d.id === dealId)!;
  const client = getClient(db, deal.clientId);
  const invoices = db.invoices.filter(i => i.dealId === dealId);
  const overdue = invoices.some(i => i.status === 'overdue');
  const unsigned = deal.contractStatus !== 'signed' && deal.contractStatus !== 'not_required';
  const id = `ai-${Math.random().toString(36).slice(2, 9)}`;
  const now = new Date().toISOString();
  const total = money(deal.dealTotalCents, deal.currency);
  const rights = Object.entries(deal.usage).filter(([, v]) => v)
    .map(([k]) => tr(k === 'paidAds' ? 'Paid ads' : k === 'whitelisting' ? 'Whitelisting' : k === 'fullBuyout' ? 'Full buyout' : 'Organic'))
    .join(', ') || tr('organic only');

  if (action === 'brand_analysis') {
    return {
      id, dealId, action, createdAt: now,
      title: tr('Brand analysis — {brand}', { brand: deal.brandName }),
      lines: [
        tr('Deal total {total}, {pricing}.', { total, pricing: tr(deal.pricingType === 'fixed' ? 'Fixed price' : 'Per deliverable').toLowerCase() }),
        client?.onPlatform
          ? tr('On-platform brand: pays inside the app, so instant payout is available to you.')
          : tr('Not on the platform: you send a payment link and wait for the terms.'),
        overdue ? tr('This brand already has an overdue invoice with you — payment risk is elevated.')
          : tr('No overdue invoices on this deal so far.'),
        unsigned ? tr('Contract is not signed yet. Get it signed before the next deliverable.') : tr('Contract is signed.'),
        tr('Usage rights: {rights}.', { rights }),
      ],
    };
  }
  if (action === 'negotiate') {
    const base = deal.dealTotalCents;
    const low = Math.round(base * 1.15);
    const high = Math.round(base * 1.3);
    return {
      id, dealId, action, createdAt: now,
      title: tr('Suggested range — {brand}', { brand: deal.brandName }),
      lines: [
        tr('Current deal total: {total}.', { total }),
        deal.usage.paidAds || deal.usage.whitelisting || deal.usage.fullBuyout
          ? tr('Paid usage rights are already in scope — price them as a licence, not a discount.')
          : tr('Organic only. Any paid-ads request is a new billable item.'),
        tr('Suggested range: {low} – {high}.', { low: money(low, deal.currency), high: money(high, deal.currency) }),
        overdue ? tr('An invoice is overdue. Consider tying the next deliverable to payment.') : tr('Payment history is clean, so you have room to hold your rate.'),
      ],
      draft: tr('Happy to help with that. For the extra scope I would price it at {low}, which covers the additional work. I can update the quote now if that works for you.', { low: money(low, deal.currency) }),
      rangeLowCents: low, rangeHighCents: high,
    };
  }
  if (action === 'coach') {
    return {
      id, dealId, action, createdAt: now, title: tr('What to say next'),
      lines: [
        overdue ? tr('Money is already late. Lead with a firm date, not an apology.') : tr('No payment pressure on this thread — you can negotiate on scope.'),
        unsigned ? tr('The contract is unsigned. Ask for the signature in the same message.') : tr('Contract is in place, so keep the conversation on scope and dates.'),
        tr('Answer the easy request first, then price anything new as a separate line.'),
      ],
      draft: overdue
        ? tr('Thanks for the patience — I will have it over by Thursday. Could we also settle the outstanding invoice so I can keep things moving?')
        : tr('That works for me. I will send the updated quote so we are aligned on scope and timing.'),
    };
  }
  return {
    id, dealId, action, createdAt: now, title: tr('Conversation summary'),
    lines: [
      tr('{count} messages exchanged on {brand}.', { count: dealMessages(db, dealId).filter(m => m.author !== 'system').length, brand: deal.brandName }),
      tr('Deal total {total}, status {status}.', { total, status: status(deal.status) }),
      overdue ? tr('Open item: an invoice is overdue.') : tr('Open item: confirm scope and dates.'),
      unsigned ? tr('Open item: contract not signed.') : tr('Contract signed.'),
    ],
  };
}

/** Demo assistant for a pre-deal prospect. No quote exists yet, so negotiation
 *  advice is strategy + wording only — it never invents money figures. */
function buildProspectSuggestion(
  action: AiAction,
  prospectId: string,
  db: ReturnType<typeof useStore>['db'],
  tr: ReturnType<typeof useI18n>['t'],
  status: ReturnType<typeof useI18n>['status'],
): AiSuggestion {
  const p = db.prospects.find(x => x.id === prospectId)!;
  const client = getClient(db, p.clientId);
  const id = `ai-${Math.random().toString(36).slice(2, 9)}`;
  const now = new Date().toISOString();
  const count = prospectMessages(db, prospectId).filter(m => m.author !== 'system').length;

  if (action === 'brand_analysis') {
    return {
      id, prospectId, action, createdAt: now,
      title: tr('Prospect analysis — {brand}', { brand: p.brandName }),
      lines: [
        tr('Stage: {stage}. Priority: {priority}.', { stage: status(p.stage), priority: status(p.priority) }),
        tr('Source: {source}. Contact via {platform}.', { source: tr(p.source), platform: p.contactPlatform }),
        client?.onPlatform
          ? tr('Onboarded brand: you can chat here and pay in-app once the deal is created.')
          : tr('Not on the platform: no in-app chat is available at this stage.'),
        p.followUpDate ? tr('Follow-up on {date}.', { date: p.followUpDate }) : tr('No follow-up date set.'),
        p.notes ? tr('Your note: {notes}', { notes: p.notes }) : tr('No notes recorded yet.'),
      ],
    };
  }
  if (action === 'negotiate') {
    return {
      id, prospectId, action, createdAt: now,
      title: tr('Negotiation prep — {brand}', { brand: p.brandName }),
      lines: [
        tr('No quote yet — this brand is still at prospect stage.'),
        tr('Confirm deliverables, platforms and usage rights before naming a price.'),
        tr('Agree scope in writing, then move to a deal to lock the rate.'),
        client?.onPlatform ? tr('Onboarded brand: payment and instant payout unlock once the deal is created.') : tr('Payment terms can be discussed after the deal is created.'),
        p.priority === 'high' ? tr('High priority: reply promptly and keep momentum.') : tr('Keep the tone collaborative and gather requirements first.'),
      ],
      draft: tr('Great to hear from you. Before I send a quote, could you confirm the deliverables you need and the platforms you plan to use? I will put together a scoped proposal and we can lock the rate once we move to a deal.'),
    };
  }
  if (action === 'coach') {
    return {
      id, prospectId, action, createdAt: now, title: tr('What to say next'),
      lines: [
        p.stage === 'to_pitch' ? tr('This is a fresh lead — establish fit and requirements before talking price.') : tr('You are in conversation — answer questions, then steer toward agreed scope.'),
        p.followUpDate ? tr('There is a follow-up date on {date}; reference it to justify reaching out.', { date: p.followUpDate }) : tr('Set a follow-up date so the conversation does not stall.'),
        tr('Ask one clear question at the end so the brand has something concrete to reply to.'),
      ],
      draft: tr('Thanks for the interest! To point you in the right direction, what deliverables and platforms do you have in mind for this campaign?'),
    };
  }
  return {
    id, prospectId, action, createdAt: now, title: tr('Conversation summary'),
    lines: [
      tr('{count} messages exchanged with {brand}.', { count, brand: p.brandName }),
      tr('Stage: {stage}. Priority: {priority}.', { stage: status(p.stage), priority: status(p.priority) }),
      p.notes ? tr('Your note: {notes}', { notes: p.notes }) : tr('Open item: confirm scope and next steps.'),
    ],
  };
}

/**
 * One conversation thread plus the AI assistant.
 * HARD RULE: the assistant only ever fills the composer. Sending is a
 * separate, explicit click on Send.
 */
export function ThreadPanel({ scope }: { scope: Scope }) {
  const { t: tr, status: trStatus } = useI18n();
  const { db, sendMessage } = useStore();
  const [draft, setDraft] = useState('');
  const [as, setAs] = useState<'creator' | 'brand'>('creator');
  const [suggestions, setSuggestions] = useState<AiSuggestion[]>(() =>
    scope.kind === 'deal' ? dealSuggestions(db, scope.id) : prospectSuggestions(db, scope.id));
  const [activeId, setActiveId] = useState<string | null>(null);
  const [aiFromDraft, setAiFromDraft] = useState(false);
  const [aiOpen, setAiOpen] = useState(true);
  const listRef = useRef<HTMLDivElement>(null);
  // Guards the bootstrap effect so the auto-generated coaching note is created
  // at most once per scope, no matter how often the store re-renders.
  const bootstrapped = useRef<string | null>(null);

  const deal = scope.kind === 'deal' ? db.deals.find(d => d.id === scope.id) : undefined;
  const prospect = scope.kind === 'prospect' ? db.prospects.find(p => p.id === scope.id) : undefined;
  const exists = !!deal || !!prospect;
  const client = getClient(db, deal?.clientId ?? prospect?.clientId);
  // Only brands already on the platform can be messaged in-app. Everyone else
  // gets a read-only thread: history stays visible, composer and AI actions do not.
  const canChat = client?.onPlatform === true;

  // Entering a conversation always shows AI value on the first screen: reuse an
  // existing coaching note if there is one, otherwise generate it once.
  useEffect(() => {
    const key = `${scope.kind}:${scope.id}`;
    if (bootstrapped.current === key) return;
    bootstrapped.current = key;
    setDraft('');
    setAiFromDraft(false);
    setAs('creator');
    const hasEntity = scope.kind === 'deal'
      ? db.deals.some(d => d.id === scope.id)
      : db.prospects.some(p => p.id === scope.id);
    if (!hasEntity) { setSuggestions([]); setActiveId(null); return; }
    const existing = scope.kind === 'deal' ? dealSuggestions(db, scope.id) : prospectSuggestions(db, scope.id);
    // Read-only thread: never generate, only surface what is already stored.
    if (!canChat) { setSuggestions(existing); setActiveId(existing[0]?.id ?? null); return; }
    const coach = existing.find(s => s.action === 'coach');
    if (coach) { setSuggestions(existing); setActiveId(coach.id); return; }
    const made = scope.kind === 'deal'
      ? buildDealSuggestion('coach', scope.id, db, tr, trStatus)
      : buildProspectSuggestion('coach', scope.id, db, tr, trStatus);
    setSuggestions([made, ...existing]);
    setActiveId(made.id);
  }, [scope.kind, scope.id, db, tr, trStatus, canChat]);

  if (!exists) {
    return (
      <EmptyState
        title={tr('This conversation is no longer available')}
        hint={tr('It may have been deleted. Pick another conversation.')}
      />
    );
  }

  const peerName = deal?.brandName ?? prospect?.brandName ?? '';
  const currency = deal?.currency ?? 'USD';
  const messages = scope.kind === 'deal' ? dealMessages(db, scope.id) : prospectMessages(db, scope.id);
  // Seeded suggestions are static demo research notes, so they can be localized
  // safely. Chat messages are user content and stay in their original language.
  const localized = suggestions.map(s => ({
    ...s,
    title: tr(s.title),
    lines: s.lines.map(l => tr(l)),
    draft: s.draft ? tr(s.draft) : undefined,
  }));
  const active = localized.find(s => s.id === activeId) ?? null;

  const ask = (action: AiAction) => {
    if (!canChat) return;
    const s = scope.kind === 'deal'
      ? buildDealSuggestion(action, scope.id, db, tr, trStatus)
      : buildProspectSuggestion(action, scope.id, db, tr, trStatus);
    setSuggestions(prev => [s, ...prev]);
    setActiveId(s.id);
  };

  const send = () => {
    const body = draft.trim();
    if (!body) return;
    sendMessage({
      ...(scope.kind === 'deal' ? { dealId: scope.id } : { prospectId: scope.id }),
      author: as,
      authorName: as === 'creator' ? db.businessProfile.fullName : (client?.name ?? peerName),
      body, fromAiDraft: aiFromDraft,
    });
    setDraft('');
    setAiFromDraft(false);
    requestAnimationFrame(() => { if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight; });
  };

  const adopt = (text: string) => {
    // Fills the composer only. Nothing is sent until the creator presses Send.
    setDraft(text);
    setAiFromDraft(true);
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
      {/* Thread — sits under the assistant on narrow screens */}
      <div className="order-2 flex min-w-0 flex-col rounded-lg border border-border bg-surface lg:order-1">
        <div ref={listRef} className="max-h-80 min-h-[240px] flex-1 space-y-3 overflow-y-auto p-4">
          {messages.length === 0 ? (
            <p className="py-10 text-center text-xs text-muted">{tr('No messages on this thread yet.')}</p>
          ) : messages.map(m => (
            m.author === 'system' ? (
              <p key={m.id} className="text-center text-[11px] text-subtle">— {tr(m.body)} —</p>
            ) : (
              <div key={m.id} className={`flex flex-col ${m.author === 'creator' ? 'items-end' : 'items-start'}`}>
                <div className="mb-1 flex items-center gap-1.5">
                  <span className="text-[11px] font-medium text-subtle">{tr(m.authorName)}</span>
                  <span className="text-[10px] text-subtle">{m.createdAt.slice(11, 16)}</span>
                  {m.fromAiDraft && <Badge tone="info">{tr('from AI draft')}</Badge>}
                </div>
                <div className={`max-w-[80%] break-words rounded-lg px-3 py-2 text-sm ${m.author === 'creator' ? 'bg-accent text-on-accent' : 'border border-border bg-surface-alt text-text'}`}>
                  {m.body}
                </div>
                {m.attachmentName && (
                  <span className="mt-1 inline-flex items-center gap-1 text-[11px] text-subtle"><FileText className="h-3 w-3" />{m.attachmentName}</span>
                )}
              </div>
            )
          ))}
        </div>

        {canChat ? (
          <div className="border-t border-border p-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <button onClick={() => setAs(a => a === 'creator' ? 'brand' : 'creator')}
                className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-[11px] text-muted hover:bg-surface-alt"
                title={tr('Demo only: switch which side you are typing as.')}>
                <ArrowLeftRight className="h-3 w-3" />
                {tr('Typing as')} {as === 'creator' ? tr('you') : peerName}
              </button>
              {aiFromDraft && <Badge tone="info">{tr('AI draft — not sent')}</Badge>}
            </div>
            <Textarea max={2000} rows={3} value={draft} onChange={e => { setDraft(e.target.value); setAiFromDraft(false); }}
              onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); send(); } }}
              placeholder={tr('Reply as {who}…', { who: as === 'creator' ? tr('yourself') : peerName })} />
            <div className="mt-2 flex items-center justify-between">
              <span className="text-[11px] text-subtle">{tr('⌘/Ctrl + Enter to send')}</span>
              <Button size="sm" onClick={send} disabled={!draft.trim()}><Send className="h-3.5 w-3.5" /> {tr('Send')}</Button>
            </div>
          </div>
        ) : (
          <div className="border-t border-border p-3">
            <Alert tone="warn">
              {tr('This brand is not on the platform yet, so in-app chat is unavailable. Once the brand joins, you can chat here and use the AI assistant.')}
            </Alert>
          </div>
        )}
      </div>

      {/* Assistant — the primary visual of the panel */}
      <aside className="order-1 flex min-w-0 flex-col overflow-hidden rounded-lg border border-accent-border bg-surface lg:order-2">
        <div className="flex items-start gap-2 border-b border-accent-border bg-accent-soft p-3">
          <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-pill bg-surface text-accent">
            <Bot className="h-4 w-4" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <h3 className="text-sm font-medium text-accent">{tr('AI assistant')}</h3>
            <p className="mt-0.5 text-[11px] text-accent">{tr('Analyse the brand, prepare your negotiation and draft the next message.')}</p>
          </div>
          <button type="button" onClick={() => setAiOpen(v => !v)} aria-expanded={aiOpen}
            aria-label={aiOpen ? tr('Hide assistant') : tr('Show assistant')}
            className="rounded-sm p-1 text-accent hover:bg-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent lg:hidden">
            {aiOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>
        </div>

        <div className={`${aiOpen ? 'flex' : 'hidden'} flex-1 flex-col gap-3 p-3 lg:flex`}>
          <div className="grid grid-cols-2 gap-2">
            {ACTIONS.map(a => (
              <button key={a.id} type="button" onClick={() => ask(a.id)}
                disabled={!canChat} aria-disabled={!canChat || undefined}
                title={canChat ? undefined : tr('AI actions are unavailable until this brand is on the platform.')}
                className="u-lift rounded-md border border-accent-border bg-surface p-2.5 text-left transition-colors hover:border-accent hover:bg-accent-soft focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-accent-border disabled:hover:bg-surface">
                <a.icon className="h-4 w-4 text-accent" aria-hidden />
                <span className="mt-1.5 block text-xs font-semibold text-text">{tr(a.label)}</span>
                <span className="mt-0.5 block text-[11px] text-muted">{tr(a.hint)}</span>
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto">
            {!active ? (
              <p className="rounded-md border border-dashed border-border px-3 py-6 text-center text-[11px] text-muted">
                {tr('Pick an action above and the assistant will analyse or draft for you.')}
              </p>
            ) : (
              <div className="space-y-2 rounded-md border border-border bg-surface-alt p-3">
                <p className="text-xs font-semibold text-text">{active.title}</p>
                {active.rangeLowCents !== undefined && active.rangeHighCents !== undefined && (
                  <p className="rounded-md bg-accent-soft px-2 py-1.5 text-xs font-semibold text-accent">
                    {money(active.rangeLowCents, currency)} – {money(active.rangeHighCents, currency)}
                  </p>
                )}
                <ul className="space-y-1.5 text-[11px] text-muted">
                  {active.lines.map((l, i) => <li key={i} className="flex gap-1.5"><span aria-hidden>·</span><span>{l}</span></li>)}
                </ul>
                {active.draft && (
                  <div className="mt-2 rounded-md border border-dashed border-border bg-surface p-2">
                    <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-subtle">{tr('Draft — not sent')}</p>
                    <p className="text-[11px] text-text">{active.draft}</p>
                    {canChat && (
                      <Button size="sm" variant="secondary" className="mt-2 w-full" onClick={() => adopt(active.draft!)}>
                        <Sparkles className="h-3 w-3" /> {tr('Put in composer')}
                      </Button>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          <Alert tone="warn">{tr('The assistant only drafts. Nothing is sent until you press Send.')}</Alert>
        </div>
      </aside>
    </div>
  );
}

export function DealMessages({ dealId }: { dealId: string }) {
  return <ThreadPanel scope={{ kind: 'deal', id: dealId }} />;
}

export function ProspectMessages({ prospectId }: { prospectId: string }) {
  return <ThreadPanel scope={{ kind: 'prospect', id: prospectId }} />;
}
