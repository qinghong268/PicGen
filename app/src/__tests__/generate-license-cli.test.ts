import { spawnSync } from "child_process";
import fs from "fs";
import path from "path";
import os from "os";

const repoRoot = path.resolve(__dirname, "../../..");
const script = path.join(repoRoot, "scripts", "generate-license.mjs");

describe("generate-license.mjs CLI", () => {
  const scratchDirs: string[] = [];

  afterEach(() => {
    for (const d of scratchDirs.splice(0)) {
      fs.rmSync(d, { recursive: true, force: true });
    }
  });

  it("writes N codes for --plan/--count/--out (base64url.sig)", () => {
    const outDir = fs.mkdtempSync(path.join(os.tmpdir(), "picgen-lic-"));
    scratchDirs.push(outDir);
    const outFile = path.join(outDir, "codes-pro.txt");
    const r = spawnSync(
      process.execPath,
      [script, "--plan", "pro", "--count", "2", "--out", outFile],
      {
        env: { ...process.env, LICENSE_SECRET: "test-cli-license-secret" },
        encoding: "utf8",
      }
    );
    expect(r.status).toBe(0);
    expect(fs.existsSync(outFile)).toBe(true);
    const lines = fs.readFileSync(outFile, "utf8").trim().split(/\r?\n/).filter(Boolean);
    expect(lines).toHaveLength(2);
    expect(new Set(lines).size).toBe(2);
    const re = /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;
    for (const line of lines) {
      expect(line).toMatch(re);
      const [body] = line.split(".");
      const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
      expect(payload.planCode).toBe("pro");
      expect(payload.perpetual).toBe(true);
    }
  });

  it("defaults --out under .agent-scratch when batch flags omit --out", () => {
    const defaultOut = path.join(repoRoot, ".agent-scratch", "codes-enterprise.txt");
    try {
      if (fs.existsSync(defaultOut)) fs.unlinkSync(defaultOut);
      const r = spawnSync(
        process.execPath,
        [script, "--plan", "enterprise", "--count", "1"],
        {
          env: { ...process.env, LICENSE_SECRET: "test-cli-license-secret" },
          encoding: "utf8",
          cwd: repoRoot,
        }
      );
      expect(r.status).toBe(0);
      expect(fs.existsSync(defaultOut)).toBe(true);
      const code = fs.readFileSync(defaultOut, "utf8").trim();
      expect(code).toMatch(/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/);
    } finally {
      if (fs.existsSync(defaultOut)) fs.unlinkSync(defaultOut);
    }
  });
});
