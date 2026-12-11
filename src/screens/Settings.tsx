// S24-S28 Settings: My Profile / Business Profile / Payment Methods /
// Preferences / Notifications. BILLED BY live preview + ACH masking.
import { useI18n } from '../i18n';
import React, { useState } from 'react';
import { NavLink, Route, Routes } from 'react-router-dom';
import { User, Building2, CreditCard, SlidersHorizontal, Bell, LogOut, Trash2 } from 'lucide-react';
import { useStore } from '../data/store';
import { Button, Card, Field, Input, Switch, Badge } from '../components/ui';

const TABS = [
  { to: '/settings', label: 'My Profile', icon: User, end: true },
  { to: '/settings/business-profile', label: 'Business Profile', icon: Building2 },
  { to: '/settings/payment-methods', label: 'Payment Methods', icon: CreditCard },
  { to: '/settings/preferences', label: 'Preferences', icon: SlidersHorizontal },
  { to: '/settings/notifications', label: 'Notifications', icon: Bell },
];

export default function SettingsLayout() {
  const { t: tr, status: trStatus, lang: trLang, pick: pick } = useI18n();
  return (
    <div className="space-y-5">
      <div><h1 className="text-lg font-semibold">{tr('Settings')}</h1><p className="mt-0.5 text-xs text-muted">{tr('Manage your account, business details and notifications.')}</p></div>
      <div className="grid gap-4 md:grid-cols-[208px_1fr]">
        <Card className="!p-2">
          <nav aria-label={tr('Settings sections')} className="flex flex-col gap-0.5">
            {TABS.map(t => <NavLink key={t.to} to={t.to} end={t.end} className={({ isActive }) => `flex items-center gap-2 rounded-md px-3 py-2 text-sm ${isActive ? 'bg-accent-soft font-semibold text-accent' : 'text-muted hover:bg-surface-alt'}`}><t.icon className="h-4 w-4" />{tr(t.label)}</NavLink>)}
            <div className="my-2 border-t border-border" />
            <button className="flex items-center gap-2 rounded-md px-3 py-2 text-left text-sm text-muted hover:bg-surface-alt"><LogOut className="h-4 w-4" />{tr('Sign out')}</button>
            <button className="flex items-center gap-2 rounded-md px-3 py-2 text-left text-sm text-danger hover:bg-danger-soft"><Trash2 className="h-4 w-4" />{tr('Delete account')}</button>
          </nav>
        </Card>
        <div className="min-w-0">
          <Routes>
            <Route index element={<MyProfile />} />
            <Route path="business-profile" element={<BusinessProfile />} />
            <Route path="payment-methods" element={<PaymentMethods />} />
            <Route path="preferences" element={<Preferences />} />
            <Route path="notifications" element={<Notifications />} />
          </Routes>
        </div>
      </div>
    </div>
  );
}

function MyProfile() {
  const { t: tr, status: trStatus, lang: trLang, pick: pick } = useI18n();
  return (
    <div className="space-y-4">
      <Card><div className="flex items-center gap-4"><span className="flex h-12 w-12 items-center justify-center rounded-pill bg-info-soft text-base font-bold text-info">MD</span><div className="flex-1"><p className="text-base font-semibold">Maddy Duan</p><p className="text-sm text-muted">maddyduan@gmail.com</p></div><Button variant="secondary" size="sm">{tr('Edit')}</Button></div></Card>
      <Card><h2 className="mb-3 text-sm font-semibold">{tr('Account')}</h2><div className="divide-y divide-border">
        {['Change password', 'Export data', 'Share feedback', 'Help & support'].map(x => <button key={x} className="flex w-full items-center justify-between py-3 text-left text-sm text-text hover:text-accent">{tr(x)}<span className="text-subtle">›</span></button>)}
      </div></Card>
    </div>
  );
}

function BusinessProfile() {
  const { t: tr, status: trStatus, lang: trLang, pick: pick } = useI18n();
  const { db, updateBusinessProfile } = useStore();
  const p = db.businessProfile;
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(p);
  const [logo, setLogo] = useState(false);
  const set = (k: keyof typeof draft, v: string) => setDraft(d => ({ ...d, [k]: v }));
  return (
    <div className="space-y-4">
      <Card>
        <div className="mb-4 flex items-center justify-between"><h2 className="text-sm font-semibold">{tr('Business information')}</h2><Button variant="secondary" size="sm" onClick={() => { if (editing) updateBusinessProfile(draft); setEditing(v => !v); }}>{editing ? 'Save' : 'Edit'}</Button></div>
        <div className="space-y-4">
          <div><p className="mb-2 text-xs text-muted">{tr('Logo')}</p><label className="flex w-fit cursor-pointer items-center gap-2 rounded-md border border-dashed border-border-input px-3 py-3 text-xs text-muted hover:bg-surface-alt">{logo ? 'logo.png uploaded' : 'No logo uploaded'}<input type="file" accept="image/*" className="sr-only" aria-label={tr('Upload logo')} onChange={() => setLogo(true)} /></label></div>
          {editing ? <div className="grid gap-4 sm:grid-cols-2">
            <Field label={tr('Business name')}><Input value={draft.businessName} onChange={e => set('businessName', e.target.value)} /></Field>
            <Field label={tr('Full name')}><Input value={draft.fullName} onChange={e => set('fullName', e.target.value)} /></Field>
            <Field label={tr('Tax ID / VAT number')}><Input value={draft.taxIdVatNumber} onChange={e => set('taxIdVatNumber', e.target.value)} /></Field>
          </div> : <div className="grid gap-4 sm:grid-cols-2">
            <div><p className="text-xs text-muted">{tr('Business name')}</p><p className="text-sm">{p.businessName || <span className="text-subtle">{tr('Not set')}</span>}</p></div>
            <div><p className="text-xs text-muted">{tr('Full name')}</p><p className="text-sm">{p.fullName || 'Not set'}</p></div>
            <div><p className="text-xs text-muted">{tr('Tax ID / VAT number')}</p><p className="text-sm">{p.taxIdVatNumber || 'Not set'}</p></div>
          </div>}
        </div>
      </Card>
      <Card>
        <h2 className="mb-4 text-sm font-semibold">{tr('Contact information')}</h2>
        {editing ? <div className="grid gap-4 sm:grid-cols-2">
          <Field label={tr('Business email')}><Input value={draft.businessEmail} onChange={e => set('businessEmail', e.target.value)} /></Field>
          <Field label={tr('Phone number')}><Input value={draft.phoneNumber} onChange={e => set('phoneNumber', e.target.value)} /></Field>
          <Field label={tr('Website')}><Input value={draft.website} onChange={e => set('website', e.target.value)} /></Field>
        </div> : <div className="grid gap-4 sm:grid-cols-2">
          <div><p className="text-xs text-muted">{tr('Business email')}</p><p className="text-sm">{p.businessEmail || 'Not set'}</p></div>
          <div><p className="text-xs text-muted">{tr('Phone number')}</p><p className="text-sm">{p.phoneNumber || 'Not set'}</p></div>
          <div><p className="text-xs text-muted">{tr('Website')}</p><p className="text-sm">{p.website || 'Not set'}</p></div>
        </div>}
      </Card>
      <Card>
        <h2 className="mb-4 text-sm font-semibold">{tr('Address')}</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {(['country', 'city', 'postalCode', 'streetAddress'] as const).map(k => editing ? (
            <Field key={k} label={{ country: 'Country', city: 'City', postalCode: 'Postal code', streetAddress: 'Street address' }[k]}><Input value={draft[k]} onChange={e => set(k, e.target.value)} /></Field>
          ) : <div key={k}><p className="text-xs text-muted">{{ country: 'Country', city: 'City', postalCode: 'Postal code', streetAddress: 'Street address' }[k]}</p><p className="text-sm">{p[k] || tr('Not set')}</p></div>)}
        </div>
      </Card>
      <Card>
        <h2 className="mb-3 text-sm font-semibold">{tr('How it appears on invoices')}</h2>
        <div className="rounded-md border border-border bg-surface-alt p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-subtle">{tr('Billed by')}</p>
          <p className="mt-1 text-sm font-semibold">{p.businessName || p.fullName || tr('Your name')}</p>
          <p className="text-xs text-muted">{p.streetAddress || tr('Street address')}{p.city && `, ${p.city}`}{p.postalCode && ` ${p.postalCode}`}</p>
          <p className="text-xs text-muted">{p.businessEmail || tr('Email')}{p.phoneNumber && ` · ${p.phoneNumber}`}</p>
          {p.taxIdVatNumber && <p className="mt-1 text-xs text-muted">{tr('Tax ID: {id}', { id: p.taxIdVatNumber })}</p>}
        </div>
      </Card>
    </div>
  );
}

function PaymentMethods() {
  const { t: tr, status: trStatus, lang: trLang, pick: pick } = useI18n();
  const { db, addPaymentMethod, deletePaymentMethod } = useStore();
  const [open, setOpen] = useState(false);
  const [label, setLabel] = useState(''); const [bank, setBank] = useState(''); const [accountType, setAccountType] = useState<'checking' | 'savings'>('checking');
  const [routing, setRouting] = useState(''); const [account, setAccount] = useState('');
  const ok = label.trim() && bank.trim() && /^\d{9}$/.test(routing) && account.length >= 4;
  return (
    <div className="space-y-4">
      <Card>
        <div className="mb-4 flex items-center justify-between"><h2 className="text-sm font-semibold">{tr('Payment methods')}</h2><Button size="sm" onClick={() => setOpen(true)}>{tr('Add payment method')}</Button></div>
        {db.paymentMethods.length === 0 ? <p className="py-6 text-center text-xs text-muted">{tr('No payment methods yet.')}</p> : <ul className="space-y-2">{db.paymentMethods.map(pm => (
          <li key={pm.id} className="flex items-center justify-between rounded-md border border-border px-4 py-3">
            <div><p className="text-sm font-medium">{pm.label} <Badge tone="neutral">{tr('ACH')}</Badge></p><p className="text-xs text-muted">{pm.bankName} · {pm.accountType} · ••••{pm.accountLast4}</p></div>
            <button onClick={() => deletePaymentMethod(pm.id)} className="text-xs text-danger hover:underline">{tr('Remove')}</button>
          </li>
        ))}</ul>}
      </Card>
      {open && (
        <Card><h2 className="mb-4 text-sm font-semibold">{tr('Add payment method')}</h2><div className="grid gap-4 sm:grid-cols-2">
          <Field label={tr('Payment type')}><Input value="US Bank Account" readOnly className="bg-surface-alt" /></Field>
          <Field label={tr('Label')} required><Input value={label} onChange={e => setLabel(e.target.value)} /></Field>
          <Field label={tr('Bank name')} required><Input value={bank} onChange={e => setBank(e.target.value)} /></Field>
          <Field label={tr('Account type')}><select value={accountType} onChange={e => setAccountType(e.target.value as 'checking' | 'savings')} className="h-10 rounded-md border border-border-input bg-surface px-3 text-sm"><option value="checking">{tr('Checking')}</option><option value="savings">{tr('Savings')}</option></select></Field>
          <Field label={tr('Routing number')} required help={tr('9 digits')}><Input value={routing} onChange={e => setRouting(e.target.value)} maxLength={9} inputMode="numeric" /></Field>
          <Field label={tr('Account number')} required help={tr('Will be partially hidden on invoices')}><Input type="password" value={account} onChange={e => setAccount(e.target.value)} inputMode="numeric" /></Field>
        </div><div className="mt-4 flex justify-end gap-2"><Button variant="secondary" onClick={() => setOpen(false)}>{tr('Cancel')}</Button><Button disabled={!ok} onClick={() => { addPaymentMethod({ label: label.trim(), bankName: bank.trim(), accountType, routingNumber: routing, accountLast4: account.slice(-4) }); setOpen(false); }}>{tr('Add method')}</Button></div></Card>
      )}
    </div>
  );
}

function Preferences() {
  const { t: tr, status: trStatus, lang: trLang, pick: pick } = useI18n();
  const { db } = useStore();
  return (
    <Card><h2 className="mb-4 text-sm font-semibold">{tr('Preferences')}</h2>
      <Field label={tr('Default currency')} help={tr('Used for new deals, invoices and dashboard stats.')}><select className="h-10 w-64 rounded-md border border-border-input bg-surface px-3 text-sm" defaultValue="USD"><option>USD</option><option>EUR</option><option>GBP</option><option>HKD</option><option>JPY</option></select></Field>
      <p className="mt-3 text-xs text-subtle">{tr('Current: {status}', { status: tr(db.businessProfile.businessName ? 'Business profile configured' : 'Profile incomplete') })}</p>
    </Card>
  );
}

function Notifications() {
  const { t: tr, status: trStatus, lang: trLang, pick: pick } = useI18n();
  const { db, updateNotificationSettings } = useStore();
  const s = db.notificationSettings;
  const email = [
    ['emailUpcomingDeliverables', 'Upcoming deliverables', 'Get an email 3 days before a deliverable is due.'],
    ['emailOverdueDeliverables', 'Overdue deliverables', 'A daily reminder for each deliverable that passes its due date.'],
    ['emailOverdueInvoices', 'Overdue invoices', 'One email when an invoice becomes 7+ days overdue.'],
    ['emailInvoiceReminders', 'Invoice reminders', 'A reminder on the due date and 7 and 14 days after (weekly or bi-weekly).'],
  ] as const;
  const inapp = [
    ['inappProspects', 'Prospects'], ['inappDeals', 'Deals'], ['inappDeliverables', 'Deliverables'], ['inappInvoices', 'Invoices'],
  ] as const;
  return (
    <div className="space-y-4">
      <Card><h2 className="mb-2 text-sm font-semibold">{tr('Email notifications')}</h2><div className="divide-y divide-border">
        {email.map(([k, label, desc]) => <Switch key={k} label={tr(label)} description={tr(desc)} checked={s[k]} onChange={v => updateNotificationSettings({ [k]: v })} />)}
      </div></Card>
      <Card><h2 className="mb-2 text-sm font-semibold">{tr('In-app notifications')}</h2><div className="divide-y divide-border">
        {inapp.map(([k, label]) => <Switch key={k} label={tr(label)} description={tr('Show {label} updates in the notification centre.', { label: tr(label).toLowerCase() })} checked={s[k]} onChange={v => updateNotificationSettings({ [k]: v })} />)}
      </div></Card>
    </div>
  );
}
