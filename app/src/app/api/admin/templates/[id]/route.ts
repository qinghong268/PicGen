import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

async function checkAdmin() {
  const session = await getServerSession(authOptions);
  if (!session?.user || ((session.user as any).role !== "ADMIN" && (session.user as any).role !== "OWNER")) return false;
  return true;
}

export async function PATCH(
  req: Request,
  { params }: { params: { id: string } }
) {
  if (!(await checkAdmin())) {
    return NextResponse.json({ error: "无权访问" }, { status: 403 });
  }
  try {
    const data = await req.json();
    const template = await prisma.promptTemplate.update({
      where: { id: params.id },
      data,
    });
    return NextResponse.json({ template });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "更新失败" }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: { id: string } }
) {
  if (!(await checkAdmin())) {
    return NextResponse.json({ error: "无权访问" }, { status: 403 });
  }
  try {
    await prisma.promptTemplate.update({
      where: { id: params.id },
      data: { isActive: false },
    });
    return NextResponse.json({ success: true });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "删除失败" }, { status: 500 });
  }
}
