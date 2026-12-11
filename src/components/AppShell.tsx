// App shell — top bar + sidebar, from screenshots (all logged-in screens).
import React, { useState, useEffect } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  ListTodo, Clapperboard, CircleDollarSign, Users,
  Search, Bell, MessageSquare, Menu, X, ChevronDown, Sparkles,
} from 'lucide-react';
import { useStore } from '../data/store';
import { unreadConversationCount } from '../data/conversations';
import { paymentRows, dueNowRows } from '../data/payments';
import { signOut, PUBLIC_DEMO } from '../auth';
import { LanguageSwitcher, useI18n } from '../i18n';
import { Button } from './ui';

// Five top-level modules only. Other screens (deals, scripts, calendar,
// prospects, expenses) stay reachable through in-page links — they are no
// longer first-class destinations in the sidebar.
const NAV_ITEMS = [
  { to: '/dashboard', label: 'Task desk', icon: ListTodo },
  { to: '/messages', label: 'MessagesNav', icon: MessageSquare },
  { to: '/deliverables', label: 'Deliverables', icon: Clapperboard },
  { to: '/payments', label: 'Payments', icon: CircleDollarSign },
  { to: '/clients', label: 'Clients', icon: Users },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const { t: tr, status: trStatus, lang: trLang, pick: pick } = useI18n();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const { db } = useStore();
  const { t } = useI18n();
  const loc = useLocation();
  const nav = useNavigate();

  const unread = db.deliverables.filter(d => d.needsAttention).length + db.invoices.filter(i => i.status === 'overdue').length;
  // Unread chats across onboarded prospects and deals — the same number the
  // Messages centre shows, so the badge and the page can never disagree.
  const unreadChats = unreadConversationCount(db);
  // Money that is late or lands today — the same set the Payments hub opens on.
  const dueNowCount = React.useMemo(() => dueNowRows(paymentRows(db)).length, [db]);

  React.useEffect(() => { setMobileOpen(false); setBellOpen(false); setProfileOpen(false); }, [loc.pathname]);

  return (
    <div className="min-h-screen bg-bg text-text">
      {/* Top bar */}
      <header className="sticky top-0 z-30 flex h-header items-center justify-between border-b border-border bg-surface px-4">
        <div className="flex items-center gap-3">
          <button className="rounded-sm p-1 text-muted md:hidden" onClick={() => setMobileOpen(v => !v)} aria-label={t('Toggle navigation')}>
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
          <button onClick={() => nav('/dashboard')} className="flex items-center gap-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent">
            <svg viewBox="0 0 32 32" className="h-7 w-7" aria-hidden><circle cx="16" cy="16" r="15" fill="var(--accent)" /><path d="M12 8v16" stroke="var(--accent-soft)" strokeWidth="2.5" strokeLinecap="round" /><path d="M16.5 12h6M16.5 20h6" stroke="var(--on-accent)" strokeWidth="2" strokeLinecap="round" /></svg>
            <span className="hidden text-sm font-bold tracking-tight sm:inline">Offstage</span>
          </button>
          <button onClick={() => setSearchOpen(true)}
            className="ml-2 hidden items-center gap-2 rounded-md border border-border bg-surface-alt px-3 py-1.5 text-xs text-subtle hover:border-border-input focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent md:flex">
            <Search className="h-3.5 w-3.5" /> {t('Search')} <kbd className="ml-6 rounded border border-border bg-surface px-1 text-[10px]">⌘K</kbd>
          </button>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <Button size="sm" className="mr-1 whitespace-nowrap" onClick={() => nav('/messages')}>
            <Sparkles className="h-3.5 w-3.5" />
            <span className="sr-only sm:not-sr-only">{tr('Chat & AI')}</span>
            {unreadChats > 0 && (
              <span className="rounded-pill bg-surface px-1.5 py-0.5 text-[10px] font-bold text-accent">
                {unreadChats}<span className="sr-only"> {tr('Unread')}</span>
              </span>
            )}
          </Button>
          <LanguageSwitcher className="mr-1" />
          <button className="hidden rounded-md px-2 py-1.5 text-xs text-muted hover:bg-surface-alt sm:inline-flex" onClick={() => nav('/settings')}><MessageSquare className="mr-1 h-3.5 w-3.5" />{t('Feedback')}</button>
          <div className="relative">
            <button onClick={() => setBellOpen(v => !v)} aria-label={tr('Notifications, {unread} unread', { unread })} className="relative rounded-md p-2 text-muted hover:bg-surface-alt focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent">
              <Bell className="h-4 w-4" />
              {unread > 0 && <span className="absolute right-1 top-1 h-2 w-2 rounded-pill bg-danger" />}
            </button>
            {bellOpen && <NotificationPanel onClose={() => setBellOpen(false)} />}
          </div>
          <div className="relative">
            <button onClick={() => setProfileOpen(v => !v)} aria-label="MD — account menu" className="flex items-center gap-1 rounded-md p-1 hover:bg-surface-alt focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent">
              <span className="flex h-7 w-7 items-center justify-center rounded-pill bg-info-soft text-xs font-bold text-info">MD</span>
              <ChevronDown className="hidden h-3 w-3 text-subtle sm:inline" />
            </button>
            {profileOpen && <ProfileMenu onClose={() => setProfileOpen(false)} />}
          </div>
        </div>
      </header>

      <div className="flex">
        {/* Sidebar */}
        <nav aria-label={tr('Main navigation')} className={`${mobileOpen ? 'block' : 'hidden'} fixed inset-y-header left-0 z-20 w-sidebar border-r border-border bg-surface p-3 md:sticky md:top-header md:block md:h-[calc(100vh-48px)]`}>
          <div className="flex flex-col gap-1">
            {NAV_ITEMS.map(n => (
              <NavLink key={n.to} to={n.to} end={n.to === '/dashboard'}
                className={({ isActive }) => `u-underline flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent ${isActive ? 'bg-accent-soft font-semibold text-accent' : 'text-muted hover:bg-surface-alt hover:text-text'}`}>
                <n.icon className="h-4 w-4" aria-hidden />{t(n.label)}
                {n.to === '/messages' && unreadChats > 0 && (
                  <span className="ml-auto rounded-pill bg-danger px-1.5 py-0.5 text-[10px] font-bold text-on-accent"
                    aria-label={tr('{count} conversations with unread brand messages', { count: unreadChats })}>{unreadChats}</span>
                )}
                {n.to === '/payments' && dueNowCount > 0 && (
                  <span className="ml-auto rounded-pill bg-danger px-1.5 py-0.5 text-[10px] font-bold text-on-accent"
                    aria-label={tr('{count} payments late or due today', { count: dueNowCount })}>{dueNowCount}</span>
                )}
              </NavLink>
            ))}
          </div>
          <div className="mt-6 border-t border-border pt-4">
            <NavLink to="/settings" className={({ isActive }) => `u-underline flex items-center gap-3 rounded-md px-3 py-2 text-sm ${isActive ? 'bg-accent-soft font-semibold text-accent' : 'text-muted hover:bg-surface-alt'}`}>{t('Settings')}</NavLink>
          </div>
        </nav>

        {/* Main content */}
        <main className="min-w-0 flex-1 p-4 md:p-6">
          <div className="mx-auto max-w-content">{children}</div>
        </main>
      </div>

      {searchOpen && <SearchPalette onClose={() => setSearchOpen(false)} />}
    </div>
  );
}

function NotificationPanel({ onClose }: { onClose: () => void }) {
  const { t: tr, status: trStatus, lang: trLang, pick: pick } = useI18n();
  const { db } = useStore();
  const items = [
    ...db.deliverables.filter(d => d.needsAttention).map(d => ({ id: d.id, text: tr('"{title}" needs attention', { title: d.title }), to: '/deliverables' })),
    ...db.invoices.filter(i => i.status === 'overdue').map(i => ({ id: i.id, text: tr('Invoice {number} is overdue', { number: i.invoiceNumber }), to: '/payments' })),
  ];
  return (
    <div role="dialog" aria-label={tr('Notifications')} className="absolute right-0 top-10 z-40 w-80 rounded-lg border border-border bg-surface shadow-pop">
      <div className="flex items-center justify-between border-b border-border p-3"><span className="text-sm font-semibold">{tr('Notifications')}</span><button onClick={onClose} aria-label={tr('Close')}><X className="h-4 w-4 text-muted" /></button></div>
      {items.length === 0 ? <p className="p-4 text-center text-xs text-muted">{tr('You\'re all caught up.')}</p> : (
        <ul className="max-h-80 overflow-y-auto">
          {items.map(it => <li key={it.id}><button onClick={() => { location.hash = it.to; onClose(); }} className="w-full border-b border-border px-3 py-2 text-left text-xs text-text hover:bg-surface-alt">{it.text}</button></li>)}
        </ul>
      )}
    </div>
  );
}

function ProfileMenu({ onClose }: { onClose: () => void }) {
  const { t: tr, status: trStatus, lang: trLang, pick: pick } = useI18n();
  const nav = useNavigate();
  return (
    <div role="menu" className="absolute right-0 top-10 z-40 w-52 rounded-lg border border-border bg-surface p-1 shadow-pop">
      <div className="border-b border-border px-3 py-2"><p className="text-sm font-semibold">Maddy Duan</p><p className="text-xs text-muted">maddyduan@gmail.com</p></div>
      {[['Settings', '/settings'], ['Task desk', '/dashboard']].map(([label, to]) => (
        <button key={to} role="menuitem" onClick={() => { nav(to); onClose(); }} className="w-full rounded-md px-3 py-2 text-left text-sm text-text hover:bg-surface-alt">{tr(label)}</button>
      ))}
      {PUBLIC_DEMO ? (
        <p className="px-3 py-2 text-[11px] leading-relaxed text-muted">{tr('Demo mode — data lives in this browser only.')}</p>
      ) : (
        <button role="menuitem" onClick={() => { signOut(); nav('/login', { replace: true }); onClose(); }} className="w-full rounded-md px-3 py-2 text-left text-sm text-danger hover:bg-danger-soft">{tr('Sign out')}</button>
      )}
    </div>
  );
}

function SearchPalette({ onClose }: { onClose: () => void }) {
  const { t: tr, status: trStatus, lang: trLang, pick: pick } = useI18n();
  const { db } = useStore();
  const [q, setQ] = useState('');
  const nav = useNavigate();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey); return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);
  const groups = [
    { label: 'Deals', items: db.deals.filter(d => d.brandName.toLowerCase().includes(q.toLowerCase())).map(d => ({ id: d.id, text: d.brandName, to: '/deals' })) },
    { label: 'Clients', items: db.clients.filter(c => c.name.toLowerCase().includes(q.toLowerCase()) || c.company.toLowerCase().includes(q.toLowerCase())).map(c => ({ id: c.id, text: `${c.name} · ${c.company}`, to: '/clients' })) },
    { label: 'Payments', items: db.invoices.filter(i => i.invoiceNumber.toLowerCase().includes(q.toLowerCase())).map(i => ({ id: i.id, text: i.invoiceNumber, to: '/payments' })) },
  ].filter(g => g.items.length);
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-overlay-50 p-4 pt-24" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div role="dialog" aria-modal="true" aria-label={tr('Search')} className="w-full max-w-lg overflow-hidden rounded-lg bg-surface shadow-modal">
        <div className="flex items-center gap-2 border-b border-border p-3">
          <Search className="h-4 w-4 text-subtle" />
          <input autoFocus value={q} onChange={e => setQ(e.target.value)} placeholder={tr('Search deals, clients, payments…')} aria-label={tr('Search')} className="flex-1 bg-transparent text-sm outline-none placeholder:text-subtle" />
        </div>
        <div className="max-h-96 overflow-y-auto p-2">
          {groups.length === 0 ? <p className="p-6 text-center text-xs text-muted">{tr('No results found.')}</p> : groups.map(g => (
            <div key={g.label} className="mb-2">
              <p className="px-2 py-1 text-xs font-semibold text-subtle">{tr(g.label)}</p>
              {g.items.map(it => <button key={it.id} onClick={() => { nav(it.to); onClose(); }} className="w-full rounded-md px-2 py-2 text-left text-sm hover:bg-surface-alt">{it.text}</button>)}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
