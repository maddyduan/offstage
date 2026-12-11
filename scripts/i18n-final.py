"""Final visual-QA fixes: object labels, ternaries, and static demo data."""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1] / 'src'
R = {
  'screens/Dashboard.tsx': [
    ("{kpis.map(k => <StatCard key={k.label} {...k} />)}", "{kpis.map(k => <StatCard key={k.label} {...k} label={tr(k.label)} />)}"),
    ("<p className=\"truncate text-sm text-text\">{d.title}</p>", "<p className=\"truncate text-sm text-text\">{tr(d.title)}</p>"),
    ("<span className=\"truncate\">{d.title}</span>", "<span className=\"truncate\">{tr(d.title)}</span>"),
  ],
  'screens/Deliverables.tsx': [
    ("<div className=\"font-medium\">{d.title}</div>", "<div className=\"font-medium\">{tr(d.title)}</div>"),
  ],
  'screens/Deals.tsx': [
    ("{deal.pricingType === 'fixed' ? 'Fixed price' : 'Per deliverable'}", "{tr(deal.pricingType === 'fixed' ? 'Fixed price' : 'Per deliverable')}"),
    ("<p className=\"truncate text-sm\">{d.title}</p>", "<p className=\"truncate text-sm\">{tr(d.title)}</p>"),
  ],
  'screens/AiScripts.tsx': [
    ("{c.label}</option>", "{tr(c.label)}</option>"),
  ],
  'screens/InvoicePayment.tsx': [
    ("{copied ? 'Copied' : 'Copy link'}", "{copied ? tr('Copied') : tr('Copy link')}"),
  ],
  'screens/PayLink.tsx': [
    ("<td className=\"py-2.5\">{li.description}</td>", "<td className=\"py-2.5\">{tr(li.description)}</td>"),
    ("{invoice.clientNotes}</p>", "{tr(invoice.clientNotes)}</p>"),
  ],
  'screens/Invoices.tsx': [
    ("<Input value={l.description}", "<Input value={tr(l.description)}"),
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
    print(f'{rel}: {len(pairs)-len(missing)} applied, {len(missing)} missing')
    for m in missing:
        print('  MISSING:', m)

# Dictionary additions for static demo business content.
i = ROOT / 'i18n.tsx'
s = i.read_text(encoding='utf-8')
start = s.index('const zh: Record<string, string> = {')
end = s.index('\n};', start)
block = r"""
  'Winter collection teaser': '冬季系列预告',
  'Product detail carousel': '产品细节轮播',
  'Autumn gear in the wild': '户外装备实拍',
  'Unboxing walkthrough': '开箱演示',
  'Studio tour story set': '工作室探访快拍',
  'Thank you for the collaboration!': '感谢本次合作！',
  'Active prospects': '进行中的潜在客户', 'Due this week': '本周到期',
  'Open deals': '进行中的合作', 'Expected pipeline': '预计合作金额',
  'Monthly income': '本月收入', 'Monthly expenses': '本月支出',
"""
i.write_text(s[:end] + block + s[end:], encoding='utf-8')
print('final dictionary keys added')
