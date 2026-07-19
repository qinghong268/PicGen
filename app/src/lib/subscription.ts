import { prisma } from "./prisma";

export interface PlanData {
  id: string;
  name: string;
  price: number;
  dailyQuota: number;
  maxBatch: number;
  maxUsers: number;
  features: string[];
  isActive: boolean;
}

export interface UserSubData {
  plan: PlanData;
  status: string;
  startDate: Date;
  endDate: Date | null;
}

export async function getPlans(): Promise<PlanData[]> {
  const plans = await prisma.subscriptionPlan.findMany({
    where: { isActive: true },
    orderBy: { price: "asc" },
  });
  return plans.map((p) => ({ ...p, features: JSON.parse(p.features || "[]") }));
}

export async function getUserSubscription(userId: string): Promise<UserSubData> {
  const sub = await prisma.userSubscription.findUnique({
    where: { userId },
    include: { plan: true },
  });

  if (!sub || sub.status !== "ACTIVE") {
    // Return Free plan as default
    const freePlan = await prisma.subscriptionPlan.findFirst({
      where: { name: "Free", isActive: true },
    });
    if (freePlan) {
      return {
        plan: { ...freePlan, features: JSON.parse(freePlan.features || "[]") },
        status: "ACTIVE",
        startDate: new Date(),
        endDate: null,
      };
    }
    throw new Error("No Free plan found");
  }

  return {
    plan: { ...sub.plan, features: JSON.parse(sub.plan.features || "[]") },
    status: sub.status,
    startDate: sub.startDate,
    endDate: sub.endDate,
  };
}

export async function subscribeUser(userId: string, planId: string): Promise<UserSubData> {
  const plan = await prisma.subscriptionPlan.findUnique({ where: { id: planId } });
  if (!plan || !plan.isActive) throw new Error("Plan not found or inactive");

  // Upsert subscription
  await prisma.userSubscription.upsert({
    where: { userId },
    create: { userId, planId, status: "ACTIVE" },
    update: { planId, status: "ACTIVE", startDate: new Date(), endDate: null },
  });

  // Update user's dailyQuota
  await prisma.user.update({
    where: { id: userId },
    data: { dailyQuota: plan.dailyQuota, quotaDate: new Date() },
  });

  return getUserSubscription(userId);
}
