import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

type Ctx = { params: { token: string } };

/** Public read-only share by token */
export async function GET(_req: Request, { params }: Ctx) {
  try {
    const record = await prisma.generationRecord.findFirst({
      where: { shareToken: params.token, status: "COMPLETED" },
      select: {
        id: true,
        originalPrompt: true,
        enhancedPrompt: true,
        imageUrl: true,
        imageSize: true,
        type: true,
        createdAt: true,
        note: true,
        template: { select: { name: true } },
      },
    });
    if (!record) return NextResponse.json({ error: "分享不存在或已关闭" }, { status: 404 });
    return NextResponse.json({ record });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}
