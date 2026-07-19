import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user || ((session.user as any).role !== "ADMIN" && (session.user as any).role !== "OWNER")) {
      return NextResponse.json({ error: "无权访问" }, { status: 403 });
    }
    const templates = await prisma.promptTemplate.findMany({
      orderBy: { sortOrder: "asc" },
    });
    return NextResponse.json({ templates });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user || ((session.user as any).role !== "ADMIN" && (session.user as any).role !== "OWNER")) {
      return NextResponse.json({ error: "无权访问" }, { status: 403 });
    }
    const { name, description, category, size, promptBase, sortOrder } = await req.json();
    if (!name || !promptBase) {
      return NextResponse.json({ error: "名称和提示词模板必填" }, { status: 400 });
    }

    const template = await prisma.promptTemplate.create({
      data: {
        name,
        description: description || "",
        category: category || "cover",
        size: size || "1024x1024",
        promptBase,
        sortOrder: sortOrder || 0,
      },
    });
    return NextResponse.json({ template }, { status: 201 });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}
