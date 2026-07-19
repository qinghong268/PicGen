import { prisma } from "./prisma";
import bcrypt from "bcryptjs";

/** 本机主账号固定邮箱（不可删除） */
export const LOCAL_ACCOUNT_EMAIL = "local";

/** 本机主账号默认密码（可在账号管理中修改；自动登录不依赖此密码） */
export const LOCAL_DEFAULT_PASSWORD = "local123";

export type AccountLimitInfo = {
  userCount: number;
  maxUsers: number;
  planName: string;
  canCreate: boolean;
};

/** 安装级账号上限：取所有用户订阅中 maxUsers 的最大值；无人订阅则用 Free */
export async function getInstallAccountLimit(): Promise<AccountLimitInfo> {
  const userCount = await prisma.user.count();
  const subs = await prisma.userSubscription.findMany({
    where: { status: "ACTIVE" },
    include: { plan: true },
  });
  let maxUsers = 1;
  let planName = "Free";
  for (const s of subs) {
    const m = s.plan.maxUsers ?? 1;
    if (m > maxUsers) {
      maxUsers = m;
      planName = s.plan.name;
    }
  }
  if (subs.length === 0) {
    const free = await prisma.subscriptionPlan.findFirst({
      where: { name: "Free", isActive: true },
    });
    if (free) {
      maxUsers = free.maxUsers ?? 1;
      planName = free.name;
    }
  }
  return {
    userCount,
    maxUsers,
    planName,
    canCreate: userCount < maxUsers,
  };
}

export function assertCanCreateAccount(limit: AccountLimitInfo): void {
  if (!limit.canCreate) {
    throw new Error(
      `本机账号数已达上限（${limit.userCount}/${limit.maxUsers}，当前档 ${limit.planName}）。请升级套餐或删除不用的账号。`
    );
  }
}

/** 确保本机主账号存在；返回用户对象 */
export async function ensureLocalOwner() {
  const existing = await prisma.user.findUnique({ where: { email: LOCAL_ACCOUNT_EMAIL } });
  if (existing) {
    if (existing.role !== "OWNER") {
      return prisma.user.update({
        where: { id: existing.id },
        data: { role: "OWNER", name: existing.name || "本机账号" },
      });
    }
    return existing;
  }

  const hash = await bcrypt.hash(LOCAL_DEFAULT_PASSWORD, 10);
  const free = await prisma.subscriptionPlan.findFirst({
    where: { name: "Free", isActive: true },
  });
  const user = await prisma.user.create({
    data: {
      id: "user-local-owner",
      email: LOCAL_ACCOUNT_EMAIL,
      password: hash,
      name: "本机账号",
      role: "OWNER",
      dailyQuota: free?.dailyQuota ?? 30,
    },
  });
  if (free) {
    await prisma.userSubscription.upsert({
      where: { userId: user.id },
      create: { userId: user.id, planId: free.id, status: "ACTIVE" },
      update: { planId: free.id, status: "ACTIVE" },
    });
  }
  return user;
}

export async function createLocalAccount(input: {
  email: string;
  password: string;
  name?: string;
}) {
  const account = input.email.trim();
  if (!account) throw new Error("请输入账号");
  if (account === LOCAL_ACCOUNT_EMAIL) throw new Error("账号名 local 已保留为本机主账号");
  if (!input.password || input.password.length < 6) throw new Error("密码至少 6 位");

  const limit = await getInstallAccountLimit();
  assertCanCreateAccount(limit);

  const existing = await prisma.user.findUnique({ where: { email: account } });
  if (existing) throw new Error("该账号已被使用");

  const hash = await bcrypt.hash(input.password, 10);
  const free = await prisma.subscriptionPlan.findFirst({
    where: { name: "Free", isActive: true },
  });
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return prisma.user.create({
    data: {
      email: account,
      password: hash,
      name: input.name?.trim() || account,
      role: "USER",
      dailyQuota: free?.dailyQuota ?? 30,
      quotaDate: today,
    },
    select: { id: true, email: true, name: true, role: true, createdAt: true, dailyQuota: true },
  });
}

export async function deleteLocalAccount(targetId: string, actorId: string) {
  const target = await prisma.user.findUnique({ where: { id: targetId } });
  if (!target) throw new Error("账号不存在");
  if (target.email === LOCAL_ACCOUNT_EMAIL || target.role === "OWNER") {
    throw new Error("不能删除本机主账号");
  }
  if (target.id === actorId) throw new Error("不能删除当前登录账号，请先切换到其他账号");

  await prisma.$transaction([
    prisma.generationRecord.deleteMany({ where: { userId: targetId } }),
    prisma.licenseActivation.deleteMany({ where: { userId: targetId } }),
    prisma.promptSession.deleteMany({ where: { userId: targetId } }),
    prisma.providerConfig.deleteMany({ where: { userId: targetId } }),
    prisma.modelBinding.deleteMany({ where: { userId: targetId } }),
    prisma.userSubscription.deleteMany({ where: { userId: targetId } }),
    prisma.user.delete({ where: { id: targetId } }),
  ]);
}

export function isOwnerRole(role?: string | null) {
  return role === "OWNER" || role === "ADMIN";
}
