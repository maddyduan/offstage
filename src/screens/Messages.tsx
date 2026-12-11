// Conversation centre — the first-class home of "chat with onboarded brands + AI assistant".
// Left: every chattable thread. Right: the shared ThreadPanel (never duplicated).
// Deep link: /messages?scope=prospect:p1 or /messages?scope=deal:d1.
import { useI18n } from '../i18n';
import React, { useEffect, useMemo, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import { useStore } from '../data/store';
import { conversations, parseScope, scopeKey, messageStamp } from '../data/conversations';
import type { Conversation } from '../data/conversations';
import { ThreadPanel } from './DealMessages';
import { Badge, Button, Card, EmptyState, Avatar, statusTone } from '../components/ui';

export default function Messages() {
  const { t: tr, status: trStatus } = useI18n();
  const { db } = useStore();
  const nav = useNavigate();
  const [params, setParams] = useSearchParams();
  const threadRef = useRef<HTMLDivElement>(null);

  const list = useMemo(() => conversations(db), [db]);
  const rawScope = params.get('scope');
  const hasScope = params.has('scope');
  const wanted = parseScope(rawScope);
  const active: Conversation | null = useMemo(() => {
    if (wanted) {
      const found = list.find(c => c.key === scopeKey(wanted));
      if (found) return found;
    }
    return list[0] ?? null;
  }, [list, wanted]);

  // An unknown, stale or empty ?scope= must never white-screen or linger in the
  // URL: drop it and fall back to the most recent conversation.
  useEffect(() => {
    if (!hasScope) return;
    const parsed = parseScope(rawScope);
    const valid = !!parsed && list.some(c => c.key === scopeKey(parsed));
    if (!valid) setParams({}, { replace: true });
  }, [hasScope, rawScope, list, setParams]);

  const select = (c: Conversation) => {
    setParams({ scope: c.key });
    // Narrow screens stack the list above the thread, so bring the thread into view.
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      requestAnimationFrame(() => threadRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    }
  };

  return (
    <div className="space-y-5">
      <div className="u-enter flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-medium tracking-tight">{tr('Messages')}</h1>
          <p className="mt-0.5 text-xs text-muted">{tr('Chat with onboarded brands, with the AI assistant helping you negotiate.')}</p>
        </div>
        <Button variant="secondary" size="sm" onClick={() => nav('/prospects')}>
          <Sparkles className="h-3.5 w-3.5" /> {tr('Prospects')}
        </Button>
      </div>

      {list.length === 0 ? (
        <Card>
          <EmptyState
            title={tr('No conversations yet')}
            hint={tr('Link a prospect or a deal to an onboarded brand to start chatting here.')}
            action={
              <div className="flex flex-wrap items-center justify-center gap-2">
                <Button size="sm" onClick={() => nav('/prospects')}>{tr('Go to Prospects')}</Button>
                <Button size="sm" variant="secondary" onClick={() => nav('/clients')}>{tr('Go to Clients')}</Button>
              </div>
            }
          />
        </Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
          <nav aria-label={tr('Conversations')} className="flex min-w-0 flex-col gap-2">
            {list.map(c => {
              const selected = active?.key === c.key;
              return (
                <button key={c.key} type="button" onClick={() => select(c)}
                  aria-current={selected ? 'true' : undefined}
                  className={`u-lift flex w-full min-w-0 flex-col gap-1.5 rounded-lg border p-3 text-left transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${selected ? 'border-accent bg-accent-soft' : 'border-border bg-surface hover:bg-surface-alt'}`}>
                  <div className="flex min-w-0 items-center gap-2">
                    <Avatar name={c.brandName} />
                    <span className="min-w-0 flex-1 truncate text-sm font-medium text-text">{c.brandName}</span>
                    {c.unread && (
                      <span className="h-2 w-2 shrink-0 rounded-pill bg-danger" role="img" aria-label={tr('Unread')} />
                    )}
                  </div>
                  <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                    <Badge tone={statusTone(c.status)}>{trStatus(c.status)}</Badge>
                    <Badge tone="neutral">{c.scope.kind === 'deal' ? tr('Deal') : tr('Prospect')}</Badge>
                    {c.suggestionCount > 0 ? (
                      <span className="inline-flex items-center gap-1 text-[11px] text-accent">
                        <Sparkles className="h-3 w-3" aria-hidden />{tr('{count} AI notes', { count: c.suggestionCount })}
                      </span>
                    ) : (
                      // Stored notes are zero, but the assistant is still available
                      // on this thread, so the row must not read as "no AI".
                      <Badge tone="accent"><Sparkles className="mr-1 h-3 w-3" aria-hidden />{tr('AI ready')}</Badge>
                    )}
                  </div>
                  <p className={`truncate text-xs ${selected ? 'text-accent' : 'text-muted'}`}>
                    {c.lastMessage ? c.lastMessage.body : tr('No messages yet.')}
                  </p>
                  <div className="flex min-w-0 items-center justify-between gap-2">
                    <span className={`truncate text-[11px] ${selected ? 'text-accent' : 'text-subtle'}`}>{c.subtitle || '—'}</span>
                    {c.lastAt && <span className={`shrink-0 text-[11px] ${selected ? 'text-accent' : 'text-subtle'}`}>{messageStamp(c.lastAt)}</span>}
                  </div>
                </button>
              );
            })}
          </nav>

          <div ref={threadRef} className="min-w-0 scroll-mt-16">
            {active && <ThreadPanel key={active.key} scope={active.scope} />}
          </div>
        </div>
      )}
    </div>
  );
}
