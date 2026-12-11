// Root app: auth gate + 30-screen routing. Stub pages for inferred/unbuilt
// screens are honest placeholders, not hidden features.
import React from 'react';
import { HashRouter, Routes, Route, Navigate, Outlet, useLocation } from 'react-router-dom';
import { isAuthenticated, PUBLIC_DEMO } from './auth';
import { StoreProvider } from './data/store';
import { I18nProvider, useI18n } from './i18n';
import { AppShell } from './components/AppShell';
import Dashboard from './screens/Dashboard';
import Messages from './screens/Messages';
import Deals from './screens/Deals';
import NewDeal, { EditDeal } from './screens/NewDeal';
import { NewInvoice } from './screens/Invoices';
import Payments from './screens/Payments';
import Prospects from './screens/Prospects';
import Clients from './screens/Clients';
import { Deliverables, Calendar } from './screens/Deliverables';
import Expenses from './screens/Expenses';
import SettingsLayout from './screens/Settings';
import { Login, Signup, ForgotPassword } from './screens/Auth';
import AiScripts from './screens/AiScripts';
import PayLink from './screens/PayLink';

function Stub({ name }: { name: string }) {
  const { t } = useI18n();
  return <div className="rounded-lg border border-dashed border-border bg-surface p-10 text-center"><h1 className="text-lg font-semibold">{t(name)}</h1><p className="mt-2 text-sm text-muted">{t('This screen is scaffolded but not built yet. See build-log.md.')}</p></div>;
}

function RequireAuth() {
  const loc = useLocation();
  if (!isAuthenticated()) {
    return <Navigate to="/login" replace state={{ from: loc.pathname + loc.search }} />;
  }
  return <AppShell><Outlet /></AppShell>;
}

export default function App() {
  return (
    <HashRouter>
      <I18nProvider>
      <StoreProvider>
        <Routes>
          {/* Public demo build: the workspace is the entry point and the auth
              screens simply forward into it. Set PUBLIC_DEMO=false in src/auth.ts
              to bring the login gate back. */}
          <Route path="/" element={<Navigate to={PUBLIC_DEMO || isAuthenticated() ? '/dashboard' : '/login'} replace />} />
          <Route path="/login" element={PUBLIC_DEMO ? <Navigate to="/dashboard" replace /> : <Login />} />
          <Route path="/signup" element={PUBLIC_DEMO ? <Navigate to="/dashboard" replace /> : <Signup />} />
          <Route path="/forgot-password" element={PUBLIC_DEMO ? <Navigate to="/dashboard" replace /> : <ForgotPassword />} />
          {/* No-login payment link: the payer is a brand, so it sits outside AppShell. */}
          <Route path="/pay/:token" element={<PayLink />} />
          <Route element={<RequireAuth />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/messages" element={<Messages />} />
            <Route path="/prospects" element={<Prospects />} />
            <Route path="/prospects/new" element={<Stub name="New prospect" />} />
            <Route path="/deals" element={<Deals />} />
            <Route path="/deals/new" element={<NewDeal />} />
            <Route path="/deals/:id/edit" element={<EditDeal />} />
            <Route path="/deliverables" element={<Deliverables />} />
            <Route path="/scripts" element={<AiScripts />} />
            <Route path="/calendar" element={<Calendar />} />
            <Route path="/payments" element={<Payments />} />
            {/* The invoice list is now the payments hub; old links still work. */}
            <Route path="/invoices" element={<Navigate to="/payments" replace />} />
            <Route path="/invoices/new" element={<NewInvoice />} />
            <Route path="/clients" element={<Clients />} />
            <Route path="/expenses" element={<Expenses />} />
            <Route path="/settings/*" element={<SettingsLayout />} />
          </Route>
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </StoreProvider>
      </I18nProvider>
    </HashRouter>
  );
}
