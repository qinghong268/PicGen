# PicGen V3 升级策划 — 半小时迭代版

**状态：** 待确认  
**目标：** 半小时内可完成的打磨优化  
**较大功能移至 V4**

---

## V3 范围（~30min，4 个可并行的独立 Task）

### Task 1: 首页已登录用户重定向（5min）

**现状：** 已登录用户访问 `/` 仍看落地页  
**修复：** `src/app/page.tsx` 改为 server component，用 `getServerSession` 检查 → 已登录 redirect `/workspace`

### Task 2: 历史记录页按类型筛选标签（10min）

**现状：** `/history` 不分类型平铺  
**修复：** 新增 tab：全部 / 文生图 / 图生图 / 反推。`GenerationRecord.type` 字段已在 DB 中。筛选用 URL query `?type=text2img`。

### Task 3: 导航栏高亮当前子路由（5min）

**现状：** Navbar `workspace` 常亮，但访问 `/workspace/img2img` 时"工作台"不亮了  
**修复：** `Navbar.tsx` 的 active 判断改为 `pathname.startsWith(link.href)`。

### Task 4: 生成记录详情补字段（10min）

**现状：** `/generate/[id]` 缺：用了哪个模型、类型标签（文生图/图生图/反推）  
**修复：** 
- API 返回新增 `modelName`（从 env 读取当前模型名）
- 前端 `PromptInfo` 新增"生图类型"和"模型"两行
- `prisma/schema.prisma` `GenerationRecord` 新增 `modelName String?` 字段（V3 写入）

---

## V4 范围（移至下个迭代，约半天）

| # | 需求 | 工作量 |
|---|------|--------|
| 1 | LiteLLM AI 网关（provider adapter + 审计 + 限流） | 3h |
| 2 | Redis 异步生图队列（提交即返回 → 后台生成 → 轮询/SSE 通知） | 2h |
| 3 | 手机号验证码登录 | 申请资质后才能做 |
| 4 | 微信扫码登录 | 同上 |
| 5 | 订阅付费墙（API 按套餐限制 img2img/reverse-prompt） | 1h |
| 6 | 订阅支付对接（Stripe/Paddle mock） | 1h |
| 7 | 对话式提示词迭代（AI 追问 → 多轮 → 确认后生图） | 2h |
| 8 | 批量生成（一次 3-5 张不同版式） | 1h |
| 9 | 收藏 + 分享链接 | 1h |
| 10 | 暗色模式切换开关 | 0.5h |
| 11 | 审计日志 UI（ADMIN 可查看） | 1h |
| 12 | API 访问令牌 + 限流 | 1h |
| 13 | 清理项目冗余文件（app/ 外残留的 prisma/ src/ 等） | 0.5h |

---

## 本次审计修复清单（V2.2，已完成）

| 修复项 | 详情 |
|--------|------|
| 模型 ID 全局修正 | `llm-enhancer` → Doubao-Seed-2.0-mini / `reverse-prompt` → Doubao-1.5-vision-lite / `image-generator` + `image-to-image` → Doubao-Seedream-4.0 |
| 三模型环境变量 | `ARK_CHAT_MODEL` / `ARK_VISION_MODEL` / `ARK_IMAGE_MODEL` 各自独立配置 |
| 文生文功能可见化 | 新增 `POST /api/enhance` + 工作台双步流程（第一步输入→点击AI增强→预览增强结果→可编辑→第二步生成） |
| Docker compose | 补 Redis 7-alpine 服务 |
| `.env.example` | 补三模型变量 |
| workspace UI | PromptInput 改为两步骤：输入 → AI增强预览 → 可编辑 → 生成 |
