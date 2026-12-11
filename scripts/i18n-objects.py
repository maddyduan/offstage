"""Translate option-label objects that the JSX-literal codemod cannot see."""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1] / 'src' / 'screens'
R = {
  'Deals.tsx': [
    ("label: s === 'all' ? 'All' : trStatus(s)", "label: s === 'all' ? tr('All') : trStatus(s)"),
    ("label: 'Overview'", "label: tr('Overview')"),
    ("label: 'Messages'", "label: tr('Messages')"),
  ],
  'Prospects.tsx': [
    ("label: s === 'all' ? 'All' : trStatus(s)", "label: s === 'all' ? tr('All') : trStatus(s)"),
    ("label: 'Outbound'", "label: tr('Outbound')"),
    ("label: 'Inbound'", "label: tr('Inbound')"),
    ("label: 'Low'", "label: tr('Low')"),
    ("label: 'Medium'", "label: tr('Medium')"),
    ("label: 'High'", "label: tr('High')"),
  ],
  'Deliverables.tsx': [
    ("label: s === 'all' ? 'All' : s === 'attention' ? 'Needs attention' : trStatus(s)", "label: s === 'all' ? tr('All') : s === 'attention' ? tr('Needs attention') : trStatus(s)"),
  ],
  'Invoices.tsx': [
    ("label: s === 'all' ? 'All' : trStatus(s)", "label: s === 'all' ? tr('All') : trStatus(s)"),
    ("label: 'Build invoice'", "label: tr('Build invoice')"),
    ("label: 'Upload existing'", "label: tr('Upload existing')"),
  ],
  'Expenses.tsx': [
    ("label: 'All deals'", "label: tr('All deals')"),
    ("label: 'Needs receipt'", "label: tr('Needs receipt')"),
  ],
  'NewDeal.tsx': [
    ("label: 'Fixed price'", "label: tr('Fixed price')"),
    ("label: 'Per deliverable'", "label: tr('Per deliverable')"),
    ("label: 'No exclusivity'", "label: tr('No exclusivity')"),
    ("label: 'Has exclusivity'", "label: tr('Has exclusivity')"),
  ],
  'Settings.tsx': [
    ("{t.label}</NavLink>", "{tr(t.label)}</NavLink>"),
  ],
  'PayLink.tsx': [
    ("{m.label}\n                        <span", "{tr(m.label)}\n                        <span"),
  ],
}

for fname, pairs in R.items():
    p = ROOT / fname
    s = p.read_text(encoding='utf-8')
    missing = []
    for old, new in pairs:
        if old not in s:
            missing.append(old[:60])
            continue
        s = s.replace(old, new)
    p.write_text(s, encoding='utf-8')
    print(f'{fname}: {len(pairs)-len(missing)} applied, {len(missing)} missing')
    for m in missing:
        print('  MISSING:', m)

# Add dictionary keys that were missing from the initial pass.
i = Path(__file__).resolve().parents[1] / 'src' / 'i18n.tsx'
s = i.read_text(encoding='utf-8')
start = s.index('const zh: Record<string, string> = {')
end = s.index('\n};', start)
block = r"""
  'Unpaid invoices': '待收款发票', 'Top clients': '主要客户',
  'No deals found': '未找到合作', 'Remove deliverable': '移除交付内容',
  'Add a client to start storing billing details.': '添加客户以保存账单信息。',
  'No exclusivity': '无排他', 'Has exclusivity': '有排他',
  'All deals': '全部合作', 'Needs receipt': '缺少收据',
  'Build invoice': '在线创建', 'Upload existing': '上传已有发票',
  'Outbound': '主动开发', 'Inbound': '主动上门',
  'Low': '低', 'Medium': '中', 'High': '高',
  'Overview': '概览', 'Messages': '沟通', 'All': '全部',
  'Card': '银行卡', 'ACH': 'ACH', 'Apple Pay': 'Apple Pay',
  'Visa, Mastercard, Amex': 'Visa / Mastercard / Amex',
  'US bank transfer': '美国银行转账', 'Instant': '即时',
"""
i.write_text(s[:end] + block + s[end:], encoding='utf-8')
print('dictionary keys added')
