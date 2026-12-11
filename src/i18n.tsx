// Lightweight bilingual UI layer. English strings are the keys, so untranslated
// product data always has a safe fallback. User-generated content is not translated.
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Languages } from 'lucide-react';

export type Language = 'en' | 'zh';
type Vars = Record<string, string | number>;

// Shared chrome, common actions, statuses and domain values. Screen-specific
// entries live here too so every translation has one authoritative source.
const zh: Record<string, string> = {
  // Conversation centre + Chat & AI entry points (first-class messaging feature).
  'Chat & AI': '在线沟通与 AI',
  'Chat & AI — {brand}': '在线沟通与 AI — {brand}',
  'Chat & AI, {count} unread': '在线沟通与 AI，{count} 条未读',
  '{count} conversations with unread brand messages': '{count} 个会话有品牌未读消息',
  'Chat with onboarded brands, with the AI assistant helping you negotiate.': '与已入驻客户在线沟通，AI 助手全程协助议价。',
  'Conversations': '会话',
  'Conversations that need you': '需要你处理的会话',
  'No unread chats — showing the most recent ones.': '没有未读消息，以下为最近会话。',
  'No conversations yet': '暂无会话',
  'Link a prospect or a deal to an onboarded brand to start chatting here.': '把潜在客户或合作关联到已入驻品牌，即可在此开始沟通。',
  'Go to Prospects': '前往潜在客户',
  'Go to Clients': '前往客户',
  'Deal': '合作',
  'Prospect': '潜在客户',
  'Unread': '未读',
  '{count} AI notes': '{count} 条 AI 建议',
  'No messages yet.': '暂无消息。',
  'Open chat with {brand}': '打开与 {brand} 的沟通',
  'Not onboarded': '未入驻',
  'This brand is not on the platform yet, so in-app chat is unavailable.': '该品牌尚未入驻平台，暂不支持应用内沟通。',
  'No conversation to open yet': '暂无可打开的会话',
  'Create a prospect or a deal for this brand first, then you can chat here.': '请先为该品牌创建潜在客户或合作，之后即可在此沟通。',
  'Chat & AI is available once this brand is on the platform.': '品牌入驻平台后即可使用在线沟通与 AI。',
  'This conversation is no longer available': '该会话已不可用',
  'It may have been deleted. Pick another conversation.': '它可能已被删除，请选择其他会话。',
  'Analyse the brand, prepare your negotiation and draft the next message.': '帮你分析品牌、准备议价、起草下一条消息。',
  'Pick an action above and the assistant will analyse or draft for you.': '点上方任一动作，AI 会给出分析或草稿。',
  'Hide assistant': '收起助手',
  'Show assistant': '展开助手',
  'AI ready': 'AI 可用',
  'Filter by company': '按公司筛选',
  'Payment progress': '付款进度',
  'Read-only: this brand is not on the platform yet.': '只读：该品牌尚未入驻平台。',
  'AI actions are unavailable until this brand is on the platform.': '品牌入驻平台后才能使用 AI 动作。',
  'This brand is not on the platform yet, so in-app chat is unavailable. Once the brand joins, you can chat here and use the AI assistant.':
    '该品牌尚未入驻平台，暂不支持应用内沟通。品牌入驻后即可在此直接沟通并使用 AI 助手。',
  // Seeded assistant notes (src/data/seed.ts) — demo data, safe to localize.
  'They have asked for two things at once. Answer the easy one first (the cuts) to show goodwill.':
    '对方一次提了两件事。先答应容易的那件（改成两条短片）以示诚意。',
  'Then price the licence separately, so the increase reads as a new item rather than a price hike.':
    '再把授权单独报价，这样涨价读起来是新增项目，而不是提价。',
  'Keep the tone collaborative — they said "love the first draft", which is a buying signal.':
    '语气保持协作——对方说"很喜欢第一版"，这是购买信号。',
  'Two 15s cuts is easy — I will have them over by Thursday. On paid ads: I price that separately as a 60-day licence. Want me to add it to the quote?':
    '两条 15 秒短片没问题——周四前交给你。付费广告方面：我按 60 天授权单独计价。需要我加进报价单吗？',
  'Brand asked to split the 30s reel into two 15s cuts. You agreed at no change in rate.':
    '品牌要求把 30 秒视频拆成两条 15 秒短片。你已同意，费率不变。',
  'Brand then requested 60-day paid ads rights. Not yet priced.':
    '品牌随后要求 60 天付费广告授权。尚未报价。',
  'Open item: quote the paid ads licence and send the updated total.':
    '待办：为付费广告授权报价并发送更新后的总额。',
  'The draft is 2 days overdue and the brand has a Friday launch. Time pressure is on their side.':
    '初稿已逾期 2 天，品牌周五就要上线。时间压力在对方那边。',
  'Offer a firm date rather than an apology — a date is what they need.':
    '给一个明确日期，而不是道歉——他们需要的是日期。',
  'The invoice for this deal is already overdue. Consider linking payment to delivery.':
    '该合作的发票已经逾期。考虑把付款与交付挂钩。',
  'Thanks for the patience — the draft lands Wednesday at 6pm, ahead of your Friday launch. I will send it here as soon as it is ready.':
    '感谢耐心等待——初稿会在周三下午 6 点前完成，赶在你们周五上线之前。一做好我就发到这里。',
  'Suggested range — Peak Motion': '建议报价区间 — Peak Motion',
  'Current deal total: $2,400.00, fixed price, contract sent but not signed.':
    '当前合作总额：$2,400.00，固定价格，合同已发送但未签署。',
  'The contract is unsigned and the invoice is already overdue — payment risk is high.':
    '合同未签署且发票已逾期——回款风险较高。',
  'This brand is not on the platform, so no instant payout is available.':
    '该品牌未入驻平台，因此无法使用即时收款。',
  'Recommendation: get the contract signed before the next deliverable.':
    '建议：在下一次交付前先让合同签署完成。',
  'Before I send the next cut, could we get the agreement signed? The first invoice is past due and I would like to keep things moving on both sides.':
    '在发下一条成片之前，我们能否先把协议签了？第一张发票已经逾期，我希望双方的进度都能继续推进。',

  'Dashboard': '工作台', 'Prospects': '潜在客户', 'Deals': '合作', 'Deliverables': '交付内容',
  'AI Scripts': 'AI 脚本', 'Calendar': '日历', 'Invoices': '发票', 'Expenses': '费用',
  'Clients': '客户', 'Settings': '设置', 'Search': '搜索', 'Feedback': '反馈',
  'Notifications': '通知', 'Close': '关闭', 'Close dialog': '关闭弹窗',
  'Toggle navigation': '切换导航', 'Main navigation': '主导航', 'Language': '语言',
  'Switch to English': '切换到英文', 'Switch to Chinese': '切换到中文',
  'Search deals, clients, invoices…': '搜索合作、客户、发票…', 'No results found.': '未找到结果。',
  "You're all caught up.": '所有通知都已处理。', 'Sign out': '退出登录',
  'Demo mode — data lives in this browser only.': '演示模式 — 数据只保存在当前浏览器，不会同步到其他设备。',
  'New prospect': '新增潜在客户', 'New Prospect': '新增潜在客户', 'Edit deal': '编辑合作',
  'This screen is scaffolded but not built yet. See build-log.md.': '此页面已搭建框架，但尚未完成。详见 build-log.md。',
  'All': '全部', 'View all': '查看全部', 'Cancel': '取消', 'Edit': '编辑', 'Save': '保存',
  'Delete': '删除', 'Remove': '移除', 'Add': '添加', 'Choose': '选择', 'Copy': '复制',
  'Copied': '已复制', 'Copy all': '复制全部', 'New': '新建', 'Generate': '生成',
  'Another version': '再生成一版', 'Back': '返回', 'Send': '发送', 'Open': '打开',
  'All caught up': '全部已处理', 'No fee': '无手续费', 'Today': '今天', 'Upcoming': '即将到期',
  'Overdue': '已逾期', 'Next 7 days': '未来 7 天', 'Due soon': '即将到期', 'Completed': '已完成',
  'Attention': '需注意', 'Needs attention': '需要关注', 'Paid': '已付款', 'Sent': '已发送',
  'Draft': '草稿', 'Partial': '部分付款', 'Voided': '已作废', 
  'Confirmed': '已确认', 'In Progress': '进行中', 'Cancelled': '已取消', 'Invoiced': '已开票',
  'To Pitch': '待提案', 'Pitched': '已提案', 'In Conversation': '沟通中', 'Negotiating': '议价中',
  'Follow Up': '待跟进', 'To Do': '待处理', 'Submitted': '已提交', 'Approved': '已通过', 'Posted': '已发布',
  'Low': '低', 'Medium': '中', 'High': '高', 'Inbound': '主动上门', 'Outbound': '主动开发',
  'On platform': '已入驻平台', 'No deal': '无关联合作', 'No client yet': '暂无客户',
  'All companies': '全部公司', 'All deals': '全部合作', 'Needs receipt': '缺少收据',
  'Attached': '已附加', 'Missing': '缺失', 'Other': '其他', 'Email': '邮箱', 'Phone': '电话',
  'Name': '姓名', 'Company': '公司', 'Role': '职位', 'Call': '拨打电话', 'Notes': '备注',
  'Billing': '账单信息', 'Contact info': '联系信息', 'Billing email': '账单邮箱',
  'Billing address': '账单地址', 'VAT / Tax ID': 'VAT / 税号', 'Deal history': '合作历史',
  'No deals yet.': '暂无合作。', 'Add client': '添加客户', 'Add Client': '添加客户',
  'Add client to start storing billing details.': '添加客户以保存账单信息。',
  'No clients found': '未找到客户', 'People and brands you work with, with their billing details.': '管理与你合作的人员、品牌及其账单信息。',
  'Contact and billing information': '联系方式与账单信息', 'Search clients…': '搜索客户…',
  'Brand is on the platform': '品牌已入驻平台',
  'On-platform brands can pay inside the app, which unlocks instant payout for you. Otherwise you send a no-login payment link.': '已入驻品牌可在应用内付款，你可以使用立即收款；未入驻品牌则通过免登录付款链接付款。',
  'Search an onboarded brand or type a new company.': '搜索已入驻品牌，或输入新公司名称。',
  'Search or enter a company': '搜索或输入公司',
  'Onboarded brand · billing details auto-filled': '已入驻品牌 · 账单信息已自动填充',
  'New company · enter billing details yourself': '新公司 · 请自行填写账单信息',
  'Create new client': '新建客户',
  'Actions': '操作', 'Edit prospect': '编辑潜在客户', 'Save changes': '保存修改',
  'Update the details of this potential brand collaboration': '更新这条潜在品牌合作的信息',
  'Delete prospect': '删除潜在客户',
  'Delete “{brand}” from your prospects? This cannot be undone.': '确定要从潜在客户中删除“{brand}”吗？此操作不可撤销。',
  'Edit {brand}': '编辑 {brand}', 'Delete {brand}': '删除 {brand}',
  'Change stage for {brand}': '修改 {brand} 的阶段',
  'Brand': '品牌', 'Source': '来源', 'Platform': '平台', 'Stage': '阶段', 'Priority': '优先级',
  'Follow-up': '跟进日期', 'Follow-up date': '跟进日期', 'Brand name': '品牌名称',
  'Client (optional)': '客户（可选）', 'Contact platform': '联系平台', 'Archive': '归档',
  'Add prospect': '添加潜在客户', 'Add & convert to deal': '添加并转为合作',
  'Log a potential brand collaboration': '记录一个潜在品牌合作',
  "Brands you're reaching out to, before they become deals.": '管理正在接触、尚未转为正式合作的品牌。',
  'Search prospects…': '搜索潜在客户…', 'No prospects yet': '暂无潜在客户',
  'Track a potential brand collaboration here.': '在这里记录潜在品牌合作。',
  'Context about this opportunity…': '记录这次合作机会的背景…',
  'Client': '客户', 'Select a client': '选择客户', 'Select a deal': '选择合作',
  'Commercial': '商务条款', 'Contract': '合同', 'Contract status': '合同状态',
  'Pricing': '计价方式', 'Pricing type': '计价方式', 'Fixed price': '固定总价',
  'Per deliverable': '按交付内容计价', 'Currency': '币种', 'Deal total': '合作总额',
  'Enter the agreed total amount': '输入已约定的总金额', 'Exclusivity': '排他条款',
  'No exclusivity': '无排他', 'Has exclusivity': '有排他', 'Not Required': '无需合同',
  'Not Sent': '未发送', 'Signed': '已签署', 'Declined': '已拒绝', 'Usage rights': '使用权限',
  'Select the rights included in this deal.': '选择本次合作包含的使用权限。',
  'Organic': '自然发布', 'Post on owned channels with no paid promotion.': '仅在自有渠道发布，不进行付费推广。',
  'Paid ads': '付费广告', 'Brand may boost the content as a paid ad.': '品牌可将内容用于付费广告投放。',
  'Whitelisting': '账号授权投放', "Brand may run ads through the creator's handle.": '品牌可通过达人账号投放广告。',
  'Full buyout': '完全买断', 'Brand takes full ownership of the content.': '品牌获得内容的完整所有权。',
  'References & attachments': '参考链接与附件', 'Paste a link': '粘贴链接', 'Add link': '添加链接',
  'Attach a file (max 5MB)': '附件上传（最大 5MB）', 'Attach a file': '上传附件', 'Remove link': '移除链接',
  'Campaign title': 'Campaign 名称', 'New deal': '新建合作', 'Add Deal': '新建合作',
  'Record a brand collaboration and its terms.': '记录品牌合作及其条款。',
  'Update the terms of this collaboration.': '修改本次合作的条款与交付内容。',
  'Brand & client': '品牌与客户', 'Platforms': '发布平台', 'Content type': '内容类型',
  'Title': '标题', 'Rate': '单价', 'Revision limit': '修改次数上限', 'Draft due date': '初稿截止日',
  'Post date': '发布日期', 'Add deliverable': '添加交付内容', 'Create deal': '创建合作',
  'Multiple deliverables of the same type can have different titles.': '同一类型的多个交付内容可以使用不同标题。',
  'Required for an accurate deal total.': '填写后才能准确计算合作总额。',
  'Anything the creator should know…': '达人需要了解的信息…', 'Internal notes about this deal…': '本次合作的内部备注…',
  'Deliverable': '交付内容', 'Draft due': '初稿截止', 'Revisions': '修改次数', 'Status & actions': '状态与操作',
  'Add via deal': '通过合作添加', 'Open deal': '打开合作', 'No deliverables found': '未找到交付内容',
  'Try a different filter or add a deliverable to a deal.': '尝试其他筛选条件，或在合作中添加交付内容。',
  'Every piece of content, with its draft and post dates.': '集中管理每项内容及其初稿和发布日期。',
  'All your content deadlines in one place.': '在一个地方查看所有内容截止日期。',
  'Due today': '今日到期', 'Nothing upcoming.': '暂无即将到期事项。', 'Legend': '图例',
  'December 2026': '2026 年 12 月', '8 December': '12 月 8 日',
  'Sun': '日', 'Mon': '一', 'Tue': '二', 'Wed': '三', 'Thu': '四', 'Fri': '五', 'Sat': '六',
  'Previous month': '上个月', 'Next month': '下个月', 'Toggle sort order': '切换排序',
  'Instagram': 'Instagram', 'Tiktok': 'TikTok', 'Youtube': 'YouTube', 'Youtube Shorts': 'YouTube Shorts',
  'Facebook': 'Facebook', 'Pinterest': 'Pinterest', 'X Twitter': 'X / Twitter', 'Linkedin': 'LinkedIn',
  'Reel': '短视频 Reel', 'Story': '快拍 Story', 'Post': '帖子', 'Carousel': '轮播图', 'Photo': '图片',
  'Transaction': '交易名称', 'Date': '日期', 'Category': '类别', 'Amount': '金额', 'Receipt': '收据',
  'Add Expense': '添加费用', 'Add expense': '添加费用', 'No expenses found': '未找到费用记录',
  'Track a cost to include it in your reports.': '记录一笔成本以纳入报表。', 'Search expenses…': '搜索费用…',
  'Record a cost for reporting': '记录一笔用于报表的成本', 'Transaction name': '交易名称',
  'Deal (optional)': '关联合作（可选）', 'Receipt attached': '已附收据',
  'Advertising': '广告投放', 'Equipment': '设备', 'Production': '制作', 'Software': '软件', 'Travel': '差旅',
  'Invoice #': '发票编号', 'Client / Deal': '客户 / 合作', 'Status': '状态', 'Created': '创建日期',
  'Payment': '收款', 'New Invoice': '新建发票', 'New invoice': '新建发票',
  'Create invoices and keep track of what\'s been paid.': '创建发票并跟踪回款状态。',
  'Search invoices…': '搜索发票…', 'No invoices found': '未找到发票',
  'Create an invoice to start tracking payments.': '创建发票以开始跟踪回款。',
  'Build an invoice from a deal, or start from scratch.': '从合作生成发票，或从零开始创建。',
  'Build invoice': '在线创建', 'Upload existing': '上传已有发票', 'Invoice mode': '发票创建方式',
  'Drop a PDF invoice here, or click to browse': '将 PDF 发票拖到此处，或点击选择文件',
  'Enter the amount shown on the uploaded PDF.': '填写上传 PDF 上显示的金额。',
  'Issue date': '开票日期', 'Payment terms': '付款账期', 'Tax rate (%)': '税率（%）',
  'Discount': '折扣', 'Flat amount off the subtotal, applied before tax.': '按固定金额从小计中扣减，在计税前应用。',
  'Line items': '费用明细', 'Add line': '添加明细', 'Description': '描述',
  'No line items yet. Select a deal to populate, or add one manually.': '尚无费用明细。选择合作自动带入，或手动添加。',
  'Subtotal': '小计', 'Tax': '税费', 'Total': '合计', 'Save as draft': '保存草稿',
  'Create & send': '创建并发送', 'Link a deal to prefill line items': '关联合作以自动填入费用明细',
  'Search deals…': '搜索合作…', 'or continue without a deal →': '或不关联合作，继续 →',
  'Client notes (visible to client)': '客户备注（客户可见）', 'A short thank-you or payment note…': '简短感谢语或付款说明…',
  'Complete your profile': '完善资料',
  'Your profile is incomplete. The invoice PDF may be missing your business name or address.': '你的资料不完整，发票 PDF 可能缺少企业名称或地址。',
  'Due on receipt': '收到即付', 'Net 7': '7 天账期', 'Net 15': '15 天账期', 'Net 30': '30 天账期',
  'Net 60': '60 天账期', 'Net 90': '90 天账期',
  'My Profile': '个人资料', 'Business Profile': '企业资料', 'Payment Methods': '收款方式',
  'Preferences': '偏好设置', 'Delete account': '删除账户',
  'Manage your account, business details and notifications.': '管理账户、企业信息和通知。',
  'Settings sections': '设置栏目', 'Account': '账户', 'Change password': '修改密码',
  'Export data': '导出数据', 'Share feedback': '分享反馈', 'Help & support': '帮助与支持',
  'Business information': '企业信息', 'Contact information': '联系信息', 'Address': '地址',
  'Business name': '企业名称', 'Full name': '姓名', 'Tax ID / VAT number': '税号 / VAT 号码',
  'Business email': '企业邮箱', 'Phone number': '电话号码', 'Website': '网站',
  'Country': '国家 / 地区', 'City': '城市', 'Postal code': '邮编', 'Street address': '街道地址',
  'Not set': '未设置', 'Logo': '标志', 'No logo uploaded': '尚未上传标志', 'logo.png uploaded': '已上传 logo.png',
  'Upload logo': '上传标志', 'How it appears on invoices': '发票上的显示效果', 'Billed by': '开票方',
  'Your name': '你的姓名', 'Tax ID:': '税号：', 'Payment methods': '收款方式',
  'Add payment method': '添加收款方式', 'No payment methods yet.': '暂无收款方式。',
  'Payment type': '收款类型', 'US Bank Account': '美国银行账户', 'Label': '名称', 'Bank name': '银行名称',
  'Account type': '账户类型', 'Checking': '支票账户', 'Savings': '储蓄账户', 'Routing number': '路由号码',
  '9 digits': '9 位数字', 'Account number': '账号', 'Will be partially hidden on invoices': '在发票上将部分隐藏',
  'Add method': '添加方式', 'Default currency': '默认币种',
  'Used for new deals, invoices and dashboard stats.': '用于新合作、发票和工作台统计。',
  'Business profile configured': '企业资料已完善', 'Profile incomplete': '资料尚未完善',
  'Email notifications': '邮件通知', 'In-app notifications': '应用内通知',
  'Upcoming deliverables': '即将到期的交付内容', 'Get an email 3 days before a deliverable is due.': '交付内容到期前 3 天发送邮件。',
  'Overdue deliverables': '已逾期的交付内容', 'A daily reminder for each deliverable that passes its due date.': '每项内容逾期后，每天发送提醒。',
  'Overdue invoices': '已逾期的发票', 'One email when an invoice becomes 7+ days overdue.': '发票逾期满 7 天时发送一封邮件。',
  'Invoice reminders': '发票提醒', 'A reminder on the due date and 7 and 14 days after (weekly or bi-weekly).': '在到期日及之后第 7、14 天提醒（每周或每两周）。',
  'Welcome back': '欢迎回来', 'Sign in to your workspace.': '登录你的工作空间。',
  'Demo — any email and 6+ character password will work.': '演示版 — 任意邮箱 + 至少 6 位密码即可登录。',
  'Password': '密码', 'At least 6 characters': '至少 6 个字符', 'Sign in': '登录',
  'Forgot password?': '忘记密码？', 'New here?': '新用户？', 'Create an account': '创建账户',
  'Reset your password': '重置密码', "We'll email you a link to set a new password.": '我们会向你发送设置新密码的邮件链接。',
  'Check your inbox for the reset link.': '请查收收件箱中的重置链接。', 'Send reset link': '发送重置链接',
  'Back to sign in': '返回登录', 'Create your account': '创建你的账户',
  'Start tracking your brand collaborations.': '开始管理你的品牌合作。', 'Create account': '创建账户',
  'Already have an account? Sign in': '已有账户？立即登录',

  // Dashboard
  'Good afternoon, Maddy': '下午好，Maddy',
  "Tuesday, December 8 · Here's what's happening": '12 月 8 日，星期二 · 今日概览',
  'Active prospects': '进行中的潜在客户', 'Due this week': '本周到期',
  'Open deals': '进行中的合作', 'Expected pipeline': '预计合作金额',
  'Monthly income': '本月收入', 'Monthly expenses': '本月支出',
  'Nothing due yet': '暂时没有到期事项', 'Add a deliverable to see it here.': '添加交付内容后将显示在这里。',
  'All settled': '全部结清', 'No outstanding invoices right now.': '目前没有待收款发票。',
  'No prospects': '暂无潜在客户', 'No open deals': '暂无进行中的合作',
  'Nothing scheduled.': '暂无日程安排。', 'No clients yet.': '暂无客户。',
  'draft due': '初稿截止', 'deals': '个合作',
  'Good afternoon': '下午好', 'Here\'s what\'s happening': '今日概览',

  // Deals + detail
  'New Deal': '新建合作', 'Every brand collaboration, from pitch to paid.': '管理从提案到回款的每一个品牌合作。',
  'Try a different filter, or start a new collaboration.': '尝试其他筛选条件，或创建新合作。',
    'Deadline': '截止日期',
  'Manage Invoices': '管理发票', 'Overview': '概览', 'Messages': '沟通',
   
  'posted': '已发布', 'No deliverables yet.': '暂无交付内容。',
  'Unpaid': '未收款',  'Total invoiced': '已开票合计',
  'Invoice total ({invoiced}) differs from deal total ({dealTotal})': '发票合计（{invoiced}）与合作总额（{dealTotal}）不一致',
  'draft': '草稿', 'paid': '已收款', 'post': '发布',

  // AI Scripts
  'Turn a brief into a copy script and a shot-by-shot video script.': '根据 brief 生成可复制的文案脚本与分镜视频脚本。',
  'Demo — generated locally, no model call': '演示版 — 本地模板生成，未调用模型',
  'History': '历史记录', 'No scripts yet.': '暂无脚本。', 'version': '个版本', 'versions': '个版本',
  'Untitled': '未命名', 'Brief': '视频 Brief',
  'From a deal': '从合作带入', 'Prefills platform, content type and reference links.': '自动带入发布平台、内容类型与参考链接。',
  'Start from scratch': '从空白开始', 'From a deliverable': '从交付内容带入', 'None': '无',
  'Goal': '目标', 'Tone': '语气', 'Duration': '时长',
  'Selling points': '卖点', 'One per line. The script is built from these.': '每行一个，脚本将根据这些内容生成。',
  'Banned words': '禁用词', 'Comma separated. Masked out of the output.': '用逗号分隔，生成结果中会被遮蔽。',
  'Reference links': '参考链接', 'cheap, budget': '便宜, 平价',
  'Add at least one selling point to generate.': '请至少填写一个卖点后再生成。',
  'No script selected': '尚未选择脚本', 'Fill in the brief and generate, or pick one from the history.': '填写 brief 并生成，或从历史记录中选择。',
  'Script view': '脚本视图', 'Copy script': '文案脚本', 'Video script': '视频脚本',
   'Version': '版本',
  'Hook options': '开场 Hook 备选', 'Voiceover': '口播脚本', 'Call to action': '行动号召',
  'Hashtags': '话题标签', 'Shot': '镜头', 'Time': '时间', 'Visual': '画面',
  'Dialogue': '口播 / 对白', 'Caption': '字幕', 'B-roll': '补充镜头',
  'Awareness': '认知曝光', 'Conversion': '转化', 'Unboxing': '开箱', 'Review': '测评',
  'Professional': '专业', 'Friendly': '亲切', 'Playful': '轻松活泼', 'Urgent': '紧迫感',
  'TikTok': 'TikTok', 'YouTube Shorts': 'YouTube Shorts', 'X': 'X',
  'Your brand': '你的品牌',

  // Deal messaging + AI assistant
  'Brand analysis': '品牌分析', 'Negotiate': '砍价建议', 'What to say': '沟通提示', 'Summarise': '总结对话',
  'Size, history, payment behaviour': '规模、历史与付款表现', 'Range plus wording': '建议区间与话术',
  'Next-message coaching': '下一条消息建议', 'Where the thread stands': '当前沟通进展',
  'AI assistant': 'AI 助手', 'Pick an action above. The assistant drafts — it never sends.': '选择上方功能。AI 只生成草稿，绝不自动发送。',
  'Draft — not sent': '草稿 — 未发送', 'Put in composer': '填入输入框',
  'The assistant only drafts. Nothing is sent until you press Send.': 'AI 仅生成草稿。只有点击「发送」才会真正发出。',
  'from AI draft': '来自 AI 草稿', 'AI draft — not sent': 'AI 草稿 — 未发送',
  'No messages on this deal yet.': '该合作暂无沟通记录。',
  'Demo only: switch which side you are typing as.': '演示专用：切换当前发言身份。',
  'Typing as': '当前发言身份：', 'you': '达人本人', '⌘/Ctrl + Enter to send': '⌘ / Ctrl + Enter 发送',
  'Reply as': '以', 'yourself': '本人',
  'Reply as {who}…': '以 {who} 身份回复…',
  'Creator': '达人',  'System': '系统',

  // Prospect thread (onboarded brands) + shared thread UI
  'No messages on this thread yet.': '此对话暂无沟通记录。',
  'Chat with {brand}': '与 {brand} 沟通', 'Chat & AI assistant': '在线沟通与 AI 助手',
  'Chat now and use the AI assistant to help negotiate — available at every stage for onboarded brands.': '可即时沟通并用 AI 助手协助议价——已入驻品牌全程可用。',
  'Prospect analysis — {brand}': '潜客分析 — {brand}',
  'Stage: {stage}. Priority: {priority}.': '阶段：{stage}。优先级：{priority}。',
  'Source: {source}. Contact via {platform}.': '来源：{source}。通过 {platform} 联系。',
  'Onboarded brand: you can chat here and pay in-app once the deal is created.': '已入驻品牌：可在此沟通，创建合作后即可在应用内付款。',
  'Not on the platform: no in-app chat is available at this stage.': '未入驻品牌：此阶段不提供应用内沟通。',
  'Follow-up on {date}.': '跟进日期：{date}。', 'No follow-up date set.': '尚未设置跟进日期。',
  'Your note: {notes}': '你的备注：{notes}', 'No notes recorded yet.': '暂无备注。',
  'Negotiation prep — {brand}': '议价准备 — {brand}',
  'No quote yet — this brand is still at prospect stage.': '尚无报价——该品牌仍处于潜客阶段。',
  'Confirm deliverables, platforms and usage rights before naming a price.': '报价前先确认交付内容、平台和使用权范围。',
  'Agree scope in writing, then move to a deal to lock the rate.': '先书面确认合作范围，再转入合作锁定价格。',
  'Onboarded brand: payment and instant payout unlock once the deal is created.': '已入驻品牌：创建合作后即可启用付款与立即收款。',
  'Payment terms can be discussed after the deal is created.': '付款条款可在创建合作后再商议。',
  'High priority: reply promptly and keep momentum.': '高优先级：请尽快回复，保持沟通节奏。',
  'Keep the tone collaborative and gather requirements first.': '保持合作语气，先收集需求。',
  'Great to hear from you. Before I send a quote, could you confirm the deliverables you need and the platforms you plan to use? I will put together a scoped proposal and we can lock the rate once we move to a deal.': '很高兴收到你的消息。在报价前，能否先确认你需要的交付内容和投放平台？我会整理一份明确范围的方案，转入合作后即可锁定价格。',
  'This is a fresh lead — establish fit and requirements before talking price.': '这是一条新线索——先确认合作契合度与需求，再谈价格。',
  'You are in conversation — answer questions, then steer toward agreed scope.': '正在沟通中——先回答问题，再引导至明确的合作范围。',
  'There is a follow-up date on {date}; reference it to justify reaching out.': '跟进日期为 {date}，可据此自然开启沟通。',
  'Set a follow-up date so the conversation does not stall.': '设置跟进日期，避免沟通停滞。',
  'Ask one clear question at the end so the brand has something concrete to reply to.': '结尾提一个明确的问题，方便品牌方具体回复。',
  'Thanks for the interest! To point you in the right direction, what deliverables and platforms do you have in mind for this campaign?': '感谢你的兴趣！为给你更合适的方案，这次活动你考虑哪些交付内容和投放平台？',
  '{count} messages exchanged with {brand}.': '与 {brand} 已沟通 {count} 条消息。',
  'Open item: confirm scope and next steps.': '待办：确认合作范围与后续步骤。',

  // Invoice payment + payment link
  'Generate payment link': '生成付款链接', 'Copy link': '复制链接', 'Open link': '打开链接',
  'Revoke': '撤销', 'Get paid now': '立即收款', 'Brand not on platform — paid on terms': '品牌未入驻 — 按账期付款',
  'Instant payout requested': '已申请立即收款',
  'Instant payout settled': '达人已到账',
  'Skip the payment terms. The platform advances the money.': '跳过账期，由平台先行垫付。',
  'The brand pays on {terms}. You can wait for that, or take the money now for a fee.': '品牌按 {terms} 付款。你可以等待到账，也可以支付手续费立即收款。',
  'Wait for terms': '等待账期',  'on': '到账日', 'today': '今日到账',
  'Fee': '手续费', 'Request': '申请到账',
  'Demo — simulated payout.': '演示版 — 模拟垫资付款。',
  'In production this is invoice factoring: the platform advances the money and carries the risk if the brand never pays. The fee, recourse terms and licensing need a legal review before launch.': '真实上线时这属于发票保理：平台先行垫付并承担品牌违约风险。费率、追索权与牌照要求需在上线前完成法律审查。',
  'This payment link is not valid': '此付款链接无效',
  'The link may have been revoked or mistyped. Ask the sender for a fresh link.': '链接可能已被撤销或输入有误，请联系发送方获取新链接。',
  'Back to invoices': '返回发票列表', 'Invoice from': '开票方', 'Due': '到期日', 'Item': '项目', 'Qty': '数量',
  'Already paid': '已支付', 'Amount due': '应付金额', 'Total ({currency})': '合计（{currency}）',
  'Fee breakdown': '费用明细', 'Platform fee to payer': '付款方平台手续费',
  'You pay': '你需支付',
  'No hidden charges. The amount above is the full amount charged.': '无隐藏费用，以上即最终扣款金额。',
  'Payment received': '已收到付款',
  'paid by': '支付方式',
  'The creator was paid out immediately.': '达人已立即收到款项。',
  'The creator is paid on the invoice terms.': '达人按发票账期收款。',
  'This payment link was revoked by the sender.': '此付款链接已被发送方撤销。',
  'This link expired on {date}.': '此链接已于 {date} 过期。',
  'Pay with': '支付方式', 'Card': '银行卡', 'Visa, Mastercard, Amex': 'Visa / Mastercard / Amex',
  'ACH': 'ACH', 'US bank transfer': '美国银行转账', 'Apple Pay': 'Apple Pay', 'Instant': '即时',
  'Pay': '支付', 'No account needed. You are paying as {company}.': '无需注册账户，当前以 {company} 身份付款。',
  'Demo — simulated payment. No real money moves and no card is charged.': '演示版 — 模拟付款，不会发生真实扣款。',
  'Payment link': '付款链接', 'card': '银行卡',  
  'guest': '访客', 'Your creator': '你的达人',

  // Raw domain values shown directly in tables and dropdowns.
  'instagram': 'Instagram', 'tiktok': 'TikTok', 'youtube': 'YouTube',
  'youtube_shorts': 'YouTube Shorts', 'facebook': 'Facebook', 'pinterest': 'Pinterest',
  'x_twitter': 'X / Twitter', 'linkedin': 'LinkedIn',
  'reel': '短视频 Reel', 'story': '快拍 Story',  'carousel': '轮播图', 'photo': '图片',
  'inbound': '主动上门', 'outbound': '主动开发', 'low': '低', 'medium': '中', 'high': '高',
  'checking': '支票账户', 'savings': '储蓄账户',
  'to_pitch': '待提案', 'pitched': '已提案', 'in_conversation': '沟通中', 'negotiating': '议价中',
  'follow_up': '待跟进', 'confirmed': '已确认', 'in_progress': '进行中', 'due_soon': '即将到期',
  'overdue': '已逾期', 'completed': '已完成', 'cancelled': '已取消', 'invoiced': '已开票',
   'sent': '已发送',  'partial': '部分付款', 'voided': '已作废',
  'to_do': '待处理', 'submitted': '已提交', 'approved': '已通过', 
  'not_required': '无需合同', 'not_sent': '未发送', 'signed': '已签署', 'declined': '已拒绝',
  'fixed': '固定总价', 'per_deliverable': '按交付内容计价',
  'due_on_receipt': '收到即付', 'net_7': '7 天账期', 'net_15': '15 天账期',
  'net_30': '30 天账期', 'net_60': '60 天账期', 'net_90': '90 天账期',

  // Seeded AI suggestions (static demo research content, not user messages).
  'Brand analysis — Northwind': '品牌分析 — Northwind',
  'Category: beverage / lifestyle. On-platform brand — pays through the platform, instant payout available.': '品类：饮品 / 生活方式。品牌已入驻平台，通过平台付款，可使用立即收款。',
  'History with you: 1 deal, $1,000 total, signed contract, paid on time previously.': '历史合作：1 个合作，累计 $1,000，已签合同，此前按时付款。',
  'Payment terms: net-30. Typical for this brand size.': '付款账期：30 天，与该品牌规模相符。',
  'Negotiation room: moderate. They asked for a scope change (1 reel → 2 cuts) plus paid ads rights — both are billable.': '议价空间：中等。对方要求变更范围（1 条 Reel → 2 个剪辑版本）并增加付费广告权限，两者都应单独计费。',
  'Suggested range — Northwind': '建议报价区间 — Northwind',
  'Current deal total: $1,000.00 for 1 reel, organic only.': '当前合作总额：$1,000.00，含 1 条 Reel，仅自然发布。',
  'Scope added: 2 cuts instead of 1, plus 60-day paid ads rights.': '新增范围：由 1 个剪辑版本改为 2 个，并增加 60 天付费广告权限。',
  'Paid ads is a separate licence — it is not included in the base rate.': '付费广告属于单独授权，不包含在基础报价中。',
  'Comparable deals in your history average $1,180 for a similar scope.': '历史相似范围合作的平均金额约为 $1,180。',
  'Happy to do two 15s cuts — same total runtime, so that part is no change. For 60-day paid ads rights I would add $250, which brings the total to $1,250. I can send the updated quote now if that works.': '可以做两条 15 秒剪辑版本，总时长不变，这部分不加价。60 天付费广告权限建议另加 $250，合计 $1,250。如果可以，我现在就发送更新后的报价。',

  // Dynamic assistant strings. {x} placeholders are filled with live deal data.
  'Brand analysis — {brand}': '品牌分析 — {brand}',
  'Deal total {total}, {pricing}.': '合作总额 {total}，{pricing}。',
  'On-platform brand: pays inside the app, so instant payout is available to you.': '品牌已入驻：可在应用内付款，你可以使用立即收款。',
  'Not on the platform: you send a payment link and wait for the terms.': '品牌未入驻：需发送免登录付款链接，并按账期等待回款。',
  'This brand already has an overdue invoice with you — payment risk is elevated.': '该品牌已有逾期发票，付款风险升高。',
  'No overdue invoices on this deal so far.': '本合作目前没有逾期发票。',
  'Contract is not signed yet. Get it signed before the next deliverable.': '合同尚未签署，请在下一项交付开始前完成签署。',
  'Contract is signed.': '合同已签署。',
  'Usage rights: {rights}.': '使用权限：{rights}。',
  'organic only': '仅自然发布',
  'Suggested range — {brand}': '建议报价区间 — {brand}',
  'Current deal total: {total}.': '当前合作总额：{total}。',
  'Paid usage rights are already in scope — price them as a licence, not a discount.': '付费使用权限已在合作范围内，应按授权单独计价，而不是打折。',
  'Organic only. Any paid-ads request is a new billable item.': '当前仅含自然发布，任何付费广告需求都属于新增计费项。',
  'Suggested range: {low} – {high}.': '建议区间：{low} – {high}。',
  'An invoice is overdue. Consider tying the next deliverable to payment.': '已有发票逾期，建议将下一项交付与回款挂钩。',
  'Payment history is clean, so you have room to hold your rate.': '付款记录良好，你有空间维持当前报价。',
  'Happy to help with that. For the extra scope I would price it at {low}, which covers the additional work. I can update the quote now if that works for you.': '没问题。新增范围建议报价 {low}，以覆盖额外工作量。如果可以，我现在就更新报价。',
  'What to say next': '下一条消息建议',
  'Money is already late. Lead with a firm date, not an apology.': '款项已逾期，应先明确付款日期，而不是先致歉。',
  'No payment pressure on this thread — you can negotiate on scope.': '本对话暂无回款压力，可以围绕合作范围协商。',
  'The contract is unsigned. Ask for the signature in the same message.': '合同尚未签署，建议在同一条消息中要求对方签署。',
  'Contract is in place, so keep the conversation on scope and dates.': '合同已落实，沟通重点放在范围和时间安排上。',
  'Answer the easy request first, then price anything new as a separate line.': '先回应容易满足的诉求，再把新增需求作为单独计费项。',
  'Thanks for the patience — I will have it over by Thursday. Could we also settle the outstanding invoice so I can keep things moving?': '感谢理解，我会在周四前交付。能否同时结清未付发票，以便后续工作顺利推进？',
  'That works for me. I will send the updated quote so we are aligned on scope and timing.': '可以，我会发送更新后的报价，确保双方对范围和时间的理解一致。',
  'Conversation summary': '沟通总结',
  '{count} messages exchanged on {brand}.': '与 {brand} 已往来 {count} 条消息。',
  'Deal total {total}, status {status}.': '合作总额 {total}，状态：{status}。',
  'Open item: an invoice is overdue.': '待办：有发票已逾期。',
  'Open item: confirm scope and dates.': '待办：确认合作范围与日期。',
  'Open item: contract not signed.': '待办：合同尚未签署。',
  'Contract signed.': '合同已签署。',

  // Templates and accessibility labels with live values.
  '{count} deals': '{count} 个合作',
  '{posted}/{total} posted': '{posted}/{total} 已发布',
  '{count} draft': '{count} 张草稿',
  '{amount} paid': '{amount} 已收款',
  'draft due {date}': '初稿截止 {date}',
  'post {date}': '发布 {date}',
  'Typing as {who}': '当前发言身份：{who}',
  
  'Filter by status': '按状态筛选',
  'Current: {status}': '当前：{status}',
  'Show {label} updates in the notification centre.': '在通知中心显示 {label} 更新。',
  'Notifications, {unread} unread': '通知，{unread} 条未读',
  '{count} deals with unread brand messages': '{count} 个合作有品牌未读消息',
  '"{title}" needs attention': '“{title}” 需要关注',
  'Invoice {number} is overdue': '发票 {number} 已逾期',
  'Status for {title}': '{title} 的状态',
  'Archive {brand}': '归档 {brand}',
  'Delete {title}': '删除 {title}',
  'Delete {script}': '删除 {script}',
  'Platforms for deliverable {n}': '交付内容 {n} 的发布平台',
  'Content type for deliverable {n}': '交付内容 {n} 的内容类型',
  'Deliverable {n}': '交付内容 {n}',
  'Line {n} description': '第 {n} 行描述',
  'Line {n} quantity': '第 {n} 行数量',
  'Line {n} rate': '第 {n} 行单价',
  'Remove line {n}': '移除第 {n} 行',
  'Copy shot {n}': '复制镜头 {n}',
  'Version {n}': '版本 {n}',
  'Upload an invoice PDF': '上传发票 PDF',
  'Search prospects': '搜索潜在客户', 'Search deliverables': '搜索交付内容',
  'Search expenses': '搜索费用', 'Search invoices': '搜索发票',
  'Search clients': '搜索客户', 'Search deals': '搜索合作',
  'Email client': '给客户发邮件', 'Call client': '致电客户',
  'Payment method': '支付方式', 
  'Fee {amount} ({rate}%)': '手续费 {amount}（{rate}%）',
  'on {date}': '{date} 到账', 'Request {amount}': '申请到账 {amount}',
  'The brand pays on {terms}.': '品牌按 {terms} 付款。',
  'You can wait for that, or take the money now for a fee.': '你可以等待到账，也可以支付手续费立即收款。',
  'paid by {method}.': '已通过 {method} 付款。',
  
  
  
  
  'Expenses use the deal\'s currency ({currency}).': '费用沿用所属合作的币种（{currency}）。',
  'Due date is calculated automatically: {date}': '到期日将自动计算：{date}',
  
   'Due {date}': '到期日 {date}',
  'Tax ({rate}%)': '税费（{rate}%）',
  'Tax ID: {id}': '税号：{id}',
  'Deal history ({count})': '合作历史（{count}）',
  'Add deal': '新建合作', 
  
   
  
  
  
  
  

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

  'HOOKS': '开场 HOOK', 'BODY': '口播正文', 'CTA': '行动号召', 'HASHTAGS': '话题标签',


  // Seeded demo scripts and chat messages (static content, not user input).
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  

  'Unpaid invoices': '待收款发票', 'Top clients': '主要客户',
  'No deals found': '未找到合作', 'Remove deliverable': '移除交付内容',
  'Add a client to start storing billing details.': '添加客户以保存账单信息。',
   
   
   
   
    
    
    
  
   

  'Winter collection teaser': '冬季系列预告',
  'Product detail carousel': '产品细节轮播',
  'Autumn gear in the wild': '户外装备实拍',
  'Unboxing walkthrough': '开箱演示',
  'Studio tour story set': '工作室探访快拍',
  'Thank you for the collaboration!': '感谢本次合作！',
   
   
   

  // Payments hub — the money first, the invoice as the supporting document.
  'Payments': '收款',
  'What you can collect today, and the work that unlocks the rest.': '今天能收的钱，以及解锁其余款项要做的事。',
  'Due now': '现在要收',
  'Nothing late or due today': '没有逾期或今天到期的款项',
  '{count} payments late or due today': '{count} 笔逾期或今天到期',
  'Ready to take now': '可立即收款',
  'No instant payout available': '暂无可用的即时收款',
  '{count} payments from on-platform brands': '{count} 笔来自已入驻品牌',
  'Collected so far': '已到账',
  'Money already in your account': '已经到你账户的钱',
  'Collect today': '今天要收的款',
  '{count} payments': '{count} 笔款项',
  'Nothing due today': '今天没有到期款项',
  'No payment is late or due today.': '没有逾期或今天到期的款项。',
  'Work that unlocks your money': '做完才能收钱的工作',
  'Finish these and the money behind them can move.': '把这些做完，对应的钱才能动。',
  'Nothing is blocking your money': '没有卡住你收款的事',
  'Every deal with open work has already been billed.': '还有未完成工作的合作都已经开票。',
  'All payments': '全部收款',
  'To collect': '待收金额',
  'Drafts': '草稿',
  'Search brand or invoice…': '搜索品牌或发票号…',
  'Search payments': '搜索收款',
  'No payments found': '未找到收款记录',
  'Try another filter, or create an invoice to start collecting.': '换个筛选条件，或新建一张发票开始收款。',
  '{amount} already paid': '已收 {amount}',
  'Not sent yet': '尚未发送',
  'Not due yet': '未到期',
  '{amount} collected': '已到账 {amount}',
  'Overdue by {days} days': '逾期 {days} 天',
  'Due in {days} days': '{days} 天后到期',
  'Was due {date}': '原定 {date} 到期',
  'Bill {brand} for approved work': '为 {brand} 已通过的工作开票',
  'Create invoice': '创建发票',
  '{amount} overdue on this deal': '该合作 {amount} 已逾期',
  '{amount} outstanding on this deal': '该合作 {amount} 待收',
  '{amount} unbilled': '{amount} 未开票',
  '{days} days late': '逾期 {days} 天',
  'Later': '以后',
  'Search deals, clients, payments…': '搜索合作、客户、收款…',
  'Money to collect': '待收款',
  // Task desk & five-module navigation
  'Task desk': '任务台',
  'Delivery': '交付',
  "Today's actions": '今日待办',
  'Overdue and due today, in one place.': '逾期与今天到期的，都在这里。',
  'Nothing overdue or due today.': '没有逾期或今天到期的事项。',
  'Draft due today': '初稿今天截止',
  'Publish today': '今天发布',
  'Post today': '今日发布',
  'Brand replied — open the conversation': '品牌已回复——打开会话',
  'Open calendar': '打开日历',
  'Message': '消息',
  'Every project, its content and the scripts written for it.': '每个项目、它的内容，以及为它写的脚本。',
  'Open project': '打开项目',
  'New script': '新建脚本',
  '{posted} of {total} delivered': '已交付 {posted}/{total}',
  'AI scripts for this project': '该项目的 AI 脚本',
  'No scripts yet for this project.': '该项目还没有脚本。',
  'Write one': '写一个',
  'No deliverables match this filter.': '没有符合筛选条件的交付内容。',
  'Search deliverables…': '搜索交付内容…',
  'Create a deal for this brand first, then you can chat here.': '先为该品牌创建一笔合作，之后即可在这里沟通。',
  'Payment views': '收款视图',
  'Collect': '收款',
  'Invoices & billing': '开票与账单',
  'Money that needs you today': '今天需要你处理的钱',
  'Every invoice, from draft to paid': '所有发票，从草稿到已付',
  'All invoices': '全部发票',

};

interface I18nValue {
  lang: Language;
  setLang: (lang: Language) => void;
  t: (text: string, vars?: Vars) => string;
  status: (value: string) => string;
  pick: (english: string, chinese: string) => string;
}

const Ctx = createContext<I18nValue | null>(null);

// Brand voice overrides (replica/brand.md 4.3). The ten most-seen strings,
// rewritten in Offstage's voice. Keys stay as internal identifiers so no t()
// call site changes; users only ever see the new EN / ZH wording.
const VOICE: Record<string, { en: string; zh: string }> = {
  'No results found.': { en: 'Nothing matches yet.', zh: '还没有匹配的内容。' },
  'Add Deal': { en: 'Start a deal', zh: '新建一笔合作' },
  'Copied': { en: 'Copied to clipboard', zh: '已复制到剪贴板' },
  'This screen is scaffolded but not built yet. See build-log.md.': { en: "This page isn't finished yet.", zh: '这个页面还没做完。' },
  'Save': { en: 'Save changes', zh: '保存修改' },
  'New prospect': { en: 'Add a lead', zh: '记一个机会' },
  'View all': { en: 'Open the full list', zh: '打开完整列表' },
  'Copy link': { en: 'Copy payment link', zh: '复制付款链接' },
  'Feedback': { en: "Tell us what's off", zh: '告诉我们哪里不对' },
  'MessagesNav': { en: 'Messages', zh: '消息' },
  'All caught up': { en: 'Nothing due right now', zh: '现在没有待办' },
};

const STORAGE_KEY = 'offstage.language';

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Language>(() => localStorage.getItem(STORAGE_KEY) === 'zh' ? 'zh' : 'en');
  const setLang = useCallback((next: Language) => {
    setLangState(next);
    localStorage.setItem(STORAGE_KEY, next);
  }, []);
  useEffect(() => { document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en'; }, [lang]);

  const t = useCallback((text: string, vars?: Vars) => {
    const voiced = VOICE[text];
    let result = voiced
      ? (lang === 'zh' ? voiced.zh : voiced.en)
      : (lang === 'zh' ? zh[text] ?? text : text);
    if (vars) Object.entries(vars).forEach(([key, value]) => { result = result.split(`{${key}}`).join(String(value)); });
    return result;
  }, [lang]);
  const status = useCallback((value: string) => {
    if (lang === 'zh' && zh[value]) return zh[value];
    const english = value.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
    return t(english);
  }, [lang, t]);
  const pick = useCallback((english: string, chinese: string) => lang === 'zh' ? chinese : english, [lang]);
  const value = useMemo(() => ({ lang, setLang, t, status, pick }), [lang, setLang, t, status, pick]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useI18n() {
  const value = useContext(Ctx);
  if (!value) throw new Error('useI18n must be used inside I18nProvider');
  return value;
}

export function LanguageSwitcher({ className = '' }: { className?: string }) {
  const { lang, setLang, t } = useI18n();
  return (
    <div role="group" aria-label={t('Language')} className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-md border border-border bg-surface p-0.5 ${className}`}>
      <Languages className="ml-1.5 h-3.5 w-3.5 text-subtle" aria-hidden />
      <button type="button" aria-pressed={lang === 'en'} aria-label={`EN — ${t('Switch to English')}`} onClick={() => setLang('en')}
        className={`whitespace-nowrap rounded px-2 py-1 text-[11px] font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent ${lang === 'en' ? 'bg-accent-soft text-accent' : 'text-muted hover:text-text'}`}>EN</button>
      <button type="button" aria-pressed={lang === 'zh'} aria-label={`中文 — ${t('Switch to Chinese')}`} onClick={() => setLang('zh')}
        className={`whitespace-nowrap rounded px-2 py-1 text-[11px] font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent ${lang === 'zh' ? 'bg-accent-soft text-accent' : 'text-muted hover:text-text'}`}>中文</button>
    </div>
  );
}
