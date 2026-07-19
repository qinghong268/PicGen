import { createHmac } from "crypto";

/**
 * RED: these imports must fail until license.ts exists
 */
describe("license (buyout)", () => {
  const SECRET = "test-license-secret-picgen";

  it("signs and verifies a perpetual Pro license", async () => {
    const { signLicense, verifyLicense } = await import("@/lib/license");
    const code = signLicense({ planCode: "pro", perpetual: true }, SECRET);
    const payload = verifyLicense(code, SECRET);
    expect(payload.planCode).toBe("pro");
    expect(payload.perpetual).toBe(true);
  });

  it("rejects tampered codes", async () => {
    const { signLicense, verifyLicense } = await import("@/lib/license");
    const code = signLicense({ planCode: "enterprise", perpetual: true }, SECRET);
    const tampered = code.slice(0, -4) + "XXXX";
    expect(() => verifyLicense(tampered, SECRET)).toThrow(/invalid|篡改|签名/i);
  });

  it("rejects wrong secret", async () => {
    const { signLicense, verifyLicense } = await import("@/lib/license");
    const code = signLicense({ planCode: "free", perpetual: true }, SECRET);
    expect(() => verifyLicense(code, "other-secret")).toThrow();
  });

  it("planCode maps to buyout prices in fen", async () => {
    const { PLAN_BUYOUT } = await import("@/lib/license");
    expect(PLAN_BUYOUT.free.priceFen).toBe(0);
    expect(PLAN_BUYOUT.pro.priceFen).toBe(14900);
    expect(PLAN_BUYOUT.enterprise.priceFen).toBe(49900);
    expect(PLAN_BUYOUT.pro.maxBatch).toBe(4);
    expect(PLAN_BUYOUT.enterprise.maxBatch).toBe(8);
    expect(PLAN_BUYOUT.free.maxBatch).toBe(1);
  });
});
