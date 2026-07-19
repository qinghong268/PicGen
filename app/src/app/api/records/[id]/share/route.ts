import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateShareToken } from "@/lib/records";

type Ctx = { params: { id: string } };

/** POST { enable: true } → create/refresh token; { enable: false } → clear */
export async function POST(req: Request, { params }: Ctx) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "请先登录" }, { status: 401 });

    const userId = (session.user as { id: string }).id;
    const existing = await prisma.generationRecord.findFirst({
      where: { id: params.id, userId },
    });
    if (!existing) return NextResponse.json({ error: "记录不存在" }, { status: 404 });

    const body = await req.json().catch(() => ({}));
    const enable = body.enable !== false;

    const shareToken = enable ? generateShareToken() : null;
    const record = await prisma.generationRecord.update({
      where: { id: params.id },
      data: { shareToken },
      select: { id: true, shareToken: true },
    });

    const origin = new URL(req.url).origin;
    const shareUrl = record.shareToken ? `${origin}/share/${record.shareToken}` : null;
    return NextResponse.json({ shareToken: record.shareToken, shareUrl });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}
