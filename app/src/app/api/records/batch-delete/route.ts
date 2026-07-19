import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const VALID_TYPES = new Set(["text2img", "img2img", "reverse-prompt"]);

/** POST { ids: string[] } | { type: string } for clearByType */
export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "请先登录" }, { status: 401 });

    const userId = (session.user as { id: string }).id;
    const body = await req.json().catch(() => ({}));

    if (Array.isArray(body.ids) && body.ids.length > 0) {
      const ids = body.ids.filter((id: unknown) => typeof id === "string").slice(0, 100);
      const result = await prisma.generationRecord.deleteMany({
        where: { userId, id: { in: ids } },
      });
      return NextResponse.json({ deleted: result.count });
    }

    if (typeof body.type === "string" && VALID_TYPES.has(body.type)) {
      const result = await prisma.generationRecord.deleteMany({
        where: { userId, type: body.type },
      });
      return NextResponse.json({ deleted: result.count });
    }

    return NextResponse.json({ error: "请提供 ids 或 type" }, { status: 400 });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}
