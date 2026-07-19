# GitHub 公开仓推送（本机一步）

本机已 `git init` 并完成初始提交；**尚未推送**，因为未登录 GitHub CLI。

## 1. 登录（只需一次）

在 PowerShell：

```powershell
& "C:\Program Files\GitHub CLI\gh.exe" auth login
```

按提示选 GitHub.com → HTTPS → 浏览器登录。

## 2. 创建公开仓并推送

在仓库根目录执行：

```powershell
cd "D:\仓库\学习\广推科技全栈培训\demos\AI生图系统"
& "C:\Program Files\GitHub CLI\gh.exe" repo create picgen --public --source=. --remote=origin --push
```

若 `picgen` 名被占用，改成例如 `picgen-windows`：

```powershell
& "C:\Program Files\GitHub CLI\gh.exe" repo create picgen-windows --public --source=. --remote=origin --push
```

## 3. （可选）上传绿色包 Release

先打包：

```powershell
node scripts/pack-win.mjs
# 或带依赖：node scripts/pack-win.mjs --with-node-modules
Compress-Archive -Path dist\PicGen-win-x64 -DestinationPath dist\PicGen-win-x64.zip
```

再发 Release：

```powershell
& "C:\Program Files\GitHub CLI\gh.exe" release create v5.0.0 dist\PicGen-win-x64.zip --title "PicGen V5 Windows" --notes "SQLite 绿色包；需本机 Node 或自备 runtime\\node。授权见 docs/售卖与授权操作手册.md"
```

登录并告诉我仓库名偏好后，也可让我代跑第 2～3 步。
