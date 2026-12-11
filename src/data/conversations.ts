// Conversation index — one entry per thread that can be chatted on in-app.
// HARD RULE: only brands already onboarded to the platform can be messaged,
// so every selector here filters on client.onPlatform.
// Screens (Messages centre, sidebar badge, dashboard widget, Clients entry)
// all read this one module so the counts can never disagree.
import type { DB } from './store';
import type { Message } from './types';

export type ConversationScope = { kind: 'deal'; id: string } | { kind: 'prospect'; id: string };

export interface Conversation {
  /** Stable identity, also the `?scope=` deep-link value: `deal:d1` / `prospect:p1`. */
  key: string;
  scope: ConversationScope;
  brandName: string;
  /** Campaign title for a deal, contact platform for a prospect. */
  subtitle: string;
  clientId?: string;
  /** Deal status or prospect stage, for the row badge. */
  status: string;
  lastMessage?: Message;
  lastAt?: string;
  /** The brand spoke last and the creator has not replied yet. */
  unread: boolean;
  suggestionCount: number;
  messageCount: number;
}

export const scopeKey = (scope: ConversationScope): string => `${scope.kind}:${scope.id}`;

/** Parse a `?scope=` value. Returns null for anything malformed — never throws. */
export function parseScope(raw: string | null | undefined): ConversationScope | null {
  if (!raw) return null;
  const i = raw.indexOf(':');
  if (i <= 0) return null;
  const kind = raw.slice(0, i);
  const id = raw.slice(i + 1);
  if (!id) return null;
  if (kind !== 'deal' && kind !== 'prospect') return null;
  return { kind, id };
}

/** Newest non-system message on a thread, by timestamp rather than array order. */
function lastRealMessage(messages: Message[]): Message | undefined {
  const real = messages.filter(m => m.author !== 'system');
  if (real.length === 0) return undefined;
  return [...real].sort((a, b) => a.createdAt.localeCompare(b.createdAt))[real.length - 1];
}

/** Every chattable thread: non-archived prospects and deals whose brand is onboarded. */
export function conversations(db: DB): Conversation[] {
  const list: Conversation[] = [];

  for (const p of db.prospects) {
    if (p.archived) continue;
    const client = db.clients.find(c => c.id === p.clientId);
    if (!client?.onPlatform) continue;
    const msgs = db.messages.filter(m => m.prospectId === p.id);
    const last = lastRealMessage(msgs);
    list.push({
      key: scopeKey({ kind: 'prospect', id: p.id }),
      scope: { kind: 'prospect', id: p.id },
      brandName: p.brandName,
      subtitle: p.contactPlatform || '',
      clientId: p.clientId,
      status: p.stage,
      lastMessage: last,
      lastAt: last?.createdAt,
      unread: !!last && last.author === 'brand',
      suggestionCount: db.aiSuggestions.filter(s => s.prospectId === p.id).length,
      messageCount: msgs.filter(m => m.author !== 'system').length,
    });
  }

  for (const d of db.deals) {
    const client = db.clients.find(c => c.id === d.clientId);
    if (!client?.onPlatform) continue;
    const msgs = db.messages.filter(m => m.dealId === d.id);
    const last = lastRealMessage(msgs);
    list.push({
      key: scopeKey({ kind: 'deal', id: d.id }),
      scope: { kind: 'deal', id: d.id },
      brandName: d.brandName,
      subtitle: d.campaignTitle || '',
      clientId: d.clientId,
      status: d.status,
      lastMessage: last,
      lastAt: last?.createdAt,
      unread: !!last && last.author === 'brand',
      suggestionCount: db.aiSuggestions.filter(s => s.dealId === d.id).length,
      messageCount: msgs.filter(m => m.author !== 'system').length,
    });
  }

  // Most recent message first; threads with no messages sink to the bottom.
  return list.sort((a, b) => {
    if (a.lastAt && b.lastAt) return b.lastAt.localeCompare(a.lastAt);
    if (a.lastAt) return -1;
    if (b.lastAt) return 1;
    return a.brandName.localeCompare(b.brandName);
  });
}

/** Number of onboarded threads waiting on a creator reply. */
export function unreadConversationCount(db: DB): number {
  return conversations(db).filter(c => c.unread).length;
}

/** Resolve a scope against the live data. Null when the id does not exist. */
export function findConversation(db: DB, scope: ConversationScope | null): Conversation | null {
  if (!scope) return null;
  const key = scopeKey(scope);
  return conversations(db).find(c => c.key === key) ?? null;
}

/**
 * Which thread a client's "Chat & AI" button should open.
 * Order: the thread with the most recent message, then the newest deal,
 * then the newest prospect. Null when the brand has neither.
 */
export function pickClientConversation(db: DB, clientId: string): ConversationScope | null {
  const deals = db.deals.filter(d => d.clientId === clientId);
  const prospects = db.prospects.filter(p => p.clientId === clientId);
  const candidates: { scope: ConversationScope; lastAt?: string }[] = [
    ...deals.map(d => ({
      scope: { kind: 'deal' as const, id: d.id },
      lastAt: lastRealMessage(db.messages.filter(m => m.dealId === d.id))?.createdAt,
    })),
    ...prospects.map(p => ({
      scope: { kind: 'prospect' as const, id: p.id },
      lastAt: lastRealMessage(db.messages.filter(m => m.prospectId === p.id))?.createdAt,
    })),
  ];
  const withMessages = candidates.filter(c => c.lastAt).sort((a, b) => b.lastAt!.localeCompare(a.lastAt!));
  if (withMessages.length > 0) return withMessages[0].scope;
  if (deals.length > 0) return { kind: 'deal', id: deals[0].id };
  if (prospects.length > 0) return { kind: 'prospect', id: prospects[0].id };
  return null;
}

/** Short, locale-neutral stamp for a message row: `12-08 10:31`. */
export function messageStamp(iso: string): string {
  return iso.slice(5, 16).replace('T', ' ');
}
