# AI 生图 SaaS 平台 — 实现计划

> **执行方式：** 11 agent 并行 SDD，Phase 1 脚手架 solo，Phase 2 10 agent 并行

**目标：** 1-2 小时内完成可交付的 AI 生图 SaaS 平台 MVP

**架构：** Next.js 14 App Router 全栈（API Routes 做后端），Prisma + PostgreSQL，MinIO 存储，火山引擎 Seedream 4.0

**技术栈：** Next.js 14, TypeScript, Tailwind CSS, Prisma, NextAuth.js, MinIO SDK, 豆包 SDK

## 全局约束

- 所有文件严格在 `demos/AI生图系统/` 下
- 邮箱+密码登录，NextAuth.js Credentials Provider
- Seedream 4.0 生图 + 豆包 Lite LLM 提示词增强
- 每日 20 张免费额度
- 5 个硬编码模板
- 极简工具风 + 温暖调性：靛蓝 `#4F46E5`，暖珊瑚 `#FB7185`，暖灰白 `#FAFAF9`
- 纯 Tailwind 手写，无第三方 UI 库
- 不要 emoji
- npm 镜像：`https://registry.npmmirror.com`

---

## Phase 1: 脚手架（串行，~3min）

### Task 0: 项目初始化

```bash
cd "D:/仓库/学习/广推科技全栈培训/demos/AI生图系统"
npm config set registry https://registry.npmmirror.com
npx create-next-app@14 . --typescript --tailwind --eslint --app --src-dir --import-alias "@/*" --use-npm
npm install next-auth@4 @auth/prisma-adapter prisma @prisma/client bcryptjs minio @volcengine/openapi
npm install -D @types/bcryptjs
npx prisma init
```

---

## Phase 2: 10 Agent 并行（~15min）

所有 Agent 共享以下接口合约，互不依赖：

### 共享合约

```ts
// Prisma 枚举
enum Role { ADMIN, USER }
enum GenStatus { PENDING, PROCESSING, COMPLETED, FAILED }

// API 返回类型
type UserSession = { id: string; email: string; name?: string; role: Role; dailyQuota: number };
type TemplateData = { id: string; name: string; description: string; category: string; size: string; promptBase: string; sortOrder: number };
type RecordData = { id: string; originalPrompt: string; enhancedPrompt?: string; imageUrl?: string; status: GenStatus; createdAt: string };
type QuotaData = { dailyQuota: number; used: number; remaining: number };

// 服务类签名
class LLMEnhancer { async enhance(keyword: string, style: string): Promise<string> }
class ImageGenerator { async generate(prompt: string, size: string): Promise<{imageUrl: string; seed: number}> }
class StorageService { async upload(imageUrl: string, filename: string): Promise<string> }
class QuotaService { async check(userId: string): Promise<QuotaData>; async consume(userId: string): Promise<void> }
```

### Agent 1: Prisma Schema + 种子数据 + 类型文件

**产出文件：**
- `prisma/schema.prisma`（完整 Schema，含 User/PromptTemplate/GenerationRecord/AuditLog）
- `prisma/seed.ts`（5 个模板种子数据 + admin 用户）
- `src/lib/prisma.ts`（Prisma 客户端单例）
- `src/types/index.ts`（全部 TS 类型）

### Agent 2: Tailwind 配置 + globals.css + 根 layout

**产出文件：**
- `tailwind.config.ts`（覆盖，含自定义色板）
- `src/app/globals.css`（字体 + 基础样式 + 自定义 utilities）
- `src/app/layout.tsx`（SessionProvider + Navbar + 全局样式）

### Agent 3: NextAuth 认证

**产出文件：**
- `src/lib/auth.ts`（NextAuth 配置，Credentials Provider，bcrypt 校验）
- `src/app/api/auth/[...nextauth]/route.ts`（NextAuth API 路由）
- `src/app/login/page.tsx`（登录表单页）
- `src/app/register/page.tsx`（注册表单页）
- `src/middleware.ts`（路由保护）

### Agent 4: AI 服务层

**产出文件：**
- `src/lib/llm-enhancer.ts`（调用豆包 Lite 免费 LLM 增强提示词）
- `src/lib/image-generator.ts`（调用火山引擎 Seedream 4.0 文生图）
- `src/lib/storage.ts`（MinIO 上传）
- `src/lib/quota.ts`（每日额度检查与消耗）

### Agent 5: API Routes

**产出文件：**
- `src/app/api/templates/route.ts`（GET 模板列表）
- `src/app/api/generate/route.ts`（POST 生图：增强→生图→存图→写记录）
- `src/app/api/generate/[id]/route.ts`（GET 单条记录 + POST 保存）
- `src/app/api/records/route.ts`（GET 当前用户历史）
- `src/app/api/user/quota/route.ts`（GET 当前用户额度）

### Agent 6: 工作台页面

**产出文件：**
- `src/app/workspace/page.tsx`（"use client"，模板选择 + 提示词输入 + 尺寸选择 + 生成按钮）
- `src/components/workspace/TemplateSelector.tsx`
- `src/components/workspace/PromptInput.tsx`
- `src/components/workspace/QuotaBar.tsx`

### Agent 7: 生成结果页

**产出文件：**
- `src/app/generate/[id]/page.tsx`（大图 + 原始/增强 prompt + 保存按钮）
- `src/components/generate/ImagePreview.tsx`
- `src/components/generate/PromptInfo.tsx`

### Agent 8: 历史记录页

**产出文件：**
- `src/app/history/page.tsx`（网格展示历史 + 分页/无限滚动）
- `src/components/history/RecordCard.tsx`

### Agent 9: 共享 UI 组件

**产出文件：**
- `src/components/ui/Navbar.tsx`（顶部导航 + 用户菜单）
- `src/components/ui/Button.tsx`
- `src/components/ui/Card.tsx`
- `src/components/ui/Modal.tsx`
- `src/components/ui/Toast.tsx`（context + provider）
- `src/components/ui/LoadingSpinner.tsx`

### Agent 10: 环境配置 + Docker 验证

**产出文件：**
- `.env.example`（含 DATABASE_URL / MINIO / VOLCANO_ARK 配置）
- `docker-compose.yml`（确认 Postgres + MinIO 配置）
- `README.md`（启动步骤）

---

## Phase 3: 集成修复（~10min）

- `npx prisma generate`
- `npx prisma db push`
- `npx prisma db seed`
- `npm run build` → 修复编译错误
- `npm run dev` → Chrome DevTools E2E 冒烟
