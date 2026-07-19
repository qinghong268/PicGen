/**
 * Activate a buyout license for user. Requires DB.
 */
import { prisma } from "./prisma";
import { PLAN_BUYOUT, hashLicenseCode, verifyLicense, type PlanCode } from "./license";
import { getUserSubscription } from "./subscription";

export async function activateLicenseCode(userId: string, code: string, secret: string) {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true } });
  if (!user) {
    throw new Error("登录状态已失效（用户不存在），请退出后重新登录再激活");
  }

  const payload = verifyLicense(code, secret);
  const planCode = payload.planCode as PlanCode;
  const buyout = PLAN_BUYOUT[planCode];
  const plan = await prisma.subscriptionPlan.findFirst({
    where: { name: buyout.name, isActive: true },
  });
  if (!plan) throw new Error(`套餐 ${buyout.name} 未配置，请先执行 seed`);

  const codeHash = hashLicenseCode(code);
  try {
    await prisma.licenseActivation.create({
      data: { userId, planCode, codeHash },
    });
  } catch (e: any) {
    if (e?.code === "P2003") {
      throw new Error("登录状态已失效，请退出后重新登录再激活");
    }
    throw e;
  }

  await prisma.userSubscription.upsert({
    where: { userId },
    create: { userId, planId: plan.id, status: "ACTIVE", endDate: null },
    update: { planId: plan.id, status: "ACTIVE", startDate: new Date(), endDate: null },
  });

  await prisma.user.update({
    where: { id: userId },
    data: { dailyQuota: plan.dailyQuota, quotaDate: new Date() },
  });

  return getUserSubscription(userId);
}

export function licenseSecret(): string {
  return process.env.LICENSE_SECRET || "picgen-dev-license-secret-change-me";
}
