"""Report English-looking string literals that are not in the zh dictionary."""
from pathlib import Path
import ast
import re

ROOT = Path(__file__).resolve().parents[1] / 'src'
s = (ROOT / 'i18n.tsx').read_text(encoding='utf-8')
start = s.index('const zh: Record<string, string> = {')
end = s.index('\n};', start)
K = r"(?:\"(?:\\.|[^\"\\])*\"|'(?:\\.|[^'\\])*')"
keys = {ast.literal_eval(m.group(1)) for m in re.finditer(r'(' + K + r')\s*:\s*' + K, s[start:end])}
str_re = re.compile(r"'([^'\\]*(?:\\.[^'\\]*)*)'|\"([^\"\\]*(?:\\.[^\"\\]*)*)\"")

skip_substrings = ('className', 'bg-', 'text-', 'px-', 'http', '/', '{', '}', '\t', '·', '→', '⌘', '\n', '.png', '.svg', '@', 'offstage', 'flex ', 'grid ', 'rounded', 'border', 'space-y', 'min-w', 'max-w', 'focus-visible', 'hover:', 'aria-', 'font-', 'text-[')
for f in sorted(list((ROOT / 'screens').glob('*.tsx')) + list((ROOT / 'components').glob('*.tsx'))):
    text = f.read_text(encoding='utf-8')
    candidates = set()
    for m in str_re.finditer(text):
        raw = m.group(1) if m.group(1) is not None else m.group(2)
        try:
            v = ast.literal_eval("'" + raw.replace("'", "\\'") + "'")
        except Exception:
            continue
        if not isinstance(v, str) or not (4 <= len(v) <= 90) or ' ' not in v or v in keys:
            continue
        if any(x in v for x in skip_substrings) or v[0].isdigit() or v.startswith('e.g.'):
            continue
        candidates.add(v)
    if candidates:
        print('##', f.name)
        for c in sorted(candidates):
            print(' ', c)
