import { prisma } from "./prisma";

export interface QuotaInfo {
  dailyQuota: number;
  used: number;
  remaining: number;
}

function stripTime(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

export async function checkQuota(userId: string): Promise<QuotaInfo> {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { dailyQuota: true, quotaDate: true } });
  if (!user) throw new Error("User not found");

  const today = stripTime(new Date());
  const quotaDate = stripTime(user.quotaDate);

  // Reset quota if it's a new day
  if (quotaDate < today) {
    await prisma.user.update({ where: { id: userId }, data: { quotaDate: today } });
    return { dailyQuota: user.dailyQuota, used: 0, remaining: user.dailyQuota };
  }

  const used = await prisma.generationRecord.count({
    where: { userId, createdAt: { gte: today }, status: "COMPLETED" },
  });

  return { dailyQuota: user.dailyQuota, used, remaining: Math.max(0, user.dailyQuota - used) };
}

export async function consumeQuota(userId: string): Promise<void> {
  const quota = await checkQuota(userId);
  if (quota.remaining <= 0) throw new Error("今日生图额度已用完，请明天再来");
  // Quota consumed implicitly by inserting a GenerationRecord
}
