import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { encryptSecret, providerSecret } from "@/lib/providers/crypto";
import { listCatalog } from "@/lib/providers/catalog";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "请先登录" }, { status: 401 });
  const userId = (session.user as any).id;
  const providers = await prisma.providerConfig.findMany({
    where: { userId },
    select: { id: true, name: true, type: true, baseUrl: true, enabled: true, createdAt: true },
  });
  const binding = await prisma.modelBinding.findUnique({ where: { userId } });
  return NextResponse.json({ providers, binding, catalog: listCatalog() });
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "请先登录" }, { status: 401 });
  const userId = (session.user as any).id;
  const body = await req.json();

  if (body.action === "addProvider") {
    const { name, type, apiKey, baseUrl } = body;
    if (!name || !type || !apiKey) {
      return NextResponse.json({ error: "缺少 name/type/apiKey" }, { status: 400 });
    }
    if (type !== "volcengine_ark" && type !== "openai_compat") {
      return NextResponse.json({ error: "type 仅支持 volcengine_ark | openai_compat" }, { status: 400 });
    }
    const created = await prisma.providerConfig.create({
      data: {
        userId,
        name,
        type,
        apiKeyEnc: encryptSecret(apiKey, providerSecret()),
        baseUrl: baseUrl || null,
      },
      select: { id: true, name: true, type: true, baseUrl: true, enabled: true },
    });
    return NextResponse.json({ provider: created });
  }

  if (body.action === "saveBinding") {
    const data = {
      chatProviderId: body.chatProviderId || null,
      chatModelId: body.chatModelId || null,
      visionProviderId: body.visionProviderId || null,
      visionModelId: body.visionModelId || null,
      imageProviderId: body.imageProviderId || null,
      imageModelId: body.imageModelId || null,
    };
    const binding = await prisma.modelBinding.upsert({
      where: { userId },
      create: { userId, ...data },
      update: data,
    });
    return NextResponse.json({ binding });
  }

  if (body.action === "deleteProvider") {
    await prisma.providerConfig.deleteMany({ where: { id: body.id, userId } });
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "未知 action" }, { status: 400 });
}
