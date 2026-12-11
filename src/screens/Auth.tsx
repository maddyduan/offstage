// S03/S04/S05 Auth screens — public, self-written copy.
import { LanguageSwitcher, useI18n } from '../i18n';
import React, { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { signIn } from '../auth';
import { Button, Field, Input } from '../components/ui';

export function Login() {
  const { t: tr, status: trStatus, lang: trLang, pick: pick } = useI18n();
  const nav = useNavigate();
  const loc = useLocation();
  const [email, setEmail] = useState(''); const [password, setPassword] = useState('');
  const ok = email.includes('@') && password.length >= 6;
  return (
    <div className="relative flex min-h-screen items-center justify-center bg-bg p-4">
      <div className="absolute right-4 top-4"><LanguageSwitcher /></div>
      <div className="w-full max-w-sm rounded-lg border border-border bg-surface p-6 shadow-card">
        <div className="mb-6 flex items-center gap-2"><svg viewBox="0 0 32 32" className="h-8 w-8" aria-hidden><circle cx="16" cy="16" r="15" fill="var(--accent)" /><path d="M12 8v16" stroke="var(--accent-soft)" strokeWidth="2.5" strokeLinecap="round" /><path d="M16.5 12h6M16.5 20h6" stroke="var(--on-accent)" strokeWidth="2" strokeLinecap="round" /></svg><span className="text-base font-bold">Offstage</span></div>
        <h1 className="text-lg font-semibold">{tr('Welcome back')}</h1><p className="mb-5 mt-1 text-xs text-muted">{tr('Sign in to your workspace.')}</p>
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (!ok) return; signIn(); nav((loc.state as { from?: string } | null)?.from ?? '/dashboard', { replace: true }); }}>
          <Field label={tr('Email')} required><Input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" /></Field>
          <Field label={tr('Password')} required><Input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder={tr('At least 6 characters')} /></Field>
          <Button type="submit" className="w-full" disabled={!ok}>{tr('Sign in')}</Button>
        </form>
        <p className="mt-3 text-center text-[11px] text-subtle">{tr('Demo — any email and 6+ character password will work.')}</p>
        <div className="mt-4 flex items-center justify-between text-xs"><Link to="/forgot-password" className="text-accent hover:underline">{tr('Forgot password?')}</Link><span className="text-muted">{tr('New here?')} <Link to="/signup" className="text-accent hover:underline">{tr('Create an account')}</Link></span></div>
      </div>
    </div>
  );
}

export function ForgotPassword() {
  const { t: tr, status: trStatus, lang: trLang, pick: pick } = useI18n();
  const [email, setEmail] = useState(''); const [sent, setSent] = useState(false);
  return (
    <div className="relative flex min-h-screen items-center justify-center bg-bg p-4">
      <div className="absolute right-4 top-4"><LanguageSwitcher /></div>
      <div className="w-full max-w-sm rounded-lg border border-border bg-surface p-6 shadow-card">
        <h1 className="text-lg font-semibold">{tr('Reset your password')}</h1><p className="mb-5 mt-1 text-xs text-muted">{tr('We\'ll email you a link to set a new password.')}</p>
        {sent ? <p className="rounded-md bg-success-soft p-3 text-sm text-success-text">{tr('Check your inbox for the reset link.')}</p> : <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (email.includes('@')) setSent(true); }}><Field label={tr('Email')} required><Input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" /></Field><Button type="submit" className="w-full" disabled={!email.includes('@')}>{tr('Send reset link')}</Button></form>}
        <Link to="/login" className="mt-4 block text-center text-xs text-accent hover:underline">{tr('Back to sign in')}</Link>
      </div>
    </div>
  );
}

export function Signup() {
  const { t: tr, status: trStatus, lang: trLang, pick: pick } = useI18n();
  const nav = useNavigate();
  const loc = useLocation();
  const [name, setName] = useState(''); const [email, setEmail] = useState(''); const [password, setPassword] = useState('');
  const ok = name.trim() && email.includes('@') && password.length >= 6;
  return (
    <div className="relative flex min-h-screen items-center justify-center bg-bg p-4">
      <div className="absolute right-4 top-4"><LanguageSwitcher /></div>
      <div className="w-full max-w-sm rounded-lg border border-border bg-surface p-6 shadow-card">
        <div className="mb-6 flex items-center gap-2"><svg viewBox="0 0 32 32" className="h-8 w-8" aria-hidden><circle cx="16" cy="16" r="15" fill="var(--accent)" /><path d="M12 8v16" stroke="var(--accent-soft)" strokeWidth="2.5" strokeLinecap="round" /><path d="M16.5 12h6M16.5 20h6" stroke="var(--on-accent)" strokeWidth="2" strokeLinecap="round" /></svg><span className="text-base font-bold">Offstage</span></div>
        <h1 className="text-lg font-semibold">{tr('Create your account')}</h1><p className="mb-5 mt-1 text-xs text-muted">{tr('Start tracking your brand collaborations.')}</p>
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (!ok) return; signIn(); nav((loc.state as { from?: string } | null)?.from ?? '/dashboard', { replace: true }); }}>
          <Field label={tr('Full name')} required><Input value={name} onChange={e => setName(e.target.value)} /></Field>
          <Field label={tr('Email')} required><Input type="email" value={email} onChange={e => setEmail(e.target.value)} /></Field>
          <Field label={tr('Password')} required help={tr('At least 6 characters')}><Input type="password" value={password} onChange={e => setPassword(e.target.value)} /></Field>
          <Button type="submit" className="w-full" disabled={!ok}>{tr('Create account')}</Button>
        </form>
        <p className="mt-3 text-center text-[11px] text-subtle">{tr('Demo — any email and 6+ character password will work.')}</p>
        <Link to="/login" className="mt-4 block text-center text-xs text-accent hover:underline">{tr('Already have an account? Sign in')}</Link>
      </div>
    </div>
  );
}
