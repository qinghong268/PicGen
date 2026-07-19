#!/usr/bin/env node
/**
 * PicGen license code generator.
 *
 * Demo (no batch flags): writes licenses/demo-*.txt
 * Batch: node scripts/generate-license.mjs --plan pro --count 10 --out .agent-scratch/codes-pro.txt
 */
import { createHmac, randomBytes } from "crypto";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SECRET = process.env.LICENSE_SECRET || "picgen-dev-license-secret-change-me";
const root = path.join(__dirname, "..");
const VALID_PLANS = new Set(["free", "pro", "enterprise"]);

function sign(planCode, extra = {}) {
  const body = {
    planCode,
    perpetual: true,
    iat: Math.floor(Date.now() / 1000),
    ...extra,
  };
  const bodyB64 = Buffer.from(JSON.stringify(body)).toString("base64url");
  const sig = createHmac("sha256", SECRET).update(bodyB64).digest("base64url");
  return `${bodyB64}.${sig}`;
}

function printHelp() {
  console.log(`PicGen generate-license

Demo (writes licenses/demo-*.txt):
  node scripts/generate-license.mjs

Batch (formal codes → .agent-scratch/ by default):
  node scripts/generate-license.mjs --plan pro|enterprise|free --count N [--out path]

Options:
  --plan    free | pro | enterprise
  --count   number of codes (default 1)
  --out     output file (default .agent-scratch/codes-<plan>.txt)
  -h, --help
`);
}

function parseArgs(argv) {
  const out = { plan: null, count: null, outPath: null, help: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--help" || a === "-h") out.help = true;
    else if (a === "--plan") out.plan = argv[++i];
    else if (a === "--count") out.count = argv[++i];
    else if (a === "--out") out.outPath = argv[++i];
  }
  return out;
}

function writeDemoLicenses() {
  const outDir = path.join(root, "licenses");
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(
    path.join(outDir, "README.md"),
    `# PicGen 买断授权码

- **正式售卖**请设置自己的 \`LICENSE_SECRET\` 后批量生成：
  \`node scripts/generate-license.mjs --plan pro --count 100 --out .agent-scratch/codes-pro.txt\`
- 无参数运行本脚本会写入本目录 demo 试用码（仅开发/演示密钥）
- 客户在「设置 → 套餐」粘贴授权码激活（不可点选白嫖升档）
- 客户自备 API Key（BYOK），Token 自付

| 档位 | 买断价 | 文件 |
|------|--------|------|
| Free | ¥0 | demo-free.txt |
| Pro | ¥149 | demo-pro.txt |
| Enterprise | ¥499 | demo-enterprise.txt |
`,
    "utf8"
  );

  for (const p of ["free", "pro", "enterprise"]) {
    const code = sign(p);
    fs.writeFileSync(path.join(outDir, `demo-${p}.txt`), code + "\n", "utf8");
    console.log(p, code.slice(0, 40) + "...");
  }
  console.log("Wrote", outDir);
}

function writeBatch({ plan, count, outPath }) {
  if (!VALID_PLANS.has(plan)) {
    console.error(`Invalid --plan: ${plan}. Use free|pro|enterprise`);
    process.exit(1);
  }
  const n = Number(count);
  if (!Number.isInteger(n) || n < 1) {
    console.error(`Invalid --count: ${count}. Use a positive integer`);
    process.exit(1);
  }
  const resolved = path.isAbsolute(outPath) ? outPath : path.join(root, outPath);
  fs.mkdirSync(path.dirname(resolved), { recursive: true });
  const lines = [];
  for (let i = 0; i < n; i++) {
    lines.push(sign(plan, { n: i, r: randomBytes(6).toString("hex") }));
  }
  fs.writeFileSync(resolved, lines.join("\n") + "\n", "utf8");
  console.log(`Wrote ${n} ${plan} code(s) → ${resolved}`);
}

const args = parseArgs(process.argv.slice(2));
if (args.help) {
  printHelp();
  process.exit(0);
}

const batchMode = args.plan != null || args.count != null || args.outPath != null;
if (!batchMode) {
  printHelp();
  writeDemoLicenses();
  process.exit(0);
}

const plan = args.plan || "pro";
const count = args.count ?? "1";
const outPath = args.outPath || path.join(".agent-scratch", `codes-${plan}.txt`);
writeBatch({ plan, count, outPath });
