# 人定标准、AI 执行

**项目：** PicGen  
**方法论：** 你拍板决策 → AI 负责执行与验证  
**版本：** V2 优先批完成  
**日期：** 2026-07-16

---

## 一、核心原则

```
你定： 目标、边界、优先级、质量标准
AI 做： 方案设计、编码、构建、修复
```

你不是"让 AI 随便做"——你每一轮都给了明确指令。AI 的产出是**在窄边界内的高密度执行**，不是你撒手不管。

---

## 二、你拍了哪些关键决策

| 决策领域 | 你拍的内容 | 为何必须人拍 |
|----------|-----------|------------|
| **产品场景** | 自媒体创作者 SaaS | AI 不知道你要卖给谁 |
| **MVP 优先级** | 封面图 → 产品摆拍，先封面图 | AI 会贪心想全做 |
| **视觉风格** | 极简工具风 + 温暖调性 + "稍微温和一点" | 审美无法由 AI 量化 |
| **用户注册** | 手机/微信优先，邮箱不能必须 | 有运营经验判断 |
| **计费模式** | 简单：免费额度 + 基础订阅，两层 | AI 容易过度设计 |
| **开发速度** | 1-2 小时硬约束 | 时间成本只有你知道 |
| **AI 模型** | 确认 Seedream 4.0，接受 0.3 元/张 | 成本决策只有你做 |
| **质量取舍** | "不够美观的需调试" / "快速开发" 之间选快 | AI 不知道哪个优先级更高 |

---

## 三、验收标准（你认可的"做完"定义）

### 页面级验收

| 页面 | 标准 | 验收方法 |
|------|------|----------|
| `/login` | 表单可用，demo 账号可登录 | Chrome DevTools 实测 |
| `/register` | 可注册新账号，跳转登录页 | Chrome DevTools 实测 |
| `/workspace` | 5 模板可选择，输入 prompt + 选尺寸后点生成 | 登录后访问 |
| `/generate/[id]` | 已生成图大图展示 + prompt 信息 + 复制按钮 | 生图完成后跳转 |
| `/history` | 历史记录网格，按时间倒序 | 有记录时展示 |

### 数据流验收

| 链路 | 标准 | 验收方法 |
|------|------|----------|
| 提示词增强 | 输中文 → LLM 产出英文 prompt | API 响应检查 |
| 生图 | prompt → Seedream 产图 → 返回 URL | API 响应含 imageUrl |
| 存图 | 生图 URL → MinIO bucket → 永久 URL | MinIO Console 查看 |
| 写记录 | 全部钩子 → GenerationRecord status=COMPLETED | DB 查询 |
| 配额 | 每张消耗后 dailyQuota -1 | `/api/user/quota` GET |

### 工程级验收

| 标准 | 是否通过 |
|------|----------|
| `npm run build` 零 error | 通过 |
| 所有页面可访问 | 通过（Chrome DevTools MCP 验证） |
| 中间件保护未登录路由 | 通过 |
| 控制台 0 error | 通过 |
| 所有文件约束在 `demos/AI生图系统/` | 通过 |

---

## 四、哪些是 AI 做的（你不需要管的）

| 层 | V1 AI 执行 | V2 增量 |
|----|-----------|---------|
| **Schema** | 4 张表 + 种子 | +2 张表（SubscriptionPlan/UserSubscription）+2 字段（type/sourceImageUrl） |
| **API 设计** | 8 端点 | +6 端点（img2img/reverse-prompt/admin CRUD/subscription） |
| **前端组件** | 11 组件 | +7 组件（ImageUpload/ReversePromptResult/TemplateList/TemplateForm/PlanCard + 3 页面） |
| **AI 服务层** | LLM 增强 + text2img | +image-to-image + reverse-prompt（vision 模型） |
| **TDD** | V1 无测试 | +4 测试文件（31 用例） |
| **并行策略** | 10 Agent | 4 Agent TDD 并行 |
| **错误处理** | mock 降级 | +img2img mock + reverse-prompt mock |

---

## 六、V2 验收标准增量

### 新页面验收
| 页面 | 标准 | 结果 |
|------|------|------|
| `/workspace/img2img` | 上传图片 → 描述场景 → 生成结果 | Build 通过 |
| `/workspace/reverse-prompt` | 上传图片 → 分析风格 → 产出 prompt → 可复制 | Build 通过 |
| `/admin/templates` | ADMIN 可见 CRUD，USER 403 | Build 通过 |
| `/settings/subscription` | 三档套餐卡片，可切换 | Build 通过 |

### V2 Build
| 指标 | V1 | V2 |
|------|----|----|
| 路由数 | 15 | 22 |
| API 端点 | 8 | 14 |
| 测试文件 | 0 | 4（31 用例） |
| 页面 | 5 | 9（+落地页/图生图/反推/管理/套餐） |

### 第六轮修复：对照文档审计
| 发现问题 | 修复 |
|----------|------|
| `/` 是 Next.js 默认页 | 替换为 PicGen 落地页（功能介绍 + 注册 CTA） |
| `.gitignore` 未忽略 `.env` | 添加 `.env` |
| middleware 未保护 `/admin` `/settings` | 添加保护和 matcher |
| 反推结果缺少"一键填入工作台" | `ReversePromptResult` 新增"去工作台使用"按钮 + sessionStorage 传递 |
| 注册 API 强制邮箱格式 | 改为允许任意字母数字 |
| 种子账号含 `@` 无效 | 改为 `admin` / `demo` |
| DATABASE_URL 错误 | 修复为直连 PostgreSQL |
| 两个 README 混乱 | 合并为根目录一份完整 README |

## 七、Phase 4 最终验收清单

```
[x] npm run build 无 error
[x] / 不是 Next 默认页 — PicGen 落地页
[x] /login /register /workspace /history /generate/[id] 可访问
[x] /workspace/img2img /workspace/reverse-prompt /settings/subscription /admin/templates 可访问
[x] 文生文增强可调通（mock 降级）
[x] 文生图可出图（mock 占位图，真实 API Key 接入即用）
[x] 图生图：上传参考图并生成（/workspace/img2img）
[x] 图生文：上传图反推提示词 + 一键填入工作台（sessionStorage）
[x] 生成记录按时间倒序分页（/history）
[x] RBAC：admin 进 /admin/templates CRUD；user 被 403+重定向
[x] DB 6 表完整（User/PromptTemplate/GenerationRecord/AuditLog/SubscriptionPlan/UserSubscription）
[x] 控制台无阻塞性 error
[x] README 更新
[x] .gitignore 含 .env
[x] middleware 保护 /workspace /generate /history /admin /settings
[x] 注册不强制邮箱格式
```

---

## 五、下次如果有类似项目，流程可复用

```
1. 你给一句话需求 + 硬约束（"1-2 小时"、"自媒体"、"不强迫邮箱"）
2. AI 逐题追问（每次只问一个），你选 A/B/C 或"你的推荐没问题"
3. AI 输出完整 spec → 你最后确认
4. AI 写 plan → 自动进入 SDD 实现
5. 10+ agent 并行编码
6. Build → E2E → 验证
7. 补充文档（需求澄清 / 架构决策 / 数据模型 / RBAC / 模型选型）
```

**全程你做的：回答问题 + 最后一轮确认。全程 AI 做的：设计、编码、修复、文档。**
