# 数据库 Schema 文档

**数据库：** PostgreSQL 16  
**项目：** PicGen  
**最后更新：** V2 优先批（2026-07-16）  
**Schema 位置：** `app/prisma/schema.prisma`（6 张表）

---

## 完整 Prisma Schema

```prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

// ============================================================
// 用户表
// ============================================================
model User {
  id         String   @id @default(cuid())
  email      String   @unique       // 登录邮箱
  password   String                 // bcrypt 哈希
  name       String?                // 昵称（选填）
  avatar     String?                // 头像 URL（V3）
  role       String   @default("USER")  // USER | ADMIN
  dailyQuota Int      @default(20)      // 每日生图额度（订阅切换时由 subscribeUser 更新）
  quotaDate  DateTime @default(now())   // 上次重置日期
  createdAt  DateTime @default(now())

  records      GenerationRecord[]
  subscription UserSubscription?     // V2: 当前套餐
}

// ============================================================
// 提示词模板表
// ============================================================
model PromptTemplate {
  id          String   @id @default(cuid())
  name        String                 // "小红书清新风"
  description String                 // 面向博主的风格描述
  category    String   @default("cover")  // cover | product | infographic
  size        String   @default("1024x1024")  // 默认尺寸
  promptBase  String                 // 模板文本，用 {keyword} 占位
  isActive    Boolean  @default(true)   // 软删除
  sortOrder   Int      @default(0)      // 排序权重
  createdAt   DateTime @default(now())

  records GenerationRecord[]
}

// ============================================================
// 生成记录表
// ============================================================
model GenerationRecord {
  id         String   @id @default(cuid())
  userId     String                  // FK → User
  user       User     @relation(fields: [userId], references: [id])
  templateId String?                 // FK → PromptTemplate（可选）
  template   PromptTemplate? @relation(fields: [templateId], references: [id])

  originalPrompt String             // 用户原始输入
  enhancedPrompt String?            // AI 增强后的 prompt
  imageUrl       String?            // MinIO 存储路径
  imageSize      String?            // "1024x1024" | "768x1024" | "1024x576"
  status         String   @default("PENDING")
  // PENDING → PROCESSING → COMPLETED | FAILED
  type           String   @default("text2img")  // V2: text2img | img2img | reverse-prompt
  sourceImageUrl String?  // V2: img2img 的源图片 URL

  seed        Int?
  costCredits Int      @default(1)   // 消耗额度（当前固定 1）
  createdAt   DateTime @default(now())
}

// ============================================================
// 审计日志表
// ============================================================
model AuditLog {
  id        String   @id @default(cuid())
  userId    String?                // 操作用户（可空，如注册前事件）
  action    String                 // "generate_image" | "login" | "register"
  detail    String?                // JSON 明细
  ip        String?
  createdAt DateTime @default(now())
}

// ============================================================
// V2: 订阅套餐表
// ============================================================
model SubscriptionPlan {
  id         String   @id @default(cuid())
  name       String                 // "Free" | "Pro" | "Enterprise"
  price      Int                    // 月价，单位：分（0 = 免费）
  dailyQuota Int                    // 每日生图额度
  features   String   @default("[]") // JSON array
  isActive   Boolean  @default(true)
  sortOrder  Int      @default(0)
  createdAt  DateTime @default(now())

  subscriptions UserSubscription[]
}

// ============================================================
// V2: 用户订阅关系表
// ============================================================
model UserSubscription {
  id        String   @id @default(cuid())
  userId    String   @unique           // 一个用户一条记录
  user      User     @relation(fields: [userId], references: [id])
  planId    String
  plan      SubscriptionPlan @relation(fields: [planId], references: [id])
  startDate DateTime @default(now())
  endDate   DateTime?
  status    String   @default("ACTIVE") // ACTIVE | CANCELLED | EXPIRED
  createdAt DateTime @default(now())
}
```

---

## 表说明

### User

| 列 | 类型 | 说明 |
|----|------|------|
| id | cuid | 主键，防猜 |
| email | String (unique) | 唯一登录凭证 |
| password | String | bcrypt($2a$10$) 哈希 |
| name | String? | 昵称，为空时取邮箱前缀 |
| avatar | String? | V2：头像 URL |
| role | "USER" \| "ADMIN" | RBAC（MVP UI 不体现） |
| dailyQuota | Int (default 20) | 每日生图上限 |
| quotaDate | DateTime | 每日零点重置 |
| createdAt | DateTime | 注册时间 |

**索引：** `email`（unique 自动索引），`quotaDate`（V2 加）

**种子用户：**
| email | 密码 | 角色 | 额度 |
|-------|------|------|------|
| admin@picgen.ai | admin123 | ADMIN | 999 |
| demo@picgen.ai | demo123 | USER | 20 |

### PromptTemplate

| 列 | 类型 | 说明 |
|----|------|------|
| id | cuid | 主键 |
| name | String | 模板名称（博主可见） |
| description | String | 样式描述（博主可见） |
| category | "cover" \| "product" \| … | 模板分类 |
| size | String | 默认尺寸 |
| promptBase | String | 带 `{keyword}` 占位的英文 prompt 模板 |
| isActive | Boolean | 软删除开关 |
| sortOrder | Int | 展示排序（升序） |

**种子模板（5 个）：**
| 排序 | 名称 | 尺寸 | 适用博主 |
|------|------|------|----------|
| 1 | 小红书清新风 | 1024x1024 | 美妆/穿搭/生活 |
| 2 | 公众号科技感 | 1024x1024 | 科技/商业/互联网 |
| 3 | 美食暖色调 | 1024x1024 | 美食/探店 |
| 4 | 极简品牌风 | 1024x1024 | 品牌/设计/读书 |
| 5 | 夏日活力风 | 1024x1024 | 旅行/户外/运动 |

### GenerationRecord

| 列 | 类型 | 说明 |
|----|------|------|
| id | cuid | 主键 |
| userId | String (FK) | 归属用户 |
| templateId | String? (FK) | 使用的模板 |
| originalPrompt | String | 用户原始输入 |
| enhancedPrompt | String? | AI 增强后的 English prompt |
| imageUrl | String? | MinIO URL |
| imageSize | String? | 生图尺寸 |
| status | "PENDING" \| "PROCESSING" \| "COMPLETED" \| "FAILED" | 生命周期 |
| seed | Int? | Seedream 种子值（可复现） |
| costCredits | Int (default 1) | 消耗额度 |
| createdAt | DateTime | 生成时间 |

**状态机：**
```
PENDING → PROCESSING → COMPLETED
                   ↘ FAILED
```

**索引建议（V2）：** `(userId, createdAt DESC)` 复合索引（分页查询），`(userId, createdAt, status)` for quota count。

### AuditLog

| 列 | 类型 | 说明 |
|----|------|------|
| id | cuid | 主键 |
| userId | String? | 操作人 |
| action | String | 事件类型 |
| detail | String? | JSON 扩展 |
| ip | String? | 来源 IP |
| createdAt | DateTime | 事件时间 |

**当前记录的事件：**
- `generate_image` — 每次调用生图 API（含 text2img、img2img）
- `generate_img2img` — 图生图
- `reverse_prompt` — 反推提示词
- `login` — V3
- `register` — V3

### SubscriptionPlan（V2）

| 列 | 类型 | 说明 |
|----|------|------|
| id | cuid | 主键 |
| name | String | "Free" \| "Pro" \| "Enterprise" |
| price | Int | 月价（分），0 = 免费 |
| dailyQuota | Int | 每日生图上限 |
| features | String | JSON array，如 `["AI 提示词增强","5 个风格模板"]` |
| isActive | Boolean | 套餐开关 |
| sortOrder | Int | 排序（低价在前） |

**种子数据（3 个套餐）：**
| name | price | dailyQuota | features |
|------|-------|-----------|----------|
| Free | 0 | 20 | AI 提示词增强、5 风格模板、记录保存 |
| Pro | 99 元/月 | 200 | + 图生图、反推提示词、优先队列 |
| Enterprise | 499 元/月 | 1000 | + API 接入、定制模板、专属客户经理 |

### UserSubscription（V2）

| 列 | 类型 | 说明 |
|----|------|------|
| id | cuid | 主键 |
| userId | String (unique) | FK → User，一对一 |
| planId | String (FK) | FK → SubscriptionPlan |
| startDate | DateTime | 订阅开始 |
| endDate | DateTime? | 到期时间（月订阅 = startDate + 30d） |
| status | "ACTIVE" \| "CANCELLED" \| "EXPIRED" | 订阅状态 |

---

## ER 关系图（V2）

```
User ──1:1── UserSubscription ──N:1── SubscriptionPlan
  │
  ├──1:N── GenerationRecord ──N:1── PromptTemplate
  │            │ type: text2img | img2img | reverse-prompt
  │            │ sourceImageUrl: 源图（img2img/reverse-prompt 时）
  └──1:N── AuditLog (userId 可空)
```

- 一个 User 有一条 UserSubscription（默认 Free）
- 一个 User 有多条 GenerationRecord（按 type 分三类）
- 切换套餐时 `subscribeUser()` 自动更新 `User.dailyQuota`
