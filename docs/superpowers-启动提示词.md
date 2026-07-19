# PicGen Superpowers 启动提示词

> 用法：在 Claude Code 中打开本项目目录，整段复制下方「发给 Claude Code」代码块粘贴发送。  
> 配套：已安装 `superpowers` 插件 + 全局 `superpowers-accelerated` / `fast-agent-delivery` / `dispatching-parallel-agents`。

---

## 发给 Claude Code（直接复制）

```text
你现在必须按 Superpowers 流程从 0→1（或在现有骨架上升级）交付本项目。
同时强制加载：superpowers-accelerated、fast-agent-delivery、dispatching-parallel-agents。

════════════════════════════════════
一、角色与原则
════════════════════════════════════
- 你是方案设计者 + 执行者；我是决策者。
- 每个关键议题先给 2～4 个方案（含推荐），等我拍板后再写进 spec / 继续实现。
- 一次只问一个澄清问题；想得清少问，想得糊多问并给 A/B/C。
- 禁止跳过 brainstorming 直接写代码；禁止未确认就擅自砍掉初始需求里的核心能力。
- 完成后必须可验证：页面可点、API 可调、DB 可在 Hexhub 看到、MinIO 有图。

════════════════════════════════════
二、项目位置与现状（先读盘再动手）
════════════════════════════════════
工作目录：
D:\仓库\学习\广推科技全栈培训\demos\AI生图系统

已有材料（必须先 Read，再决定「原地升级」还是「清理后重做」）：
- 项目初始说明与要求.txt（原始完整需求，优先级最高）
- docs/需求澄清摘要.md、docs/架构决策.md、docs/人定标准AI执行.md
- docs/volcengine-models.md、docs/rbac.md、docs/db/schema.md
- docs/superpowers/specs/、docs/superpowers/plans/
- app/ 下已有部分 Next.js 代码，但 `/` 仍是 create-next-app 默认页；
  业务页在 /login /register /workspace /history /generate/[id]
- 根目录 .env 已配置（勿把密钥写进文档或提交 git）

Docker 中间件（必须复用，禁止另起一套）：
路径：D:\仓库\学习\广推科技全栈培训\环境\docker-middleware\docker-compose.yml
- PostgreSQL :5432（用户 postgres / 密码 postgres）
- Redis :6379
- MinIO :9000 / 控制台 :9001（minioadmin / minioadmin）

DB 名建议：picgen（若无库则创建）。我用 Hexhub 查看完整表结构。

════════════════════════════════════
三、原始完整需求（必须覆盖，不可悄悄砍掉）
════════════════════════════════════
做一套可演示的 AI 生图全栈系统，体现 AI 全栈工程师的思考深度：

【核心 AI 能力】
1. 文生文：提示词增强（用户输入中文关键词 → 模型产出高质量生图提示词）
2. 文生图：根据提示词生成图片
3. 图生图：上传参考图 + 文本，生成新图
4. 图生文：图片反推提示词（上传图 → 产出可再用于生图的提示词）
5. 生成记录：完整历史（原 prompt / 增强后 prompt / 模型 / 尺寸 / 状态 / 结果图 / 时间）

【产品与交互】
- 先设计清晰业务流程，再设计功能界面（不要堆按钮）
- 前端 + 后端 + 对象存储；交互合理、界面好看
- UI/信息架构你先给方案我决策（视觉方向可参考：极简工具风 + 温暖调性）

【工程与权限】
- 完整数据库结构，可用 Hexhub 查看（Prisma schema + 种子数据）
- RBAC：至少 admin / user；权限落库并可演示（管理端或权限守卫都要能说清）
- 接入火山引擎豆包 / 方舟，按能力选不同模型（见下方模型表）
- 使用我 Docker 里已部署的 Postgres / Redis / MinIO

【演示账号与首页】
- 修好 `/`：不要留 Next.js 默认欢迎页；未登录进落地/登录，已登录进工作台
- 演示账号可用：admin@picgen.ai / admin123 ；demo@picgen.ai / demo123

════════════════════════════════════
四、火山方舟模型（已开通策略，优先免费额度）
════════════════════════════════════
Base URL: https://ark.cn-beijing.volces.com/api/v3
API Key: 读 .env 里的 VOLCANO_ARK_API_KEY（1 把 Key 共用，不要为每个模型新建 Key）

| 别名 | 能力 | 模型搜索名 | model 字段 / 环境变量 |
|------|------|-----------|----------------------|
| aisystem-chat | 文生文（提示词增强） | Doubao-Seed-2.0-mini（或更便宜的 lite/mini） | ARK_CHAT_MODEL / VOLCANO_MODEL_ID |
| aisystem-vision | 图生文（反推提示词） | Doubao-1.5-vision-lite（或带视觉理解的最便宜档） | ARK_VISION_MODEL |
| aisystem-image | 文生图 + 图生图 | Doubao-Seedream-4.0 | ARK_IMAGE_MODEL=doubao-seedream-4-0-250828（已开通） |

API 约定：
- 文生文 / 图生文 → POST /chat/completions
- 文生图 / 图生图 → POST /images/generations（图生图传 image 参数）
- 无 Key 或调用失败 → mock/占位降级，前端仍可演示主流程
- 只开通不调用不计费；按量后付费；优先消耗免费额度
- 禁止用贵模型（Evolving / Pro / Seedream 5.0 Pro）做默认路径

若 .env 缺 ARK_VISION_MODEL / ARK_IMAGE_MODEL，请补齐 .env.example，并提示我去控制台填真实 Model ID。

════════════════════════════════════
五、Superpowers 强制流程（按顺序，不可跳）
════════════════════════════════════

### Phase 0 — 现状审计（10 分钟内）
1. 扫目录结构、package.json、prisma schema、关键页面与 API
2. 输出「已有 / 缺失 / 与原始需求差距」对照表
3. 给我一个二选一决策：
   A. 原地升级（保留可用骨架，补图生图/反推/RBAC UI/首页等）
   B. 清理错乱重复目录后按 plan 重建
   等我确认后再继续。

### Phase 1 — Brainstorming（brainstorming skill）
围绕以下议题逐题澄清（每题给方案+推荐，我拍板）：
1. 产品定位与主用户（是否继续「自媒体封面图」）
2. 信息架构：工作台 vs 模板市场 vs 多入口
3. 四大 AI 能力的主流程与页面流转（画文字流程图即可）
4. 视觉风格
5. 注册登录范围（MVP 是否邮箱密码即可）
6. 配额与计费展示（免费额度如何体现）
7. RBAC 演示方式（仅守卫 vs 管理后台最小集）
8. Redis 用途（会话/队列/限流，MVP 用不用）

产出：写入 docs/superpowers/specs/YYYY-MM-DD-picgen-full-design.md
我确认后才能进入下一阶段。

### Phase 2 — Writing Plans（writing-plans skill）
把已确认 spec 拆成可执行任务：
- 依赖优先：DB/Prisma → Auth/RBAC → MinIO → AI 适配层 → 核心流程页 → 历史/配额 → 打磨
- 每个任务约 3～5 分钟 AI 可完成粒度；写清文件路径与接口契约
- 产出：docs/superpowers/plans/YYYY-MM-DD-picgen-full-plan.md

### Phase 3 — 实现（subagent-driven-development / executing-plans）
- SDD 层：Task 顺序执行，每 Task 有 review gate
- Task 内部：独立文件/页面可用 dispatching-parallel-agents 并行
- 脚手架：若 package.json 已存在，禁止再 create-next-app；npm 慢则切 npmmirror
- 所有改动限制在 demos/AI生图系统/ 内（Docker compose 只读复用）

### Phase 4 — 验证（verification-before-completion）
验收清单（全部勾完才算完成）：
□ npm run build 无 error
□ / 不是 Next 默认页
□ /login /register /workspace /history /generate/[id] 可访问
□ 文生文增强可调通（或明确 mock）
□ 文生图可出图并写入 MinIO，DB 有 GenerationRecord
□ 图生图：可上传参考图并生成
□ 图生文：可上传图并反推提示词，可一键填入生图框
□ 生成记录可按时间倒序查看详情
□ RBAC：admin 与 user 行为差异可演示
□ Hexhub 可看到完整表（User/Role/Template/GenerationRecord/Audit 等）
□ 控制台无阻塞性 error
□ README 更新启动步骤与演示账号

════════════════════════════════════
六、技术约束（默认，若要改必须先问我）
════════════════════════════════════
- 栈：Next.js 14 App Router + TypeScript + Tailwind + Prisma + NextAuth
- DB：PostgreSQL（Docker）
- 存储：MinIO（Docker）
- 缓存：Redis（Docker）——有明确收益再用，不要为用而用
- AI：火山方舟 OpenAI 兼容 SDK，抽象成 adapter（chat / vision / image），便于换模型
- 密钥只在 .env；.gitignore 必须忽略 .env

════════════════════════════════════
七、交付物清单
════════════════════════════════════
1. 可运行的全栈应用
2. Prisma schema + seed（Hexhub 可见）
3. Superpowers spec + plan（落盘 docs/superpowers/）
4. 更新后的 README（启动 / 账号 / 路由 / 模型说明）
5. 简短「架构思考」段落（写入 docs/架构决策.md 或 README）：说明为何这样拆流程、模型、RBAC、存储——体现全栈思考深度

════════════════════════════════════
八、现在开始
════════════════════════════════════
先做 Phase 0 现状审计，输出差距表 + A/B 升级策略，然后停下来等我确认。
确认后进入 Phase 1 Brainstorming。不要直接写业务代码。
```

---

## 使用说明（给你自己看）

1. 在 Claude Code 中 `cd` 到 `demos/AI生图系统`
2. 确认 Docker 中间件已 `docker compose up -d`
3. 粘贴上方代码块发送
4. 等它给出「现状审计 + A/B」后，你回复例如：
   - `选 A，原地升级`
   - 或 `选 B，清理重复目录后按 plan 重建`
5. Brainstorming 阶段继续用短句拍板：`选你的推荐` / `选 B` / `稍温和一点`

## 与上一版 MVP 的关键差异

上一轮为赶时间砍掉了图生图、反推提示词、完整 RBAC UI。  
本提示词按**初始说明**把这些能力重新列为必须项，并强制 Superpowers 四阶段，避免再直接脚手架堆代码。
