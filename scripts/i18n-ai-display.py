"""Localize seeded script content and copy/export labels on the AI Scripts screen."""
from pathlib import Path

p = Path(__file__).resolve().parents[1] / 'src' / 'screens' / 'AiScripts.tsx'
s = p.read_text(encoding='utf-8')

s = s.replace(
"""  const selected = db.scripts.find(s => s.id === selectedId) ?? null;
""",
"""  const selected = db.scripts.find(s => s.id === selectedId) ?? null;
  // Seed records are static demo content, so they are localized for display.
  // Newly generated scripts are already written in the active language.
  const localizeVersion = (v: ScriptVersion): ScriptVersion => ({
    ...v,
    title: tr(v.title),
    hooks: v.hooks.map(h => tr(h)),
    body: tr(v.body),
    cta: tr(v.cta),
    hashtags: v.hashtags.map(h => tr(h)),
    shots: v.shots.map(sh => ({
      ...sh,
      visual: tr(sh.visual), dialogue: tr(sh.dialogue),
      caption: tr(sh.caption), bRoll: tr(sh.bRoll),
    })),
  });
  const versions = selected?.versions.map(localizeVersion) ?? [];
""")

s = s.replace("'HOOKS', ...v.hooks.map((h, i) => `${i + 1}. ${h}`), '',", "tr('HOOKS'), ...v.hooks.map((h, i) => `${i + 1}. ${h}`), '',")
s = s.replace("'BODY', v.body, '',", "tr('BODY'), v.body, '',")
s = s.replace("'CTA', v.cta, '',", "tr('CTA'), v.cta, '',")
s = s.replace("'HASHTAGS', v.hashtags.join(' '),", "tr('HASHTAGS'), v.hashtags.join(' '),")
s = s.replace(
    "['Shot\\tTime\\tVisual\\tDialogue\\tCaption\\tB-roll', ...v.shots.map(s => [s.shot, s.timeRange, s.visual, s.dialogue, s.caption, s.bRoll].join('\\t'))].join('\\n')",
    "[[tr('Shot'), tr('Time'), tr('Visual'), tr('Dialogue'), tr('Caption'), tr('B-roll')].join('\\t'), ...v.shots.map(s => [s.shot, s.timeRange, s.visual, s.dialogue, s.caption, s.bRoll].join('\\t'))].join('\\n')"
)
s = s.replace("{s.versions[0]?.title ?? 'Untitled'}", "{tr(s.versions[0]?.title ?? 'Untitled')}")
s = s.replace("{ script: s.versions[0]?.title ?? tr('Untitled') }", "{ script: tr(s.versions[0]?.title ?? 'Untitled') }")
s = s.replace("fullText(selected.versions[0])", "fullText(versions[0])")
s = s.replace("shotTable(selected.versions[0])", "shotTable(versions[0])")
s = s.replace("{copiedKey === 'all' ? 'Copied' : 'Copy all'}", "{copiedKey === 'all' ? tr('Copied') : tr('Copy all')}")
s = s.replace("selected.versions.length > 1", "versions.length > 1")
s = s.replace("selected.versions.map((v, i) =>", "versions.map((v, i) =>")
s = s.replace("selected.versions.map((v, vi) =>", "versions.map((v, vi) =>")
s = s.replace("{copied ? 'Copied' : 'Copy'}", "{copied ? tr('Copied') : tr('Copy')}")

p.write_text(s, encoding='utf-8')
print('AI script display localized')
