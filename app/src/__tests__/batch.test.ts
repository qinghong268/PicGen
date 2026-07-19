describe("clampBatchCount", () => {
  it("defaults to 1 and clamps to maxBatch", async () => {
    const { clampBatchCount } = await import("@/lib/batch");
    expect(clampBatchCount(undefined, 4)).toBe(1);
    expect(clampBatchCount(3, 4)).toBe(3);
    expect(clampBatchCount(8, 4)).toBeNull(); // over limit -> reject signal
    expect(clampBatchCount(0, 4)).toBeNull();
    expect(clampBatchCount(-1, 1)).toBeNull();
  });
});

describe("assertBatchRequest", () => {
  it("rejects over maxBatch with 403", async () => {
    const { assertBatchRequest } = await import("@/lib/batch");
    const r = assertBatchRequest(5, 4, 100);
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.status).toBe(403);
      expect(r.error).toMatch(/套餐/);
    }
  });

  it("rejects when remaining < count with 429", async () => {
    const { assertBatchRequest } = await import("@/lib/batch");
    const r = assertBatchRequest(3, 4, 2);
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.status).toBe(429);
    }
  });

  it("accepts valid count and returns clamped count", async () => {
    const { assertBatchRequest } = await import("@/lib/batch");
    const r = assertBatchRequest(undefined, 4, 10);
    expect(r).toEqual({ ok: true, count: 1 });
    expect(assertBatchRequest(3, 4, 10)).toEqual({ ok: true, count: 3 });
  });
});
