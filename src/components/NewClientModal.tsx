// Shared Add Client dialog. The Company field is a searchable combobox over
// brands already onboarded on the platform, with free-text entry for new ones.
// Selecting an onboarded brand copies its billing details automatically, so the
// creator never has to flag whether a brand is on the platform themselves.
import { useI18n } from '../i18n';
import React, { useId, useState } from 'react';
import { useStore } from '../data/store';
import type { Client } from '../data/types';
import { Button, Modal, Input, Textarea, Field, Badge } from './ui';

export function NewClientModal({ onClose, onCreated }: {
  onClose: () => void;
  onCreated?: (client: Client) => void;
}) {
  const { t: tr } = useI18n();
  const { db, createClient } = useStore();
  const listId = useId();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [company, setCompany] = useState('');
  const [role, setRole] = useState('');
  const [billingEmail, setBillingEmail] = useState('');
  const [billingAddress, setBillingAddress] = useState('');
  const [vatTaxId, setVatTaxId] = useState('');
  const [notes, setNotes] = useState('');
  const [onPlatform, setOnPlatform] = useState(false);

  // Only brands with a platform account appear in the Company dropdown.
  const onboarded = db.clients.filter(c => c.onPlatform && c.company.trim());
  const companyOptions = [...new Set(onboarded.map(c => c.company))];

  const changeCompany = (v: string) => {
    setCompany(v);
    const match = v.trim()
      ? onboarded.find(c => c.company.toLowerCase() === v.trim().toLowerCase())
      : undefined;
    if (match) {
      setBillingEmail(match.billingEmail);
      setBillingAddress(match.billingAddress);
      setVatTaxId(match.vatTaxId);
      setOnPlatform(true);
    } else {
      setOnPlatform(false);
    }
  };

  const ok = !!name.trim();
  const submit = () => {
    if (!ok) return;
    const client = createClient({
      name: name.trim(), email, phone, company: company.trim(), role,
      billingEmail, billingAddress, vatTaxId, notes, onPlatform,
    });
    onCreated?.(client);
    onClose();
  };

  return (
    <Modal open onClose={onClose} title={tr('Add client')} subtitle={tr('Contact and billing information')} size="sm"
      footer={<><Button variant="secondary" onClick={onClose}>{tr('Cancel')}</Button><Button onClick={submit} disabled={!ok}>{tr('Add client')}</Button></>}>
      <div className="space-y-5">
        <div>
          <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-subtle">{tr('Contact info')}</h3>
          <div className="grid grid-cols-2 gap-4">
            <Field label={tr('Name')} required><Input value={name} onChange={e => setName(e.target.value)} /></Field>
            <Field label={tr('Email')}><Input type="email" value={email} onChange={e => setEmail(e.target.value)} /></Field>
            <Field label={tr('Phone')}><Input value={phone} onChange={e => setPhone(e.target.value)} /></Field>
            <div>
              <Field label={tr('Company')} help={tr('Search an onboarded brand or type a new company.')}>
                <Input list={listId} value={company} onChange={e => changeCompany(e.target.value)} placeholder={tr('Search or enter a company')} autoComplete="off" />
              </Field>
              <datalist id={listId}>
                {companyOptions.map(c => <option key={c} value={c} />)}
              </datalist>
            </div>
            <Field label={tr('Role')}><Input value={role} onChange={e => setRole(e.target.value)} /></Field>
          </div>
          {company.trim() && (
            <div className="mt-3">
              <Badge tone={onPlatform ? 'success' : 'neutral'}>
                {onPlatform ? tr('Onboarded brand · billing details auto-filled') : tr('New company · enter billing details yourself')}
              </Badge>
            </div>
          )}
        </div>
        <div>
          <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-subtle">{tr('Billing')}</h3>
          <div className="space-y-4">
            <Field label={tr('Billing email')}><Input type="email" value={billingEmail} onChange={e => setBillingEmail(e.target.value)} /></Field>
            <Field label={tr('Billing address')}><Input value={billingAddress} onChange={e => setBillingAddress(e.target.value)} /></Field>
            <Field label={tr('VAT / Tax ID')}><Input value={vatTaxId} onChange={e => setVatTaxId(e.target.value)} /></Field>
          </div>
        </div>
        <Field label={tr('Notes')}><Textarea max={5000} value={notes} onChange={e => setNotes(e.target.value)} /></Field>
      </div>
    </Modal>
  );
}
