import fs from "fs";
import path from "path";

export type SellConfig = {
  buyUrlPro: string;
  buyUrlEnterprise: string;
  supportNote: string;
};

const EMPTY: SellConfig = {
  buyUrlPro: "",
  buyUrlEnterprise: "",
  supportNote: "",
};

function normalize(raw: unknown): SellConfig {
  if (!raw || typeof raw !== "object") return { ...EMPTY };
  const o = raw as Record<string, unknown>;
  return {
    buyUrlPro: typeof o.buyUrlPro === "string" ? o.buyUrlPro : "",
    buyUrlEnterprise: typeof o.buyUrlEnterprise === "string" ? o.buyUrlEnterprise : "",
    supportNote: typeof o.supportNote === "string" ? o.supportNote : "",
  };
}

function tryRead(filePath: string): SellConfig | null {
  try {
    if (!fs.existsSync(filePath)) return null;
    const text = fs.readFileSync(filePath, "utf8");
    return normalize(JSON.parse(text));
  } catch {
    return null;
  }
}

/**
 * Lookup: PICGEN_SELL_CONFIG → ../config/sell.json → ../config/sell.example.json → empty strings.
 * Assumes process.cwd() is typically `app/`.
 */
export function loadSellConfig(): SellConfig {
  const envPath = process.env.PICGEN_SELL_CONFIG;
  if (envPath) {
    const fromEnv = tryRead(path.resolve(envPath));
    if (fromEnv) return fromEnv;
  }

  const rootConfig = path.resolve(process.cwd(), "..", "config");
  const fromSell = tryRead(path.join(rootConfig, "sell.json"));
  if (fromSell) return fromSell;

  const fromExample = tryRead(path.join(rootConfig, "sell.example.json"));
  if (fromExample) return fromExample;

  return { ...EMPTY };
}
