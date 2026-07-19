import fs from "fs";
import path from "path";
import os from "os";

describe("sell-config", () => {
  const prev = process.env.PICGEN_SELL_CONFIG;
  let tempDir: string | undefined;

  afterEach(() => {
    if (prev === undefined) delete process.env.PICGEN_SELL_CONFIG;
    else process.env.PICGEN_SELL_CONFIG = prev;
    if (tempDir) {
      fs.rmSync(tempDir, { recursive: true, force: true });
      tempDir = undefined;
    }
  });

  it("loads buyUrlPro from PICGEN_SELL_CONFIG path", async () => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "picgen-sell-"));
    const cfgPath = path.join(tempDir, "sell.json");
    fs.writeFileSync(
      cfgPath,
      JSON.stringify({
        buyUrlPro: "https://example.com/buy/pro",
        buyUrlEnterprise: "https://example.com/buy/ent",
        supportNote: "test note",
      }),
      "utf8"
    );
    process.env.PICGEN_SELL_CONFIG = cfgPath;
    jest.resetModules();
    const { loadSellConfig } = await import("@/lib/sell-config");
    const cfg = loadSellConfig();
    expect(cfg.buyUrlPro).toBe("https://example.com/buy/pro");
    expect(cfg.buyUrlEnterprise).toBe("https://example.com/buy/ent");
    expect(cfg.supportNote).toBe("test note");
  });
});
