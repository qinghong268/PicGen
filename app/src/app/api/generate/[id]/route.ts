import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "请先登录" }, { status: 401 });

    const record = await prisma.generationRecord.findUnique({
      where: { id: params.id },
      include: { template: { select: { name: true } } },
    });
    if (!record) return NextResponse.json({ error: "记录不存在" }, { status: 404 });
    if (record.userId !== (session.user as any).id && (session.user as any).role !== "ADMIN" && (session.user as any).role !== "OWNER") {
      return NextResponse.json({ error: "无权访问" }, { status: 403 });
    }

    let siblings: typeof record[] = [];
    if (record.batchId) {
      siblings = await prisma.generationRecord.findMany({
        where: { userId: record.userId, batchId: record.batchId },
        orderBy: { createdAt: "asc" },
        include: { template: { select: { name: true } } },
      });
    }

    return NextResponse.json({ record, siblings });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}
