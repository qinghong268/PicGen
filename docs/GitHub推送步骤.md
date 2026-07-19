# GitHub 公开仓推送与 Release（正式绿色包）

公开仓：https://github.com/qinghong268/PicGen

**重要区分**

| 产物 | 给谁 | 是否含正式 `LICENSE_SECRET` |
|------|------|------------------------------|
| GitHub **Release** 里的 `PicGen-win-x64.zip` | 所有人（公开下载） | **否**（演示密钥 + demo 授权码） |
| 本地 `dist/PicGen-客户交付包-win-x64.zip` | 闲鱼/付费买家 | **是**（勿上传 GitHub） |

访客点仓库绿色 **Code → Download ZIP** 只会下到**源码**（像开发测试仓），**不是**可双击运行的绿色包。  
正式可运行包必须从 **Releases** 下载 `PicGen-win-x64.zip`。

---

## 1. 登录 gh（只需一次）

```powershell
& "C:\Program Files\GitHub CLI\gh.exe" auth login
```

选 GitHub.com → HTTPS → 浏览器登录。

---

## 2. 打公开绿色包并发 Release

```powershell
cd "D:\仓库\学习\广推科技全栈培训\demos\AI生图系统"

# 含 .next + node_modules 的完整包（公开，无正式密钥）
node scripts/pack-win.mjs --with-node-modules

# 确认没有密钥文件
# dist\PicGen-win-x64\app\.env、config\license.env 必须不存在

# 压缩（可用 .NET Fastest，比 Compress-Archive -Optimal 快）
Add-Type -AssemblyName System.IO.Compression.FileSystem
$out = "dist\PicGen-win-x64"
$zip = "dist\PicGen-win-x64.zip"
if (Test-Path $zip) { Remove-Item $zip -Force }
[IO.Compression.ZipFile]::CreateFromDirectory($out, (Join-Path (Get-Location) $zip), [IO.Compression.CompressionLevel]::Fastest, $true)

# 推送源码后发 Release（覆盖同名资产请先删旧 Release 或换版本号）
git push origin main
& "C:\Program Files\GitHub CLI\gh.exe" release create v5.1.0 dist\PicGen-win-x64.zip `
  --title "PicGen V5.1 Windows 绿色包" `
  --notes "完整绿色包（含 node_modules + 生产构建）。解压后双击启动.bat。需本机 Node.js LTS。演示授权码见包内 licenses/。付费授权请联系卖方，勿把正式 LICENSE_SECRET 上传到本仓。"
```

若 `v5.1.0` 已存在，改用更高版本，或：

```powershell
& "C:\Program Files\GitHub CLI\gh.exe" release upload v5.1.0 dist\PicGen-win-x64.zip --clobber
```

---

## 3. 闲鱼客户包（勿发 GitHub）

客户包需写入与发卡码一致的正式密钥（仅本地/网盘）：

- `config\license.env` + `app\.env` 中的 `LICENSE_SECRET`
- 文件名建议：`PicGen-客户交付包-win-x64.zip`

---

## 4. 校验清单

- [ ] Release 资产名：`PicGen-win-x64.zip`
- [ ] 解压后有 `启动.bat`、`app\.next`、`app\node_modules`
- [ ] zip 内 **无** `app\.env`、`config\license.env`
- [ ] README 下载说明指向 Releases，而不是 Code Download ZIP
