import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { buildRecordsWhere } from "@/lib/records";

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "请先登录" }, { status: 401 });

    const userId = (session.user as { id: string }).id;
    const url = new URL(req.url);
    const page = parseInt(url.searchParams.get("page") || "1");
    const limit = parseInt(url.searchParams.get("limit") || "20");
    const where = buildRecordsWhere({
      userId,
      type: url.searchParams.get("type"),
      favorite: url.searchParams.get("favorite"),
      q: url.searchParams.get("q"),
    });

    const [records, total] = await Promise.all([
      prisma.generationRecord.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
        include: { template: { select: { name: true } } },
      }),
      prisma.generationRecord.count({ where }),
    ]);

    return NextResponse.json({ records, total, page, limit });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}
