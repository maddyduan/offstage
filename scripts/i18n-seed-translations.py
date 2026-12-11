"""Insert translations for static seeded scripts/messages into the zh dictionary."""
from pathlib import Path

p = Path(__file__).resolve().parents[1] / 'src' / 'i18n.tsx'
s = p.read_text(encoding='utf-8')
start = s.index('const zh: Record<string, string> = {')
end = s.index('\n};', start)

block = r"""

  // Seeded demo scripts and chat messages (static content, not user input).
  'Winter collection teaser — 30s Reel': '冬季系列预告 — 30 秒 Reel',
  'I wore this jacket in -10°C so you do not have to.': '我在 -10°C 穿了这件外套，你不用亲自挨冻了。',
  'Three layers, one jacket, zero shivering.': '三层结构，一件外套，一点都不冷。',
  'The hood comes off. The warmth stays on.': '帽子可以拆，暖意不会减。',
  '[0:00–0:03] Hook on camera, jacket zipped to the chin, breath visible.': '[0:00–0:03] 正对镜头开场，外套拉到下巴，呼出白气。',
  '[0:03–0:10] Walk outside, snow on the ground. "It is minus ten right now and I am genuinely comfortable."': '[0:03–0:10] 走到户外，地上有雪。「现在零下十度，但我是真的不冷。」',
  '[0:10–0:18] Close-up on the thermal lining, hand running across the fabric. "This is the layer doing the work."': '[0:10–0:18] 特写保暖内衬，手抚过面料。「起作用的就是这一层。」',
  '[0:18–0:24] Detach the hood, shrug. "And when it warms up, the hood comes off."': '[0:18–0:24] 拆下帽子，耸耸肩。「天气回暖，帽子就能拆掉。」',
  '[0:24–0:30] Back to camera, walking away. "Winter, sorted."': '[0:24–0:30] 回到镜头前，转身走远。「这个冬天，搞定。」',
  'Link in bio — the winter collection is live now.': '主页链接 — 冬季系列现已上线。',
  'Tight on face, jacket zipped, breath visible': '面部近景，外套拉紧，呼出白气',
  'I wore this in -10°C': '我在 -10°C 穿过',
  'None — hold on subject': '无 — 镜头停留在人物上',
  'Wide shot walking outdoors, snow underfoot': '户外行走全景，脚下有雪',
  'It is minus ten right now and I am genuinely comfortable.': '现在零下十度，但我是真的不冷。',
  'minus ten, comfortable': '零下十度，依然舒适',
  'Wide establishing shot of the street': '街道环境建立全景',
  'Macro on the lining, hand moving across fabric': '内衬微距，手抚过面料',
  'This is the layer doing the work.': '起作用的就是这一层。',
  'thermal lining': '保暖内衬',
  'Product macro, slow push-in': '产品微距，缓慢推镜',
  'Mid shot, hands detaching the hood': '中景，双手拆下帽子',
  'And when it warms up, the hood comes off.': '天气回暖，帽子就能拆掉。',
  'detachable hood': '可拆卸帽子',
  'Hands-only insert': '仅手部插入镜头',
  'Back to camera, walking away': '回到镜头前，转身走远',
  'Winter, sorted.': '这个冬天，搞定。',
  'Tracking shot from behind': '背后跟拍',
  'Product unboxing — 60s YouTube': '产品开箱 — 60 秒 YouTube',
  'Fourteen hours of battery. I tested every one of them.': '14 小时续航，我每一小时都测过。',
  'Unboxing the device that claims a two-day battery.': '开箱这台宣称能用两天的设备。',
  'Here is what is actually in the box.': '盒子里到底有什么，一次看全。',
  '[0:00–0:05] Hook: hold the sealed box to camera.': '[0:00–0:05] 开场：把未拆封的盒子举到镜头前。',
  '[0:05–0:15] Open the box, show contents one by one.': '[0:05–0:15] 开箱，逐件展示内容物。',
  '[0:15–0:30] First power-on, screen lights up.': '[0:15–0:30] 首次开机，屏幕亮起。',
  '[0:30–0:50] Battery test: timer running on screen, cut to result.': '[0:30–0:50] 续航测试：屏幕显示计时，切到结果。',
  '[0:50–1:00] Close: product on desk, warranty card visible.': '[0:50–1:00] 收尾：产品放桌面，保修卡入画。',
  'Full review in the description — link below.': '完整测评见简介，链接在下方。',
  'Sealed box held to camera': '未拆封盒子举到镜头前',
  '14 hours claimed': '标称 14 小时',
  'Top-down, contents laid out': '俯拍，内容物摊开',
  'in the box': '盒内内容',
  'Top-down flat lay': '俯拍平铺',
  'Device powering on, screen glow': '设备开机，屏幕发光',
  'First power-on, and it wakes instantly.': '首次开机，瞬间唤醒。',
  'first power-on': '首次开机',
  'Screen close-up': '屏幕特写',
  'Timer on screen, then cut to result': '屏幕计时，再切到结果',
  'I ran it down to zero. Fourteen hours, twelve minutes.': '我用到电量归零，一共 14 小时 12 分。',
  '14h 12m': '14 小时 12 分',
  'Timer overlay': '计时器叠加',
  'Product on desk, warranty card visible': '产品放桌面，保修卡可见',
  'Two-year warranty, and that is the whole pitch.': '两年保修，这就是全部亮点。',
  '2-year warranty': '两年保修',
  'Slow pull-back': '缓慢后拉',
  "Hi! Love the first draft. Could we turn the reel into two shorter cuts instead of one 30s?": '嗨！初稿很喜欢，能把 30 秒 Reel 改成两条更短的剪辑吗？',
  'Sure — two 15s cuts work. That is the same total runtime, so the rate stays the same.': '可以，两条 15 秒没问题。总时长不变，报价也不变。',
  'Quote updated: $1,000.00 → $1,150.00 (2 × 15s cuts)': '报价已更新：$1,000.00 → $1,150.00（2 条 15 秒剪辑）',
  'We also need paid ads rights for 60 days. Can you include that?': '我们还需要 60 天付费广告权限，可以包含进去吗？',
  'Draft is two days late — any update? We are launching Friday.': '初稿已晚两天，有进展吗？我们周五要上线。',
  'Partial payment of $400 is on its way. The rest follows net-30.': '$400 部分付款已在路上，余款按 30 天账期支付。',
"""

p.write_text(s[:end] + block + s[end:], encoding='utf-8')
print('inserted seeded translations')
