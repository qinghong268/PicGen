# PicGen — AI 生图平台（V5 Windows 本地 · 买断售卖）

面向自媒体内容创作者的 AI 配图工具。选模板、输关键词，10 秒出图。

**项目状态：** V5 Windows 绿色启动 · SQLite 本地库 · 发卡网买断售卖（2026-07-19）

- **一次买断软件能力**；生图 / 对话 / 反推费用走客户自己的 API 账户（BYOK）
- 套餐靠**授权码**解锁；设置页可跳转发卡网购买后粘贴激活
- Windows 客户路径：**解压 → 双击启动**，无需 Docker / WSL
- 多模型三槽：chat / vision / image

### 下载可运行绿色包（推荐）

请从 **[Releases](https://github.com/qinghong268/PicGen/releases)** 下载 `PicGen-win-x64.zip`（含生产构建与依赖，解压即可用）。

> 不要用仓库页绿色按钮 **Code → Download ZIP**：那是源码快照，不是绿色包，解压后无法直接当成品运行。

卖方操作（发卡、密钥、补货）：**[`docs/售卖与授权操作手册.md`](docs/售卖与授权操作手册.md)** · 推送/发 Release：**[`docs/GitHub推送步骤.md`](docs/GitHub推送步骤.md)**

---

## Windows 绿色启动（主路径）

### 客户 / 本机（已装 Node）

1. 从 [Releases](https://github.com/qinghong268/PicGen/releases) 下载并解压 `PicGen-win-x64.zip`（开发者也可克隆本仓库后自行 `node scripts/pack-win.mjs --with-node-modules`）  
2. 双击根目录 `启动.bat`（会初始化 `data/picgen.db` 并打开本机页面）  
3. 不用时双击 `停止.bat`，释放端口  

数据与上传图在仓库根 `data/`（勿提交）。开发时也可：

```powershell
cd app
copy .env.example .env
# DATABASE_URL 须为（相对 prisma/）：file:../../data/picgen.db
# LICENSE_SECRET=...（正式售卖务必改，勿提交）
npm install
npx prisma generate
npx prisma db push
npx prisma db seed
npm run dev
# http://127.0.0.1:3000
```

### 买断套餐

| 套餐 | 买断价 | 日额度* | 单次张数 | 能力要点 |
|------|--------|---------|----------|----------|
| Free | **¥0** | 30 | 1 | 文生图、快速出图、基础模板、可配模型 |
| Pro | **¥149** | 200 | 4 | + 图生图/反推、对话精修、收藏/分享、多 Provider |
| Enterprise | **¥499** | 1000 | 8 | + 批量差异、统计看板、管理向能力 |

\*日额度为本机公平使用上限，**不是**代付 Token。API 费用客户自付。

演示授权码见 `licenses/`（`demo-free.txt` / `demo-pro.txt` / `demo-enterprise.txt`）。

---

## 授权码激活与签发

1. 客户在 **设置 → 套餐**（`/settings/subscription`）粘贴授权码并激活  
2. 演示码：复制 `licenses/demo-pro.txt`（或 free / enterprise）全文粘贴  
3. 正式售卖：设置 `LICENSE_SECRET` 后批量签发（输出到 `.agent-scratch/`，勿提交）：

```powershell
cd D:\仓库\学习\广推科技全栈培训\demos\AI生图系统
$env:LICENSE_SECRET = "你的正式密钥"
node scripts/generate-license.mjs --plan pro --count 100 --out .agent-scratch/codes-pro.txt
```

无参数时打印帮助，并写入 `licenses/demo-*.txt`（演示密钥）。

购买链接配置：`config/sell.example.json` → 复制为 `config/sell.json`（已 gitignore）。详情见 [售卖与授权操作手册](docs/售卖与授权操作手册.md)。

> App 运行时的 `LICENSE_SECRET` 必须与签发时一致，否则校验失败。

---

## GitHub 禁止上传清单

**可上传：** 源码、文档、售卖手册、`config/sell.example.json`、`licenses/` 下 demo 试用码说明。

**禁止上传：**

- `.env` / 正式 `LICENSE_SECRET`
- 正式客户授权码（`.agent-scratch/` 下卡密文件）
- `data/` 用户库与上传图片
- `config/sell.json`（若含私有购买链/备注）
- 发卡网密码与平台后台凭证

---

## Docker（开发可选，非客户前置）

本地若仍要用 Postgres + MinIO 做中间件联调，可自行起 Docker；**V5 客户交付与主路径不依赖 Docker / WSL**。

```bash
# 可选：环境/docker-middleware 等既有 compose
# 客户绿色包请用上方 Windows 启动，忽略本节
```

---

## BYOK 多模型

设置页 **模型与密钥**（`/settings/models`）：

1. 添加供应商并填 Key / BaseURL  
2. 为三个能力槽各绑一个模型：**chat**（增强/精修）、**vision**（反推）、**image**（文/图生图）  
3. 保存后工作台即可用；Key 服务端加密存储，不回显全文  

### Provider 类型

| type | 说明 | 覆盖 |
|------|------|------|
| `volcengine_ark` | 火山方舟原生 | Seedream / Doubao 文本 / Vision |
| `openai_compat` | OpenAI 兼容 Chat / Images | DeepSeek、硅基流动、通义兼容、OpenAI、OpenRouter 等 |

无 Key 时走 mock / 占位图，系统仍可演示 UI。

---

## 功能亮点

| 能力 | 说明 |
|------|------|
| 快速 / 精修 | 快速：不追问一键出图；精修（Pro+）：引导追问 + 多轮改提示词 |
| 批量张数 | Free 1 / Pro 4 / Enterprise 8；按张扣日额度 |
| 历史 D 档 | 搜/藏/备注/删/批量删、分享只读链、打包 zip、轻量统计 |
| 发卡购买 | 设置页「去购买」→ 发卡网付款拿卡密 → 粘贴激活 |

---

## 演示账号

| 账号 | 密码 | 角色 | 说明 |
|------|------|------|------|
| `admin` | `admin123` | ADMIN | 模板管理；套餐仍需授权码激活 |
| `demo` | `demo123` | USER | 普通用户 |

> 注册不限邮箱格式——任意字母数字组合即可注册

---

## 路由与 API（摘要）

| 路由 | 说明 |
|------|------|
| `/workspace` | 工作台 |
| `/settings/subscription` | 买断价 + 购买链接 + **粘贴授权码激活** |
| `/settings/models` | BYOK 三槽 |
| `POST /api/license/activate` | 授权码激活 |
| `GET /api/sell` | 公开购买链接（无密钥） |

完整路由/API 表见历史文档与 `docs/系统介绍.md`。

---

## 手工验收清单（V5）

- [ ] 无 Docker：`启动.bat` / `npm run dev` + SQLite 可登录 demo/admin
- [ ] Free：快速出图；精修被拦截并提示激活 Pro
- [ ] 粘贴 `licenses/demo-pro.txt` 激活后 Pro 能力可用
- [ ] 正式密钥签发码可激活；错误密钥失败
- [ ] `config/sell.json` 配置后「去购买」打开发卡网
- [ ] `停止.bat` 后端口已释放；`.agent-scratch/` 测试码已删

---

## 项目文档

| 文件 | 内容 |
|------|------|
| [`docs/售卖与授权操作手册.md`](docs/售卖与授权操作手册.md) | 卖方：密钥、批量码、发卡网、补货 |
| `docs/系统介绍.md` | 系统概述 |
| `docs/prd.md` | 产品需求 |
| `docs/superpowers/specs/2026-07-19-picgen-v5-windows-local-sell-design.md` | V5 设计 Spec |
| `docs/superpowers/plans/2026-07-19-picgen-v5-windows-local-sell-plan.md` | V5 实现计划 |
