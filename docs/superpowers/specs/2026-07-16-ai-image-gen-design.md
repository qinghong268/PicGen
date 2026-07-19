# AI 生图 SaaS 平台 — 设计文档

**日期：** 2026-07-16  
**状态：** 已确认  
**项目路径：** `demos/AI生图系统/`

---

## 1. 产品定位

面向**自媒体/内容创作者**的 AI 生图 SaaS 平台。MVP 覆盖封面图生成，后续迭代扩展产品摆拍图、信息长图、人像写真等。

**一句话定位：** 小红书/公众号博主每天需要的配图，输关键词 10 秒出图。

---

## 2. 目标客户

- 小红书博主（生活方式/美妆/美食/穿搭）
- 公众号运营者（科技/商业/读书/情感）
- 知乎/头条内容创作者

---

## 3. 业务主流程

```
用户故事                   时序

博主需要一张封面图
  → 打开工作台
  → 选模板风格（5 个预设）    模板选择
  → 填关键词/主题           提示词输入
  → 点"生成"                 
  → AI 自动增强提示词        提示词增强（豆包 LLM，免费）
  → 等待 3-8 秒             文生图（Seedream 4.0）
  → 看到生成图               生成结果展示
  → 点"保存"                存图（MinIO）+ 写记录（Postgres）
  → 在历史记录中回顾          生成记录列表
```

---

## 4. MVP 范围（1-2 小时内交付）

| 包含 | V2（本次不做） |
|------|---------------|
| 邮箱+密码登录注册 | 手机号/微信扫码 |
| 文生图（Seedream 4.0） | 图生图、图像反推提示词 |
| 5 个硬编码提示词模板 | 模板管理后台 |
| AI 自动增强提示词（豆包 LLM） | 对话式提示词迭代 |
| 生成结果预览 + 一键保存 | 批量生成 |
| 生成记录列表 | 收藏/分享/Pin |
| MinIO 存储 | 图库管理 |
| 每日 20 张免费额度 | 订阅付费 |
| RBAC 字段（DB 有，UI 无） | RBAC 管理界面 |
| — | LiteLLM AI 网关 |
| — | Redis 缓存 |

---

## 5. 技术选型

| 层 | 选择 | 原因 |
|---|------|------|
| 框架 | Next.js 14 App Router | API Routes + SSR，单仓全栈最快 |
| 语言 | TypeScript | 类型安全 |
| 样式 | Tailwind CSS | 最快 UI 开发 |
| ORM | Prisma | 类型安全、迁移简单 |
| 数据库 | PostgreSQL（Docker 已有） | 可靠、地理空间支持 |
| 存储 | MinIO（Docker 已有） | S3 兼容、自部署 |
| 认证 | NextAuth.js（Credentials Provider） | 零配置邮箱登录 |
| AI 生图 | 火山引擎 Seedream 4.0 | 0.3 元/张 |
| AI 提示词增强 | 火山引擎豆包 LLM（Doubao-Lite） | 免费 |
| 组件 | 纯 Tailwind 手写，无第三方 UI 库 | 减少依赖 |

---

## 6. 信息架构

```
/                    重定向到 /workspace 或 /login
/login               登录页
/register            注册页
/workspace           工作台（模板选择 + 提示词输入）—— 登录后首页
/generate/[id]       生成结果页（大图 + 详情）
/history             生成记录列表
```

### 页面结构

**工作台 `/workspace`**
- 顶部：导航栏（Logo + 历史记录入口 + 用户头像下拉）
- 主区域左右分栏：
  - 左侧（40%）：模板选择区（5 个风格卡片，点击选中高亮）
  - 右侧（60%）：提示词输入 + 尺寸选择（1:1 / 3:4 / 16:9） + "生成"按钮
- 底部：今日剩余额度提示

**生成结果页 `/generate/[id]`**
- 大图居中展示
- 右侧/底部：原始提示词 + 增强后提示词 + 模板信息
- 按钮：保存到历史 / 重新生成 / 复制提示词

**历史记录 `/history`**
- 网格/列表展示历史生成图
- 每张：缩略图 + 日期 + 提示词摘要
- 点击进入详情

---

## 7. 视觉风格

**极简工具风（Figma 气质） + 温暖调性注入**

| 属性 | 值 |
|------|-----|
| 主色 | 靛蓝 `#4F46E5` |
| 点缀色 | 暖珊瑚 `#FB7185` |
| 背景 | 暖灰白 `#FAFAF9` |
| 卡片 | 纯白 `#FFFFFF` |
| 文字主 | `#1C1917` |
| 文字辅 | `#78716C` |
| 圆角 | 大圆角（12-16px 卡片） |
| 阴影 | 极轻柔（`shadow-sm`，hover `shadow-md`） |
| 字体 | Inter（正文）+ 系统默认 |
| 暗色模式 | 支持（`dark:` class） |

---

## 8. 数据库设计（Prisma Schema）

```prisma
model User {
  id        String   @id @default(cuid())
  email     String   @unique
  password  String   // bcrypt hashed
  name      String?
  avatar    String?
  role      Role     @default(USER)
  dailyQuota Int     @default(20)  // 每日生图额度
  quotaDate DateTime @default(now()) // 上次重置日期
  createdAt DateTime @default(now())
  
  records   GenerationRecord[]
}

enum Role {
  ADMIN    // 管理员
  USER     // 普通用户
}

model PromptTemplate {
  id          String   @id @default(cuid())
  name        String   // 风格名称，如"小红书清新风"
  description String   // 描述
  category    String   // 分类：cover/product/...
  size        String   // 默认尺寸 "1024x1024"
  promptBase  String   // 提示词模板，用 {keyword} 占位
  isActive    Boolean  @default(true)
  sortOrder   Int      @default(0)
}

model GenerationRecord {
  id           String   @id @default(cuid())
  userId       String
  user         User     @relation(fields: [userId], references: [id])
  templateId   String?
  template     PromptTemplate? @relation(fields: [templateId], references: [id])
  
  originalPrompt  String   // 用户原始输入
  enhancedPrompt  String?  // AI 增强后的 prompt
  imageUrl        String?  // MinIO 存储路径
  imageSize       String?  // 生成尺寸
  status          GenStatus @default(PENDING)
  
  seed        Int?
  costCredits Int      @default(1) // 消耗额度
  
  createdAt   DateTime @default(now())
}

enum GenStatus {
  PENDING     // 排队中
  PROCESSING  // 生成中
  COMPLETED   // 完成
  FAILED      // 失败
}

model AuditLog {
  id        String   @id @default(cuid())
  userId    String?
  action    String   // "generate_image", "login", "register"
  detail    String?  // JSON detail
  ip        String?
  createdAt DateTime @default(now())
}
```

---

## 9. API 设计

```
POST /api/auth/register     { email, password, name? } → { user }
POST /api/auth/login         { email, password } → { token, user }

GET  /api/templates          → PromptTemplate[]
GET  /api/generate           { templateId?, prompt, size } → { recordId, status }
GET  /api/generate/[id]      → GenerationRecord（含 imageUrl）
POST /api/generate/[id]/save → 保存到历史

GET  /api/records            → GenerationRecord[]（当前用户）
GET  /api/records/[id]       → GenerationRecord 详情

GET  /api/user/quota         → { dailyQuota, used, remaining }
```

---

## 10. Docker 组件职责

| 组件 | 用途 | 端口 |
|------|------|------|
| PostgreSQL | 用户、模板、生成记录、审计日志 | 5432 |
| MinIO | 存储生成的图片 | 9000/9001 |
| Redis | V2 用（缓存/队列），MVP 暂不用 | 6379 |

---

## 11. 豆包模型选型

| 环节 | 模型 | 价格 |
|------|------|------|
| 提示词增强 | 豆包 Doubao-Lite-4k（LLM） | 免费 |
| 文生图 | 火山引擎 Seedream 4.0 | ~0.3 元/张 |

---

## 12. RBAC 矩阵（MVP 仅数据库结构）

| 操作 | ADMIN | USER |
|------|-------|------|
| 登录注册 | ✓ | ✓ |
| 生图 | ✓ | ✓（每日额度内） |
| 看自己的生成记录 | ✓ | ✓ |
| 看他人记录 | ✓ | ✗ |
| 管理模板 | ✓（V2） | ✗ |
| 修改用户角色 | ✓（V2） | ✗ |
| 看审计日志 | ✓（V2） | ✗ |

---

## 13. 并行实现策略

11 个 Agent 独立域：
1. 脚手架 + npm 依赖
2. Tailwind 配置 + globals.css + 根 layout
3. Prisma Schema + DB 种子脚本
4. NextAuth 认证（配置 + 注册页 + 登录页）
5. 豆包 LLM 增强服务
6. Seedream 生图服务
7. MinIO 上传服务
8. API Routes（generate / templates / records / user）
9. 工作台页面（模板选择 + 提示词输入）
10. 生成结果页
11. 共享 UI 组件 + 历史记录页
