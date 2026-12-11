"""One-shot deterministic codemod that wires literal UI copy into the i18n layer.

It only replaces strings already present in src/i18n.tsx's zh dictionary, so
product data, user content and untranslated copy are left untouched.
"""
from pathlib import Path
import ast
import html
import re

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'src'
I18N = SRC / 'i18n.tsx'
text_i18n = I18N.read_text(encoding='utf-8')

# Collect every key in the zh dictionary (several entries share one line).
keys = set()
dict_start = text_i18n.index('const zh: Record<string, string> = {')
dict_end = text_i18n.index('\n};', dict_start)
KEY = r"(?:\"(?:\\.|[^\"\\])*\"|'(?:\\.|[^'\\])*')"
VALUE = KEY
for m in re.finditer(r"(" + KEY + r")\s*:\s*" + VALUE, text_i18n[dict_start:dict_end]):
    keys.add(ast.literal_eval(m.group(1)))

FILES = sorted((SRC / 'screens').glob('*.tsx')) + [SRC / 'components' / 'ui.tsx', SRC / 'components' / 'AppShell.tsx']

def norm(s: str) -> str:
    return ' '.join(html.unescape(s).split())

def jsx_string(s: str) -> str:
    return "'" + s.replace('\\', '\\\\').replace("'", "\\'") + "'"

# JSX text nodes: only plain text with no braces/tags. Whitespace is preserved
# around the replacement so inline layout stays intact.
text_re = re.compile(r'(>)([ \t]*)([^<>{}]*?)([ \t]*)(<)')
attr_re = re.compile(r'\b(label|title|placeholder|aria-label|subtitle|help|hint|action|ariaLabel|description)="([^"]*)"')

for path in FILES:
    src = path.read_text(encoding='utf-8')

    # Import the hook once. i18n.tsx itself is not processed.
    if "from '../i18n'" not in src:
        first_import = re.search(r'^import ', src, re.M)
        if first_import:
            src = src[:first_import.start()] + "import { useI18n } from '../i18n';\n" + src[first_import.start():]

    # Give every PascalCase component a hook. A fresh alias avoids shadowing any
    # existing local `t` / `status` variable. React hooks are legal because all
    # matched functions are components (lowercase helper functions are skipped).
    lines = src.splitlines(keepends=True)
    hook_line = "  const { t: tr, status: trStatus, lang: trLang, pick: pick } = useI18n();\n"
    out_lines, pending, inserted = [], False, 0
    for idx, line in enumerate(lines):
        out_lines.append(line)
        if re.match(r'^\s*(?:export\s+)?(?:default\s+)?function\s+[A-Z]', line):
            pending = True
        if pending and re.search(r'\)\s*\{\s*$', line):
            already = idx + 1 < len(lines) and lines[idx + 1].strip() == hook_line.strip()
            if not already:
                out_lines.append(hook_line)
                inserted += 1
            pending = False
    src = ''.join(out_lines)

    # Static JSX text -> tr('English source')
    def repl_text(m):
        raw = norm(m.group(3))
        if raw in keys:
            return m.group(1) + m.group(2) + '{tr(' + jsx_string(raw) + ')}' + m.group(4) + m.group(5)
        return m.group(0)
    src = text_re.sub(repl_text, src)

    # Static UI attributes -> tr('English source')
    def repl_attr(m):
        raw = norm(m.group(2))
        if raw in keys:
            return m.group(1) + '={tr(' + jsx_string(raw) + ')}'
        return m.group(0)
    src = attr_re.sub(repl_attr, src)

    # Domain status labels go through the locale-aware status helper.
    src = re.sub(r'(?<!function )niceStatus\(', 'trStatus(', src)

    path.write_text(src, encoding='utf-8')
    print(f'{path.name}: hooks={inserted}')

print(f'dictionary keys: {len(keys)}')
