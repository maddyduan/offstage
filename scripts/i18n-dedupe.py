"""Remove duplicate key/value pairs from the zh dictionary, keeping the first."""
from pathlib import Path
import ast
import re

p = Path(__file__).resolve().parents[1] / 'src' / 'i18n.tsx'
s = p.read_text(encoding='utf-8')
start = s.index('const zh: Record<string, string> = {')
end = s.index('\n};', start) + 3
block = s[start:end]

K = r"(?:\"(?:\\.|[^\"\\])*\"|'(?:\\.|[^'\\])*')"
pair_re = re.compile(r"(" + K + r")\s*:\s*(" + K + r")\s*,?")
seen = set()
removed = 0

def repl(m):
    global removed
    key = ast.literal_eval(m.group(1))
    if key in seen:
        removed += 1
        return ''
    seen.add(key)
    return m.group(0)

block = pair_re.sub(repl, block)
p.write_text(s[:start] + block + s[end:], encoding='utf-8')
print(f'unique keys: {len(seen)}, removed: {removed}')
