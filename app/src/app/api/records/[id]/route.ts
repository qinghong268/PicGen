import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

type Ctx = { params: { id: string } };

export async function PATCH(req: Request, { params }: Ctx) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "请先登录" }, { status: 401 });

    const userId = (session.user as { id: string }).id;
    const existing = await prisma.generationRecord.findFirst({
      where: { id: params.id, userId },
    });
    if (!existing) return NextResponse.json({ error: "记录不存在" }, { status: 404 });

    const body = await req.json().catch(() => ({}));
    const data: { isFavorite?: boolean; note?: string | null } = {};
    if (typeof body.isFavorite === "boolean") data.isFavorite = body.isFavorite;
    if (typeof body.note === "string") data.note = body.note.slice(0, 500);
    if (body.note === null) data.note = null;

    if (Object.keys(data).length === 0) {
      return NextResponse.json({ error: "无有效字段" }, { status: 400 });
    }

    const record = await prisma.generationRecord.update({
      where: { id: params.id },
      data,
      include: { template: { select: { name: true } } },
    });
    return NextResponse.json({ record });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}

export async function DELETE(_req: Request, { params }: Ctx) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "请先登录" }, { status: 401 });

    const userId = (session.user as { id: string }).id;
    const existing = await prisma.generationRecord.findFirst({
      where: { id: params.id, userId },
    });
    if (!existing) return NextResponse.json({ error: "记录不存在" }, { status: 404 });

    await prisma.generationRecord.delete({ where: { id: params.id } });
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}
