// S22 Expenses list + S23 New Expense modal. Currency inherits deal currency.
import { useI18n } from '../i18n';
import React, { useState } from 'react';
import { Search, Plus } from 'lucide-react';
import { useStore, money } from '../data/store';
import type { Expense } from '../data/types';
import { Button, Card, Modal, EmptyState, Input, Select, Textarea, Field, FilterTabs } from '../components/ui';

const CATEGORIES = ['Advertising', 'Equipment', 'Production', 'Software', 'Travel', 'Other'];

export default function Expenses() {
  const { t: tr, status: trStatus, lang: trLang, pick: pick } = useI18n();
  const { db, createExpense } = useStore();
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('all');
  const [open, setOpen] = useState(false);
  const total = db.expenses.reduce((s, e) => s + e.amountCents, 0);
  const rows = db.expenses.filter(e => (filter === 'needs_receipt' ? !e.hasReceipt : true) && e.transactionName.toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="text-lg font-semibold">{tr('Expenses')}</h1><p className="mt-0.5 text-xs text-muted">{db.expenses.length} expenses · {money(total)} total</p></div>
        <Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> {tr('Add Expense')}</Button>
      </div>
      <Card className="!p-0">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-4">
          <FilterTabs value={filter} onChange={setFilter} options={[{ value: 'all', label: tr('All deals') }, { value: 'needs_receipt', label: tr('Needs receipt'), count: db.expenses.filter(e => !e.hasReceipt).length }]} />
          <div className="relative w-full max-w-xs pb-3"><Search className="absolute left-3 top-2.5 h-4 w-4 text-subtle" /><Input value={q} onChange={e => setQ(e.target.value)} placeholder={tr('Search expenses…')} className="pl-9" aria-label={tr('Search expenses')} /></div>
        </div>
        {rows.length === 0 ? <EmptyState title={tr('No expenses found')} hint={tr('Track a cost to include it in your reports.')} action={<Button size="sm" onClick={() => setOpen(true)}>{tr('Add expense')}</Button>} /> : (
          <div className="overflow-x-auto"><table className="w-full text-sm">
            <thead><tr className="border-b border-border text-left text-xs uppercase tracking-wide text-subtle"><th className="px-5 py-2.5 font-semibold">{tr('Transaction')}</th><th className="px-3 py-2.5 font-semibold">{tr('Date')}</th><th className="px-3 py-2.5 font-semibold">Deal</th><th className="px-3 py-2.5 font-semibold">{tr('Category')}</th><th className="px-3 py-2.5 font-semibold">{tr('Amount')}</th><th className="px-3 py-2.5 font-semibold">{tr('Receipt')}</th></tr></thead>
            <tbody>{rows.map(e => <tr key={e.id} className="border-b border-border last:border-0 hover:bg-surface-alt">
              <td className="px-5 py-3 font-medium">{e.transactionName}</td><td className="px-3 py-3 text-xs text-muted">{e.date}</td>
              <td className="px-3 py-3 text-xs text-muted">{db.deals.find(d => d.id === e.dealId)?.brandName ?? '—'}</td>
              <td className="px-3 py-3 text-xs">{tr(e.category)}</td><td className="px-3 py-3 font-medium">{money(e.amountCents, e.currency)}</td>
              <td className="px-3 py-3">{e.hasReceipt ? <span className="text-xs text-success">{tr('Attached')}</span> : <span className="text-xs text-orange">{tr('Missing')}</span>}</td>
            </tr>)}</tbody>
          </table></div>
        )}
      </Card>
      {open && <NewExpenseModal onClose={() => setOpen(false)} onCreate={e => { createExpense(e); setOpen(false); }} />}
    </div>
  );
}

function NewExpenseModal({ onClose, onCreate }: { onClose: () => void; onCreate: (e: Omit<Expense, 'id'>) => void }) {
  const { t: tr, status: trStatus, lang: trLang, pick: pick } = useI18n();
  const { db } = useStore();
  const [transactionName, setTransactionName] = useState('');
  const [date, setDate] = useState('2026-12-08');
  const [amount, setAmount] = useState('');
  const [dealId, setDealId] = useState('');
  const [category, setCategory] = useState('Other');
  const [notes, setNotes] = useState('');
  const [hasReceipt, setHasReceipt] = useState(false);
  const deal = db.deals.find(d => d.id === dealId);
  const currency = deal?.currency ?? 'USD';
  const ok = !!transactionName.trim() && parseFloat(amount) > 0;
  return (
    <Modal open onClose={onClose} title={tr('Add expense')} subtitle={tr('Record a cost for reporting')} size="sm" footer={<><Button variant="secondary" onClick={onClose}>{tr('Cancel')}</Button><Button onClick={() => ok && onCreate({ transactionName: transactionName.trim(), date, amountCents: Math.round(parseFloat(amount) * 100), currency, dealId: dealId || undefined, category, notes, hasReceipt })} disabled={!ok}>{tr('Add expense')}</Button></>}>
      <div className="space-y-4">
        <Field label={tr('Transaction name')} required><Input value={transactionName} onChange={e => setTransactionName(e.target.value)} placeholder="e.g. Meta Ads – Q1" /></Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label={tr('Date')}><Input type="date" value={date} onChange={e => setDate(e.target.value)} /></Field>
          <Field label={tr('Amount')} required><Input value={amount} onChange={e => setAmount(e.target.value)} placeholder="0.00" inputMode="decimal" /></Field>
        </div>
        <Field label={tr('Currency')} help={tr('Expenses use the deal\'s currency ({currency}).', { currency })}><Input value={currency} readOnly className="bg-surface-alt" /></Field>
        <Field label={tr('Deal (optional)')}><Select value={dealId} onChange={e => setDealId(e.target.value)}><option value="">{tr('No deal')}</option>{db.deals.map(d => <option key={d.id} value={d.id}>{d.brandName}</option>)}</Select></Field>
        <Field label={tr('Category')}><Select value={category} onChange={e => setCategory(e.target.value)}>{CATEGORIES.map(c => <option key={c}>{tr(c)}</option>)}</Select></Field>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={hasReceipt} onChange={e => setHasReceipt(e.target.checked)} className="accent-accent" /> {tr('Receipt attached')}</label>
        <Field label={tr('Notes')}><Textarea max={5000} value={notes} onChange={e => setNotes(e.target.value)} /></Field>
      </div>
    </Modal>
  );
}
