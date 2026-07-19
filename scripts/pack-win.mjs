#!/usr/bin/env node
/**
 * PicGen V5 — Windows green-pack builder
 *
 * Usage:
 *   node scripts/pack-win.mjs
 *   node scripts/pack-win.mjs --skip-build
 *   node scripts/pack-win.mjs --with-node-modules
 *
 * Output: dist/PicGen-win-x64/
 *
 * Does NOT copy: .env, data/*.db, uploads, .agent-scratch codes.
 * node_modules: omitted by default (buyer runs npm install once, or seller
 * re-runs with --with-node-modules after a local npm install).
 */
import { spawnSync } from "child_process";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const APP = path.join(ROOT, "app");
const OUT = path.join(ROOT, "dist", "PicGen-win-x64");

const args = new Set(process.argv.slice(2));
const SKIP_BUILD = args.has("--skip-build");
const WITH_NM = args.has("--with-node-modules");

function log(msg) {
  console.log(`[pack-win] ${msg}`);
}

function fail(msg, code = 1) {
  console.error(`[pack-win] ERROR: ${msg}`);
  process.exit(code);
}

function rmrf(p) {
  fs.rmSync(p, { recursive: true, force: true });
}

function mkdirp(p) {
  fs.mkdirSync(p, { recursive: true });
}

function copyFile(src, dest) {
  mkdirp(path.dirname(dest));
  fs.copyFileSync(src, dest);
}

/** Recursive copy with ignore predicates on relative path (posix-ish). */
function copyTree(src, dest, { ignore = () => false } = {}) {
  if (!fs.existsSync(src)) return false;
  const st = fs.statSync(src);
  if (st.isFile()) {
    if (ignore("")) return false;
    copyFile(src, dest);
    return true;
  }
  mkdirp(dest);
  for (const name of fs.readdirSync(src)) {
    const from = path.join(src, name);
    const to = path.join(dest, name);
    const rel = name;
    if (ignore(rel, from)) continue;
    const s = fs.statSync(from);
    if (s.isDirectory()) {
      copyTree(from, to, {
        ignore: (childRel, childFrom) =>
          ignore(path.join(rel, childRel).replace(/\\/g, "/"), childFrom),
      });
    } else {
      if (ignore(rel, from)) continue;
      copyFile(from, to);
    }
  }
  return true;
}

function shouldIgnoreAppEntry(rel) {
  const n = rel.replace(/\\/g, "/");
  if (n === "node_modules" || n.startsWith("node_modules/")) return !WITH_NM;
  // Never ship secrets; keep .env.example
  if (n === ".env") return true;
  if (n.startsWith(".env.") && !n.endsWith(".example")) return true;
  if (n === ".agent-scratch" || n.startsWith(".agent-scratch/")) return true;
  if (n === "coverage" || n.startsWith("coverage/")) return true;
  if (n === ".vercel" || n.startsWith(".vercel/")) return true;
  if (n.endsWith(".tsbuildinfo")) return true;
  if (n === "test-results" || n.startsWith("test-results/")) return true;
  return false;
}

function runNextBuild() {
  log("Running next build in app/ ...");
  const npmCmd = process.platform === "win32" ? "npm.cmd" : "npm";
  const r = spawnSync(npmCmd, ["run", "build"], {
    cwd: APP,
    stdio: "inherit",
    env: { ...process.env },
    // Windows: npm.cmd needs shell; args are fixed literals (not user input)
    shell: process.platform === "win32",
  });
  if (r.status !== 0) {
    log("next build FAILED — packaging source without a fresh .next");
    log("See docs/打包发布说明.md (buyer can npm install && npm run build, or use 启动.bat dev path)");
    return false;
  }
  return true;
}

function writePackReadme(buildOk) {
  const lines = [
    "# PicGen Windows 绿色包（本目录）",
    "",
    "## 首次使用",
    "",
    "1. 安装 Node.js LTS（中国镜像）：https://npmmirror.com/mirrors/node/",
    "   或解压便携 Node 到本目录 `runtime/node/`（需含 node.exe）。",
    "2. 若本包 **未含** `app/node_modules`：",
    "   ```",
    "   cd app",
    "   npm config set registry https://registry.npmmirror.com",
    "   npm install",
    "   npx prisma generate",
    "   ```",
    "3. 复制 `app/.env.example` → `app/.env`，按需填写 LICENSE_SECRET / API Key。",
    "4. 复制 `config/sell.example.json` → `config/sell.json`，填入发卡购买链接。",
    "5. 双击根目录 `启动.bat`；不用时双击 `停止.bat`。",
    "",
    "## 本包构建状态",
    "",
    buildOk
      ? "- 已包含 `app/.next` 生产构建；`启动.bat` 将走 `npm run start:local`。"
      : "- **未包含完整生产构建**（打包时 next build 失败或跳过）。首次启动可能走 `npm run dev`，或请在 `app/` 执行 `npm run build`。",
    WITH_NM
      ? "- 已包含 `app/node_modules`（体积大）。"
      : "- **未包含** `app/node_modules`；客户需按上面步骤 npm install 一次。卖方若要免安装，请用：`node scripts/pack-win.mjs --with-node-modules`",
    "",
    "详细说明见仓库文档：`docs/打包发布说明.md`",
    "",
  ];
  fs.writeFileSync(path.join(OUT, "使用说明.txt"), lines.join("\r\n"), "utf8");
}

function main() {
  if (!fs.existsSync(path.join(APP, "package.json"))) {
    fail(`app/package.json not found at ${APP}`);
  }

  let buildOk = false;
  if (SKIP_BUILD) {
    log("Skipping next build (--skip-build)");
    buildOk = fs.existsSync(path.join(APP, ".next", "BUILD_ID"));
  } else {
    buildOk = runNextBuild();
    if (!buildOk && fs.existsSync(path.join(APP, ".next", "BUILD_ID"))) {
      log("Reusing existing app/.next (previous BUILD_ID present)");
      buildOk = true;
    }
  }

  log(`Preparing ${OUT}`);
  rmrf(OUT);
  mkdirp(OUT);
  mkdirp(path.join(OUT, "data"));
  mkdirp(path.join(OUT, "config"));
  mkdirp(path.join(OUT, "runtime"));

  // Root launchers & docs
  for (const f of ["启动.bat", "停止.bat", "README.md"]) {
    const src = path.join(ROOT, f);
    if (fs.existsSync(src)) copyFile(src, path.join(OUT, f));
  }

  const packDoc = path.join(ROOT, "docs", "打包发布说明.md");
  if (fs.existsSync(packDoc)) {
    mkdirp(path.join(OUT, "docs"));
    copyFile(packDoc, path.join(OUT, "docs", "打包发布说明.md"));
  }

  // config template only (never sell.json with live URLs if secret — example is fine)
  const sellEx = path.join(ROOT, "config", "sell.example.json");
  if (fs.existsSync(sellEx)) {
    copyFile(sellEx, path.join(OUT, "config", "sell.example.json"));
  }

  // licenses demos
  const lic = path.join(ROOT, "licenses");
  if (fs.existsSync(lic)) {
    copyTree(lic, path.join(OUT, "licenses"), {
      ignore: (rel) => rel.startsWith(".") && rel !== ".gitkeep",
    });
  }

  // data placeholder (no db / uploads)
  fs.writeFileSync(path.join(OUT, "data", ".gitkeep"), "");

  // optional portable Node
  const runtimeNode = path.join(ROOT, "runtime", "node");
  if (fs.existsSync(path.join(runtimeNode, "node.exe"))) {
    log("Copying runtime/node (portable Node detected)");
    copyTree(runtimeNode, path.join(OUT, "runtime", "node"));
  } else {
    fs.writeFileSync(
      path.join(OUT, "runtime", "README.txt"),
      [
        "可选：将 Node.js Windows x64 便携版解压到本目录 node/ 下，",
        "使 node.exe 位于 runtime/node/node.exe。",
        "下载：https://npmmirror.com/mirrors/node/ （选 win-x64 zip）",
        "详见 docs/打包发布说明.md",
        "",
      ].join("\r\n"),
      "utf8"
    );
  }

  // app package (source + prisma + public + .next if any)
  log(`Copying app/ ${WITH_NM ? "(including node_modules)" : "(without node_modules)"}`);
  copyTree(APP, path.join(OUT, "app"), {
    ignore: (rel) => shouldIgnoreAppEntry(rel),
  });

  // Ensure .env is not present even if ignore missed
  const leakedEnv = path.join(OUT, "app", ".env");
  if (fs.existsSync(leakedEnv)) {
    fs.unlinkSync(leakedEnv);
    log("Removed leaked app/.env from pack output");
  }

  writePackReadme(buildOk);

  log("Done.");
  log(`Output: ${OUT}`);
  log(`Build included: ${buildOk ? "yes (.next)" : "no"}`);
  log(`node_modules included: ${WITH_NM ? "yes" : "no"}`);
  if (!buildOk) process.exitCode = 0; // still a usable source pack
}

main();
