# PicGen V5 Windows Local + 发卡售卖 Implementation Plan

> **For agentic workers:** 用户指定 **TDD（测试先行）**，优先本会话内联或 `executing-plans`；**不要用 SDD**，除非用户改口。Steps 用 checkbox（`- [ ]`）跟踪。测完必须释放端口并删除临时文件（见 Global Constraints）。

**Goal:** 将 PicGen 从 Docker/Postgres/MinIO 依赖改为 Windows 绿色包（SQLite + 本地上传），并打通「设置页升级 → 发卡网购买 → 粘贴授权码激活」无人值守售卖；可选 `gh` 建公开仓推送。

**Architecture:** Prisma 切 SQLite（`data/picgen.db`）；`storage` 改本地 `data/uploads`；根目录启动/停止脚本管理端口与 PID；`config/sell.json` 提供购买链接；授权仍用现有 HMAC `license.ts`；正式码批量输出到 `.agent-scratch/` 勿进 Git。

**Tech Stack:** Next.js 14、Prisma 5 + SQLite、现有 NextAuth/Jest、Windows `.bat` + 可选便携 Node、`gh`（建仓任务）。

**Spec:** `docs/superpowers/specs/2026-07-19-picgen-v5-windows-local-sell-design.md`  
**卖方手册:** `docs/售卖与授权操作手册.md`

## Global Constraints

- 仅 Windows 10/11 交付；禁止把 Docker/WSL 列为客户前置。
- 禁止提交：`.env`、正式 `LICENSE_SECRET`、正式客户码、`data/` 用户库与图片。
- 测试文件只写 `app/.agent-scratch/` 或 OS temp；`afterAll`/脚本 `finally` 删除。
- 凡启动 `next`/预览服务：结束后杀进程并释放端口；可用 `data/last-port.txt` / `data/picgen.pid`（运行时）或测试夹具记录。
- 无 git 仓时跳过 commit 步骤，勾选进度即可；建仓在 Task 8。
- 继续 TDD：先红后绿；`npx jest --config jest.config.js <file> --no-coverage`。

---

## File map

| 路径 | 职责 |
|------|------|
| `app/prisma/schema.prisma` | `provider = "sqlite"` |
| `app/.env.example` | `DATABASE_URL=file:../data/picgen.db` 等 |
| `app/src/lib/paths.ts` | 解析 `data/` 根目录（开发/打包） |
| `app/src/lib/storage.ts` | 本地上传，去掉 MinIO 硬依赖 |
| `app/src/app/api/images/[filename]/route.ts` | 读本地文件 |
| `app/src/app/api/upload/route.ts` | 写本地 |
| `app/src/lib/sell-config.ts` | 读 `config/sell.json` |
| `config/sell.example.json` | 购买链接模板 |
| `启动.bat` / `停止.bat` | 一键起停 + 端口释放 |
| `scripts/generate-license.mjs` | 支持 `--plan/--count/--out` |
| `scripts/pack-win.mjs` | 打绿色 zip（可选便携 Node 说明） |
| `docs/` + 根 `README.md` + 根 `.gitignore` | 文档与忽略规则 |
| `.agent-scratch/` | 测试与正式码临时输出（gitignore） |

---

### Task 1: 路径助手 + SQLite Prisma

**Files:**
- Create: `app/src/lib/paths.ts`
- Create: `app/src/__tests__/paths.test.ts`
- Modify: `app/prisma/schema.prisma`（datasource → sqlite）
- Modify: `app/.env.example`
- Create: 仓库根 `data/.gitkeep`（可选）

**Interfaces:**
- Produces: `getDataDir(): string`, `getDbPath(): string`, `getUploadsDir(): string`
- 默认：相对仓库根 `data/`（从 `app/` 运行为 `path.join(process.cwd(), '..', 'data')` 当 cwd 为 app；若 `PICGEN_DATA_DIR` 有值则用之）

- [ ] **Step 1: 写失败测试**

```ts
// app/src/__tests__/paths.test.ts
import path from "path";
import fs from "fs";
import os from "os";

describe("paths", () => {
  const prev = process.env.PICGEN_DATA_DIR;
  afterEach(() => {
    if (prev === undefined) delete process.env.PICGEN_DATA_DIR;
    else process.env.PICGEN_DATA_DIR = prev;
  });

  it("uses PICGEN_DATA_DIR when set", async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "picgen-data-"));
    process.env.PICGEN_DATA_DIR = dir;
    jest.resetModules();
    const { getDataDir, getUploadsDir } = await import("@/lib/paths");
    expect(getDataDir()).toBe(dir);
    expect(getUploadsDir()).toBe(path.join(dir, "uploads"));
    fs.rmSync(dir, { recursive: true, force: true });
  });
});
```

- [ ] **Step 2: 跑测试确认失败**

Run: `cd app && npx jest --config jest.config.js src/__tests__/paths.test.ts --no-coverage`  
Expected: FAIL（模块不存在）

- [ ] **Step 3: 最小实现 `paths.ts`**

```ts
import path from "path";
import fs from "fs";

export function getDataDir(): string {
  if (process.env.PICGEN_DATA_DIR) return path.resolve(process.env.PICGEN_DATA_DIR);
  // next/prisma cwd 通常是 app/
  return path.resolve(process.cwd(), "..", "data");
}

export function getDbPath(): string {
  return path.join(getDataDir(), "picgen.db");
}

export function getUploadsDir(): string {
  return path.join(getDataDir(), "uploads");
}

export function ensureDataDirs(): void {
  fs.mkdirSync(getUploadsDir(), { recursive: true });
}
```

- [ ] **Step 4: 改 schema datasource**

```prisma
datasource db {
  provider = "sqlite"
  url      = env("DATABASE_URL")
}
```

`.env.example`：

```
DATABASE_URL="file:../data/picgen.db"
LICENSE_SECRET="change-me-in-production"
```

本地 `.env` 同步改 `DATABASE_URL`（勿提交）。然后：

```
cd app
npx prisma generate
npx prisma db push
npx prisma db seed
```

Expected: 生成 `data/picgen.db`；seed 含 Free/Pro/Enterprise。

- [ ] **Step 5: 跑 paths 测试通过；清理临时目录（测试内已 rm）**

- [ ] **Step 6: Commit（若已有 git）** 否则勾选跳过

---

### Task 2: 本地存储替换 MinIO

**Files:**
- Create: `app/src/__tests__/storage-local.test.ts`
- Modify: `app/src/lib/storage.ts`
- Modify: `app/src/app/api/images/[filename]/route.ts`
- Modify: `app/src/app/api/upload/route.ts`
- Modify: `app/src/app/api/generate/img2img/route.ts`（去掉直连 Minio 读流，改读本地/uploads）

**Interfaces:**
- Produces: `uploadImage(imageUrl|buffer 逻辑保持返回 `/api/images/${filename}`)`；`saveUploadBuffer(buf, filename)`；`readUpload(filename): Buffer | null`
- Consumes: `getUploadsDir`, `ensureDataDirs`

- [ ] **Step 1: 失败测试**

```ts
describe("storage local", () => {
  it("writes and reads under PICGEN_DATA_DIR", async () => {
    const path = await import("path");
    const fs = await import("fs");
    const os = await import("os");
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "picgen-up-"));
    process.env.PICGEN_DATA_DIR = dir;
    jest.resetModules();
    const { saveUploadBuffer, readUpload } = await import("@/lib/storage");
    const name = "t.png";
    await saveUploadBuffer(Buffer.from([1, 2, 3, 4]), name);
    const got = await readUpload(name);
    expect(got?.equals(Buffer.from([1, 2, 3, 4]))).toBe(true);
    fs.rmSync(dir, { recursive: true, force: true });
    delete process.env.PICGEN_DATA_DIR;
  });
});
```

- [ ] **Step 2: 跑红**

Run: `npx jest src/__tests__/storage-local.test.ts --no-coverage`  
Expected: FAIL

- [ ] **Step 3: 重写 `storage.ts`（去掉 minio 依赖调用）**

核心逻辑：`ensureDataDirs` → 写 `path.join(getUploadsDir(), filename)` → 返回 `` `/api/images/${filename}` ``；`uploadImage` 仍先 fetch URL 再 `saveUploadBuffer`。

- [ ] **Step 4: 改 images/upload/img2img 路由读本地文件**；`package.json` 可保留 `minio` 依赖本轮不强制删除（YAGNI：下一任务再清依赖亦可）。

- [ ] **Step 5: 测试绿；确认临时目录已删**

- [ ] **Step 6: Commit 或勾选**

---

### Task 3: sell 配置 + 套餐页「去购买」

**Files:**
- Create: `config/sell.example.json`
- Create: `app/src/lib/sell-config.ts`
- Create: `app/src/__tests__/sell-config.test.ts`
- Create: `app/src/app/api/sell/route.ts`（GET 返回公开购买链接，无密钥）
- Modify: `app/src/app/settings/subscription/page.tsx`

**Interfaces:**
- Produces: `loadSellConfig(): { buyUrlPro: string; buyUrlEnterprise: string; supportNote: string }`
- 查找顺序：`PICGEN_SELL_CONFIG` 路径 → 仓库根 `config/sell.json` → `sell.example.json` → 空字符串

- [x] **Step 1: 失败测试** — 指向临时 json，断言 `buyUrlPro` 读出。

- [x] **Step 2: 实现 `sell-config.ts` + example json：**

```json
{
  "buyUrlPro": "",
  "buyUrlEnterprise": "",
  "supportNote": "付款后在发卡订单页复制卡密，回到本页粘贴激活。"
}
```

- [x] **Step 3: GET `/api/sell` 返回 JSON**（可匿名或需登录均可，推荐需登录）。

- [x] **Step 4: 套餐页** 在 Pro/Enterprise 卡片加按钮「去购买升级」：`window.open(buyUrl)`；无 URL 时 toast「卖方未配置购买链接」。激活区加「从剪贴板粘贴」按钮。

- [x] **Step 5: Jest 绿；更新手册中「sell.json」路径若有出入**

- [x] **Step 6: Commit 或勾选**（无 git / 未要求 commit，跳过）

---

### Task 4: 启动 / 停止脚本（端口释放）

**Files:**
- Create: 仓库根 `启动.bat`
- Create: 仓库根 `停止.bat`
- Create: `scripts/write-port.mjs`（可选，由启动脚本调用）
- Modify: `app/package.json` 增加 `"start:local": "next start -p 3000"` 等

**Interfaces:**
- `data/last-port.txt`、`data/picgen.pid`（gitignore 的 data 下）

- [x] **Step 1: 编写 `启动.bat`**（示意）

```bat
@echo off
cd /d "%~dp0app"
if not exist "..\data" mkdir "..\data"
set DATABASE_URL=file:../data/picgen.db
set PICGEN_DATA_DIR=%~dp0data
call npx prisma db push
call npx prisma db seed
set PORT=3000
echo %PORT%> "%~dp0data\last-port.txt"
start /b cmd /c "npm run start -- -p %PORT%"
echo PicGen starting on http://127.0.0.1:%PORT%
start http://127.0.0.1:%PORT%
```

（实现时：检测 node；端口占用则试 3001；用 PowerShell 写 PID 更稳。）

- [x] **Step 2: 编写 `停止.bat`**

```bat
@echo off
set /p PORT=<"%~dp0data\last-port.txt"
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :%PORT% ^| findstr LISTENING') do taskkill /F /PID %%a
echo Released port %PORT%
```

- [x] **Step 3: 手工验证** 启动 → 浏览器可开 → 停止 → `netstat` 无监听；删测试若改了 seed 可再 seed。

- [x] **Step 4: Commit 或勾选**（本会话跳过 commit）

---

### Task 5: 授权码批量生成增强

**Files:**
- Modify: `scripts/generate-license.mjs`
- Create: 根 `.gitignore`（含 `.agent-scratch/`、`data/`、`.env`、`config/sell.json`）
- Create: `.agent-scratch/.gitkeep`

**Interfaces:**
- CLI: `node scripts/generate-license.mjs --plan pro --count 10 --out .agent-scratch/codes-pro.txt`
- 无参数时保持现有 demo 文件行为（或打印帮助）

- [x] **Step 1: 实现 argv 解析与循环写文件**（正式码默认 out 在 `.agent-scratch/`）

- [x] **Step 2: 跑命令生成 2 个 pro 码到 scratch，用现有 `license.test` 思路校验一枚（可临时 node -e）；**然后删除该测试输出文件**

- [x] **Step 3: 更新 `docs/售卖与授权操作手册.md` 中命令与实现一致

- [x] **Step 4: Commit 或勾选**（本会话跳过 commit）

---

### Task 6: README + 文档对齐 V5

**Files:**
- Modify: `README.md`（无 Docker 主路径；Docker 标为开发可选）
- Modify: `docs/系统介绍.md`（若存在，版本 V5）
- Modify: `app/.gitignore` 与根 `.gitignore`

- [x] **Step 1: README 增加「Windows 绿色启动」章节与购买激活链接到操作手册**

- [x] **Step 2: 明确 GitHub 禁止项清单（可摘自手册 §8）**

- [x] **Step 3: Commit 或勾选**（本会话跳过 commit）

---

### Task 7: Release 打包脚本（最小可用）

**Files:**
- Create: `scripts/pack-win.mjs`
- Create: `docs/打包发布说明.md`（便携 Node 下载源建议 npmmirror，避免客户翻墙）

**Interfaces:**
- 产出：`dist/PicGen-win-x64/` 含 `app/.next` 构建、`启动.bat`、`config/sell.example.json`、不含 `.env` 密钥
- 便携 Node：文档说明卖方自行放入 `runtime/node`（脚本检测存在则打进 zip）

- [x] **Step 1: `pack-win.mjs` 执行 `next build` 并复制必要文件到 `dist/`**

- [x] **Step 2: 在本机解压模拟目录跑一次启动/停止；测完停止并删 `dist/` 下测试副本若只需验证脚本逻辑**（保留正式产物）— 已验证 `dist/PicGen-win-x64` 含 `.next`、无 `.env`/无 db；完整启动需客户 `npm install` 或 `--with-node-modules`，未在无依赖副本上挂起 next 进程

- [x] **Step 3: Commit 或勾选**（本会话跳过 commit）

---

### Task 8: GitHub 公开仓（需用户已 `gh auth login`）

**Files:** 仓库初始化与远端

- [ ] **Step 1: 确认 `gh auth status` 成功**；失败则停并告知用户登录

- [ ] **Step 2:**

```powershell
cd D:\仓库\学习\广推科技全栈培训\demos\AI生图系统
git init
# 确保 .gitignore 已就位
git add .
git status   # 人工确认无 .env / 正式码
git commit -m "feat: PicGen V5 Windows local + sell docs"
gh repo create picgen --public --source=. --remote=origin --push
```

（仓库名若被占用则用 `picgen-ai` 等，与用户确认。）

- [ ] **Step 3: （可选）`gh release create` 上传 zip**

- [ ] **Step 4: 把仓库 URL 写回 README**

---

### Task 9: 回归测试 + 测试卫生清场

**Files:** 无新功能；清理脚本可选 `scripts/test-hygiene.mjs`

- [ ] **Step 1: `cd app && npx jest --config jest.config.js --no-coverage`**  
Expected: 全绿

- [ ] **Step 2: 若有残留 next 进程 / 测试端口，执行 `停止.bat` 或 taskkill**

- [ ] **Step 3: 删除 `.agent-scratch/` 内除 `.gitkeep` 外的文件；删除测试临时 db**

- [ ] **Step 4: 勾选验收：** 端口已释放；临时目录已空；无 Docker 仍能按 README 启动（本机可暂用已装 Node 验证 SQLite 路径）

- [ ] **Step 5: 对照 spec §1.2 逐条打勾**

---

## 并行建议

```
Task1 paths+sqlite → Task2 storage → Task4 启动脚本
                 ↘ Task3 sell UI（不碰 storage）
Task5 码脚本 ‖ Task6 README
Task2/3/4 完成后 → Task7 pack → Task8 gh → Task9 清场
```

---

## Spec coverage 自检

| Spec 项 | Task |
|---------|------|
| SQLite + data/uploads | 1, 2 |
| 启动/停止与端口 | 4, 9 |
| sell 链接 + 激活 UX | 3 |
| 批量码 + 手册 | 5, 手册已有 |
| GitHub 范围与建仓 | 6, 8 |
| 测试卫生 | Global + 9 |
| 打包 Release | 7 |
| 无 Docker 客户路径 | 4, 6, 7 |

Placeholder scan: 无 TBD。类型名：`loadSellConfig` / `getUploadsDir` / `saveUploadBuffer` 前后一致。
