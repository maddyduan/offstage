"""Explicit replacements for templates and dynamic values the literal codemod skips."""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1] / 'src'
R = {
  'components/AppShell.tsx': [
    ("aria-label={`Notifications, ${unread} unread`}", "aria-label={tr('Notifications, {unread} unread', { unread })}"),
    ("aria-label={`${unreadDeals} deals with unread brand messages`}", "aria-label={tr('{count} deals with unread brand messages', { count: unreadDeals })}"),
    ("text: `“${d.title}” needs attention`", "text: tr('\"{title}\" needs attention', { title: d.title })"),
    ("text: `Invoice ${i.invoiceNumber} is overdue`", "text: tr('Invoice {number} is overdue', { number: i.invoiceNumber })"),
    ("{label}</button>", "{tr(label)}</button>"),
    ("<p className=\"px-2 py-1 text-xs font-semibold text-subtle\">{g.label}</p>", "<p className=\"px-2 py-1 text-xs font-semibold text-subtle\">{tr(g.label)}</p>"),
  ],
  'screens/Dashboard.tsx': [
    ("{deal?.brandName ?? '—'} · draft due {d.draftDueDate}", "{deal?.brandName ?? '—'} · {tr('draft due {date}', { date: d.draftDueDate })}"),
    ("{db.deals.filter(d => d.clientId === c.id).length} deals", "{tr('{count} deals', { count: db.deals.filter(d => d.clientId === c.id).length })}"),
    (">Add deal</Button>", ">{tr('Add deal')}</Button>"),
  ],
  'screens/Prospects.tsx': [
    ("{p.source}", "{tr(p.source)}"),
    ("{PLATFORMS.map(p => <option key={p}>{p}</option>)}", "{PLATFORMS.map(p => <option key={p}>{tr(p)}</option>)}"),
    ("aria-label={`Archive ${p.brandName}`}", "aria-label={tr('Archive {brand}', { brand: p.brandName })}"),
  ],
  'screens/Deliverables.tsx': [
    ("{d.platforms.join(', ')} · {d.contentType}", "{d.platforms.map(p => tr(p)).join(', ')} · {tr(d.contentType)}"),
    ("aria-label={`Status for ${d.title}`}", "aria-label={tr('Status for {title}', { title: d.title })}"),
  ],
  'screens/Expenses.tsx': [
    ("{e.category}", "{tr(e.category)}"),
    ("{CATEGORIES.map(c => <option key={c}>{c}</option>)}", "{CATEGORIES.map(c => <option key={c}>{tr(c)}</option>)}"),
    ("help={`Expenses use the deal's currency (${currency}).`}", "help={tr('Expenses use the deal\\'s currency ({currency}).', { currency })}"),
  ],
  'screens/Deals.tsx': [
    ("{money(sum.paid, d.currency)} paid", "{tr('{amount} paid', { amount: money(sum.paid, d.currency) })}"),
    ("{posted}/{deliverables.length} posted", "{tr('{posted}/{total} posted', { posted, total: deliverables.length })}"),
    ("{d.platforms.join(', ')} · post {d.postDate}", "{d.platforms.map(p => tr(p)).join(', ')} · {tr('post {date}', { date: d.postDate })}"),
    ("[['Total invoiced', sum.invoiced], ['Paid', sum.paid], ['Unpaid', sum.unpaid], ['Draft', sum.draft]]", "[[tr('Total invoiced'), sum.invoiced], [tr('Paid'), sum.paid], [tr('Unpaid'), sum.unpaid], [tr('Draft'), sum.draft]]"),
    ("{db.invoices.filter(i => i.dealId === id && i.status === 'draft').length} draft", "{tr('{count} draft', { count: db.invoices.filter(i => i.dealId === id && i.status === 'draft').length })}"),
    ("<span aria-hidden>⚠</span><span>Invoice total ({money(sum.invoiced, deal.currency)}) differs from deal total ({money(deal.dealTotalCents, deal.currency)})</span>", "<span aria-hidden>⚠</span><span>{tr('Invoice total ({invoiced}) differs from deal total ({dealTotal})', { invoiced: money(sum.invoiced, deal.currency), dealTotal: money(deal.dealTotalCents, deal.currency) })}</span>"),
  ],
  'screens/Clients.tsx': [
    ("Deal history ({deals.length})", "{tr('Deal history ({count})', { count: deals.length })}"),
    ("<p className=\"mt-1 text-xs text-muted\">Tax ID: {p.taxIdVatNumber}</p>", "<p className=\"mt-1 text-xs text-muted\">{tr('Tax ID: {id}', { id: p.taxIdVatNumber })}</p>"),
  ],
  'screens/Settings.tsx': [
    ("{['Change password', 'Export data', 'Share feedback', 'Help & support'].map(x => <button key={x} className=\"flex w-full items-center justify-between py-3 text-left text-sm text-text hover:text-accent\">{x}<span className=\"text-subtle\">›</span></button>)}", "{['Change password', 'Export data', 'Share feedback', 'Help & support'].map(x => <button key={x} className=\"flex w-full items-center justify-between py-3 text-left text-sm text-text hover:text-accent\">{tr(x)}<span className=\"text-subtle\">›</span></button>)}"),
    ("{p[k] || 'Not set'}", "{p[k] || tr('Not set')}"),
    ("{p.businessName || p.fullName || 'Your name'}", "{p.businessName || p.fullName || tr('Your name')}"),
    ("{p.streetAddress || 'Street address'}", "{p.streetAddress || tr('Street address')}"),
    ("{p.businessEmail || 'Email'}", "{p.businessEmail || tr('Email')}"),
    ("Tax ID: {p.taxIdVatNumber}", "{tr('Tax ID: {id}', { id: p.taxIdVatNumber })}"),
    ("Current: {db.businessProfile.businessName ? 'Business profile configured' : 'Profile incomplete'}", "{tr('Current: {status}', { status: tr(db.businessProfile.businessName ? 'Business profile configured' : 'Profile incomplete') })}"),
    ("label={label} description={desc}", "label={tr(label)} description={tr(desc)}"),
    ("label={label} description={`Show ${label.toLowerCase()} updates in the notification centre.`}", "label={tr(label)} description={tr('Show {label} updates in the notification centre.', { label: tr(label).toLowerCase() })}"),
  ],
  'screens/NewDeal.tsx': [
    ("options={(['not_required', 'not_sent', 'sent', 'signed', 'declined'] as ContractStatus[]).map(s => ({ value: s, label: nice(s) }))}", "options={(['not_required', 'not_sent', 'sent', 'signed', 'declined'] as ContractStatus[]).map(s => ({ value: s, label: trStatus(s) }))}"),
    ("aria-label=\"Remove link\"", "aria-label={tr('Remove link')}"),
    ("aria-label=\"Attach a file\"", "aria-label={tr('Attach a file')}"),
    ("aria-label=\"Remove deliverable\"", "aria-label={tr('Remove deliverable')}"),
    ("ariaLabel={`Platforms for deliverable ${idx + 1}`}", "ariaLabel={tr('Platforms for deliverable {n}', { n: idx + 1 })}"),
    ("ariaLabel={`Content type for deliverable ${idx + 1}`}", "ariaLabel={tr('Content type for deliverable {n}', { n: idx + 1 })}"),
    ("Deliverable {idx + 1}", "{tr('Deliverable {n}', { n: idx + 1 })}"),
    ("options={PLATFORMS}", "options={PLATFORMS.map(p => ({ value: p, label: tr(p) }))}"),
    ("options={CONTENT_TYPES} multi={false}", "options={CONTENT_TYPES.map(c => ({ value: c, label: tr(c) }))} multi={false}"),
  ],
  'screens/Invoices.tsx': [
    ("{db.deals.find(d => d.id === i.dealId)?.brandName ?? 'No deal'}", "{db.deals.find(d => d.id === i.dealId)?.brandName ?? tr('No deal')}"),
    ("{dealId ? db.deals.find(d => d.id === dealId)?.brandName : 'Select a deal'}", "{dealId ? db.deals.find(d => d.id === dealId)?.brandName : tr('Select a deal')}"),
    ("help={`Due date is calculated automatically: ${dueDate}`}", "help={tr('Due date is calculated automatically: {date}', { date: dueDate })}"),
    ("{['due_on_receipt', 'net_7', 'net_15', 'net_30', 'net_60', 'net_90'].map(t => <option key={t} value={t}>{nice(t)}</option>)}", "{['due_on_receipt', 'net_7', 'net_15', 'net_30', 'net_60', 'net_90'].map(t => <option key={t} value={t}>{trStatus(t)}</option>)}"),
    ("aria-label={`Line ${i + 1} description`}", "aria-label={tr('Line {n} description', { n: i + 1 })}"),
    ("aria-label={`Line ${i + 1} quantity`}", "aria-label={tr('Line {n} quantity', { n: i + 1 })}"),
    ("aria-label={`Line ${i + 1} rate`}", "aria-label={tr('Line {n} rate', { n: i + 1 })}"),
    ("aria-label={`Remove line ${i + 1}`}", "aria-label={tr('Remove line {n}', { n: i + 1 })}"),
    ("Tax ({taxRate * 100}%)", "{tr('Tax ({rate}%)', { rate: taxRate * 100 })}"),
    ("aria-label=\"Upload an invoice PDF\"", "aria-label={tr('Upload an invoice PDF')}"),
  ],
  'screens/InvoicePayment.tsx': [
    ("The brand pays on {invoice.paymentTerms.replace(/_/g, ' ').replace('net ', 'net-')}. You can wait for that,\n          or take the money now for a fee.", "{tr('The brand pays on {terms}.', { terms: trStatus(invoice.paymentTerms) })} {tr('You can wait for that, or take the money now for a fee.')}"),
    ("<p className=\"text-xs text-accent\">Fee {money(o.instantFeeCents, invoice.currency)} ({o.feeRate * 100}%)</p>", "<p className=\"text-xs text-accent\">{tr('Fee {amount} ({rate}%)', { amount: money(o.instantFeeCents, invoice.currency), rate: o.feeRate * 100 })}</p>"),
    ("<p className=\"mt-1 text-xs text-subtle\">on {invoice.dueDate}</p>", "<p className=\"mt-1 text-xs text-subtle\">{tr('on {date}', { date: invoice.dueDate })}</p>"),
    ("Request {money(o.instantNetCents, invoice.currency)}", "{tr('Request {amount}', { amount: money(o.instantNetCents, invoice.currency) })}"),
  ],
  'screens/PayLink.tsx': [
    ("<p className=\"mt-0.5 text-xs text-muted\">Due {invoice.dueDate}</p>", "<p className=\"mt-0.5 text-xs text-muted\">{tr('Due {date}', { date: invoice.dueDate })}</p>"),
    ("<Row label={`Tax (${invoice.taxRate * 100}%)`} value={money(t.taxCents, invoice.currency)} />", "<Row label={tr('Tax ({rate}%)', { rate: invoice.taxRate * 100 })} value={money(t.taxCents, invoice.currency)} />"),
    ("<span>Total ({invoice.currency})</span>", "<span>{tr('Total ({currency})', { currency: invoice.currency })}</span>"),
    ("<p className=\"mt-2 text-xs text-muted\">\n                  {money(t.totalCents, invoice.currency)} paid{link.payMethod ? ` by ${labelOf(link.payMethod)}` : ''}.", "<p className=\"mt-2 text-xs text-muted\">\n                  {tr('{amount} paid', { amount: money(t.totalCents, invoice.currency) })}{link.payMethod ? ' ' + tr('paid by {method}.', { method: tr(labelOf(link.payMethod)) }) : ''}"),
    ("{client?.onPlatform\n                    ? ' The creator was paid out immediately.'\n                    : ' The creator is paid on the invoice terms.'}", "{client?.onPlatform\n                    ? ' ' + tr('The creator was paid out immediately.')\n                    : ' ' + tr('The creator is paid on the invoice terms.')}"),
    ("<span className=\"text-[10px] font-normal text-subtle\">{m.hint}</span>", "<span className=\"text-[10px] font-normal text-subtle\">{tr(m.hint)}</span>"),
    ("<Lock className=\"h-4 w-4\" /> Pay {money(outstanding, invoice.currency)}", "<Lock className=\"h-4 w-4\" /> {tr('Pay')} {money(outstanding, invoice.currency)}"),
    ("No account needed. You are paying as {client?.company ?? 'guest'}.", "{tr('No account needed. You are paying as {company}.', { company: client?.company ?? tr('guest') })}"),
    ("This link expired on {link.expiresAt.slice(0, 10)}.", "{tr('This link expired on {date}.', { date: link.expiresAt.slice(0, 10) })}"),
  ],
  'screens/AiScripts.tsx': [
    ("{p.label}</option>", "{tr(p.label)}</option>"),
    ("{g.label}</option>", "{tr(g.label)}</option>"),
    ("{t.label}</option>", "{tr(t.label)}</option>"),
    ("aria-label={`Delete ${s.versions[0]?.title ?? 'script'}`}", "aria-label={tr('Delete {script}', { script: s.versions[0]?.title ?? tr('Untitled') })}"),
    ("{s.versions.length} version{s.versions.length > 1 ? 's' : ''}", "{tr('Version {n}', { n: s.versions.length })}{s.versions.length > 1 ? '' : ''}"),
    ("aria-label={`Copy shot ${s.shot}`}", "aria-label={tr('Copy shot {n}', { n: s.shot })}"),
    ("ariaLabel=\"Duration\"", "ariaLabel={tr('Duration')}"),
    ("options={DURATIONS.map(d => `${d}s`)} value={[`${brief.duration}s`]}", "options={DURATIONS.map(d => ({ value: `${d}s` }))} value={[`${brief.duration}s`]}"),
    ("ariaLabel=\"Script view\"", "ariaLabel={tr('Script view')}"),
    ("options={[{ value: 'copy', label: 'Copy script' }, { value: 'video', label: 'Video script' }]}", "options={[{ value: 'copy', label: tr('Copy script') }, { value: 'video', label: tr('Video script') }]}"),
    ("<Badge key={v.id} tone={i === 0 ? 'accent' : 'neutral'}>Version {i + 1}</Badge>", "<Badge key={v.id} tone={i === 0 ? 'accent' : 'neutral'}>{tr('Version {n}', { n: i + 1 })}</Badge>"),
  ],
}

for rel, pairs in R.items():
    p = ROOT / rel
    s = p.read_text(encoding='utf-8')
    missing = []
    for old, new in pairs:
        if old not in s:
            missing.append(old[:70])
            continue
        s = s.replace(old, new)
    p.write_text(s, encoding='utf-8')
    print(f'{rel}: {len(pairs) - len(missing)} applied, {len(missing)} missing')
    for m in missing:
        print('  MISSING:', m)
