# PicGen V4 Sellable Implementation Plan

> **For agentic workers:** 本轮采用 **TDD**（测试先行：Jest 红→绿→重构），**不使用 SDD**。按 Task 顺序或无文件冲突时并行实现；Steps 用 checkbox 跟踪。

**Goal:** 将 PicGen 做成可买断售卖的本地 AI 封面工坊：杂志+AI 视觉、双模出图、批量张数、完善历史、调研向模板、BYOK 多模型三槽、真实授权码（¥0/¥149/¥499）。

**Architecture:** Next.js App Router 服务端统一调模型；`ProviderConfig` + 三能力槽绑定；`openai_compat` 与 `volcengine_ark` 两适配器；套餐由 HMAC 授权码买断激活；额度按张扣减。UI 统一「杂志封面 + AI 光感」。实现时用多 Agent 按 Task 并行（无共享文件冲突的 Task 可并行）。

**Tech Stack:** Next.js 14、Prisma/PostgreSQL、NextAuth、Tailwind、现有火山调用代码扩展、本机加密配置（或 DB 存密文）。

**Spec:** `docs/superpowers/specs/2026-07-19-picgen-v4-sellable-design.md`

## Global Constraints

- 卖方 Key 永不进安装包；客户 BYOK。  
- 套餐：**买断** Free ¥0 / Pro ¥149 / Enterprise ¥499；升档必须有效授权码。  
- 日额度：Free 30 / Pro 200 / Enterprise 1000；单次张数 1 / 4 / 8。  
- 多模型：仅 `volcengine_ark` + `openai_compat`（含 OpenRouter）；三槽 chat/vision/image。  
- 真实支付、云端代调用网关：本轮不做。  
- 代码目录以 `app/` 为准；清理或忽略仓库根冗余 `src/`。  
- 提交：若无 git 仓库则跳过 commit 步骤，改为更新进度勾选。

---

## File map（新建 / 修改）

| 路径 | 职责 |
|------|------|
| `app/prisma/schema.prisma` | maxBatch、license、favorite/note/batchId、Provider 相关表 |
| `app/prisma/seed.ts` | 套餐价、模板 prompt、演示数据 |
| `licenses/*` + `scripts/generate-license.mjs` | 演示授权码与签发 |
| `app/src/lib/license.ts` | 签发/校验 |
| `app/src/lib/providers/*` | 配置读写、catalog、ark/openai 适配器 |
| `app/src/lib/llm-enhancer.ts` 等 | 改为走 ModelBinding |
| `app/src/app/api/license/activate/route.ts` | 激活 |
| `app/src/app/api/settings/providers/route.ts` | CRUD Provider + 绑定 |
| `app/src/app/settings/**` | 授权 + 模型设置 UI |
| `app/src/app/api/prompt-session/**` | 对话精修 |
| `app/src/app/api/generate/route.ts` | count/batchId |
| `app/src/app/api/records/**` | 历史管理 API |
| `app/src/app/history/**`、`workspace/**`、组件 | UI |
| `app/src/data/models.catalog.json` | 预设模型目录 |
| `README.md` | 开通、配 Key、授权、买断价 |

---

### Task 1: Schema + Seed（套餐买断字段与记录扩展）

**Files:**
- Modify: `app/prisma/schema.prisma`
- Modify: `app/prisma/seed.ts`
- Test: `app/src/__tests__/subscription.test.ts`（扩展断言）

**Interfaces:**
- Produces: `SubscriptionPlan.maxBatch`, `price` 分；`GenerationRecord.batchId|isFavorite|note|shareToken`；后续 Task 依赖这些字段名

- [x] **Step 1:** 在 `SubscriptionPlan` 增加 `maxBatch Int @default(1)`；确认 `price` 为分。  
- [x] **Step 2:** `GenerationRecord` 增加 `batchId String?`、`isFavorite Boolean @default(false)`、`note String?`、`shareToken String? @unique`。  
- [x] **Step 3:** 新增可选表（若不用 JSON 文件存配置）：
  ```prisma
  model ProviderConfig {
    id        String   @id @default(cuid())
    userId    String?
    name      String
    type      String   // volcengine_ark | openai_compat
    apiKeyEnc String
    baseUrl   String?
    enabled   Boolean  @default(true)
    createdAt DateTime @default(now())
  }
  model ModelBinding {
    id         String @id @default(cuid())
    userId     String @unique // 每用户一套三槽；或拆三行 role 唯一
    chatProviderId  String?
    chatModelId     String?
    visionProviderId String?
    visionModelId    String?
    imageProviderId  String?
    imageModelId     String?
  }
  model LicenseActivation {
    id        String   @id @default(cuid())
    userId    String
    planCode  String   // free|pro|enterprise
    codeHash  String
    activatedAt DateTime @default(now())
  }
  ```
  （若 `userId` 全局单机部署，可用固定 `local` 用户或当前登录用户。）  
- [x] **Step 4:** Seed：Free price=0 maxBatch=1 dailyQuota=30；Pro 14900/4/200；Enterprise 49900/8/1000；features JSON 写明买断与 BYOK。  
- [x] **Step 5:** 重写 5～8 个模板 `promptBase`（含 `{keyword}`、留白/场景词）与默认 size（960x1280 / 1024x1024 / 1280x544）。  
- [x] **Step 6:** 运行 `npx prisma migrate dev`（或 `db push`）+ `npx prisma db seed`，确认无报错。

---

### Task 2: 授权码买断（licenses + API + 设置页）

**Files:**
- Create: `app/src/lib/license.ts`
- Create: `scripts/generate-license.mjs`
- Create: `licenses/README.md`, `licenses/demo-free.txt`, `licenses/demo-pro.txt`, `licenses/demo-enterprise.txt`
- Create: `app/src/app/api/license/activate/route.ts`
- Modify: `app/src/lib/subscription.ts` — 激活后改套餐，**禁止**无码升档
- Modify: `app/src/app/settings/subscription/page.tsx` — 粘贴授权码；展示买断价

**Interfaces:**
- Produces: `verifyLicense(code, secret) => { planCode, perpetual: true }`；`activateLicense(userId, code)`
- Consumes: `LICENSE_SECRET` env

- [x] **Step 1:** 实现 HMAC 载荷：`planCode|perpetual|iat` + 签名；校验失败抛错。  
- [x] **Step 2:** 脚本生成三档演示码写入 `licenses/`。  
- [x] **Step 3:** `POST /api/license/activate` body `{ code }` → 更新 UserSubscription + user.dailyQuota。  
- [x] **Step 4:** 订阅页去掉「点击即切换」；改为授权码输入 + 当前套餐/价格展示（¥0/¥149/¥499）。  
- [x] **Step 5:** 手测：错误码失败；demo-pro 成功后 maxBatch=4。

---

### Task 3: 多模型 Provider（简单三槽）

**Files:**
- Create: `app/src/data/models.catalog.json`
- Create: `app/src/lib/providers/catalog.ts`
- Create: `app/src/lib/providers/crypto.ts`（加解密 Key）
- Create: `app/src/lib/providers/resolve.ts` — `getBinding(userId)` / `getClientForRole(role)`
- Create: `app/src/lib/providers/openai-compat.ts`
- Modify: `app/src/lib/llm-enhancer.ts`, `image-generator.ts`, `image-to-image.ts`, `reverse-prompt.ts`
- Create: `app/src/app/api/settings/providers/route.ts`
- Create: `app/src/app/settings/models/page.tsx`（或并入 settings）

**Interfaces:**
- Produces: `callChat({ messages })`, `callVision({ image, prompt })`, `callImage({ prompt, size, image? })` 统一入口
- Consumes: ModelBinding + ProviderConfig

- [x] **Step 1:** catalog 列出方舟/DeepSeek/硅基/OpenAI/OpenRouter 等预设（name、role、defaultBaseUrl、type）。  
- [x] **Step 2:** CRUD API：添加/删除 Provider；PUT 三槽绑定。  
- [x] **Step 3:** UI：卡片添加供应商 + 三下拉槽；保存后显示「已连接」。  
- [x] **Step 4:** 改造四个 lib：无绑定则回退 `.env` 方舟；再无则 Mock。  
- [x] **Step 5:** 手测：仅配 openai_compat chat 时增强可用；生图仍方舟。

---

### Task 4: 批量出图 count + batchId

**Files:**
- Modify: `app/src/app/api/generate/route.ts`
- Modify: `app/src/lib/subscription.ts` 或 quota 检查 — 读 maxBatch
- Modify: `app/src/components/workspace/PromptInput.tsx`
- Modify: `app/src/app/generate/[id]/page.tsx` — 同 batch 网格

**Interfaces:**
- Consumes: `maxBatch` from plan；Produces: records sharing `batchId`

- [x] **Step 1:** POST body 增加 `count`（默认 1）；`count > maxBatch` → 403。  
- [x] **Step 2:** 循环生成，共用 `batchId`，额度扣 `count`（先检查 remaining >= count）。  
- [x] **Step 3:** UI 张数选择器（按套餐禁用超限选项）。  
- [x] **Step 4:** 结果页按 batchId 拉取兄弟姐妹图。

---

### Task 5: 对话精修（引导 + 多轮 + 快速不强制）

**Files:**
- Create: `app/prisma` PromptSession 若未在 Task1 加则补
- Create: `app/src/app/api/prompt-session/route.ts`
- Create: `app/src/components/workspace/PromptStudio.tsx`
- Modify: `app/src/app/workspace/page.tsx`

**Interfaces:**
- Produces: session `{ id, messages[], currentPrompt, mode: "quick"|"guided"|"chat" }`
- Pro 功能门禁：Free 仅 quick

- [x] **Step 1:** API：create session；POST message；guided 返回下一题或最终 prompt。  
- [x] **Step 2:** UI 模式切换：快速 | 帮我理清 | 对话微调。  
- [x] **Step 3:** 快速路径不调用 guided。  
- [x] **Step 4:** 「用当前提示词出图」调用现有 generate。

---

### Task 6: 历史完善档

**Files:**
- Modify: `app/src/app/api/records/route.ts` + 新增 patch/delete/share/zip 路由
- Modify: `app/src/app/history/page.tsx`
- Modify: `app/src/components/history/RecordCard.tsx`

- [x] **Step 1:** API：search、favorite、note、delete、batchDelete、clearByType、shareToken、zip。  
- [x] **Step 2:** UI：搜索框、收藏夹、多选、备注、分享复制链接、打包下载、本周统计条。  
- [x] **Step 3:** 「填回工作台 / 同款再出 / 基于此再聊」。

---

### Task 7: 模板 UI + 视觉壳

**Files:**
- Modify: `app/src/components/workspace/TemplateSelector.tsx`
- Modify: `app/tailwind.config.ts`, `app/src/app/globals.css`
- Modify: 主要页面壳（layout、Navbar、workspace、login）

- [x] **Step 1:** 模板大卡片：情绪色、场景标签、默认尺寸、选中光效。  
- [x] **Step 2:** 全局视觉：暖纸色底 + AI 光晕 + 杂志封面感 CTA（避免纯紫黑堆砌）。  
- [x] **Step 3:** 尺寸文案：小红书竖版 / 方图 / 公众号头条，与 seed size 一致。

---

### Task 8: README 售卖说明 + 联调清单

**Files:**
- Modify: `README.md`
- Modify: `docs/系统介绍.md` 版本号改为 V4（简要）

- [x] **Step 1:** README 写：买断价、授权码路径、BYOK、三槽配置、各厂商开通与 BaseURL、推荐模型组合、Docker 启动。  
- [x] **Step 2:** 全链路手测清单（授权、多模型、快速/精修、批量、历史、模板）。  
- [x] **Step 3:** 标完成：对照 spec 成功标准逐条勾选。

---

## 并行建议（dispatching-parallel-agents）

```
Task1 schema  → 完成后：
  并行：Task2 授权 ‖ Task3 多模型 ‖ Task7 视觉（少碰 API）
  Task3/2 后：Task4 批量 ‖ Task5 对话 ‖ Task6 历史
  最后：Task8 README + 联调
```

---

## Spec coverage 自检

| Spec 项 | Task |
|---------|------|
| 买断价 0/149/499 | 1,2,8 |
| 授权码 + licenses/ | 2 |
| BYOK 多模型三槽 | 3,8 |
| 快速/精修双模 | 5 |
| 批量张数 | 4 |
| 历史 D 档 | 6 |
| 模板调研 + UI | 1,7 |
| 杂志 AI 视觉 | 7 |
| README | 8 |

---

*Plan 完成后请选择：Subagent-Driven 或 Inline Execution。*
