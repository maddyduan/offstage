// Feature 1 — AI script generation (demo).
// Output comes from a local template built off the brief. No model is called.
import { useI18n } from '../i18n';
import type { Language } from '../i18n';
import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Sparkles, Copy, Check, Trash2, RotateCw } from 'lucide-react';
import { useStore, money } from '../data/store';
import type {
  ScriptBrief, ScriptRecord, ScriptVersion, ScriptGoal, ScriptTone,
  ScriptDuration, Platform, ContentType, StoryboardShot,
} from '../data/types';
import { Button, Card, Input, Select, Textarea, Field, Segmented, EmptyState, Badge, ChipGroup } from '../components/ui';

const PLATFORMS: { value: Platform; label: string }[] = [
  { value: 'instagram', label: 'Instagram' }, { value: 'tiktok', label: 'TikTok' },
  { value: 'youtube', label: 'YouTube' }, { value: 'youtube_shorts', label: 'YouTube Shorts' },
  { value: 'facebook', label: 'Facebook' }, { value: 'pinterest', label: 'Pinterest' },
  { value: 'x_twitter', label: 'X' }, { value: 'linkedin', label: 'LinkedIn' },
];
const CONTENT_TYPES: { value: ContentType; label: string }[] = [
  { value: 'reel', label: 'Reel' }, { value: 'story', label: 'Story' },
  { value: 'post', label: 'Post' }, { value: 'carousel', label: 'Carousel' },
  { value: 'photo', label: 'Photo' },
];
const GOALS: { value: ScriptGoal; label: string }[] = [
  { value: 'awareness', label: 'Awareness' }, { value: 'conversion', label: 'Conversion' },
  { value: 'unboxing', label: 'Unboxing' }, { value: 'review', label: 'Review' },
];
const TONES: { value: ScriptTone; label: string }[] = [
  { value: 'professional', label: 'Professional' }, { value: 'friendly', label: 'Friendly' },
  { value: 'playful', label: 'Playful' }, { value: 'urgent', label: 'Urgent' },
];
const DURATIONS: ScriptDuration[] = [15, 30, 60, 90];

const emptyBrief = (): ScriptBrief => ({
  platform: 'instagram', contentType: 'reel', duration: 30, goal: 'awareness', tone: 'friendly',
  sellingPoints: '', bannedWords: '', referenceLinks: '',
});

/** Demo generator: shapes a template by brief. Deterministic, no model call. */
function generate(
  brief: ScriptBrief,
  brandName: string,
  n: number,
  lang: Language,
  tr: ReturnType<typeof useI18n>['t'],
): ScriptVersion {
  const points = brief.sellingPoints.split('\n').map(s => s.trim()).filter(Boolean);
  const zh = lang === 'zh';
  const p1 = points[0] ?? (zh ? '核心卖点' : 'the main feature');
  const p2 = points[1] ?? (zh ? '关键细节' : 'the detail that matters');
  const p3 = points[2] ?? (zh ? '为什么值得选' : 'the reason it works');
  const platformLabel = PLATFORMS.find(p => p.value === brief.platform)?.label ?? brief.platform;
  const banned = brief.bannedWords.split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
  const clean = (s: string) => banned.reduce((acc, w) => acc.replace(new RegExp(w, 'gi'), '••'), s);

  const hookSets: Record<ScriptGoal, string[]> = zh ? {
    awareness: [`几乎没人认真讲过「${p1}」。`, `为什么大家最近都在聊 ${brandName}？`, `我先替你试了 ${brandName}，结果有点意外。`],
    conversion: [`如果你正需要「${p1}」，先别划走。`, `这是我用下来真正有效的一个。`, `${brandName} 解决了我困扰很久的问题。`],
    unboxing: [`盒子里到底有什么？一次看全。`, `开箱 ${brandName} — 不剪辑、不加配乐。`, `拆开那一刻，我就明白价格为什么这样定。`],
    review: [`用了两周，说说 ${brandName} 的真实感受。`, `${brandName} 哪里做得好，哪里还差一点。`, `自费购买，不吹不黑。`],
  } : {
    awareness: [`Nobody talks about ${p1.toLowerCase()}.`, `Three reasons ${brandName} keeps coming up.`, `I tried ${brandName} so you can see it first.`],
    conversion: [`If you need ${p1.toLowerCase()}, stop scrolling.`, `This is the one thing that actually worked.`, `${brandName} fixed the problem I had for a year.`],
    unboxing: [`Here is what is actually in the box.`, `Unboxing ${brandName} — no edits, no music.`, `I opened it and immediately understood the price.`],
    review: [`Honest take on ${brandName} after two weeks.`, `What ${brandName} gets right, and what it does not.`, `I paid for this. Here is the review.`],
  };
  const hooks = (hookSets[brief.goal] ?? hookSets.awareness).map(clean);
  const d = brief.duration;
  const seg = (a: number, b: number) => `0:${String(a).padStart(2, '0')}–0:${String(b).padStart(2, '0')}`;
  const body = zh ? [
    `[${seg(0, 3)}] 正对镜头抛开场：「${hooks[n % hooks.length]}」`,
    `[${seg(3, Math.round(d * 0.33))}] 展示产品，讲第一个卖点：「${p1}。」`,
    `[${seg(Math.round(d * 0.33), Math.round(d * 0.66))}] 细节特写：「${p2}。」`,
    `[${seg(Math.round(d * 0.66), d - 5)}] 给出结果：「${p3}。」`,
    `[${seg(d - 5, d)}] 回到镜头前，口播行动号召。`,
  ].join('\n') : [
    `[${seg(0, 3)}] Hook on camera. "${hooks[n % hooks.length]}"`,
    `[${seg(3, Math.round(d * 0.33))}] Show the product. "${p1}."`,
    `[${seg(Math.round(d * 0.33), Math.round(d * 0.66))}] Close-up detail. "${p2}."`,
    `[${seg(Math.round(d * 0.66), d - 5)}] Payoff. "${p3}."`,
    `[${seg(d - 5, d)}] Close and call to action.`,
  ].join('\n');

  const shots: StoryboardShot[] = zh ? [
    { shot: 1, timeRange: seg(0, 3), visual: '面部近景，产品入画', dialogue: hooks[n % hooks.length], caption: hooks[n % hooks.length].slice(0, 20), bRoll: '无 — 保持人物停留' },
    { shot: 2, timeRange: seg(3, Math.round(d * 0.33)), visual: `全景，${brandName} 产品清晰可见`, dialogue: p1, caption: p1.slice(0, 20), bRoll: '场景建立全景' },
    { shot: 3, timeRange: seg(Math.round(d * 0.33), Math.round(d * 0.66)), visual: '细节微距，缓慢推镜', dialogue: p2, caption: p2.slice(0, 20), bRoll: '产品微距，慢推' },
    { shot: 4, timeRange: seg(Math.round(d * 0.66), d - 5), visual: '中景，展示实际使用', dialogue: p3, caption: p3.slice(0, 20), bRoll: '仅手部插入镜头' },
    { shot: 5, timeRange: seg(d - 5, d), visual: '回到镜头前，产品居中', dialogue: '行动号召口播', caption: 'CTA', bRoll: '缓慢跟拍' },
  ] : [
    { shot: 1, timeRange: seg(0, 3), visual: 'Tight on face, product in frame', dialogue: hooks[n % hooks.length], caption: hooks[n % hooks.length].slice(0, 28), bRoll: 'None — hold on subject' },
    { shot: 2, timeRange: seg(3, Math.round(d * 0.33)), visual: `Wide shot, ${brandName} product visible`, dialogue: p1, caption: p1.slice(0, 26), bRoll: 'Establishing wide' },
    { shot: 3, timeRange: seg(Math.round(d * 0.33), Math.round(d * 0.66)), visual: 'Macro on the detail', dialogue: p2, caption: p2.slice(0, 26), bRoll: 'Product macro, slow push-in' },
    { shot: 4, timeRange: seg(Math.round(d * 0.66), d - 5), visual: 'Mid shot, product in use', dialogue: p3, caption: p3.slice(0, 26), bRoll: 'Hands-only insert' },
    { shot: 5, timeRange: seg(d - 5, d), visual: 'Back to camera, product centred', dialogue: 'Call to action line', caption: 'CTA', bRoll: 'Tracking shot' },
  ];

  return {
    id: `v${n + 1}-${Math.random().toString(36).slice(2, 7)}`,
    title: `${brandName} — ${d}s ${tr(platformLabel)} ${tr(CONTENT_TYPES.find(c => c.value === brief.contentType)?.label ?? '')}`.trim(),
    hooks,
    body: clean(body),
    cta: clean(zh ? `主页链接 — ${brandName} 现已上线。` : `Link in bio — ${brandName} is live now.`),
    hashtags: [`#${brandName.toLowerCase().replace(/\W+/g, '')}`, `#${brief.platform.replace('_', '')}`, `#${brief.goal}`, '#ugc'],
    shots,
  };
}

export default function AiScripts() {
  const { t: tr, status: trStatus, lang: trLang, pick: pick } = useI18n();
  const { db, createScript, updateScriptVersion, deleteScript, replaceScriptVersions } = useStore();
  const [params] = useSearchParams();
  const dealParam = params.get('deal');
  const scriptParam = params.get('script');
  const initial = scriptParam
    ? db.scripts.find(s => s.id === scriptParam)
    : dealParam
      ? db.scripts.find(s => s.dealId === dealParam)
      : db.scripts[0];
  const [brief, setBrief] = useState<ScriptBrief>(() => ({ ...(initial?.brief ?? emptyBrief()) }));
  const [dealId, setDealId] = useState(initial?.dealId ?? dealParam ?? '');
  const [deliverableId, setDeliverableId] = useState(initial?.deliverableId ?? '');
  const [selectedId, setSelectedId] = useState<string | null>(initial?.id ?? null);
  const [view, setView] = useState<'copy' | 'video'>('copy');
  const [loading, setLoading] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Deep links from the deliverables page may arrive while the store is still
  // hydrating; re-sync when the target id changes.
  useEffect(() => {
    if (!scriptParam && !dealParam) return;
    const target = scriptParam
      ? db.scripts.find(s => s.id === scriptParam)
      : db.scripts.find(s => s.dealId === dealParam);
    if (!target) return;
    setSelectedId(target.id);
    setDealId(target.dealId ?? dealParam ?? '');
    setDeliverableId(target.deliverableId ?? '');
    setBrief({ ...target.brief });
  }, [scriptParam, dealParam, db.scripts]);

  const selected = db.scripts.find(s => s.id === selectedId) ?? null;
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
  const deliverables = db.deliverables.filter(d => !dealId || d.dealId === dealId);
  const brandName = db.deals.find(d => d.id === dealId)?.brandName ?? tr('Your brand');

  const copy = (key: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1400);
  };

  const pickDeal = (id: string) => {
    setDealId(id);
    setDeliverableId('');
    const deal = db.deals.find(d => d.id === id);
    if (deal) {
      const dl = db.deliverables.filter(d => d.dealId === id);
      setBrief(b => ({
        ...b,
        platform: dl[0]?.platforms[0] ?? b.platform,
        contentType: dl[0]?.contentType ?? b.contentType,
        referenceLinks: deal.referenceLinks.join('\n'),
      }));
    }
  };

  const pickDeliverable = (id: string) => {
    setDeliverableId(id);
    const dl = db.deliverables.find(d => d.id === id);
    if (dl) setBrief(b => ({ ...b, platform: dl.platforms[0] ?? b.platform, contentType: dl.contentType }));
  };

  // Selecting a history record restores its brief too, so the form and the
  // output on screen always describe the same script.
  const pickScript = (s: ScriptRecord) => {
    setSelectedId(s.id);
    setBrief({ ...s.brief });
    setDealId(s.dealId ?? '');
    setDeliverableId(s.deliverableId ?? '');
  };

  const run = (append: boolean) => {
    setLoading(true);
    setTimeout(() => {
      if (append && selected) {
        // Keep at most 3 versions on one record.
        const v = generate(brief, brandName, selected.versions.length, trLang, tr);
        const next = [...selected.versions, v].slice(-3);
        replaceScriptVersions(selected.id, next);
      } else {
        const v = generate(brief, brandName, 0, trLang, tr);
        const rec = createScript({ dealId: dealId || undefined, deliverableId: deliverableId || undefined, brief, versions: [v] });
        setSelectedId(rec.id);
      }
      setLoading(false);
    }, 800);
  };

  const fullText = (v: ScriptVersion) => [
    v.title, '',
    tr('HOOKS'), ...v.hooks.map((h, i) => `${i + 1}. ${h}`), '',
    tr('BODY'), v.body, '',
    tr('CTA'), v.cta, '',
    tr('HASHTAGS'), v.hashtags.join(' '),
  ].join('\n');

  const shotTable = (v: ScriptVersion) =>
    [[tr('Shot'), tr('Time'), tr('Visual'), tr('Dialogue'), tr('Caption'), tr('B-roll')].join('\t'), ...v.shots.map(s => [s.shot, s.timeRange, s.visual, s.dialogue, s.caption, s.bRoll].join('\t'))].join('\n');

  return (
    <div className="space-y-6">
      <div className="u-enter flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-medium tracking-tight">{tr('AI Scripts')}</h1>
          <p className="mt-0.5 text-xs text-muted">{tr('Turn a brief into a copy script and a shot-by-shot video script.')}</p>
        </div>
        <Badge tone="neutral">{tr('Demo — generated locally, no model call')}</Badge>
      </div>

      <div className="grid gap-4 lg:grid-cols-[220px_1fr]">
        {/* History */}
        <aside className="space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-subtle">{tr('History')}</h2>
            <button onClick={() => { setBrief(emptyBrief()); setDealId(''); setDeliverableId(''); setSelectedId(null); }}
              className="u-underline text-xs text-accent">{tr('New')}</button>
          </div>
          {db.scripts.length === 0 ? (
            <p className="rounded-md border border-dashed border-border px-3 py-6 text-center text-xs text-muted">{tr('No scripts yet.')}</p>
          ) : (
            <ul className="space-y-1">
              {db.scripts.map(s => (
                <li key={s.id}>
                  <div className={`group flex items-start justify-between gap-1 rounded-md border px-2.5 py-2 ${s.id === selectedId ? 'border-accent bg-accent-soft' : 'border-border hover:bg-surface-alt'}`}>
                    <button onClick={() => pickScript(s)} className="min-w-0 flex-1 text-left">
                      <p className={`truncate text-xs ${s.id === selectedId ? 'font-semibold text-accent' : 'text-text'}`}>{tr(s.versions[0]?.title ?? 'Untitled')}</p>
                      <p className="mt-0.5 text-[10px] text-subtle">{s.createdAt.slice(0, 10)} · {tr('Version {n}', { n: s.versions.length })}{s.versions.length > 1 ? '' : ''}</p>
                    </button>
                    <button onClick={() => { deleteScript(s.id); if (selectedId === s.id) setSelectedId(null); }}
                      aria-label={tr('Delete {script}', { script: tr(s.versions[0]?.title ?? 'Untitled') })}
                      className="opacity-0 transition-opacity group-hover:opacity-100 focus:opacity-100">
                      <Trash2 className="h-3.5 w-3.5 text-subtle hover:text-danger" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </aside>

        {/* Brief + output */}
        <div className="min-w-0 space-y-4">
          <Card>
            <h2 className="mb-4 text-sm font-medium">{tr('Brief')}</h2>
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label={tr('From a deal')} help={tr('Prefills platform, content type and reference links.')}>
                  <Select value={dealId} onChange={e => pickDeal(e.target.value)}>
                    <option value="">{tr('Start from scratch')}</option>
                    {db.deals.map(d => <option key={d.id} value={d.id}>{d.brandName} · {d.campaignTitle}</option>)}
                  </Select>
                </Field>
                <Field label={tr('From a deliverable')}>
                  <Select value={deliverableId} onChange={e => pickDeliverable(e.target.value)} disabled={!dealId}>
                    <option value="">{tr('None')}</option>
                    {deliverables.map(d => <option key={d.id} value={d.id}>{d.title} · {money(d.rateCents, d.currency)}</option>)}
                  </Select>
                </Field>
              </div>

              <div className="grid gap-4 sm:grid-cols-4">
                <Field label={tr('Platform')}><Select value={brief.platform} onChange={e => setBrief(b => ({ ...b, platform: e.target.value as Platform }))}>{PLATFORMS.map(p => <option key={p.value} value={p.value}>{tr(p.label)}</option>)}</Select></Field>
                <Field label={tr('Content type')}><Select value={brief.contentType} onChange={e => setBrief(b => ({ ...b, contentType: e.target.value as ContentType }))}>{CONTENT_TYPES.map(c => <option key={c.value} value={c.value}>{tr(c.label)}</option>)}</Select></Field>
                <Field label={tr('Goal')}><Select value={brief.goal} onChange={e => setBrief(b => ({ ...b, goal: e.target.value as ScriptGoal }))}>{GOALS.map(g => <option key={g.value} value={g.value}>{tr(g.label)}</option>)}</Select></Field>
                <Field label={tr('Tone')}><Select value={brief.tone} onChange={e => setBrief(b => ({ ...b, tone: e.target.value as ScriptTone }))}>{TONES.map(t => <option key={t.value} value={t.value}>{tr(t.label)}</option>)}</Select></Field>
              </div>

              <Field label={tr('Duration')}>
                <ChipGroup ariaLabel={tr('Duration')} options={DURATIONS.map(d => ({ value: `${d}s` }))} value={[`${brief.duration}s`]}
                  onChange={v => setBrief(b => ({ ...b, duration: parseInt(v[0] ?? '30', 10) as ScriptDuration }))} multi={false} />
              </Field>

              <Field label={tr('Selling points')} required help={tr('One per line. The script is built from these.')}>
                <Textarea max={2000} value={brief.sellingPoints} onChange={e => setBrief(b => ({ ...b, sellingPoints: e.target.value }))}
                  placeholder={'Thermal lining keeps you warm at -10°C\nWater-repellent outer shell'} />
              </Field>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label={tr('Banned words')} help={tr('Comma separated. Masked out of the output.')}>
                  <Input value={brief.bannedWords} onChange={e => setBrief(b => ({ ...b, bannedWords: e.target.value }))} placeholder={tr('cheap, budget')} />
                </Field>
                <Field label={tr('Reference links')}>
                  <Input value={brief.referenceLinks} onChange={e => setBrief(b => ({ ...b, referenceLinks: e.target.value }))} placeholder="https://…" />
                </Field>
              </div>

              <div className="flex flex-wrap gap-2">
                <Button onClick={() => run(false)} loading={loading} disabled={!brief.sellingPoints.trim()}>
                  <Sparkles className="h-4 w-4" /> {tr('Generate')}                </Button>
                <Button variant="secondary" onClick={() => run(true)} loading={loading} disabled={!selected || selected.versions.length >= 3}>
                  <RotateCw className="h-4 w-4" /> {tr('Another version')}                </Button>
              </div>
              {!brief.sellingPoints.trim() && <p className="text-xs text-subtle">{tr('Add at least one selling point to generate.')}</p>}
            </div>
          </Card>

          {!selected ? (
            <EmptyState title={tr('No script selected')} hint={tr('Fill in the brief and generate, or pick one from the history.')} />
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <Segmented ariaLabel={tr('Script view')} value={view} onChange={setView}
                  options={[{ value: 'copy', label: tr('Copy script') }, { value: 'video', label: tr('Video script') }]} />
                <Button size="sm" variant="secondary" onClick={() => copy('all', view === 'copy' ? fullText(versions[0]) : shotTable(versions[0]))}>
                  {copiedKey === 'all' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedKey === 'all' ? tr('Copied') : tr('Copy all')}
                </Button>
              </div>

              {versions.length > 1 && (
                <div className="flex flex-wrap gap-2">
                  {versions.map((v, i) => (
                    <Badge key={v.id} tone={i === 0 ? 'accent' : 'neutral'}>{tr('Version {n}', { n: i + 1 })}</Badge>
                  ))}
                </div>
              )}

              {versions.map((v, vi) => (
                <Card key={v.id} className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-medium">{v.title}</h3>
                    <span className="text-xs text-subtle">v{vi + 1}</span>
                  </div>

                  {view === 'copy' ? (
                    <div className="space-y-4">
                      <Section title={tr('Hook options')} onCopy={() => copy(`${v.id}-hooks`, v.hooks.map((h, i) => `${i + 1}. ${h}`).join('\n'))} copied={copiedKey === `${v.id}-hooks`}>
                        <ol className="list-inside list-decimal space-y-1 text-sm">{v.hooks.map((h, i) => <li key={i}>{h}</li>)}</ol>
                      </Section>

                      <Section title={tr('Voiceover')} onCopy={() => copy(`${v.id}-body`, v.body)} copied={copiedKey === `${v.id}-body`}>
                        <Textarea max={5000} value={v.body} rows={8} aria-label={tr('Voiceover')}
                          onChange={e => updateScriptVersion(selected.id, v.id, { body: e.target.value })} />
                      </Section>

                      <Section title={tr('Call to action')} onCopy={() => copy(`${v.id}-cta`, v.cta)} copied={copiedKey === `${v.id}-cta`}>
                        <Textarea max={500} value={v.cta} rows={2} aria-label={tr('Call to action')}
                          onChange={e => updateScriptVersion(selected.id, v.id, { cta: e.target.value })} />
                      </Section>

                      <Section title={tr('Hashtags')} onCopy={() => copy(`${v.id}-tags`, v.hashtags.join(' '))} copied={copiedKey === `${v.id}-tags`}>
                        <p className="text-sm text-muted">{v.hashtags.join(' ')}</p>
                      </Section>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-subtle">
                            <th className="py-2 pr-3 font-semibold">{tr('Shot')}</th><th className="px-3 py-2 font-semibold">{tr('Time')}</th>
                            <th className="px-3 py-2 font-semibold">{tr('Visual')}</th><th className="px-3 py-2 font-semibold">{tr('Dialogue')}</th>
                            <th className="px-3 py-2 font-semibold">{tr('Caption')}</th><th className="px-3 py-2 font-semibold">{tr('B-roll')}</th>
                            <th className="py-2 pl-3" />
                          </tr>
                        </thead>
                        <tbody>
                          {v.shots.map(s => (
                            <tr key={s.shot} className="border-b border-border last:border-0 align-top">
                              <td className="py-2.5 pr-3 font-medium">{s.shot}</td>
                              <td className="whitespace-nowrap px-3 py-2.5 text-xs text-muted">{s.timeRange}</td>
                              <td className="px-3 py-2.5 text-xs">{s.visual}</td>
                              <td className="px-3 py-2.5 text-xs">{s.dialogue}</td>
                              <td className="px-3 py-2.5 text-xs text-muted">{s.caption}</td>
                              <td className="px-3 py-2.5 text-xs text-muted">{s.bRoll}</td>
                              <td className="py-2.5 pl-3">
                                <button onClick={() => copy(`${v.id}-shot${s.shot}`, [s.visual, s.dialogue, s.caption, s.bRoll].join('\n'))}
                                  aria-label={tr('Copy shot {n}', { n: s.shot })} className="text-subtle transition-colors hover:text-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent">
                                  {copiedKey === `${v.id}-shot${s.shot}` ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Section({ title, children, onCopy, copied }: { title: string; children: React.ReactNode; onCopy: () => void; copied: boolean }) {
  const { t: tr, status: trStatus, lang: trLang, pick: pick } = useI18n();
  return (
    <section>
      <div className="mb-1.5 flex items-center justify-between">
        <h4 className="text-xs font-semibold uppercase tracking-wide text-subtle">{title}</h4>
        <button onClick={onCopy} className="u-underline inline-flex items-center gap-1 text-xs text-accent">
          {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}{copied ? tr('Copied') : tr('Copy')}
        </button>
      </div>
      {children}
    </section>
  );
}
