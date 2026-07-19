# PicGen V5 — Windows 本地嵌入 + 发卡售卖设计

**日期：** 2026-07-19  
**状态：** 待用户审阅  
**项目：** `demos/AI生图系统`（PicGen）  
**前置：** V4 可售卖买断 · BYOK（Docker + PostgreSQL + MinIO）已实现；本设计解决「客户机无 Docker / 无 WSL」与「卖家不值守收款」  

**已锁定决策：**

| 项 | 决策 |
|----|------|
| 目标系统 | 仅 Windows 10/11 |
| 中间件 | **不用** Docker、WSL、Redis；不依赖需翻墙才能装的运行时 |
| 数据 | SQLite 单文件 + 本地 `data/uploads/` |
| 分发 | GitHub 公开源码 + Release 绿色 zip（可附便携 Node）；安装形态由卖方定，默认绿色包 |
| 升档购买 | **预生成授权码 + 发卡网自动发货**；应用内跳转购买链接 → 用户粘贴卡密激活 |
| 收款 | 卖方仅有微信个人收款码时，**不**走个人码验票；验票与发卡由发卡平台完成 |
| 卖家日常 | 零值守；库存不足时再批量导码 |
| 测试卫生 | 测完必须释放端口、删除测试产生的无用文件/目录 |

---

## 1. 目标与成功标准

### 1.1 目标

1. 客户从 GitHub 下载后，**不解依赖 Docker**，解压双击即可使用。  
2. 公开下载默认 **Free**；Pro / Enterprise 必须有效授权码。  
3. 用户点击升级 → 发卡网付款 → 自动获码 → 粘贴激活，**卖方全程不必在线确认**。  
4. 提供卖方《售卖与授权操作手册》，并明确 GitHub 可公开 / 严禁公开清单。  
5. 开发与验收测试结束后，**消除测试副作用**（端口、临时文件、测试库）。

### 1.2 成功标准

| 标准 | 验收 |
|------|------|
| 无 Docker 启动 | 干净 Windows（无 Docker Desktop）解压 Release → 启动 → 打开本地页 |
| 存储 | 数据落在 `data/picgen.db` 与 `data/uploads/`；无 Postgres/MinIO 进程 |
| 授权门禁 | 无正式码不能升 Pro/Enterprise；HMAC 校验失败拒绝 |
| 购买闭环 | 配置购买链接后，「升级」打开发卡页；粘贴卡密可激活 |
| GitHub | 仓库无 `.env`、无正式 `LICENSE_SECRET`、无正式客户码批量文件 |
| 测试卫生 | CI/本地测完无残留占用端口；`.agent-scratch/` 与测试临时目录已清 |

### 1.3 非目标

- 微信个人收款码自动验票 / 应用内原生微信支付  
- macOS / Linux 安装包  
- 卖方云端代调用客户 Token  
- 本轮强制上架某一具体发卡品牌（手册给通用步骤 + 推荐类型）

---

## 2. 运行与安装架构

```
PicGen-win-x64/
  PicGen.exe 或 启动.bat      # 拉起便携 Node + next start
  runtime/node/               # 便携 Node（Release 附带；源码仓可不进大文件）
  app/                        # Next 生产构建或源码+构建脚本
  data/                       # 运行时生成（gitignore）
    picgen.db
    uploads/
  config/
    sell.json                 # 购买链接等非密钥配置（可进仓库的模板）
  licenses/                   # 仅 README + demo 试用码
```

### 2.1 相对 V4 的替换

| V4 | V5 |
|----|-----|
| PostgreSQL（Docker） | SQLite（`file:./data/picgen.db`） |
| MinIO | 本地目录 + 现有 `/api/images` 风格代理 |
| Redis | 不使用 |
| `npm run dev` + 中间件文档 | 绿色包一键启动；开发者仍可用本机 Node 开发 |

### 2.2 首次启动

1. 检测 `data/` 可写；不可写则中文报错退出。  
2. Prisma migrate / db push（SQLite）+ seed（Free/Pro/Enterprise 套餐 + 模板 + demo 用户策略按现网约定）。  
3. 监听端口：默认 `3000`；占用则尝试 `3001`…并写入 `data/last-port.txt` 供停止脚本使用。  
4. 自动打开浏览器（可选）。

### 2.3 停止与清理（产品侧）

- 提供 `停止.bat`：读取 `data/last-port.txt` / pid 文件，结束本应用 Node 进程并**释放端口**。  
- 不删除用户 `data/`（除非用户选「卸载并清除数据」）。

---

## 3. 授权与发卡购买

### 3.1 授权模型（继承 V4）

- HMAC 授权码：`planCode|perpetual|iat` + 签名；密钥 `LICENSE_SECRET`。  
- 激活：设置页粘贴 → 服务端校验 → 更新订阅与 `dailyQuota` / `maxBatch`。  
- GitHub 可放 `licenses/demo-*.txt`（试用）；**正式码只用卖方私密 SECRET 签发，不进公开仓**。

### 3.2 购买用户路径

1. 设置 → 套餐 →「升级 Pro / Enterprise」。  
2. 使用 `config/sell.json`（或环境变量）中的 `buyUrlPro` / `buyUrlEnterprise` 打开系统浏览器。  
3. 用户在发卡网支付（平台支持微信等）→ **自动收到卡密=授权码**。  
4. 回到 PicGen → 粘贴激活 → 门禁与额度立即生效。  
5. UX：激活框支持「从剪贴板粘贴」；购买页打不开时可复制链接。

### 3.3 卖方一次性与日常

| 频率 | 动作 |
|------|------|
| 一次 | 设正式 `LICENSE_SECRET`；注册发卡网；建两个商品；填购买链接进 `sell.json` |
| 日常 | **无** |
| 偶尔 | 码售罄 → 跑生成脚本 → 导入发卡网库存 |

详细步骤见：`docs/售卖与授权操作手册.md`。

### 3.4 个人收款码

- 可仅作为发卡平台结算/提现侧配置（视平台规则），**不**作为 PicGen 内验票依据。  
- 若平台要求绑定商户而非个人码，卖方需按平台要求升级；应用侧协议不变（仍是「链接 + 卡密」）。

---

## 4. GitHub 公开范围与建仓

### 4.1 应上传

- `app/` 源码（无密钥）、Prisma schema（含 SQLite 切换后的版本）、脚本、文档  
- `docs/`（本 spec、计划、售卖操作手册、系统介绍等）  
- `licenses/README.md` + demo 试用码（可选）  
- `config/sell.example.json`  
- 根 `README.md`（无 Docker 启动 + 购买激活说明）  
- `.gitignore`：`.env`、`data/`、`node_modules/`、正式码目录、便携 runtime 可选忽略规则  

### 4.2 严禁上传

- `.env`、真实 `LICENSE_SECRET`、`PROVIDER_SECRET`  
- 正式客户授权码列表、发卡网后台账号密码  
- 用户数据库与上传图片  
- 仅本机调试用的临时脚本输出（应落 `.agent-scratch/` 且忽略）  

### 4.3 建仓推送（实现阶段执行）

在用户已 `gh auth login` 的前提下：

1. 于合适目录 `git init`（当前 demos 目录尚非 git 仓）  
2. `gh repo create <name> --public --source=. --remote=origin`  
3. 推送 `main`  
4. 打 Tag + Release，上传绿色 zip 附件  

本设计批准并完成 implementation plan 之前，**不**提前建仓推送。

---

## 5. 错误处理

| 场景 | 行为 |
|------|------|
| 购买链接未配置 | 升级按钮提示「卖方未配置购买链接」，仍可手动激活 |
| 发卡页失败 | 复制链接 + 客服话术（见操作手册） |
| 授权码无效 | 403/明确错误，不改套餐 |
| 端口占用 | 自动换端口或提示运行「停止」后重试 |
| 磁盘不可写 | 启动失败并说明解压到可写路径 |

---

## 6. 测试策略与测试卫生（强制）

### 6.1 测试

- **TDD：** license、路径解析、本地存储、sell.json 读取等纯逻辑先写 Jest。  
- **手工：** 无 Docker 机解压启动；激活 demo/正式码；模拟购买链接跳转。  
- 开发机若仍保留 Docker，仅作对比，**不以 Docker 为 V5 交付前提**。

### 6.2 测完消除影响（硬性）

实现与验收时必须遵守：

1. **端口：** 凡测试启动的 `next dev` / `next start` / 预览服务，结束后杀掉对应 PID；用 `data/last-port.txt` 或测试夹具记录的端口做释放；禁止留悬空监听。  
2. **文件：** 测试用 SQLite、假 uploads、临时 zip、屏幕截图等一律写在  
   - `app/.agent-scratch/` 或系统临时目录；  
   - `afterAll` / 脚本 `finally` 中删除；  
   - 不得污染用户真实 `data/` 或把垃圾提交进 Git。  
3. **环境变量：** 测试改写的 `LICENSE_SECRET` 等在进程结束恢复；不写入用户 `.env`。  
4. **数据库：** 集成测试用临时 db 文件，测完删除；若误用开发库 seed，测后按手册恢复或重新 seed。  
5. **验收清单勾选：** 「端口已释放」「临时目录已空」两项不勾不得标完成。

---

## 7. 实现分期（供 writing-plans 拆 Task）

1. Prisma SQLite + 本地存储适配 + 启动/停止脚本  
2. sell.json + 设置页升级跳转 UX  
3. 售卖操作手册定稿 + README / .gitignore  
4. Release 打包脚本（便携 Node + 构建）  
5. （可选，用户授权后）`gh` 建公开仓、推送、发 Release  
6. 全量测试 + **测试卫生清理**

---

## 8. Spec 自检

- 无 TBD 占位；个人码限制与发卡方案一致。  
- 与 V4 授权/BYOK 不冲突，仅替换运行时依赖与购码渠道。  
- 范围可单仓单计划交付；发卡品牌不绑死以免阻塞。  
- 「全自动」= 发卡平台自动发码 + 本地激活，不是个人码 webhook。

---

## 9. 文档交付物

| 文件 | 用途 |
|------|------|
| 本 spec | 设计真源 |
| `docs/售卖与授权操作手册.md` | 卖方生成码、上架发卡、补货、客服话术 |
| 后续 `docs/superpowers/plans/2026-07-19-picgen-v5-windows-local-sell-plan.md` | 实现计划（spec 批准后） |
