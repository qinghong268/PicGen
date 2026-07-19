/** Returns count to use, or null if invalid / over plan maxBatch. */
export function clampBatchCount(count: number | undefined, maxBatch: number): number | null {
  const n = count === undefined || count === null ? 1 : Number(count);
  if (!Number.isFinite(n) || n < 1 || !Number.isInteger(n)) return null;
  if (n > maxBatch) return null;
  return n;
}

export type BatchAssertOk = { ok: true; count: number };
export type BatchAssertErr = { ok: false; status: number; error: string };
export type BatchAssertResult = BatchAssertOk | BatchAssertErr;

/** Validate count against plan maxBatch and daily remaining quota. */
export function assertBatchRequest(
  count: number | undefined,
  maxBatch: number,
  remaining: number
): BatchAssertResult {
  const clamped = clampBatchCount(count, maxBatch);
  if (clamped === null) {
    const n = count === undefined || count === null ? 1 : Number(count);
    if (Number.isFinite(n) && n > maxBatch) {
      return { ok: false, status: 403, error: `超出当前套餐单次上限（最多 ${maxBatch} 张）` };
    }
    return { ok: false, status: 400, error: "出图数量无效" };
  }
  if (remaining < clamped) {
    return { ok: false, status: 429, error: `今日额度不足（剩余 ${remaining} 张，需要 ${clamped} 张）` };
  }
  return { ok: true, count: clamped };
}
