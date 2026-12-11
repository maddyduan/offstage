# Offstage 达人商务平台 — 交接说明（交 antigravity）

> 交接时间：2026-12-11　|　交接人：产品/前端负责人　|　接手方：antigravity
> 本说明覆盖项目结构、入口、运行方式、完成度、未完成项与待确认问题。原始工作副本在
> `/Users/mac/offstage/`（完整工作区，已排除 `node_modules`，依赖清单保留）。

---

## 1. 一句话定位

Offstage 是一个**面向达人（creator）的商务管理前端演示站**：把客户、合作、交付、收款、
AI 议价沟通集中在一处。技术上是纯前端演示，**数据存浏览器 localStorage**，没有真实后端。

---

## 2. 项目结构

```
/Users/mac/offstage/
├── Offstage演示站/                 ← 主项目（以下为该目录内部）
│   ├── index.html                 ← HTML 入口（含 noindex / 分享统计脚本）
│   ├── package.json               ← 依赖与脚本（name: offstage-clone）
│   ├── package-lock.json          ← 依赖锁文件（npm install 依据）
│   ├── vite.config.ts
│   ├── tsconfig.json
│   ├── tailwind.config.js         ← 语义色 token，勿用 var() 透明度修饰符
│   ├── postcss.config.js
│   ├── playwright.config.ts       ← E2E 配置（系统 Chrome, channel:'chrome'）
│   ├── .gitignore                 ← 忽略 node_modules/dist/.env/tsbuildinfo
│   ├── public/                    ← robots.txt（Disallow: /）、静态资源
│   ├── src/
│   │   ├── main.tsx               ← React 挂载入口
│   │   ├── App.tsx                ← 路由总表 + 登录守卫 RequireAuth
│   │   ├── auth.ts                ← PUBLIC_DEMO 开关（当前 = true，免登录）
│   │   ├── i18n.tsx               ← 中英双语字典（800+ 条）+ t()/VOICE
│   │   ├── index.css / tokens.css ← 全局样式与设计 token
│   │   ├── vite-env.d.ts
│   │   ├── components/
│   │   │   ├── AppShell.tsx       ← 侧栏（五模块）+ 顶栏 + 通知/搜索
│   │   │   ├── NewClientModal.tsx ← 新建客户弹窗（公司自动补全）
│   │   │   └── ui.tsx             ← Badge/Button/Card/Modal/FilterTabs 等
│   │   ├── data/
│   │   │   ├── store.tsx          ← 全局状态 + 所有写操作 + DEMO_TODAY
│   │   │   ├── types.ts           ← 数据模型（Invoice/Deal/Script 等）
│   │   │   ├── seed.ts            ← 演示种子数据
│   │   │   ├── payments.ts        ← 收款视角聚合（paymentRows/unlockTasks）
│   │   │   └── conversations.ts   ← 会话聚合 + 未读数
│   │   ├── lib/supabase.ts        ← Supabase 客户端封装（当前未启用后端）
│   │   └── screens/               ← 各页面组件（见下表）
│   ├── e2e/                       ← 6 个 spec，共 38 用例
│   ├── scripts/                   ← 辅助脚本
│   ├── supabase/                  ← SQL schema / 迁移（后端预留，未接线）
│   └── dist/                      ← 最近一次 build 产物（已重建，未发布）
├── Offstage_P0修复方案_v1.0.md     ← P0 修复决策文档
├── Offstage_完整项目操作手册_v1.0.md ← 端到端操作手册
├── taste-skill/                   ← 设计技能原始仓库（已装到 ~/.workbuddy/skills）
├── .taste-skill/  .workbuddy/     ← 隐藏目录（含应用发布记录、工作记忆日志）
└── .wbapp_*.genie                 ← 线上应用标识文件
```

### 页面（src/screens/）与路由（HashRouter，`/#/xxx`）

| 路由 | 页面 | 说明 |
|---|---|---|
| `/dashboard` | Dashboard | **任务台**：今日待办 + 日历 + 概览 widget |
| `/messages` | Messages | 会话中心（deal/prospect 深链） |
| `/deliverables` | Deliverables | **交付内容**：按项目分组，内嵌该项目 AI 脚本 |
| `/payments` | Payments | **支付**：金额卡 + 收款台/开票切换 |
| `/clients` | Clients | **客户**：增删改、账单信息、Chat & AI |
| `/deals`, `/deals/new`, `/deals/:id/edit` | Deals / NewDeal | 合作（侧栏已隐藏，路由保留） |
| `/invoices` → `/payments` | — | 重定向；`/invoices/new` 新建发票 |
| `/scripts` | AiScripts | AI 脚本（侧栏已隐藏，支持 `?deal=` 深链） |
| `/prospects`, `/expenses`, `/calendar` | 对应页 | 侧栏已隐藏，路由保留 |
| `/prospects/new` | Stub | **占位未完成** |
| `/settings/*`, `/pay/:token` | Settings / PayLink | 设置 / 收款链接 |

**侧栏五模块**（`AppShell.tsx` 的 `NAV_ITEMS`）：任务台、消息、交付内容、支付、客户。
消息带未读角标、支付带"逾期/今日到期"角标。Deals/Prospects/Expenses/Calendar/Scripts
已从侧栏移除但**路由保留**，可从页内按钮进入。

---

## 3. 入口与关键文件

- **启动链路**：`index.html` → `src/main.tsx`（ReactDOM.createRoot）→ `src/App.tsx`（BrowserRouter 的 HashRouter + 路由表）。
- **数据源**：`src/data/store.tsx` 用 React Context + localStorage（key `offstage.db`）；所有增删改都走这里的 action。`DEMO_TODAY = '2026-12-08'` 是演示"今天"的基准，改日期相关逻辑务必对齐它。
- **鉴权**：`src/auth.ts` 的 `PUBLIC_DEMO = true` 时 `isAuthenticated()` 恒真，`/login` `/signup` `/forgot-password` 自动跳进应用。切回登录门禁只需把它设 false。
- **设计系统**：`tokens.css` + `tailwind.config.js` 的语义色（`accent` / `text-accent` / `surface` 等）。**坑**：Tailwind 3.4 不支持对 `var(--x)` 用 `/50` 透明度修饰符，需要新增语义 token（如已加的 `--overlay-50`）。改 config 后需重启 dev server。
- **国际化**：`i18n.tsx`，英文 `t()` 默认返回 key 本身，中文走字典；部分菜单文案（如 `MessagesNav`）用 `VOICE` 对象做双语映射，避免英文模式暴露 key。

---

## 4. 运行方式

```bash
cd /Users/mac/offstage/Offstage演示站
npm install            # 依赖清单齐全；本机装过， COPY 未带 node_modules，需重装
npm run dev            # http://127.0.0.1:5173  （HashRouter，页面用 /#/xxx）
npm run build          # tsc -b && vite build → dist/
npm run preview        # 预览 dist
npx playwright test    # E2E 回归：6 spec / 38 用例，用系统 Chrome
```

测试用 `channel:'chrome'`（系统 Chrome，非 Playwright 自带 chromium）。导航断言用 `/#/xxx`，
按钮文案受 CSS `uppercase` 影响时改用 `outerHTML`/`textContent` 断言。

**线上演示链接**（旧版，重构前）：`https://offstage-demo.app.workbuddy.host/?sharecode=MHVEOXOBYX`
- 平台侧按 `sharecode` 鉴权：无 sharecode 直接访问裸域名返回 **403 链接不完整**。
- 页面含 `noindex,nofollow` + `robots.txt Disallow: /`，不会被搜索引擎收录。
- `dist/` 已按最新代码重建但**尚未重新发布**，线上仍是上一版。

---

## 5. 当前完成度

| 维度 | 状态 |
|---|---|
| 侧栏五模块重构 | ✅ 完成：任务台/消息/交付内容/支付/客户 |
| 任务台 Dashboard | ✅ 今日待办聚合 + 紧凑月历 + 会话/收款/交付 widget |
| 交付内容按项目组织 | ✅ 项目卡内含交付物表 + 该项目 AI 脚本清单 + 深链 `?deal=` |
| 支付模块 | ✅ 金额卡 + 收款台/开票切换 + 三段式收款视图 |
| 客户模块 | ✅ 自动补全、账单联动、Chat & AI；已移除潜客文案 |
| 沟通 + AI 议价 | ✅ 会话中心、AI 只填 composer（点 Send 才发）、未入驻只读 |
| 中英双语 | ✅ 800+ 条映射 |
| 质量门禁 | ✅ `tsc -b` 通过；`playwright` **38/38**；build 成功；390px 零溢出；0 console error |
| 演示模式 | ✅ `PUBLIC_DEMO=true`，打开即用，无登录 |
| 线上发布 | ⚠️ 链接有效但为**旧版**，最新代码未发布 |
| 真实后端 | ❌ `supabase/` 有 schema 与 functions，但前端仍用 localStorage，未接线 |

---

## 6. 未完成事项 / 已知问题

1. **线上未同步**：`dist/` 已重建，但最新五模块版本未发布到分享链接。
2. **跨标签数据不同步（P2-18）**：一个标签页改动（如标记付款）不会反映到其他已打开标签；需手动刷新。
3. **Stub 占位**：`/prospects/new` 仍是 `Stub` 占位页（提示"scaffolded but not built"）。
4. **后端未接线**：`src/lib/supabase.ts` + `supabase/` 目录已备好，但 store 仍是纯 localStorage 演示态；接真后端需替换数据层。
5. **已隐藏模块的取舍**：Deals/Prospects/Expenses/Calendar/Scripts 保留路由但从侧栏移除；潜在客户内容已从客户模块移除，是否彻底清理待定。
6. **品牌合作数时间口径**：Deal 数据模型无 `createdAt`，此前讨论的"1天/7天/30天"指标筛选方案未实施（默认 7 天）。

---

## 7. 待 antigravity / 负责人确认的问题

| # | 问题 | 建议默认值 |
|---|---|---|
| Q1 | 是否把最新版发布到线上分享链接（会覆盖旧版）？ | 是，但发布前先跑一遍 E2E |
| Q2 | 演示结束后是否恢复登录门禁（`PUBLIC_DEMO=false`）？ | 演示期保持 true，正式交付前设 false |
| Q3 | 是否需要接真实 Supabase 后端，还是继续 localStorage 演示？ | 演示用途先保持 localStorage |
| Q4 | Dashboard 是否要加"1天/7天/30天"时间维度筛选？ | 需要则先给 Deal 补 `createdAt` |
| Q5 | 已隐藏的 5 个模块路由是否保留、Stub 是否补全？ | 路由保留，`/prospects/new` 视需要补全 |

---

## 8. 注意事项（避坑）

- `node_modules` 未随拷贝带来，运行前先 `npm install`。
- `test-results/` 与 `tsconfig.tsbuildinfo` 是可再生的构建/测试产物，可忽略。
- 分享链接是"链接即权限"：谁拿到完整 URL（含 `?sharecode=`）谁可看；泄露后需下线重发生成新码。
- 改 `tailwind.config.js` 后必须重启 dev server 才生效。
- `src/auth.ts` 的 `PUBLIC_DEMO` 与线上分享门禁是两层：前者是应用内免登录，后者是平台侧 sharecode 校验。

---

## 9. 快速接手检查清单

- [ ] `cd Offstage演示站 && npm install && npm run dev` 能起
- [ ] `npx playwright test` 38/38 通过
- [ ] 侧栏五项、任务台、交付内容按项目、支付切换、客户页各点一遍
- [ ] 确认 Q1–Q5 的决策后再动对应模块
