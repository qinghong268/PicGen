import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { aggregateWeeklyStats } from "@/lib/records";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "请先登录" }, { status: 401 });

    const userId = (session.user as { id: string }).id;
    const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    const records = await prisma.generationRecord.findMany({
      where: { userId, createdAt: { gte: since }, status: "COMPLETED" },
      select: {
        createdAt: true,
        templateId: true,
        status: true,
        template: { select: { name: true } },
      },
    });

    const stats = aggregateWeeklyStats(
      records.map((r) => ({
        createdAt: r.createdAt,
        templateId: r.templateId,
        templateName: r.template?.name ?? null,
        status: r.status,
      }))
    );

    return NextResponse.json({ stats });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}
