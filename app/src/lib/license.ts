import { createHmac, timingSafeEqual } from "crypto";

export type PlanCode = "free" | "pro" | "enterprise";

export const PLAN_BUYOUT: Record<
  PlanCode,
  { priceFen: number; maxBatch: number; dailyQuota: number; name: string }
> = {
  free: { priceFen: 0, maxBatch: 1, dailyQuota: 30, name: "Free" },
  pro: { priceFen: 14900, maxBatch: 4, dailyQuota: 200, name: "Pro" },
  enterprise: { priceFen: 49900, maxBatch: 8, dailyQuota: 1000, name: "Enterprise" },
};

export interface LicensePayload {
  planCode: PlanCode;
  perpetual: boolean;
  iat?: number;
}

function b64url(input: Buffer | string): string {
  const buf = Buffer.isBuffer(input) ? input : Buffer.from(input, "utf8");
  return buf.toString("base64url");
}

function fromB64url(s: string): Buffer {
  return Buffer.from(s, "base64url");
}

export function signLicense(payload: LicensePayload, secret: string): string {
  const body = {
    planCode: payload.planCode,
    perpetual: payload.perpetual !== false,
    iat: payload.iat ?? Math.floor(Date.now() / 1000),
  };
  const bodyB64 = b64url(JSON.stringify(body));
  const sig = createHmac("sha256", secret).update(bodyB64).digest();
  return `${bodyB64}.${b64url(sig)}`;
}

export function verifyLicense(code: string, secret: string): LicensePayload & { iat: number } {
  const parts = code.trim().split(".");
  if (parts.length !== 2) throw new Error("授权码格式无效");
  const [bodyB64, sigB64] = parts;
  const expected = createHmac("sha256", secret).update(bodyB64).digest();
  const actual = fromB64url(sigB64);
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) {
    throw new Error("授权码签名无效或已篡改");
  }
  let parsed: LicensePayload & { iat: number };
  try {
    parsed = JSON.parse(fromB64url(bodyB64).toString("utf8"));
  } catch {
    throw new Error("授权码载荷无效");
  }
  if (!parsed.planCode || !PLAN_BUYOUT[parsed.planCode]) {
    throw new Error("未知套餐档位");
  }
  if (parsed.perpetual !== true) {
    throw new Error("仅支持买断授权码");
  }
  return parsed;
}

export function hashLicenseCode(code: string): string {
  return createHmac("sha256", "picgen-code-hash").update(code.trim()).digest("hex");
}
