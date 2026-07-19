# PicGen V2 实现计划 — 优先批（2h）

> **执行方式：** TDD + 并行 agent。每个 Task 先写测试 → 验证失败 → 写实现 → 验证通过。

**目标：** 图生图 + 图片反推提示词 + 模板管理后台 + 订阅付费

**架构：** 在 V1 Next.js 14 全栈基础上增量开发，不重建

**技术栈：** 不变 — Next.js 14, Prisma 5, Tailwind, MinIO, Seedream 4.0

## 全局约束

- TDD: 每个功能先写测试，watch it fail，再写实现
- 所有文件 `demos/AI生图系统/app/` 内
- npm 镜像 `https://registry.npmmirror.com`
- 暖色极简工具风，无 emoji

---

## V2 任务分解（4 个 Agent 可并行）

### Agent A: 图生图（Product Scene）

**Files:**
- Test: `src/__tests__/image-to-image.test.ts`
- `src/lib/image-to-image.ts` — 调用 Seedream 图生图 API
- `src/app/api/generate/img2img/route.ts` — POST: 接收图片+prompt，返回生图结果
- `src/app/workspace/img2img/page.tsx` — 图生图页面（上传+结果展示）
- `src/components/workspace/ImageUpload.tsx` — 图片上传拖拽区

**TDD 循环:**
1. 测试 `generateImageToImage(imageUrl, prompt, size)` 在 API key 为空时返回 mock
2. 测试 API route `POST /api/generate/img2img` 需要登录
3. 测试 quota 检查在 img2img 也生效

### Agent B: 图片反推提示词

**Files:**
- Test: `src/__tests__/reverse-prompt.test.ts`
- `src/lib/reverse-prompt.ts` — 调用豆包视觉模型，分析图片输出 prompt
- `src/app/api/generate/reverse-prompt/route.ts` — POST: 接收图片 URL，返回分析结果
- `src/app/workspace/reverse-prompt/page.tsx` — 反推页面
- `src/components/workspace/ReversePromptResult.tsx` — 结果展示（风格分析+推荐prompt）

**TDD 循环:**
1. 测试 `reversePrompt(imageUrl)` 返回 {style, composition, prompt}
2. 测试 API 需要登录
3. 测试空图片返回 400

### Agent C: 模板管理后台

**Files:**
- Test: `src/__tests__/templates-admin.test.ts`
- `src/app/api/admin/templates/route.ts` — GET(全部含inactive) + POST(创建)
- `src/app/api/admin/templates/[id]/route.ts` — PATCH(更新) + DELETE(软删除)
- `src/app/admin/templates/page.tsx` — 模板管理页面
- `src/components/admin/TemplateForm.tsx` — 新建/编辑表单
- `src/components/admin/TemplateList.tsx` — 模板列表

**TDD 循环:**
1. 测试 ADMIN 才能访问 /api/admin/templates
2. 测试 USER 访问返回 403
3. 测试 CRUD 操作

### Agent D: 订阅付费

**Files:**
- Test: `src/__tests__/subscription.test.ts`
- `prisma/migrations/add_subscription` — Schema 扩展: SubscriptionPlan, UserSubscription
- `src/lib/subscription.ts` — 套餐查询 + 额度检查
- `src/app/api/user/subscription/route.ts` — GET 当前套餐
- `src/app/api/admin/subscriptions/route.ts` — 管理套餐（V2 先 mock）
- `src/app/settings/subscription/page.tsx` — 套餐展示页
- `src/components/settings/PlanCard.tsx` — 套餐卡片

**TDD 循环:**
1. 测试 Free 套餐 dailyQuota=20
2. 测试 Pro 套餐 dailyQuota=200
3. 测试套餐切换逻辑

---

## Prisma Schema 增量

```prisma
// 新增到 schema.prisma

model SubscriptionPlan {
  id          String   @id @default(cuid())
  name        String   // "Free" | "Pro" | "Enterprise"
  price       Int      // 月价，分
  dailyQuota  Int      // 每日额度
  features    String   // JSON string: ["feature1","feature2"]
  isActive    Boolean  @default(true)
  sortOrder   Int      @default(0)
  createdAt   DateTime @default(now())

  subscriptions UserSubscription[]
}

model UserSubscription {
  id        String   @id @default(cuid())
  userId    String   @unique
  user      User     @relation(fields: [userId], references: [id])
  planId    String
  plan      SubscriptionPlan @relation(fields: [planId], references: [id])
  startDate DateTime @default(now())
  endDate   DateTime?
  status    String   @default("ACTIVE") // ACTIVE | CANCELLED | EXPIRED
  createdAt DateTime @default(now())
}

// User model 新增字段
// subscription UserSubscription?
```

## 执行顺序

4 个 Agent 完全独立（不同文件），可全并行启动。

Phase 1: 4 Agent 全部并行
Phase 2: prisma migrate + generate
Phase 3: build 验证
Phase 4: dev server 启动 + curl 冒烟
