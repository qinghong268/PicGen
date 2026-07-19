import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  createLocalAccount,
  deleteLocalAccount,
  getInstallAccountLimit,
  isOwnerRole,
} from "@/lib/accounts";

async function requireSession() {
  const session = await getServerSession(authOptions);
  if (!session?.user) return null;
  return session;
}

/** 列出本机账号 + 上限信息 */
export async function GET() {
  try {
    const session = await requireSession();
    if (!session) return NextResponse.json({ error: "请先登录" }, { status: 401 });

    const limit = await getInstallAccountLimit();
    const users = await prisma.user.findMany({
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        createdAt: true,
        dailyQuota: true,
        subscription: { include: { plan: { select: { name: true, maxUsers: true } } } },
      },
    });

    return NextResponse.json({
      users,
      limit,
      currentUserId: (session.user as { id: string }).id,
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || "服务器错误" }, { status: 500 });
  }
}

/** 新建账号（需已登录；建议本机主账号操作） */
export async function POST(req: Request) {
  try {
    const session = await requireSession();
    if (!session) return NextResponse.json({ error: "请先登录" }, { status: 401 });

    const { email, password, name } = await req.json();
    const user = await createLocalAccount({ email, password, name });
    const limit = await getInstallAccountLimit();
    return NextResponse.json({ user, limit }, { status: 201 });
  } catch (e: any) {
    const msg = e.message || "创建失败";
    const status = msg.includes("上限") ? 403 : msg.includes("已") ? 409 : 400;
    return NextResponse.json({ error: msg }, { status });
  }
}

/** 删除账号 body: { id } — 仅 OWNER 可删他人 */
export async function DELETE(req: Request) {
  try {
    const session = await requireSession();
    if (!session) return NextResponse.json({ error: "请先登录" }, { status: 401 });
    const actor = session.user as { id: string; role?: string };
    if (!isOwnerRole(actor.role)) {
      return NextResponse.json({ error: "仅本机主账号可删除其他账号" }, { status: 403 });
    }
    const { id } = await req.json();
    if (!id) return NextResponse.json({ error: "缺少账号 id" }, { status: 400 });
    await deleteLocalAccount(id, actor.id);
    const limit = await getInstallAccountLimit();
    return NextResponse.json({ ok: true, limit });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || "删除失败" }, { status: 400 });
  }
}
